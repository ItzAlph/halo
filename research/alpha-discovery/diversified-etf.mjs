// Phase 8 fixed diversified slow-horizon research.
const symbols=["SPY","QQQ","IWM","EFA","EEM","IEF","TLT","GLD","DBC","VNQ","HYG","SHY"];
function parseETF(csv,symbols){
 const lines=csv.trim().split(/\r?\n/),header=lines.shift().split(","),idx=symbols.map(s=>header.indexOf(s));
 if(header[0]!=="Date"||idx.some(i=>i<1))throw Error("missing columns");
 const rows=lines.map(l=>l.split(",")).filter(a=>a[0]>="2007-04-11"&&a[0]<="2026-11-20").map(a=>({date:a[0],p:idx.map(i=>Number(a[i]))}));
 if(rows[0].date!=="2007-04-11"||rows.at(-1).date!=="2026-11-20"||rows.some((r,i)=>r.p.some(x=>!Number.isFinite(x)||x<=0)||(i&&r.date<=rows[i-1].date)))throw Error("invalid common panel");
 return rows;
}

function target(rows,t,arm,symbols){
 const n=symbols.length,p=rows[t].p,w=Array(n).fill(0);
 if(arm==="cash")return w;
 if(arm==="equal")return w.map(()=>1/n);
 if(arm==="SPY"||arm==="SHY"){w[symbols.indexOf(arm)]=1;return w}
 const ranked=p.map((x,j)=>({j,m:x/rows[t-126].p[j]-1})).sort((a,b)=>b.m-a.m||symbols[a.j].localeCompare(symbols[b.j]));
 if(arm==="absolute"){for(let j=0;j<n;j++)if(p[j]>rows.slice(t-199,t+1).reduce((s,r)=>s+r.p[j],0)/200)w[j]=1/n;return w}
 if(!["relative","dual","dual-inverse-vol"].includes(arm))throw Error("unknown arm");
 const chosen=ranked.slice(0,3).filter(a=>arm==="relative"||a.m>0);
 if(arm!=="dual-inverse-vol"){for(const a of chosen)w[a.j]=1/3;return w}
 const inv=chosen.map(a=>{const rs=[];for(let i=t-62;i<=t;i++)rs.push(Math.log(rows[i].p[a.j]/rows[i-1].p[a.j]));const m=rs.reduce((s,x)=>s+x,0)/rs.length;return 1/Math.max(1e-8,Math.sqrt(rs.reduce((s,x)=>s+(x-m)**2,0)/rs.length))});
 const sum=inv.reduce((s,x)=>s+x,0);chosen.forEach((a,k)=>w[a.j]=inv[k]/sum*chosen.length/3);return w;
}

function rebalance(holdings,cash,weights,c){
 const pre=cash+holdings.reduce((s,x)=>s+x,0);if(weights.some(x=>x<0||!Number.isFinite(x))||weights.reduce((s,x)=>s+x,0)>1+1e-10)throw Error("invalid weights");
 if(holdings.every((x,j)=>Math.abs(x-weights[j]*pre)<1e-14*pre))return {holdings:holdings.slice(),cash,cost:0,turnover:0,equity:pre};
 let lo=0,hi=pre;
 for(let i=0;i<45;i++){const m=(lo+hi)/2,trade=holdings.reduce((s,x,j)=>s+Math.abs(weights[j]*m-x),0);if(m+c*trade>pre)hi=m;else lo=m}
 const post=(lo+hi)/2,newH=weights.map(w=>w*post),trade=holdings.reduce((s,x,j)=>s+Math.abs(newH[j]-x),0);
 return {holdings:newH,cash:post-newH.reduce((s,x)=>s+x,0),cost:c*trade,turnover:trade/pre,equity:post};
}

function simulate(rows,symbols,arm,start,end,bps=10,matched=false){
 let h=Array(symbols.length).fill(0),cash=1,prev=1,peak=1,dd=0,turnover=0,fees=0,rebalances=0,exposure=0;const logs=[],eq=[];
 const a=rows.findIndex(r=>r.date>=start),b=rows.findLastIndex(r=>r.date<=end);if(a<252||b<=a)throw Error("bad slice");
 for(let i=a;i<=b;i++){
  if(i>a)h=h.map((x,j)=>x*rows[i].p[j]/rows[i-1].p[j]);
  let w=null;
  if(i===b)w=h.map(()=>0);
  else if(i===a&&["SPY","SHY"].includes(arm))w=target(rows,i-1,arm,symbols);
  else if(i>a&&i-1>=252&&(i-1-252)%21===0&&!["SPY","SHY"].includes(arm)){
    w=target(rows,i-1,arm,symbols);if(matched){const total=w.reduce((s,x)=>s+x,0);w=w.map(()=>total/w.length)}rebalances++;
  }
  if(w){const r=rebalance(h,cash,w,bps/10000);h=r.holdings;cash=r.cash;fees+=r.cost;turnover+=r.turnover}
  const e=cash+h.reduce((s,x)=>s+x,0);logs.push(Math.log(e/prev));prev=e;peak=Math.max(peak,e);dd=Math.max(dd,1-e/peak);exposure+=1-cash/e;eq.push({date:rows[i].date,equity:e});
 }
 const m=logs.reduce((s,x)=>s+x,0)/logs.length;
 return {netReturn:prev-1,cagr:Math.exp(m*252)-1,vol:Math.sqrt(logs.reduce((s,x)=>s+(x-m)**2,0)/logs.length*252),maxDrawdown:dd,turnover,fees,meanExposure:exposure/logs.length,rebalances,logs,eq};
}

