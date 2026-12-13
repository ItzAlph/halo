// Phase 3 conditional intraday event study; no live execution.
function parseMinute(csv){
 const lines=csv.trim().split(/\r?\n/);if(lines.shift()!=="timestamp,open,high,low,close,volume")throw Error("Unexpected header");
 return lines.map((line,i)=>{const [ts,o,h,l,c,v]=line.split(",").map(Number);if(![ts,o,h,l,c,v].every(Number.isFinite)||ts%60||o<=0||l<=0||c<=0||h<Math.max(o,c,l)||l>Math.min(o,c)||v<0)throw Error("Invalid minute "+i);return {ts,o,h,l,c,v}});
}

function aggregate(m){
 for(let i=1;i<m.length;i++)if(m[i].ts-m[i-1].ts!==60)throw Error("Missing or duplicate minute at "+i);
 let start=m.findIndex(x=>x.ts%300===0);if(start<0)throw Error("No aligned bar");
 const out=[];for(let i=start;i+4<m.length;i+=5){const a=m.slice(i,i+5);out.push({ts:a[0].ts,o:a[0].o,h:Math.max(...a.map(x=>x.h)),l:Math.min(...a.map(x=>x.l)),c:a[4].c,v:a.reduce((s,x)=>s+x.v,0)})}return out;
}

function avg(x){return x.length?x.reduce((s,v)=>s+v,0)/x.length:0}

function eventRows(b){
 const out=[];for(let t=48;t+7<b.length;t+=6){const cur=b[t],prev=b.slice(t-12,t),lo=Math.min(...prev.map(x=>x.l)),hi=Math.max(...prev.map(x=>x.h)),trend=b[t-1].c/b[t-48].c-1,range=avg(prev.map(x=>(x.h-x.l)/x.c)),relvol=cur.v/Math.max(1e-12,avg(prev.map(x=>x.v))),sweep=cur.l<lo&&cur.c>lo&&cur.v>0, upper=cur.h>hi&&cur.c<hi&&cur.v>0;
 let flip=false;for(let i=t-5;i<t;i++)if(b[i].h<b[i-2].l&&cur.c>b[i-2].l)flip=true;
 const day=new Date(cur.ts*1000).toISOString().slice(0,10),slot=Math.floor((cur.ts%86400)/14400);
 out.push({t,day,slot,trend:trend>0?1:0,range,entry:t+1,exit:t+7,gross:b[t+7].o/b[t+1].o-1,flags:[sweep,sweep&&trend>0,sweep&&flip,sweep&&relvol>=1.5,cur.c>hi&&trend>0&&cur.v>0,upper]});
 }return out;
}

