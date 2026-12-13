// Phase 29: fixed annual-reset selection diagnostic and fail-closed evidence gate.
function selection29(report){
 const arms=["sma","momentum"],years=report.periods;
 if(!Array.isArray(years)||years.length!==8||!years.every((p,i)=>p.start===`${2019+i}-01-01`&&p.end===(i===7?"2026-11-28":`${2020+i}-01-01`)))throw Error("unexpected annual periods");
 const row=(p,arm,bps,delay)=>{const rr=p.results.filter(r=>r.arm===arm&&r.bps===bps&&r.delay===delay);if(rr.length!==1||!Number.isFinite(rr[0].return)||rr[0].return<=-1||!Number.isFinite(rr[0].maxDrawdown)||rr[0].maxDrawdown<0||rr[0].maxDrawdown>1)throw Error("missing or invalid scenario");return rr[0]};
 const gate=arms.map(arm=>{const p=years.at(-1),base=row(p,arm,10,0),stress=row(p,arm,25,1),intervals=report.bootstrap.filter(r=>r.arm===arm);
 const required=["cash:7","cash:30","passive:7","passive:30"];
 if(intervals.length!==4||!required.every(k=>intervals.filter(x=>`${x.benchmark}:${x.block}`===k).length===1)||intervals.some(x=>!Number.isFinite(x.lower)||!Number.isFinite(x.upper)||x.lower>x.upper))throw Error("missing or invalid intervals");
 const checks={basePositive:base.return>0,stressPositive:stress.return>0,adjustedLowerBoundsPositive:intervals.every(x=>x.lower>0),independentProspectiveEvidence:false,dataRightsCleared:false,executionVerified:false};
 return {arm,baseReturn:base.return,stressReturn:stress.return,baseDrawdown:base.maxDrawdown,checks,failed:Object.keys(checks).filter(k=>!checks[k]),status:"RESEARCH_ONLY",eligibleForRelease:false,liveExecutionAllowed:false};
 });
 const decisions=[];
 for(let i=2;i<years.length;i++){
 const prior=years.slice(i-2,i),p=years[i];
 const ranked=arms.map(arm=>({arm,score:Math.min(...prior.map(y=>row(y,arm,25,1).return))})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||arms.indexOf(a.arm)-arms.indexOf(b.arm));
 const chosen=ranked[0]?.arm??"cash";
 const outcomes={};for(const arm of ["selector","sma","momentum","passive","cash"]){const selected=arm==="selector"?chosen:arm;outcomes[arm]={base:row(p,selected,10,0).return,stress:row(p,selected,25,1).return}}
 decisions.push({year:p.start.slice(0,4),prior:prior.map(y=>y.start.slice(0,4)),ranked,chosen,outcomes});
 }
 const compound=Object.fromEntries(["selector","sma","momentum","passive","cash"].map(arm=>[arm,Object.fromEntries(["base","stress"].map(mode=>[mode,decisions.reduce((n,d)=>n*(1+d.outcomes[arm][mode]),1)-1]))]));
 return {status:"RETROSPECTIVE_SELECTION_DIAGNOSTIC_ONLY",gate,decisions,compound,liveExecutionAllowed:false,prospectiveStarted:false};
}

function tests29(report){
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},reject=(fn,m)=>{let ok=false;try{fn()}catch{ok=true}a(ok,m)},copy=x=>JSON.parse(JSON.stringify(x));
 const r=selection29(report);a(r.gate.every(g=>!g.eligibleForRelease&&!g.liveExecutionAllowed),"release blocked");a(r.gate.every(g=>g.checks.basePositive&&g.checks.stressPositive&&!g.checks.adjustedLowerBoundsPositive),"actual evidence");a(r.decisions.length===6,"six evaluation years");
 const altered=copy(report);for(const x of altered.periods.at(-1).results)if(x.arm==="sma"||x.arm==="momentum")x.return=.99;const v=selection29(altered);a(r.decisions.at(-1).chosen===v.decisions.at(-1).chosen,"no current outcome selection");
 const missing=copy(report);missing.bootstrap.pop();reject(()=>selection29(missing),"missing interval");const dup=copy(report);dup.periods[0].results.push(dup.periods[0].results.find(r=>r.arm==="sma"&&r.bps===25&&r.delay===1));reject(()=>selection29(dup),"duplicate scenario");
 const bad=copy(report);for(const p of bad.periods.slice(0,2))for(const rr of p.results)if(["sma","momentum"].includes(rr.arm)&&rr.bps===25&&rr.delay===1)rr.return=-.1;a(selection29(bad).decisions[0].chosen==="cash","abstain");
 const fake=copy(report);for(const b of fake.bootstrap){b.lower=.01;b.upper=.1}fake.dataRightsCleared=true;fake.liveExecutionAllowed=true;a(selection29(fake).gate.every(g=>!g.eligibleForRelease),"cannot override release");
 a(r.decisions.every(d=>d.prior.every(y=>Number(y)<Number(d.year))),"chronology");a(r.compound.cash.base===0&&r.compound.cash.stress===0,"cash");return {checks};
}
export {selection29,tests29};