function ci8(xs,tail=.025){
 const n=xs.length,block=21,draws=4000;let seed=87641;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const sums=Array.from({length:n},(_,i)=>{let s=0;for(let j=0;j<block;j++)s+=xs[(i+j)%n];return s});const count=Math.floor(n/block),rem=n%block,res=[];
 for(let k=0;k<draws;k++){let s=0;for(let j=0;j<count;j++)s+=sums[Math.floor(rand()*n)];const i=Math.floor(rand()*n);for(let j=0;j<rem;j++)s+=xs[(i+j)%n];res.push(s/n*252)}
 res.sort((a,b)=>a-b);return [res[Math.floor(tail*draws)],res[Math.min(draws-1,Math.floor((1-tail)*draws))]];
}

function study8(rows,symbols){
 const arms=["cash","equal","SPY","SHY","absolute","relative","dual","dual-inverse-vol"],candidate=arms.slice(4);
 const compact=({logs,eq,...x})=>x;
 function evaluate(start,end,arm,cost,tail){
 const r=simulate(rows,symbols,arm,start,end,cost),b=simulate(rows,symbols,"equal",start,end,cost),m=simulate(rows,symbols,arm,start,end,cost,true);
 const diff=r.logs.map((x,i)=>x-b.logs[i]),md=r.logs.map((x,i)=>x-m.logs[i]);
 return {arm,...compact(r),annualLogGrowthCI:ci8(r.logs,tail),annualLogExcessCI:ci8(diff,tail),annualLogMatchedExcessCI:ci8(md,tail),matched:compact(m),meanAnnualLogExcess:diff.reduce((s,x)=>s+x,0)/diff.length*252};
 }
 const dev=arms.map(a=>evaluate("2014-01-01","2019-12-31",a,10,.05/24));
 const q=dev.filter(r=>candidate.includes(r.arm)&&r.rebalances>=30&&r.annualLogGrowthCI[0]>0&&r.annualLogExcessCI[0]>0&&r.annualLogMatchedExcessCI[0]>0).sort((a,b)=>b.meanAnnualLogExcess-a.meanAnnualLogExcess);
 const selected=q[0]?.arm??"cash",holdoutArms=[...new Set(["cash","equal","SPY","SHY",selected])];
 const holdout=holdoutArms.map(a=>evaluate("2020-01-01","2026-11-20",a,10,.025));
 const stress=selected==="cash"?null:evaluate("2020-01-01","2026-11-20",selected,20,.025);
 return {selected,development:dev,holdout,stress,qualification:"RESEARCH_ONLY"};
}

function tests8(){
 let n=0;const a=(x,msg)=>{if(!x)throw Error(msg);n++};
 const r=rebalance([0,0],1,[.5,.5],.001);a(Math.abs(r.equity-1/1.001)<1e-10,"entry accounting");a(Math.abs(r.cost+r.equity-1)<1e-10,"cost conservation");
 const z=rebalance([.5,.5],0,[0,0],.001);a(Math.abs(z.equity-.999)<1e-10,"exit accounting");a(Math.abs(z.cash-z.equity)<1e-10,"cash");
 const s=["SPY","QQQ","IWM","EFA","EEM","IEF","TLT","GLD","DBC","VNQ","HYG","SHY"],rows=Array.from({length:380},(_,i)=>({date:new Date(Date.UTC(2000,0,1+i)).toISOString().slice(0,10),p:s.map((_,j)=>100*Math.exp(i*(j-5)*.0001))}));
 const w=target(rows,252,"relative",s);a(w.filter(x=>x>0).length===3&&w[11]>0,"ranking");
 const ch=rows.map((r,i)=>i>252?{...r,p:r.p.map(x=>x*100)}:r);a(JSON.stringify(w)===JSON.stringify(target(ch,252,"relative",s)),"future invariance");
 a(simulate(rows,s,"cash",rows[260].date,rows[379].date).netReturn===0,"cash constant");
 const p=simulate(rows,s,"SPY",rows[260].date,rows[379].date,10);
 a(Math.abs(p.netReturn-((rows[379].p[0]/rows[260].p[0])*.999/1.001-1))<1e-10,"continuous hold");
 a(Math.abs(p.logs.reduce((s,x)=>s+x,0)-Math.log1p(p.netReturn))<1e-10,"compounding");
 a(simulate(rows,s,"SPY",rows[260].date,rows[379].date,20).netReturn<p.netReturn,"cost stress");
 return n;
}
export {symbols,parseETF,target,rebalance,simulate,ci8,study8,tests8};
