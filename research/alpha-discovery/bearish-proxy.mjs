// Phase 20: spot price / derivative funding proxy only.
function proxy20(data, start,end) {
 const day=86400000,begin=Date.parse(start),finish=Date.parse(end),symbols=["BTC","ETH"],maps=symbols.map(s=>new Map(data[s].bars.map(r=>[r.t,r]))),fund=symbols.map(s=>data[s].fund);
 const rows=[];for(let t=begin-201*day;t<=finish;t+=day){const b=maps.map(m=>m.get(t));if(b.some(r=>!r))throw Error("missing bar "+t);if(t>=begin&&t<finish&&fund.some(m=>!m.has(t)))throw Error("missing funding "+t);rows.push({t,b})}
 const signals=rows.map((r,i)=>{if(i<199)return null;const a=r.b.map((b,k)=>Math.sign(b.close-rows.slice(i-49,i+1).reduce((s,v)=>s+v.b[k].close,0)/50)),b=r.b.map((v,k)=>Math.sign(v.close-rows.slice(i-199,i+1).reduce((s,v)=>s+v.b[k].close,0)/200)),ret=r.b.map((v,k)=>v.close/rows[i-14].b[k].close-1),winner=ret[0]>=ret[1]?0:1;return {symmetric:a.map(x=>.25*x),short:a.map(x=>x<0?-.25:0),agreement:a.map((x,k)=>x===b[k]?.25*x:0),relative:symbols.map((_,k)=>k===winner?.25:-.25),long:a.map(x=>x>0?.25:0),cash:[0,0]}})
 const out=[];
 for(const arm of ["cash","symmetric","short","agreement","relative","long"])for(const bps of [10,25])for(const delay of [0,1])for(const mode of ["signed","adverse"]){
  let E=1,peak=1,dd=0,qty=[0,0],fees=0,funding=0,turnover=0,active=0,tradeDays=0,invalid=null;const monthly=[];
  for(let i=201;i<rows.length;i++){
   const r=rows[i],p=r.b.map(b=>b.open),last=i===rows.length-1;
   if(i>201){const prev=rows[i-1];E+=qty.reduce((s,q,k)=>s+q*(p[k]-prev.b[k].open),0);const cash=qty.reduce((s,q,k)=>{const rate=fund[k].get(prev.t);return s+(mode==="signed"?-q*prev.b[k].open*rate:-Math.abs(q*prev.b[k].open*rate))},0);E+=cash;funding+=cash;}
   if(E<=0){invalid="nonpositive open equity";break}
   const w=last?[0,0]:signals[i-1-delay][arm],notional=qty.map((q,k)=>q*p[k]),fee=bps/10000;
   let lo=0,hi=E;for(let j=0;j<60;j++){const m=(lo+hi)/2;const cost=fee*w.reduce((s,x,k)=>s+Math.abs(x*m-notional[k]),0);if(m+cost>E)hi=m;else lo=m}
   const post=(lo+hi)/2,trade=w.reduce((s,x,k)=>s+Math.abs(x*post-notional[k]),0);turnover+=trade/E;fees+=trade*fee;if(trade>1e-10)tradeDays++;
   E=post;qty=w.map((x,k)=>x*E/p[k]);
   if(!last){if(qty.some(q=>q!==0))active++;const worst=E+qty.reduce((s,q,k)=>s+q*((q>=0?r.b[k].low:r.b[k].high)-p[k]),0)-qty.reduce((s,q,k)=>s+Math.abs(q*p[k]*fund[k].get(r.t)),0);if(worst<=.1*E){invalid="intraday proxy equity breach "+new Date(r.t).toISOString();break}}
   peak=Math.max(peak,E);dd=Math.max(dd,1-E/peak);
   if(i===201||last||new Date(r.t).getUTCDate()===1)monthly.push({date:new Date(r.t).toISOString().slice(0,10),equity:E});
  }
  out.push({arm,bps,delay,mode,status:invalid?"INVALID":"PROXY_ONLY",invalid,return:invalid?null:E-1,maxDrawdown:invalid?null:dd,fees,funding,turnover,tradeDays,exposure:active/((finish-begin)/day),monthly});
 }
 return {start,end,out};
}
export {proxy20};
