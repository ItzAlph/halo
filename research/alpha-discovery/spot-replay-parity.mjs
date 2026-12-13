// Independent weight-based accounting parity for Phase 18; same source data and rules.
function replayParity18(data,start,end,arm,bps,delay){
 const day=86400000,t0=Date.parse(start),t1=Date.parse(end),assets=["BTC","ETH"],fee=bps/10000;
 const maps=assets.map(n=>new Map(data[n].map(r=>[r.t,r])));
 const tapes=assets.map((_,k)=>Array.from({length:(t1-t0)/day+366},(_,i)=>maps[k].get(t0+(i-365)*day)));
 if(tapes.some(t=>t.some(r=>!r)))throw Error("missing tape");
 const channel=tapes.map(t=>{let on=false;return t.map((r,i)=>{if(i>=20){const upper=Math.max(...t.slice(i-20,i).map(x=>x.high)),lower=Math.min(...t.slice(i-10,i).map(x=>x.low));if(r.close>upper)on=true;if(r.close<lower)on=false}return on})});
 const weights=i=>{const j=i-1-delay;if(arm==="channel")return channel.map(c=>c[j]?.5:0);if(arm==="sma")return tapes.map(t=>t[j].close>t.slice(j-49,j+1).reduce((s,r)=>s+r.close/50,0)?.5:0);if(arm==="momentum"){const r=tapes.map(t=>t[j].close/t[j-14].close-1);return Math.max(...r)<=0?[0,0]:r[0]>=r[1]?[1,0]:[0,1]}return [0,0]};
 let E=1,w=[0,0],peak=1,drawdown=0;
 for(let i=365;i<tapes[0].length;i++){
  if(i>365){const grown=w.map((v,k)=>v*tapes[k][i].open/tapes[k][i-1].open),factor=1-w[0]-w[1]+grown[0]+grown[1];E*=factor;w=grown.map(v=>v/factor)}
  const target=i===tapes[0].length-1?[0,0]:arm==="passive"?(i===365?[.5,.5]:null):weights(i);
  if(target){let lo=0,hi=1;for(let z=0;z<64;z++){const m=(lo+hi)/2;const lhs=m+fee*target.reduce((s,v,k)=>s+Math.abs(v*m-w[k]),0);if(lhs>1)hi=m;else lo=m;}E*=(lo+hi)/2;w=target.slice()}
  peak=Math.max(peak,E);drawdown=Math.max(drawdown,1-E/peak);
 }
 return {return:E-1,maxDrawdown:drawdown};
}
export {replayParity18};
