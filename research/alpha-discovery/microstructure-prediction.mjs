// Phase 38: synthetic, nonoverlapping microstructure causal calibration.
const N=1000,TRAIN=500,ARMS=["cash","alwaysLong","imbalance","regression"],FEES=[5,15],SCENARIOS=[["null",0],["weak",5],["strong",80]];
function rng38(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function fixture38(seed,edge){
 const rnd=rng38(seed),base=Date.UTC(2025,0,1),rows=[];
 for(let i=0;i<N;i++){
 const t=base+i*10000,x=2*rnd()-1,noise=40*rnd()-20,y=edge*x+noise,exitMid=100*(1+y/10000);
 const quote=(mid,time)=>({bid:mid*(1-.0004),ask:mid*(1+.0004),bidSize:10,askSize:10,eventTs:time,receivedTs:time});
 rows.push({sourceClass:"SYNTHETIC_FIXTURE",t,feature:{imbalance:x,eventTs:t,receivedTs:t},entry:quote(100,t+1000),exit:quote(exitMid,t+6000)});
 }
 return rows;
}
function validate38(rows){
 if(!Array.isArray(rows)||rows.length!==N)throw Error("fixed fixture length");
 let prev=null;
 for(const r of rows){
 if(r?.sourceClass!=="SYNTHETIC_FIXTURE"||!Number.isSafeInteger(r.t)||(prev!==null&&r.t-prev!==10000))throw Error("fixture chronology or classification");
 const f=r.feature;if(!f||!Number.isFinite(f.imbalance)||Math.abs(f.imbalance)>1||!Number.isSafeInteger(f.eventTs)||!Number.isSafeInteger(f.receivedTs)||f.eventTs>f.receivedTs||f.receivedTs>r.t||r.t-f.eventTs>1000)throw Error("feature leakage/staleness");
 for(const [q,at] of [[r.entry,r.t+1000],[r.exit,r.t+6000]]){
 if(!q||q.receivedTs!==at||!Number.isSafeInteger(q.eventTs)||q.eventTs>q.receivedTs||q.receivedTs-q.eventTs>1000||![q.bid,q.ask,q.bidSize,q.askSize].every(v=>Number.isFinite(v)&&v>0)||q.bid>=q.ask)throw Error("invalid quote");
 }
 const qty=100/((r.entry.bid+r.entry.ask)/2);if(r.entry.askSize<qty||r.exit.bidSize<qty)throw Error("insufficient displayed depth");
 prev=r.t;
 }
}
const mid=q=>(q.bid+q.ask)/2;
function label38(r){return 10000*(mid(r.exit)/mid(r.entry)-1)}
function fit38(rows){
 const train=rows.slice(0,TRAIN),mx=train.reduce((s,r)=>s+r.feature.imbalance,0)/TRAIN,my=train.reduce((s,r)=>s+label38(r),0)/TRAIN;
 let xx=0,xy=0;for(const r of train){const x=r.feature.imbalance-mx;xx+=x*x;xy+=x*(label38(r)-my)}
 if(!(xx>0))throw Error("constant training feature");const slope=xy/xx;return {intercept:my-slope*mx,slope,trainMean:my,trainCount:TRAIN};
}
function evaluate38(rows){
 validate38(rows);const model=fit38(rows),test=rows.slice(TRAIN),predict=r=>model.intercept+model.slope*r.feature.imbalance;
 const mse=test.reduce((s,r)=>s+(label38(r)-predict(r))**2,0)/test.length,baselineMse=test.reduce((s,r)=>s+(label38(r)-model.trainMean)**2,0)/test.length;
 const results=[];
 for(const feeBps of FEES)for(const arm of ARMS){
 let trades=0,sum=0,tradeWin=0;
 for(const r of test){
 const active=arm==="alwaysLong"||arm==="imbalance"&&r.feature.imbalance>0||arm==="regression"&&predict(r)>8+2*feeBps;
 if(!active)continue;
 const fee=feeBps/10000,net=10000*(r.exit.bid*(1-fee)/(r.entry.ask*(1+fee))-1);
 trades++;sum+=net;if(net>0)tradeWin++;
 }
 results.push({arm,feeBps,meanNetBps:sum/test.length,tradeFraction:trades/test.length,tradeWinRate:trades?tradeWin/trades:null});
 }
 return {model,mse,baselineMse,results,sourceClass:"SYNTHETIC_FIXTURE",liveExecutionAllowed:false,prospectiveEvidence:false};
}
function study38(){
 const scenarios=[];
 for(const [scenario,edge] of SCENARIOS){
 const runs=Array.from({length:128},(_,i)=>evaluate38(fixture38(38001+i,edge))),mean=f=>runs.reduce((s,r)=>s+f(r),0)/runs.length;
 const rows=[];for(const feeBps of FEES)for(const arm of ARMS){const rr=runs.map(r=>r.results.find(x=>x.arm===arm&&x.feeBps===feeBps));rows.push({arm,feeBps,meanNetBps:rr.reduce((s,x)=>s+x.meanNetBps,0)/rr.length,meanTradeFraction:rr.reduce((s,x)=>s+x.tradeFraction,0)/rr.length,positiveSeeds:rr.filter(x=>x.meanNetBps>0).length})}
 scenarios.push({scenario,edgeBps:edge,seeds:runs.length,meanSlope:mean(r=>r.model.slope),meanMse:mean(r=>r.mse),meanBaselineMse:mean(r=>r.baselineMse),mseImprovedSeeds:runs.filter(r=>r.mse<r.baselineMse).length,rows});
 }
 return {status:"SYNTHETIC_CALIBRATION_ONLY",seedsPerScenario:128,trainTrialsPerSeed:TRAIN,testTrialsPerSeed:N-TRAIN,totalTestOpportunities:3*128*(N-TRAIN),scenarios,liveExecutionAllowed:false,prospectiveEvidence:false};
}
function tests38(){
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},bad=f=>{let ok=false;try{f()}catch{ok=true}a(ok,"reject")};
 const rows=fixture38(38001,80),r=evaluate38(rows),clone=()=>JSON.parse(JSON.stringify(rows));
 a(r.results.length===8&&r.model.trainCount===500,"fixed evaluation");
 a(r.results.filter(x=>x.arm==="cash").every(x=>x.meanNetBps===0&&x.tradeFraction===0),"cash invariant");
 const changed=clone();for(const x of changed.slice(TRAIN)){x.exit.bid*=1.01;x.exit.ask*=1.01}
 a(JSON.stringify(evaluate38(changed).model)===JSON.stringify(r.model),"test targets cannot alter fit");
 let v=clone();v[10].feature.receivedTs=v[10].t+1;bad(()=>evaluate38(v));
 v=clone();v[10].t=v[9].t+5000;bad(()=>evaluate38(v));
 v=clone();v[10].entry.askSize=.01;bad(()=>evaluate38(v));
 v=clone();v[10].exit.eventTs=v[10].exit.receivedTs+1;bad(()=>evaluate38(v));
 v=clone();v[10].sourceClass="HISTORICAL_MARKET";bad(()=>evaluate38(v));
 a(JSON.stringify(evaluate38(rows))===JSON.stringify(r),"deterministic");
 a(r.results.find(x=>x.arm==="alwaysLong"&&x.feeBps===15).meanNetBps<r.results.find(x=>x.arm==="alwaysLong"&&x.feeBps===5).meanNetBps,"fee effect");
 const study=study38(),[n,w,s]=study.scenarios,reg=(z,fee)=>z.rows.find(x=>x.arm==="regression"&&x.feeBps===fee);
 a(n.rows.filter(x=>x.arm!=="cash").every(x=>x.meanNetBps<=0),"null no positive average");
 a(w.meanMse<w.meanBaselineMse&&reg(w,5).meanNetBps<=0,"weak prediction not profitable");
 a(s.meanMse<s.meanBaselineMse&&reg(s,5).meanNetBps>0&&reg(s,15).meanNetBps>0,"strong planted edge survives costs");
 a(reg(s,15).meanTradeFraction<reg(s,5).meanTradeFraction,"cost-aware abstention");
 a(!study.liveExecutionAllowed&&!study.prospectiveEvidence,"no release");
 return {checks,study};
}
export {fixture38,validate38,fit38,evaluate38,study38,tests38};
