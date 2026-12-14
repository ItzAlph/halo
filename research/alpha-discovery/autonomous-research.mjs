// Aurora research core v39. Browser-compatible deterministic DSL, no arbitrary code or network.
const DAY=86400000,VERSION="aurora-research-v39",FEES=[10,25],DELAYS=[0,1];
const CATALOG=Object.freeze([
 {id:"sma20",family:"sma",lookback:20},{id:"sma50",family:"sma",lookback:50},
 {id:"mom14",family:"momentum",lookback:14},{id:"mom30",family:"momentum",lookback:30},
 {id:"channel20-10",family:"channel",lookback:20,exit:10},{id:"channel50-20",family:"channel",lookback:50,exit:20}
].map(Object.freeze));
function rule39(id){const r=CATALOG.find(x=>x.id===id);if(!r)throw Error("unsupported strategy; specify an allowed rule");return r}
function fixture39(seed=39,n=420){
 if(!Number.isSafeInteger(seed)||!Number.isSafeInteger(n)||n<300||n>2000)throw Error("fixture bounds");
 let s=seed>>>0,p=100;const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 return Array.from({length:n},(_,i)=>{const open=p,regime=Math.floor(i/60)%2===0?1:-1;p=open*(1+regime*.006+(random()-.5)*.025);return {t:Date.UTC(2024,0,1)+i*DAY,open,high:Math.max(open,p)*1.002,low:Math.min(open,p)*.998,close:p}});
}
function validate39(bars){if(!Array.isArray(bars)||bars.length<300||bars.length>2000)throw Error("300–2000 complete daily bars required");for(let i=0;i<bars.length;i++){const b=bars[i];if(!b||!Number.isSafeInteger(b.t)||b.t%DAY||i&&b.t!==bars[i-1].t+DAY||![b.open,b.high,b.low,b.close].every(x=>Number.isFinite(x)&&x>0&&x<1e12)||b.high<Math.max(b.open,b.low,b.close)||b.low>Math.min(b.open,b.high,b.close))throw Error("invalid or missing daily candle")}}
function replay39(bars,id,start,end,bps,delay){
 if(!["cash","passive",...CATALOG.map(r=>r.id)].includes(id)||!Number.isInteger(start)||!Number.isInteger(end)||start<60||end>=bars.length||end<=start||!FEES.includes(bps)||!DELAYS.includes(delay))throw Error("invalid replay contract");
 const rule=["cash","passive"].includes(id)?null:rule39(id),fee=bps/10000;let cash=1,qty=0,held=false,peak=1,dd=0,turnover=0,tradeCount=0,entries=0,winningExits=0,entrySpend=0;const equity=[];
 for(let i=start;i<=end;i++){
 const price=bars[i].open,nav=cash+qty*price,j=i-1-delay;let target=held;
 if(i===end||id==="cash")target=false;
 else if(id==="passive")target=true;
 else if(rule.family==="sma")target=bars[j].close>bars.slice(j-rule.lookback+1,j+1).reduce((s,b)=>s+b.close/rule.lookback,0);
 else if(rule.family==="momentum")target=bars[j].close>bars[j-rule.lookback].close;
 else {const c=bars[j].close,hi=Math.max(...bars.slice(j-rule.lookback,j).map(b=>b.high)),lo=Math.min(...bars.slice(j-rule.exit,j).map(b=>b.low));if(!held&&c>hi)target=true;if(held&&c<lo)target=false}
 if(target&&!held){entrySpend=cash;qty=cash/(price*(1+fee));turnover+=qty*price/nav;cash=0;tradeCount++;entries++}
 if(!target&&held){cash=qty*price*(1-fee);turnover+=qty*price/nav;qty=0;tradeCount++;if(cash>entrySpend)winningExits++}
 held=target;const value=cash+qty*price;if(!Number.isFinite(value)||value<=0)throw Error("invalid NAV");peak=Math.max(peak,value);dd=Math.max(dd,1-value/peak);equity.push({t:bars[i].t,value});
 }
 return {id,bps,delay,start:bars[start].t,end:bars[end].t,return:cash-1,maxDrawdown:dd,turnover,tradeCount,roundTrips:entries,winRate:entries?winningExits/entries:null,equity};
}
function metrics39(r){const {equity,...metrics}=r;return metrics}
function split39(bars){const start=60,cut=Math.floor(start+(bars.length-1-start)*.6);return {start,cut,end:bars.length-1}}
function discovery39(bars,{budget=6}={}){
 validate39(bars);if(!Number.isSafeInteger(budget)||budget<1||budget>CATALOG.length)throw Error("bounded budget");
 const {start,cut,end}=split39(bars),dev=bars.slice(0,cut+1),base=metrics39(replay39(dev,"passive",start,cut,10,0)),stress=metrics39(replay39(dev,"passive",start,cut,25,1));
 const ledger=CATALOG.slice(0,budget).map(r=>{const cases=FEES.flatMap(bps=>DELAYS.map(delay=>metrics39(replay39(dev,r.id,start,cut,bps,delay)))),b=cases.find(x=>x.bps===10&&x.delay===0),s=cases.find(x=>x.bps===25&&x.delay===1),reasons=[];if(b.return<=0)reasons.push("NONPOSITIVE_BASE");if(s.return<=0)reasons.push("NONPOSITIVE_STRESS");if(s.return<=stress.return)reasons.push("NO_STRESS_EXCESS_VS_PASSIVE");if(s.maxDrawdown>.35)reasons.push("STRESS_DRAWDOWN_LIMIT");if(s.roundTrips<2)reasons.push("TOO_FEW_TRADES");return {id:r.id,rule:r,cases,score:s.return-stress.return,reasons,status:reasons.length?"REJECTED_DEVELOPMENT":"ELIGIBLE_DEVELOPMENT"}});
 const ranked=ledger.filter(x=>!x.reasons.length).sort((a,b)=>b.score-a.score||(a.id<b.id?-1:1)),selected=ranked[0]?.id??null;
 const holdout=selected?FEES.flatMap(bps=>DELAYS.map(delay=>replay39(bars,selected,cut,end,bps,delay))):[];
 const benchmarks=FEES.flatMap(bps=>DELAYS.map(delay=>metrics39(replay39(bars,"passive",cut,end,bps,delay))));
 const verdict=selected?holdout.every(x=>x.return>0&&x.return>benchmarks.find(b=>b.bps===x.bps&&b.delay===x.delay).return&&x.maxDrawdown<=.35&&x.roundTrips>=2)?"HOLDOUT_SCREEN_MET_NOT_PROVEN":"HOLDOUT_SCREEN_FAILED":"NO_CANDIDATE";
 return {version:VERSION,sourceClass:"UNVERIFIED_INPUT",policy:"DEVELOPMENT_ONLY_SELECTION_SINGLE_HOLDOUT_CANDIDATE",budget,split:{developmentStart:bars[start].t,holdoutStart:bars[cut].t,end:bars[end].t},developmentBenchmarks:{base,stress},ledger,selected,holdout,holdoutBenchmarks:benchmarks,verdict,liveExecutionAllowed:false,prospectiveEvidence:false,limitations:["Historical holdout, not prospective evidence","Repeated runs on same tape are not independent","No spread/depth/actual fees or uncertainty proof"]};
}
function audit39(bars,claim){
 validate39(bars);if(!claim||claim.confirmed!==true||typeof claim.id!=="string"||!["return","winRate"].includes(claim.metric)||typeof claim.minimum!=="number"||!Number.isFinite(claim.minimum)||claim.minimum<0||claim.metric==="winRate"&&claim.minimum>1||claim.minimum>100||Object.keys(claim).some(k=>!["id","metric","minimum","confirmed"].includes(k)))throw Error("confirm complete supported rule and numeric claim");
 const rule=rule39(claim.id),{cut,end}=split39(bars),cases=FEES.flatMap(bps=>DELAYS.map(delay=>replay39(bars,rule.id,cut,end,bps,delay))),benchmark=metrics39(replay39(bars,"passive",cut,end,10,0));
 const base=cases.find(x=>x.bps===10&&x.delay===0),stress=cases.find(x=>x.bps===25&&x.delay===1),read=r=>r[claim.metric];
 const verdict=base.roundTrips<2||stress.roundTrips<2||read(base)===null||read(stress)===null?"INSUFFICIENT_TRADES":read(base)<claim.minimum?"CLAIM_NOT_MET_ON_TEST":read(stress)<claim.minimum?"CLAIM_MET_BASE_NOT_STRESS":"CLAIM_MET_IN_TEST_NOT_PROVEN";
 return {version:VERSION,sourceClass:"UNVERIFIED_INPUT",claim:{...claim},rule,cases,benchmark,verdict,prospectiveEvidence:false,liveExecutionAllowed:false,limitations:["Explicit confirmed rule only; no transcript or AI extraction","No statistical or future profitability claim","Open-price simulation, fee assumptions not actual execution","Win rate uses completed round trips; does not establish positive returns"]};
}
function tests39(){
 const bars=fixture39(),r=discovery39(bars);let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},bad=f=>{let ok=false;try{f()}catch{ok=true}a(ok,"reject")};
 a(r.ledger.length===6&&r.ledger.every(x=>x.cases.length===4),"all trials recorded");a(r.holdout.length===(r.selected?4:0),"single holdout");
 a(!r.liveExecutionAllowed&&!r.prospectiveEvidence,"no release");a(JSON.stringify(r)===JSON.stringify(discovery39(bars)),"determinism");
 const altered=JSON.parse(JSON.stringify(bars)),{cut}=split39(bars);for(let i=cut+1;i<altered.length;i++)for(const k of ["open","high","low","close"])altered[i][k]*=1.5;
 const t=discovery39(altered);a(t.selected===r.selected&&JSON.stringify(t.ledger)===JSON.stringify(r.ledger),"holdout isolation");
 a(discovery39(bars,{budget:1}).ledger.length===1,"budget");bad(()=>discovery39(bars,{budget:100}));bad(()=>discovery39(bars.slice(1).filter((_,i)=>i!==100)));
 bad(()=>audit39(bars,{id:"sma20",metric:"return",minimum:.2,confirmed:false}));bad(()=>audit39(bars,{id:"run arbitrary JS",metric:"return",minimum:.2,confirmed:true}));
 const audit=audit39(bars,{id:"sma20",metric:"winRate",minimum:.9,confirmed:true});a(audit.cases.length===4&&audit.claim.minimum===.9,"claim report");
 a(audit.cases.every(x=>x.roundTrips*2===x.tradeCount),"closed positions");a(audit.cases.every(x=>x.maxDrawdown>=0&&x.maxDrawdown<=1),"drawdown");
 a(replay39(bars,"cash",60,200,10,0).return===0,"cash");a(replay39(bars,"passive",60,200,25,0).return<replay39(bars,"passive",60,200,10,0).return,"fee stress");
 bad(()=>audit39(bars,{id:"sma20",metric:"winRate",minimum:1.1,confirmed:true}));return {checks,discovery:r,audit};
}
export {VERSION,CATALOG,fixture39,validate39,replay39,discovery39,audit39,tests39};
