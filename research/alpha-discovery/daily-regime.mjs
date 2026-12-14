// Phase 30: causal daily spot regime diagnostic.
function regime30(data,start,end){
 const day=86400000,begin=Date.parse(start),finish=Date.parse(end),names=["BTC","ETH"],maps=names.map(n=>new Map(data[n].map(r=>[r.t,r]))),tapes=maps.map(m=>Array.from({length:(finish-begin)/day+366},(_,i)=>m.get(begin+(i-365)*day)));
 if(tapes.some(t=>t.some(r=>!r)))throw Error("missing daily tape");
 const signal=j=>{const sma=tapes.map(t=>t[j].close>t.slice(j-49,j+1).reduce((s,r)=>s+r.close/50,0)?.5:0),r=tapes.map(t=>t[j].close/t[j-14].close-1),momentum=Math.max(...r)<=0?[0,0]:r[0]>=r[1]?[1,0]:[0,1],trend=tapes.map(t=>Math.sign(t[j].close-t.slice(j-199,j+1).reduce((s,r)=>s+r.close/200,0))),r20=tapes.map(t=>t[j].close/t[j-20].close-1),daily=Array.from({length:30},(_,k)=>tapes.reduce((s,t)=>s+.5*(t[j-29+k].close/t[j-30+k].close-1),0)),mean=daily.reduce((s,v)=>s+v,0)/30,vol=Math.sqrt(daily.reduce((s,v)=>s+(v-mean)**2,0)/29*365),regime=trend.every(v=>v>0)&&r20.every(v=>v>0)&&vol<=.60?"momentum":trend.every(v=>v<0)&&r20.every(v=>v<0)?"cash":"sma";return {sma,momentum,cash:[0,0],blend:sma.map((v,k)=>(v+momentum[k])/2),regime,adaptive:regime==="momentum"?momentum:regime==="cash"?[0,0]:sma}};
 const out=[];
 for(const arm of ["cash","passive","sma","momentum","blend","adaptive"])for(const bps of [10,25])for(const delay of [0,1]){
 let E=1,w=[0,0],peak=1,drawdown=0,turnover=0,fee=bps/10000,regimeCounts={cash:0,sma:0,momentum:0},exposure=0;
 for(let i=365;i<tapes[0].length;i++){
 if(i>365){const grown=w.map((v,k)=>v*tapes[k][i].open/tapes[k][i-1].open),factor=1-w[0]-w[1]+grown[0]+grown[1];E*=factor;w=grown.map(v=>v/factor)}
 const last=i===tapes[0].length-1,s=last?null:signal(i-1-delay),target=last?[0,0]:arm==="passive"?(i===365?[.5,.5]:null):s[arm];if(!last&&arm==="adaptive")regimeCounts[s.regime]++;
 if(target){let lo=0,hi=1;for(let z=0;z<64;z++){const m=(lo+hi)/2,lhs=m+fee*target.reduce((s,v,k)=>s+Math.abs(v*m-w[k]),0);if(lhs>1)hi=m;else lo=m}const f=(lo+hi)/2;turnover+=target.reduce((s,v,k)=>s+Math.abs(v*f-w[k]),0);E*=f;w=target.slice()}
 if(!last)exposure+=w[0]+w[1];peak=Math.max(peak,E);drawdown=Math.max(drawdown,1-E/peak);
 }
 out.push({arm,bps,delay,return:E-1,maxDrawdown:drawdown,turnover,meanGross:exposure/((finish-begin)/day),...(arm==="adaptive"?{regimeCounts}:{})});
 }
 return {start,end,out};
}
export {regime30};
