// Phase 22: exposure-matched and causal regime diagnostics.
function compare22(data,start,end,scales){
 const day=86400000,begin=Date.parse(start),finish=Date.parse(end),names=["BTC","ETH"],maps=names.map(s=>new Map(data[s].bars.map(r=>[r.t,r]))),fund=names.map(s=>data[s].fund),rows=[];
 for(let t=begin-201*day;t<=finish;t+=day){const b=maps.map(m=>m.get(t));if(b.some(r=>!r)||t>=begin&&t<finish&&fund.some(m=>!m.has(t)))throw Error("incomplete tape "+t);rows.push({t,b})}
 const sig=rows.map((r,i)=>{if(i<199)return null;const sma=(k,n)=>rows.slice(i-n+1,i+1).reduce((s,x)=>s+x.b[k].close/n,0);
 const a=r.b.map((x,k)=>Math.sign(x.close-sma(k,50))),b=r.b.map((x,k)=>Math.sign(x.close-sma(k,200))),ret=r.b.map((x,k)=>x.close/rows[i-14].b[k].close-1),win=ret[0]>=ret[1]?0:1;
 const e=names.map((_,k)=>((a[k]>0?.25:0)+(k===win&&ret[win]>0?.5:0)+a[k]*.25+(a[k]===b[k]?.25*a[k]:0))/4);
 const daily=rows.slice(i-29,i+1).map((x,j)=>x.b.reduce((s,v,k)=>s+.5*(v.close/rows[i-30+j].b[k].close-1),0)),mean=daily.reduce((s,v)=>s+v,0)/30,vol=Math.sqrt(daily.reduce((s,v)=>s+(v-mean)**2,0)/29*365),scale=vol>0?Math.min(1,.25/vol):1;
 const regime=e.map((x,k)=>Math.sign(x)===b[k]?x:0);
 return {e,risk:e.map(x=>x*scale),regime,regimeRisk:regime.map(x=>x*scale)};
 });
 const out=[];
 for(const arm of ["ensemble","risk","half","laggedGross","matchedGross","regime","regimeRisk"])for(const bps of [10,25])for(const delay of [0,1])for(const mode of ["signed","adverse"]){
 let E=1,peak=1,dd=0,w=[0,0],turnover=0,grossSum=0,logs=[],prevE=1,invalid=null,fee=bps/10000;
 for(let i=201;i<rows.length;i++){
 const r=rows[i],last=i===rows.length-1;
 if(i>201){const prev=rows[i-1],ratio=r.b.map((v,k)=>v.open/prev.b[k].open),fc=w.reduce((s,x,k)=>s+(mode==="signed"?-x*fund[k].get(prev.t):-Math.abs(x*fund[k].get(prev.t))),0),factor=1+fc+w.reduce((s,x,k)=>s+x*(ratio[k]-1),0);if(factor<=0){invalid="nonpositive equity";break}E*=factor;w=w.map((x,k)=>x*ratio[k]/factor)}
 const s=sig[i-1-delay];const target=last?[0,0]:arm==="ensemble"?s.e:arm==="half"?s.e.map(x=>x*.5):arm==="laggedGross"?s.e.map(x=>x*scales[delay].lagged):arm==="matchedGross"?s.e.map(x=>x*scales[delay].matched):s[arm];
 if(target.reduce((s,x)=>s+Math.abs(x),0)>.50000001)throw Error("gross cap");
 let lo=0,hi=1;for(let j=0;j<55;j++){const z=(lo+hi)/2;if(z+fee*target.reduce((s,x,k)=>s+Math.abs(x*z-w[k]),0)>1)hi=z;else lo=z}
 const z=(lo+hi)/2;turnover+=target.reduce((s,x,k)=>s+Math.abs(x*z-w[k]),0);E*=z;w=target.slice();
 if(!last){grossSum+=w.reduce((s,x)=>s+Math.abs(x),0);const worst=1+w.reduce((s,x,k)=>s+x*((x>=0?r.b[k].low:r.b[k].high)/r.b[k].open-1)-Math.abs(x*fund[k].get(r.t)),0);if(worst<=.1){invalid="proxy equity breach";break}}
 peak=Math.max(peak,E);dd=Math.max(dd,1-E/peak);logs.push(Math.log(E/prevE));prevE=E;
 }
 const mean=logs.reduce((s,x)=>s+x,0)/logs.length,vol=Math.sqrt(logs.reduce((s,x)=>s+(x-mean)**2,0)/(logs.length-1)*365);
 out.push({arm,bps,delay,mode,invalid,return:invalid?null:E-1,maxDrawdown:invalid?null:dd,annualLogVol:invalid?null:vol,annualLogReturn:invalid?null:mean*365,meanGross:grossSum/((finish-begin)/day),turnover});
 }
 return {start,end,scales,out};
}
export {compare22};
