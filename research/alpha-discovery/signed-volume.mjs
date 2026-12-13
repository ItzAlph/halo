// Phase 11 gap-aware signed-volume experiment.
function daily11(csv,audit){
 const a=audit.auditHourly(csv);if(a.duplicates.length||a.outOfOrder.length)throw Error("ambiguous tape");
 const bad=new Set([...a.missing,...a.invalid.map(x=>x.date)].map(x=>x.slice(0,10))),daily={};
 for(const line of csv.trim().split(/\r?\n/).slice(1)){
 const r=line.split(","),t=Number(r[0]);if(t<Date.parse(a.start)||t>=Date.parse(a.end)+86400000)continue;
 const date=new Date(t).toISOString().slice(0,10);if(bad.has(date))continue;
 const x=daily[date]??={v:0,b:0,n:0};x.v+=Number(r[5]);x.b+=Number(r[9]);x.n++;
 }
 if(Object.values(daily).some(x=>x.n!==24||x.v<=0||x.b<0||x.b>x.v))throw Error("invalid daily aggregation");
 return {daily,quarantined:[...bad].sort()};
}

function rows11(base,bars,daily){
 const rows=[];for(let t=40;t+6<bars.length;t+=5){
 const prior=bars.slice(t-35,t).map(x=>daily[x.date]),eligible=prior.every(Boolean);let z=null;
 if(eligible){const sum=(arr,k)=>arr.reduce((s,x)=>s+x[k],0),recent=prior.slice(-7),old=prior.slice(0,28),last=prior.at(-1);z=[2*last.b/last.v-1,2*sum(recent,"b")/sum(recent,"v")-1,(sum(recent,"v")/7)/(sum(old,"v")/28)];}
 rows.push({t,entry:t+1,exit:t+6,date:bars[t].date,entryDate:bars[t+1].date,exitDate:bars[t+6].date,x:base.features(bars,t),z,eligible,gross:bars[t+6].open/bars[t+1].open-1});
 }return rows;
}

function study11(base,v2,bars,daily){
 const rows=rows11(base,bars,daily),train=rows.filter(r=>r.exitDate<"2023-01-01"),dev=rows.filter(r=>r.date>="2023-01-06"&&r.exitDate<"2025-01-01"),test=rows.filter(r=>r.date>="2025-01-06"&&r.exitDate<="2026-04-30");
 const eligible=x=>x.filter(r=>r.eligible),tr=eligible(train),dv=eligible(dev),te=eligible(test);
 if(Math.min(tr.length,dv.length,te.length)<50)throw Error("insufficient eligible observations");
 const q=tr.map(r=>r.z[1]).sort((a,b)=>a-b),low=q[Math.floor((q.length-1)*.2)],high=q[Math.floor((q.length-1)*.8)],aug=r=>[...r.x,...r.z],p=base.ridge(tr,2),m=base.ridge(tr.map(r=>({...r,x:aug(r)})),2),net=x=>base.netReturn(x,10)>.001;
 const arms=[["cash",()=>false],["buy-hold",()=>true],["masked-momentum",r=>r.eligible&&r.x[2]>0],["masked-price-ridge",r=>r.eligible&&net(p(r.x))],["low-imbalance",r=>r.eligible&&r.z[1]<=low],["high-imbalance",r=>r.eligible&&r.z[1]>=high],["high-imbalance-trend",r=>r.eligible&&r.z[1]>=high&&r.x[2]>0],["imbalance-ridge",r=>r.eligible&&net(m(aug(r)))]];
 const compact=({period,equity,...r})=>r,mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
 function assess(set,fn,cost,tail){const l=v2.ledger(bars,set,set.map(fn),cost),b=v2.ledger(bars,set,set.map(()=>true),cost),log=l.period.map(Math.log1p),ex=log.map((x,i)=>x-Math.log1p(b.period[i]));return {...compact(l),meanLogReturn:mean(log),meanLogExcess:mean(ex),absoluteCI:v2.interval(log,tail,5,6000),excessCI:v2.interval(ex,tail,5,6000),benchmark:compact(b)}}
 const development=arms.map(([name,fn])=>({name,...assess(dev,fn,10,.05/16)})),qualified=development.slice(4).filter(x=>x.entries>=10&&x.absoluteCI?.[0]>0&&x.excessCI?.[0]>0).sort((a,b)=>b.meanLogExcess-a.meanLogExcess),selected=qualified[0]?.name??"cash",fn=arms.find(x=>x[0]===selected)[1];
 return {status:"RESEARCH_ONLY",counts:{train:train.length,dev:dev.length,test:test.length,eligibleTrain:tr.length,eligibleDev:dv.length,eligibleTest:te.length},thresholds:{low,high},developmentMSE:{price:mean(dv.map(r=>(p(r.x)-r.gross)**2)),augmented:mean(dv.map(r=>(m(aug(r))-r.gross)**2))},development,selected,holdout:assess(test,fn,10,.025),stress:selected==="cash"?null:assess(test,fn,20,.025)};
}

function tests11(base,audit){
 let n=0;const a=(x,m)=>{if(!x)throw Error(m);n++};
 const b=base.synthetic(),d=Object.fromEntries(b.map((r,i)=>[r.date,{v:100+i,b:(100+i)*.6,n:24}])),rs=rows11(base,b,d);
 a(rs.every(r=>r.eligible),"complete coverage");a(Math.abs(rs[0].z[0]-.2)<1e-10&&Math.abs(rs[0].z[1]-.2)<1e-10,"ratio");
 const ch={...d};delete ch[b[39].date];const r=rows11(base,b,ch);a(!r[0].eligible&&r[0].z===null,"missing abstention");a(r.length===rs.length,"retain investment periods");a(r.every((x,i)=>!i||r[i-1].exit===x.entry),"adjacent");
 const future={...d,[b[40].date]:{v:100,b:0,n:24}};a(JSON.stringify(rows11(base,b,future)[0])===JSON.stringify(rs[0]),"lag");
 a(r.find(x=>x.t===75).eligible,"gap expires");
 return n;
}
export {daily11,rows11,study11,tests11};
