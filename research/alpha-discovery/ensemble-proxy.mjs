// Phase 21: signed target ensemble, cross-venue proxy only.
function ensemble21(data,start,end){
 const day=86400000,begin=Date.parse(start),finish=Date.parse(end),names=["BTC","ETH"],maps=names.map(s=>new Map(data[s].bars.map(r=>[r.t,r]))),fund=names.map(s=>data[s].fund),rows=[];
 for(let t=begin-201*day;t<=finish;t+=day){const b=maps.map(m=>m.get(t));if(b.some(r=>!r)||t>=begin&&t<finish&&fund.some(m=>!m.has(t)))throw Error("incomplete tape "+t);rows.push({t,b})}
 const signal=rows.map((r,i)=>{if(i<199)return null;
 const sma=(k,n)=>rows.slice(i-n+1,i+1).reduce((s,x)=>s+x.b[k].close/n,0);
 const a=r.b.map((b,k)=>Math.sign(b.close-sma(k,50))),b=r.b.map((v,k)=>Math.sign(v.close-sma(k,200))),ret=r.b.map((v,k)=>v.close/rows[i-14].b[k].close-1),win=ret[0]>=ret[1]?0:1;
 const long=a.map(x=>x>0?.25:0),momentum=names.map((_,k)=>k===win&&ret[win]>0?.5:0),symmetric=a.map(x=>x*.25),agreement=a.map((x,k)=>x===b[k]?.25*x:0),short=a.map(x=>x<0?-.25:0),relative=names.map((_,k)=>k===win?.25:-.25);
 const ensemble=names.map((_,k)=>(long[k]+momentum[k]+symmetric[k]+agreement[k])/4);
 const daily=rows.slice(i-30+1,i+1).map((x,j)=>{const prev=rows[i-30+j];return x.b.reduce((s,v,k)=>s+.5*(v.close/prev.b[k].close-1),0)}),mean=daily.reduce((s,v)=>s+v,0)/30,vol=Math.sqrt(daily.reduce((s,v)=>s+(v-mean)**2,0)/29*365),scale=vol>0?Math.min(1,.25/vol):1;
 return {cash:[0,0],long,momentum,symmetric,agreement,short,relative,ensemble,risk:ensemble.map(x=>x*scale),scale};
 });
 const out=[];
 for(const arm of ["cash","long","momentum","symmetric","agreement","short","relative","ensemble","risk"])for(const bps of [10,25])for(const delay of [0,1])for(const mode of ["signed","adverse"]){
 let nav=1,w=[0,0],peak=1,dd=0,turnover=0,fees=0,funding=0,exposure=0,grossSum=0,invalid=null,prevNav=1,logs=[],monthly=[];
 const fee=bps/10000;
 for(let i=201;i<rows.length;i++){
 const r=rows[i],last=i===rows.length-1;
 if(i>201){const prev=rows[i-1],ratios=r.b.map((v,k)=>v.open/prev.b[k].open),rates=names.map((s,k)=>fund[k].get(prev.t)),fc=w.reduce((s,x,k)=>s+(mode==="signed"?-x*rates[k]:-Math.abs(x*rates[k])),0),factor=1+fc+w.reduce((s,x,k)=>s+x*(ratios[k]-1),0);funding+=nav*fc;if(factor<=0){invalid="nonpositive open equity";break}nav*=factor;w=w.map((x,k)=>x*ratios[k]/factor)}
 const target=last?[0,0]:signal[i-1-delay][arm];if(target.reduce((s,v)=>s+Math.abs(v),0)>.50000001)throw Error("gross cap");
 // Independent normalized weight accounting, fixed-point iteration for fees.
 let z=1;for(let j=0;j<80;j++)z=1-fee*target.reduce((s,v,k)=>s+Math.abs(v*z-w[k]),0);
 const traded=target.reduce((s,v,k)=>s+Math.abs(v*z-w[k]),0);if(Math.abs(z+fee*traded-1)>1e-12||z<=0)throw Error("fee solver");turnover+=traded;fees+=nav*fee*traded;nav*=z;w=target.slice();
 if(!last){const gross=w.reduce((s,x)=>s+Math.abs(x),0);grossSum+=gross;if(gross>0)exposure++;
 const worst=1+w.reduce((s,x,k)=>s+x*((x>=0?r.b[k].low:r.b[k].high)/r.b[k].open-1)-Math.abs(x*fund[k].get(r.t)),0);
 if(worst<=.1){invalid="intraday proxy equity breach "+new Date(r.t).toISOString();break}}
 peak=Math.max(peak,nav);dd=Math.max(dd,1-nav/peak);logs.push(Math.log(nav/prevNav));prevNav=nav;
 if(i===201||last||new Date(r.t).getUTCDate()===1)monthly.push({date:new Date(r.t).toISOString().slice(0,10),equity:nav});
 }
 const n=(finish-begin)/day,mean=logs.reduce((s,x)=>s+x,0)/logs.length,vol=Math.sqrt(logs.reduce((s,x)=>s+(x-mean)**2,0)/(logs.length-1)*365);
 out.push({arm,bps,delay,mode,status:invalid?"INVALID":"PROXY_ONLY",invalid,return:invalid?null:nav-1,maxDrawdown:invalid?null:dd,annualLogVol:invalid?null:vol,annualLogReturn:invalid?null:mean*365,turnover,fees,funding,exposure:exposure/n,meanGross:grossSum/n,monthly});
 }
 return {start,end,out};
}
export {ensemble21};
