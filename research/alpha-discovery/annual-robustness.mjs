// Phase 19: fixed-rule annual and uncertainty diagnostics.
function annual19(data,start,end){
 const day=86400000,begin=Date.parse(start),finish=Date.parse(end),names=["BTC","ETH"],maps=names.map(n=>new Map(data[n].map(r=>[r.t,r]))),tapes=maps.map(m=>Array.from({length:(finish-begin)/day+366},(_,i)=>m.get(begin+(i-365)*day)));
 if(tapes.some(t=>t.some(r=>!r)))throw Error("missing daily tape");
 const weights=(i,arm,delay)=>{const j=i-1-delay;if(arm==="sma")return tapes.map(t=>t[j].close>t.slice(j-49,j+1).reduce((s,r)=>s+r.close/50,0)?.5:0);if(arm==="momentum"){const r=tapes.map(t=>t[j].close/t[j-14].close-1);return Math.max(...r)<=0?[0,0]:r[0]>=r[1]?[1,0]:[0,1]}return [0,0]};
 const out=[];
 for(const arm of ["cash","passive","sma","momentum"])for(const bps of [10,25])for(const delay of [0,1]){
  let E=1,w=[0,0],peak=1,drawdown=0,prev=1,returns=[],turnover=0,fee=bps/10000;
  for(let i=365;i<tapes[0].length;i++){
   if(i>365){const grown=w.map((v,k)=>v*tapes[k][i].open/tapes[k][i-1].open),factor=1-w[0]-w[1]+grown[0]+grown[1];E*=factor;w=grown.map(v=>v/factor)}
   const target=i===tapes[0].length-1?[0,0]:arm==="passive"?(i===365?[.5,.5]:null):weights(i,arm,delay);
   if(target){let lo=0,hi=1;for(let z=0;z<64;z++){const m=(lo+hi)/2;const lhs=m+fee*target.reduce((s,v,k)=>s+Math.abs(v*m-w[k]),0);if(lhs>1)hi=m;else lo=m;}const f=(lo+hi)/2;turnover+=target.reduce((s,v,k)=>s+Math.abs(v*f-w[k]),0);E*=f;w=target.slice()}
   peak=Math.max(peak,E);drawdown=Math.max(drawdown,1-E/peak);returns.push(E/prev-1);prev=E;
  }
  out.push({arm,bps,delay,return:E-1,maxDrawdown:drawdown,turnover,returns});
 }
 return {start,end,out};
}

function sd19(x){const mean=x.reduce((s,v)=>s+v,0)/x.length;return Math.sqrt(x.reduce((s,v)=>s+(v-mean)**2,0)/(x.length-1))}

function bootstrap19(x,block,seed=912026){
 let state=seed>>>0;const rng=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
 const n=x.length,vals=[];
 for(let k=0;k<4000;k++){let count=0,sum=0;while(count<n){const j=Math.floor(rng()*n);for(let z=0;z<block&&count<n;z++,count++)sum+=x[(j+z)%n]}vals.push(sum/n*365)}
 vals.sort((a,b)=>a-b);const tail=.05/16;return {block,draws:4000,annualLogMean:x.reduce((s,v)=>s+v,0)/n*365,lower:vals[Math.floor(tail*(vals.length-1))],upper:vals[Math.ceil((1-tail)*(vals.length-1))]};
}
export {annual19,sd19,bootstrap19};
