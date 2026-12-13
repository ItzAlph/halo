// Phase 16: fixed-notional funding cash-flow budget, not executable hedge return.
function frontier16(report){
 if(report.qualification!=="CASH_FLOW_ONLY_NOT_PNL"||!Array.isArray(report.results)||!report.results.length)throw Error("unexpected source schema");
 const scenarios=[];
 for(const period of report.results){
  if(typeof period.start!=="string"||typeof period.end!=="string"||!Array.isArray(period.arms))throw Error("bad period");
  const arms=period.arms.filter(a=>["continuous","conditional"].includes(a.arm));
  if(arms.length!==2||new Set(arms.map(a=>a.arm)).size!==2)throw Error("missing arms");
  for(const a of arms){
   if(![a.weeks,a.activeWeeks,a.entries,a.exits].every(Number.isSafeInteger)||a.weeks<=0||a.activeWeeks<0||a.activeWeeks>a.weeks||a.entries<0||a.entries!==a.exits||a.entries>a.activeWeeks||!Number.isFinite(a.gross)||(!a.activeWeeks&&(a.gross!==0||a.entries!==0))||(a.activeWeeks&&!a.entries))throw Error("invalid funding totals");
   const years=a.weeks*7/365,activeYears=a.activeWeeks*7/365;
   for(const collateral of [.25,.5,1])for(const feeBps of [5,10,20])for(const spreadBps of [0,2,5])for(const hurdle of [0,.03,.05,.08]){
    const capital=1+collateral,executions=2*(a.entries+a.exits),friction=executions*(feeBps+spreadBps)/10000,forgoneCash=capital*hurdle*activeYears,budget=a.gross-friction-forgoneCash;
    scenarios.push({start:period.start,end:period.end,arm:a.arm,weeks:a.weeks,activeWeeks:a.activeWeeks,collateral,feeBps,spreadBps,hurdle,executions,grossFunding:a.gross,annualFundingOnNotional:a.gross/years,annualFundingOnReservedCapital:a.gross/(capital*years),friction,forgoneCash,excessBudgetNotional:budget,annualExcessBudgetOnReservedCapital:budget/(capital*years),requiredAdditionalPnlBps:Math.max(0,-budget)*10000,breakEvenAnnualHurdle:activeYears?(a.gross-friction)/(capital*activeYears):null});
   }
  }
 }
 return {status:"RETROSPECTIVE_CASH_FLOW_BUDGET_NOT_HEDGE_PNL",scenarios,central:scenarios.filter(s=>s.collateral===.5&&s.feeBps===10&&s.spreadBps===2&&s.hurdle===.03)};
}

function tests16(){
 const a={arm:"continuous",weeks:52,activeWeeks:52,entries:1,exits:1,gross:.06},b={...a,arm:"conditional",activeWeeks:26,entries:4,exits:4,gross:.03};
 const d={qualification:"CASH_FLOW_ONLY_NOT_PNL",results:[{start:"2020-01-01",end:"2020-12-31",arms:[a,b]}]};
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++},near=(a,b)=>Math.abs(a-b)<1e-12;
 const r=frontier16(d),c=r.central[0],e=r.central[1];
 check(r.scenarios.length===216,"full factorial");
 check(near(c.friction,.0048),"four executions");
 check(near(e.friction,.0192),"turnover penalty");
 check(near(c.forgoneCash,1.5*.03*364/365),"reserved capital hurdle");
 check(near(e.forgoneCash,c.forgoneCash/2),"idle matched benchmark");
 check(near(c.annualFundingOnReservedCapital,c.annualFundingOnNotional/1.5),"capital denominator");
 check(near(c.excessBudgetNotional,a.gross-c.friction-c.forgoneCash),"accounting");
 check(near(c.breakEvenAnnualHurdle,(a.gross-c.friction)/(1.5*364/365)),"break even");
 check(e.requiredAdditionalPnlBps>0,"negative budget");
 check(r.scenarios.find(s=>s.arm==="continuous"&&s.collateral===1&&s.feeBps===10&&s.spreadBps===2&&s.hurdle===.03).excessBudgetNotional<c.excessBudgetNotional,"capital cost monotonic");
 check(r.scenarios.find(s=>s.arm==="continuous"&&s.collateral===.5&&s.feeBps===20&&s.spreadBps===2&&s.hurdle===.03).excessBudgetNotional<c.excessBudgetNotional,"fees monotonic");
 let rejected=false;try{frontier16({...d,qualification:"PROFITABLE"})}catch{rejected=true}check(rejected,"no false PNL");
 rejected=false;try{frontier16({...d,results:[{...d.results[0],arms:[{...a,exits:2},b]}]})}catch{rejected=true}check(rejected,"incomplete episodes");
 return n;
}
export {frontier16,tests16};