function seeded(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

function bootstrap(days,tail=.025,draws=5000){
 if(days.length<20)return null;const rng=seeded(9182),v=[];
 for(let i=0;i<draws;i++){let num=0,den=0;for(let k=0;k<days.length;){const s=Math.floor(rng()*days.length);for(let j=0;j<3&&k<days.length;j++,k++){const d=days[(s+j)%days.length];num+=d.sum;den+=d.n}}if(den)v.push(num/den)}
 v.sort((a,b)=>a-b);return v.length?[v[Math.floor(v.length*tail)],v[Math.min(v.length-1,Math.floor(v.length*(1-tail)))]]:null;
}

function assess(rows,arm,bps,tail,volCut){
 const net=r=>(1+r.gross)*(1-bps/10000)/(1+bps/10000)-1,groups=new Map(),key=r=>r.day+"|"+r.slot+"|"+r.trend+"|"+(r.range>=volCut?1:0);
 for(const r of rows){if(!r.flags[arm]){const k=key(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(net(r))}}
 const byDay=new Map(),matched=new Map(),values=[],diffs=[];let eq=1,peak=1,dd=0;
 for(const r of rows){if(!byDay.has(r.day)){byDay.set(r.day,{sum:0,n:0});matched.set(r.day,{sum:0,n:0})}if(!r.flags[arm])continue;
 const y=net(r),d=byDay.get(r.day);d.sum+=y;d.n++;values.push(y);eq*=1+y;peak=Math.max(peak,eq);dd=Math.max(dd,1-eq/peak);
 const controls=groups.get(key(r));if(controls?.length){const diff=y-avg(controls),m=matched.get(r.day);m.sum+=diff;m.n++;diffs.push(diff)}
 }
 const ci=bootstrap([...byDay.values()],tail),relativeCI=bootstrap([...matched.values()],tail);
 return {opportunities:rows.length,events:values.length,matchedEvents:diffs.length,days:byDay.size,meanNet:values.length?avg(values):null,meanMatchedExcess:diffs.length?avg(diffs):null,positiveRate:values.length?values.filter(x=>x>0).length/values.length:null,netCI:ci,matchedCI:relativeCI,isolatedTradeCompounded: eq-1,eventExitDrawdown:dd};
}

function study(m){
 const b=aggregate(m),rows=eventRows(b),a=Math.floor(b.length*.6),d=Math.floor(b.length*.8);
 const train=rows.filter(r=>r.exit<a),dev=rows.filter(r=>r.t>=a+48&&r.exit<d),test=rows.filter(r=>r.t>=d+48);
 const names=["low-sweep-reclaim","low-sweep-uptrend","low-sweep-gap-flip-proxy","low-sweep-relative-volume","upper-breakout-uptrend","upper-sweep-reclaim-long-control"];
 const vol=train.map(r=>r.range).sort((x,y)=>x-y),cut=vol[Math.floor(vol.length/2)],tail=.05/(2*names.length*2);
 const development=names.map((name,i)=>({name,...assess(dev,i,10,tail,cut)}));
 const qualifying=development.filter(x=>x.events>=30&&x.matchedEvents>=25&&x.netCI?.[0]>0&&x.matchedCI?.[0]>0).sort((x,y)=>y.meanNet-x.meanNet);
 const selected=qualifying[0]?.name??null;
 const holdout=selected?{name:selected,...assess(test,names.indexOf(selected),10,.025,cut)}:null;
 const stress=selected?assess(test,names.indexOf(selected),20,.025,cut):null;
 return {status:"EXPLORATORY_ONLY",bars5m:b.length,minuteRows:m.length,from:new Date(m[0].ts*1000).toISOString(),to:new Date(m.at(-1).ts*1000).toISOString(),counts:{train:train.length,dev:dev.length,test:test.length},dates:{train:[train[0].day,train.at(-1).day],dev:[dev[0].day,dev.at(-1).day],test:[test[0].day,test.at(-1).day]},parameters:{horizonMinutes:30,lookbackMinutes:60,embargoBars:48,costBpsPerSide:10,developmentTail:tail,volatilityCut:cut},development,selected,holdout,stress,evidence:holdout&&holdout.events>=30&&holdout.matchedEvents>=25&&holdout.netCI?.[0]>0&&holdout.matchedCI?.[0]>0&&stress.meanNet>0?"EXPLORATORY_PASS":"NO_EDGE_ESTABLISHED"};
}

function test(){
 let n=0;const a=(v,s)=>{if(!v)throw Error(s);n++};
 const m=Array.from({length:500},(_,i)=>({ts:i*60,o:100,h:101,l:99,c:100,v:1}));const b=aggregate(m);
 a(b.length===100&&b[0].v===5&&b[1].ts===300,"aggregation");
 let rejected=false;try{aggregate(m.filter((_,i)=>i!==6))}catch{rejected=true}a(rejected,"missing minute");
 b[48]={...b[48],l:98,c:100,v:9};const r=eventRows(b);
 a(r[0].flags[0]===true&&r[0].flags[3]===true,"sweep and volume");
 a(r[0].entry===49&&r[0].exit===55&&r[1].entry===55,"causal nonoverlap");
 const changed=b.map((v,i)=>i>48?{...v,o:110,c:110,h:111,l:109}:v);a(JSON.stringify(eventRows(changed)[0].flags)===JSON.stringify(r[0].flags),"future invariance");
 a(assess(r,0,10,.025,.01).meanNet<0,"cost with flat price");
 a(assess(r,2,10,.025,.01).events===0,"no signal");return n;
}
export {parseMinute,aggregate,eventRows,assess,study,test};
