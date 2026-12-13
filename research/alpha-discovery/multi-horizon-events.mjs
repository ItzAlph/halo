// Phase 5: overlapping event-study outcomes, NOT tradeable portfolio returns.
function avg(xs){return xs.length?xs.reduce((s,x)=>s+x,0)/xs.length:0}

function horizonRows(b,h){
 const out=[];for(let t=48;t+h+1<b.length;t++){
 const cur=b[t],prior=b.slice(t-12,t),low=Math.min(...prior.map(x=>x.l)),high=Math.max(...prior.map(x=>x.h));
 const up=b[t-1].c>b[t-48].c,range=avg(prior.map(x=>(x.h-x.l)/x.c)),rv=cur.v/Math.max(1e-12,avg(prior.map(x=>x.v)));
 const sweep=cur.l<low&&cur.c>low&&cur.v>0,upper=cur.h>high&&cur.c<high&&cur.v>0;
 let flip=false;for(let i=t-5;i<t;i++)if(b[i].h<b[i-2].l&&cur.c>b[i-2].l)flip=true;
 out.push({t,entry:t+1,exit:t+h+1,day:new Date(cur.ts*1000).toISOString().slice(0,10),slot:Math.floor((cur.ts%86400)/14400),up,range,gross:b[t+h+1].o/b[t+1].o-1,flags:[sweep,sweep&&up,sweep&&flip,sweep&&rv>=1.5,cur.c>high&&up&&cur.v>0,upper]})
 }return out;
}

function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

function ci(days,tail,draws=12000){
 if(days.length<25)return null;const rand=rng(73901),result=[];
 for(let i=0;i<draws;i++){let num=0,den=0;for(let n=0;n<days.length;){const start=Math.floor(rand()*days.length);for(let k=0;k<3&&n<days.length;k++,n++){const d=days[(start+k)%days.length];num+=d.sum;den+=d.n}}if(den)result.push(num/den)}
 result.sort((a,b)=>a-b);return result.length?[result[Math.floor(tail*result.length)],result[Math.min(result.length-1,Math.floor((1-tail)*result.length))]]:null;
}

function net(g,bps){return (1+g)*(1-bps/10000)/(1+bps/10000)-1}

function assess(rows,arm,cut,bps,tail){
 const groups=new Map(),days=new Map(),pairs=new Map(),key=r=>[r.day,r.slot,+r.up,+(r.range>=cut)].join("|");
 for(const r of rows){if(!days.has(r.day)){days.set(r.day,{sum:0,n:0});pairs.set(r.day,{sum:0,n:0})}if(!r.flags[arm]){const k=key(r);if(!groups.has(k))groups.set(k,{sum:0,n:0});const q=groups.get(k);q.sum+=net(r.gross,bps);q.n++}}
 const values=[],diffs=[],gross=[];for(const r of rows){if(!r.flags[arm])continue;const v=net(r.gross,bps),d=days.get(r.day);d.sum+=v;d.n++;values.push(v);gross.push(r.gross);const ctrl=groups.get(key(r));if(ctrl?.n){const delta=v-ctrl.sum/ctrl.n,m=pairs.get(r.day);m.sum+=delta;m.n++;diffs.push(delta)}}
 const g=gross.length?avg(gross):null;
 return {opportunities:rows.length,events:values.length,eventDays:[...days.values()].filter(d=>d.n).length,matchedEvents:diffs.length,meanGross:g,meanNet:values.length?avg(values):null,meanMatchedExcess:diffs.length?avg(diffs):null,netCI:ci([...days.values()],tail),matchedCI:ci([...pairs.values()],tail),costLadder:g===null?null:Object.fromEntries([0,5,10,20].map(b=>[b,net(g,b)]))};
}

function horizonStudy(b){
 const names=["low-sweep-reclaim","low-sweep-uptrend","low-sweep-gap-flip-proxy","low-sweep-relative-volume","upper-breakout-uptrend","upper-sweep-long-control"],horizons=[6,24,48],a=Math.floor(b.length*.4),d=Math.floor(b.length*.7),tail=.05/(2*18*2),datasets={};
 for(const h of horizons){const rows=horizonRows(b,h);datasets[h]={train:rows.filter(r=>r.exit<a),dev:rows.filter(r=>r.t>=a+48&&r.exit<d),test:rows.filter(r=>r.t>=d+48)}}
 const train=datasets[6].train.map(r=>r.range).sort((x,y)=>x-y),cut=train[Math.floor(train.length/2)],development=[];
 for(const h of horizons)for(let arm=0;arm<names.length;arm++)development.push({name:names[arm],arm,horizonMinutes:h*5,...assess(datasets[h].dev,arm,cut,10,tail)});
 const gate=x=>x.events>=100&&x.eventDays>=25&&x.matchedEvents>=.8*x.events&&x.netCI?.[0]>0&&x.matchedCI?.[0]>0;
 const selected=development.filter(gate).sort((x,y)=>y.meanNet-x.meanNet)[0]??null;
 let holdout=null,stress=null;if(selected){const set=datasets[selected.horizonMinutes/5].test;holdout=assess(set,selected.arm,cut,10,.025);stress=assess(set,selected.arm,cut,20,.025)}
 return {status:"DIAGNOSTIC_EVENT_STUDY_ONLY",parameters:{horizonsMinutes:horizons.map(h=>h*5),decisionSpacingMinutes:5,costBpsSide:10,developmentTail:tail,volatilityCut:cut,minimumEvents:100,minimumEventDays:25,minimumMatchFraction:.8},dates:Object.fromEntries(Object.entries(datasets[6]).map(([k,r])=>[k,[r[0].day,r.at(-1).day]])),development,selected:selected?{name:selected.name,horizonMinutes:selected.horizonMinutes}:null,holdout,stress,evidence:holdout&&gate(holdout)&&stress.meanNet>0?"EXPLORATORY_EVENT_EVIDENCE":"NO_EDGE_ESTABLISHED"};
}

function testHorizon(intraday){
 let checks=0;const a=(x,s)=>{if(!x)throw Error(s);checks++};
 const b=Array.from({length:160},(_,i)=>({ts:300*i,o:100,h:101,l:99,c:100,v:1}));b[48]={...b[48],l:98,v:3};
 const r=horizonRows(b,6),r2=horizonRows(b,24);
 a(r[0].flags[0]&&r[0].flags[3],"sweep");
 a(r[0].entry===49&&r[0].exit===55&&r2[0].exit===73,"holding horizon");
 a(r[1].entry-r[0].entry===1,"five minute sampling");
 const changed=b.map((x,i)=>i>48?{...x,o:200,h:201,l:199,c:200}:x);a(JSON.stringify(horizonRows(changed,6)[0].flags)===JSON.stringify(r[0].flags),"causality");
 a(net(0,10)<0&&net(.01,20)<net(.01,10),"cost");a(assess(r,0,.01,10,.025).meanNet<0,"cost applied");
 a(assess(r,2,.01,10,.025).events===0,"no event");
 return checks;
}
export {horizonRows,assess,horizonStudy,testHorizon};
