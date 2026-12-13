// Phase 9 research-only: use settled funding as a lagged spot feature.
function parseFunding(csv){
 const rows=csv.trim().split(/\r?\n/);if(rows.shift()!=="funding_time,funding_interval_hours,funding_rate,datetime")throw Error("schema");
 const out=new Map();let prev=-Infinity;
 for(const line of rows){const [ts,interval,rate]=line.split(","),t=Number(ts),r=Number(rate);
 if(!Number.isSafeInteger(t)||t<=prev||interval!=="8"||!Number.isFinite(r)||Math.abs(r)>.1)throw Error("invalid funding event");
 prev=t;const slot=Math.round(t/28800000)*28800000;if(Math.abs(t-slot)>60000)throw Error("off schedule");
 const date=new Date(slot).toISOString().slice(0,10);if(date<"2020-01-01"||date>"2026-04-30")continue;
 if(!out.has(date))out.set(date,new Map());const slots=out.get(date);if(slots.has(slot))throw Error("duplicate slot");slots.set(slot,r);
 }
 const daily={};for(let t=Date.parse("2020-01-01");t<=Date.parse("2026-04-30");t+=86400000){const date=new Date(t).toISOString().slice(0,10),m=out.get(date);if(!m||m.size!==3||[0,1,2].some(i=>!m.has(t+i*28800000)))throw Error("incomplete funding day "+date);daily[date]=[...m.values()].reduce((s,x)=>s+x,0)}
 return daily;
}

function rows9(base,bars,funding){
 const rows=[];for(let t=30;t+6<bars.length;t+=5){const past=bars.slice(t-7,t).map(b=>funding[b.date]);if(past.length!==7||past.some(x=>!Number.isFinite(x)))throw Error("funding alignment");const f=past.reduce((s,x)=>s+x,0)/7;
 rows.push({t,entry:t+1,exit:t+6,date:bars[t].date,entryDate:bars[t+1].date,exitDate:bars[t+6].date,x:base.features(bars,t),f,prevFunding:past.at(-1),gross:bars[t+6].open/bars[t+1].open-1});}return rows;
}

function study9(base,engine,bars,funding){
 const rows=rows9(base,bars,funding),train=rows.filter(r=>r.exitDate<"2023-01-01"),dev=rows.filter(r=>r.date>="2023-01-06"&&r.exitDate<"2025-01-01"),test=rows.filter(r=>r.date>="2025-01-06"&&r.exitDate<="2026-04-30");
 if(Math.min(train.length,dev.length,test.length)<50)throw Error("too few events");
 const q=train.map(r=>r.f).sort((a,b)=>a-b),low=q[Math.floor((q.length-1)*.2)],high=q[Math.floor((q.length-1)*.8)],aug=r=>[...r.x,r.f,r.prevFunding],p=base.ridge(train,2),a=base.ridge(train.map(r=>({...r,x:aug(r)})),2);
 const arms=[["cash",()=>false],["buy-hold",()=>true],["momentum",r=>r.x[2]>0],["price-ridge",r=>base.netReturn(p(r.x),10)>.001],["low-funding",r=>r.f<=low],["high-funding",r=>r.f>=high],["low-funding-trend",r=>r.f<=low&&r.x[2]>0],["funding-ridge",r=>base.netReturn(a(aug(r)),10)>.001]];
 const compact=({period,equity,...r})=>r,mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
 function assess(set,fn,bps,tail){const l=engine.ledger(bars,set,set.map(fn),bps),b=engine.ledger(bars,set,set.map(()=>true),bps),log=l.period.map(x=>Math.log1p(x)),ex=log.map((x,i)=>x-Math.log1p(b.period[i]));return {...compact(l),meanLogReturn:mean(log),meanLogExcess:mean(ex),absoluteCI:engine.interval(log,tail,5,6000),excessCI:engine.interval(ex,tail,5,6000),benchmark:compact(b)}}
 const development=arms.map(([name,fn])=>({name,...assess(dev,fn,10,.05/16)})),qf=development.slice(4).filter(r=>r.entries>=10&&r.absoluteCI?.[0]>0&&r.excessCI?.[0]>0).sort((x,y)=>y.meanLogExcess-x.meanLogExcess),selected=qf[0]?.name??"cash",fn=arms.find(x=>x[0]===selected)[1];
 return {status:"RESEARCH_ONLY",counts:{train:train.length,dev:dev.length,test:test.length},dates:{train:[train[0].date,train.at(-1).exitDate],dev:[dev[0].date,dev.at(-1).exitDate],test:[test[0].date,test.at(-1).exitDate]},thresholds:{low,high},developmentMSE:{price:mean(dev.map(r=>(p(r.x)-r.gross)**2)),funding:mean(dev.map(r=>(a(aug(r))-r.gross)**2))},development,selected,holdout:assess(test,fn,10,.025),stress:selected==="cash"?null:assess(test,fn,20,.025)};
}

function tests9(base,bars,funding){
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++};const rows=rows9(base,bars,funding);
 check(rows.every((r,i)=>i===0||rows[i-1].exit===r.entry),"nonoverlap");check(rows.every(r=>r.entry===r.t+1&&r.exit===r.t+6),"execution");
 const first=rows[0],changed={...funding};for(const k of Object.keys(changed))if(k>=first.date)changed[k]=99;
 const other=rows9(base,bars,changed)[0];check(first.f===other.f&&first.prevFunding===other.prevFunding,"funding future invariance");
 check(Math.abs(first.f-bars.slice(first.t-7,first.t).map(b=>funding[b.date]).reduce((s,x)=>s+x,0)/7)<1e-14,"lagged sum");
 let fail=false;try{const copy={...funding};delete copy[bars[29].date];rows9(base,bars,copy)}catch{fail=true}check(fail,"missing feature rejected");
 let reject=false;try{parseFunding("funding_time,funding_interval_hours,funding_rate,datetime\n1577836800000,8,0.001,2020-01-01")}catch{reject=true}check(reject,"incomplete tape rejected");return n;
}
export {parseFunding,rows9,study9,tests9};
