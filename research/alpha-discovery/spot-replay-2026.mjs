// Phase 18: retrospective two-asset spot diagnostic, no live actions.
function parse18(csv){
 const lines=csv.trim().split(/\r?\n/);if(lines.shift()!=="ts,open,high,low,close,volume")throw Error("schema");
 let prev=-Infinity;return lines.map(line=>{const [ts,...v]=line.split(","),t=Date.parse(ts.replace(" ","T")+"Z"),[open,high,low,close,volume]=v.map(Number);if(v.length!==5||!Number.isSafeInteger(t)||t%86400000||t<=prev||![open,high,low,close].every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(volume)||volume<0||high<Math.max(open,close,low)||low>Math.min(open,close,high))throw Error("bad candle "+ts);prev=t;return {t,open,high,low,close,volume}});
}

function study18(data,start,end){
 const names=["BTC","ETH"],ms=86400000,begin=Date.parse(start),finish=Date.parse(end);
 if(!Number.isSafeInteger(begin)||!Number.isSafeInteger(finish)||finish<=begin)throw Error("dates");
 const maps=names.map(n=>new Map(data[n].map(b=>[b.t,b]))),rows=[];
 // 365 days warmup; explicitly initialize channel flat on first warmup candle.
 for(let t=begin-365*ms;t<=finish;t+=ms){const b=maps.map(m=>m.get(t));if(b.some(x=>!x))throw Error("missing daily bar "+new Date(t).toISOString());rows.push({t,b})}
 const states=[false,false],signals=rows.map((r,i)=>{
 const c=r.b.map(x=>x.close);
 if(i>=20)for(let k=0;k<2;k++){
  const hi=Math.max(...rows.slice(i-20,i).map(x=>x.b[k].high)),lo=Math.min(...rows.slice(i-10,i).map(x=>x.b[k].low));
  if(c[k]>hi)states[k]=true;else if(c[k]<lo)states[k]=false;
 }
 const roc=i>=14?c.map((x,k)=>x/rows[i-14].b[k].close-1):[0,0],best=roc[0]>=roc[1]?0:1;
 return {channel:states.map(x=>x?.5:0),momentum:names.map((_,k)=>k===best&&roc[k]>0?1:0),sma:c.map((x,k)=>i>=49&&x>rows.slice(i-49,i+1).reduce((s,y)=>s+y.b[k].close,0)/50?.5:0)};
 });
 const results=[];
 for(const arm of ["cash","passive","channel","momentum","sma"])for(const bps of [10,25])for(const delay of [0,1]){
  const fee=bps/10000;let cash=1,q=[0,0],peak=1,dd=0,turnover=0,fees=0,tradeDays=0,exposed=0,prevEquity=1;const daily=[];
  for(let i=365;i<rows.length;i++){
   const p=rows[i].b.map(x=>x.open),held=q.map((x,k)=>x*p[k]),equity=cash+held[0]+held[1],last=i===rows.length-1;
   let w=last?[0,0]:arm==="cash"?[0,0]:arm==="passive"?(i===365?[.5,.5]:null):signals[i-1-delay][arm];
   if(w){let post=equity;for(let j=0;j<30;j++)post=equity-fee*w.reduce((s,x,k)=>s+Math.abs(post*x-held[k]),0);
    const target=w.map(x=>x*post), traded=target.reduce((s,x,k)=>s+Math.abs(x-held[k]),0),cost=fee*traded;
    cash=equity-target[0]-target[1]-cost;q=target.map((x,k)=>x/p[k]);if(cash< -1e-10)throw Error("cash deficit");turnover+=traded/equity;fees+=cost;if(traded>1e-10)tradeDays++;
   }
   const marked=cash+q.reduce((s,x,k)=>s+x*p[k],0);peak=Math.max(peak,marked);dd=Math.max(dd,1-marked/peak);if(!last&&q.some(x=>x>0))exposed++;
   daily.push({date:new Date(rows[i].t).toISOString().slice(0,10),equity:marked,return:marked/prevEquity-1});prevEquity=marked;
  }
  const ret=daily.map(x=>x.return),avg=ret.reduce((s,x)=>s+x,0)/ret.length,sd=Math.sqrt(ret.reduce((s,x)=>s+(x-avg)**2,0)/(ret.length-1));
  results.push({arm,bps,delay,return:prevEquity-1,maxDrawdown:dd,sharpe:sd?avg/sd*Math.sqrt(365):null,fees,turnover,tradeDays,exposure:exposed/(daily.length-1),days:daily.length-1,equity:daily.filter((x,i)=>i===0||i===daily.length-1||x.date.endsWith("-01")).map(({date,equity})=>({date,equity}))});
 }
 return {start,end,results};
}
export {parse18,study18};
