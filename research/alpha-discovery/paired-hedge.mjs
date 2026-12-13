// Phase 14: fixed-quantity linear spot/perp hedge; research only.
function simulateHedge(rows, opts={}){
 const {quantity=1,spotFeeBps=10,perpFeeBps=10,collateral=50,maintenanceRate=.05,stepMs=3600000,annualDrag=0}=opts;
 const finite=Number.isFinite,positive=x=>finite(x)&&x>0;
 if(!Array.isArray(rows)||rows.length<2||!positive(quantity)||!positive(collateral)||!positive(stepMs)||!Number.isSafeInteger(stepMs)||![spotFeeBps,perpFeeBps,annualDrag].every(x=>finite(x)&&x>=0)||!finite(maintenanceRate)||maintenanceRate<=0||maintenanceRate>=1)throw Error("invalid configuration");
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(!Number.isSafeInteger(r.ts)||(i&&r.ts-rows[i-1].ts!==stepMs)||![r.spotBid,r.spotAsk,r.perpBid,r.perpAsk,r.mark,r.markHigh].every(positive)||r.spotBid>r.spotAsk||r.perpBid>r.perpAsk||r.markHigh<r.mark||typeof r.settles!=="boolean"||!finite(r.fundingRate)||Math.abs(r.fundingRate)>.1||(!r.settles&&r.fundingRate!==0)||r.settles&&!positive(r.settlementMark))throw Error("invalid or incomplete aligned row "+i);
 }
 const a=rows[0],z=rows.at(-1),q=quantity,sFee=spotFeeBps/10000,pFee=perpFeeBps/10000;
 const entrySpot=a.spotAsk*q,entryPerp=a.perpBid*q,entrySpotFee=entrySpot*sFee,entryPerpFee=entryPerp*pFee,capital=entrySpot+entrySpotFee+collateral;
 let funding=0,minMarginBuffer=Infinity,peak=capital,maxDrawdown=0;const ledger=[];
 const buffer=mark=>collateral-entryPerpFee+funding+q*(a.perpBid-mark)-maintenanceRate*q*mark;
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  // Entry follows any settlement at its timestamp; at subsequent boundaries position is still open.
  // At entry the earlier interval high predates the position, so only the current mark applies.
  const worst=i? r.markHigh:r.mark;
  const before=buffer(worst);minMarginBuffer=Math.min(minMarginBuffer,before);
  if(before<=0)return {status:"MARGIN_BREACH_UNMODELED",at:r.ts,stage:"before_settlement",minMarginBuffer,netPnl:null,returnOnCapital:null,ledger};
  const transfer=i&&r.settles?q*r.settlementMark*r.fundingRate:0;funding+=transfer;
  const after=buffer(r.mark);minMarginBuffer=Math.min(minMarginBuffer,after);
  if(after<=0)return {status:"MARGIN_BREACH_UNMODELED",at:r.ts,stage:"after_settlement",minMarginBuffer,netPnl:null,returnOnCapital:null,ledger};
  const drag=capital*annualDrag*(r.ts-a.ts)/(365*86400000);
  const spotPnl=q*(r.spotBid-a.spotAsk),perpPnl=q*(a.perpBid-r.perpAsk);
  const fees=entrySpotFee+entryPerpFee+q*(r.spotBid*sFee+r.perpAsk*pFee);
  const equity=capital+spotPnl+perpPnl+funding-fees-drag;
  peak=Math.max(peak,equity);maxDrawdown=Math.max(maxDrawdown,(peak-equity)/peak);
  ledger.push({ts:r.ts,transfer,funding,spotPnl,perpPnl,fees,drag,equity,marginBuffer:after});
 }
 const last=ledger.at(-1),netPnl=last.equity-capital;
 return {status:"ILLUSTRATIVE_HEDGE_ONLY",capital,spotPnl:last.spotPnl,perpPnl:last.perpPnl,funding,fees:last.fees,drag:last.drag,netPnl,returnOnCapital:netPnl/capital,maxDrawdown,minMarginBuffer,ledger};
}

function tests14(){
 const h=3600000,make=(s,p,rate=0,high=p,settles=rate!==0)=>({spotBid:s,spotAsk:s,perpBid:p,perpAsk:p,mark:p,markHigh:high,settles,fundingRate:rate,...(settles?{settlementMark:p}:{})});
 const tape=(...r)=>r.map((x,i)=>({...x,ts:i*h})),zero={spotFeeBps:0,perpFeeBps:0},near=(a,b)=>Math.abs(a-b)<1e-9;
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++},reject=(fn,m)=>{let bad=false;try{fn()}catch{bad=true}check(bad,m)};
 const flat=simulateHedge(tape(make(100,100),make(100,100)),zero);check(near(flat.netPnl,0),"flat zero");
 const common=simulateHedge(tape(make(100,100),make(120,120)),zero);check(near(common.netPnl,0),"matched delta");
 const basis=simulateHedge(tape(make(100,102),make(100,105)),zero);check(near(basis.netPnl,-3),"basis widening loss");
 check(near(simulateHedge(tape(make(100,105),make(100,102)),zero).netPnl,3),"basis convergence");
 const f=simulateHedge(tape(make(100,100,.01),make(100,100,.01)),zero);check(near(f.funding,1),"no entry funding and exit funding included");
 check(near(f.returnOnCapital,1/150),"capital includes collateral");
 check(near(simulateHedge(tape(make(100,100),make(100,100,-.01)),zero).netPnl,-1),"negative funding");
 const fees=simulateHedge(tape(make(100,100),make(100,100)));check(near(fees.fees,.4)&&near(fees.netPnl,-.4),"four executions");
 const spreads=simulateHedge(tape({...make(100,100),spotAsk:101,perpAsk:101},{...make(100,100),spotAsk:101,perpAsk:101}),zero);check(near(spreads.netPnl,-2),"cross spreads");
 const margin=simulateHedge(tape(make(100,100),make(100,100,0,160)),zero);check(margin.status==="MARGIN_BREACH_UNMODELED"&&margin.netPnl===null,"intraperiod breach");
 const negative=simulateHedge(tape(make(100,100),make(100,100,-.1)),{...zero,collateral:10});check(negative.stage==="after_settlement","funding margin breach");
 const drag=simulateHedge(tape(make(100,100),make(100,100)),{...zero,annualDrag:.08});check(near(drag.drag,150*.08/8760),"capital drag");
 reject(()=>simulateHedge([{...make(100,100),ts:0},{...make(100,100),ts:2*h}],zero),"missing interval");
 reject(()=>simulateHedge(tape(make(100,100),{...make(100,100),spotBid:101}),zero),"crossed quotes");
 reject(()=>simulateHedge(tape(make(100,100),{...make(100,100),fundingRate:.01}),zero),"unlabeled funding");
 const scenarios={flat,commonMove:common,basisWidening:basis,positiveFunding:f,fees,spreads,marginBreach:margin};
 return {checks:n,scenarios};
}
export {simulateHedge,tests14};
