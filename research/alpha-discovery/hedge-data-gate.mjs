// Phase 15: align independently normalized and attested inputs; no venue orders.
function align15(d, cfg) {
 const {start,end,stepMs,maxAgeMs,maxSkewMs,quantity,venue,symbol,expectedFundingTimes}=cfg;
 const integer=Number.isSafeInteger, finite=Number.isFinite, pos=x=>finite(x)&&x>0;
 if(![start,end,stepMs,maxAgeMs,maxSkewMs].every(integer)||start>=end||stepMs<=0||(end-start)%stepMs||maxAgeMs<0||maxSkewMs<0||maxAgeMs>stepMs||!pos(quantity)||!venue||!symbol||!Array.isArray(expectedFundingTimes)||(end-start)/stepMs>1000000)throw Error("invalid alignment config");
 if(d.meta?.venue!==venue||d.meta?.symbol!==symbol||d.meta?.perpType!=="linear"||d.meta?.quantityUnit!=="base"||d.meta?.quoteAsset!=="USDT"||d.meta?.researchRightsConfirmed!==true||typeof d.meta?.sourceRevision!=="string"||!d.meta.sourceRevision.trim()||d.meta?.coverageAttested!==true)throw Error("unverified identity/provenance/coverage");
 const validate=(rows,fn,label,key="ts",strict=true)=>{
  if(!Array.isArray(rows)||!rows.length)throw Error("missing "+label);
  let prev=-Infinity;
  for(const r of rows){if(!integer(r[key])||r[key]<prev||(strict&&r[key]===prev)||!fn(r))throw Error("invalid "+label+" row at "+r[key]);prev=r[key];}
 };
 const quote=r=>integer(r.exchangeTs)&&r.exchangeTs<=r.ts&&pos(r.bid)&&pos(r.ask)&&r.bid<=r.ask&&pos(r.bidSize)&&pos(r.askSize);
 validate(d.spot,quote,"spot quotes","ts",false);validate(d.perp,quote,"perp quotes","ts",false);
 validate(d.marks,r=>pos(r.mark)&&pos(r.high)&&r.high>=r.mark&&integer(r.intervalStart)&&r.intervalStart===r.ts-stepMs,"marks");
 const expected=new Set(expectedFundingTimes);
 if(expected.size!==expectedFundingTimes.length||expectedFundingTimes.some(t=>!integer(t)||t<start||t>end||(t-start)%stepMs))throw Error("invalid settlement calendar");
 if(!Array.isArray(d.funding))throw Error("missing settled funding");
 if(d.funding.length)validate(d.funding,r=>expected.has(r.ts)&&finite(r.rate)&&Math.abs(r.rate)<=.1&&pos(r.mark)&&r.kind==="SETTLED","funding");
 if(d.funding.length!==expected.size)throw Error("incomplete settled funding calendar");
 const fund=new Map(d.funding.map(r=>[r.ts,r])),marks=new Map(d.marks.map(r=>[r.ts,r]));
 const rows=[],audit={gridRows:0,maxObservedAgeMs:0,maxObservedSkewMs:0,minDisplayedSize:Infinity};
 let si=-1,pi=-1;
 for(let t=start;t<=end;t+=stepMs){
  while(si+1<d.spot.length&&d.spot[si+1].ts<=t)si++;
  while(pi+1<d.perp.length&&d.perp[pi+1].ts<=t)pi++;
  const s=d.spot[si],p=d.perp[pi],m=marks.get(t),f=fund.get(t);
  if(!s||!p||!m)throw Error("missing boundary data at "+t);
  const age=Math.max(t-s.ts,t-p.ts,t-s.exchangeTs,t-p.exchangeTs),skew=Math.max(Math.abs(s.ts-p.ts),Math.abs(s.exchangeTs-p.exchangeTs));
  if(age>maxAgeMs||skew>maxSkewMs)throw Error("stale/asynchronous quotes at "+t);
  const size=Math.min(s.askSize,s.bidSize,p.askSize,p.bidSize);
  if(size<quantity)throw Error("insufficient displayed size at "+t);
  audit.gridRows++;audit.maxObservedAgeMs=Math.max(audit.maxObservedAgeMs,age);audit.maxObservedSkewMs=Math.max(audit.maxObservedSkewMs,skew);audit.minDisplayedSize=Math.min(audit.minDisplayedSize,size);
  rows.push({ts:t,spotBid:s.bid,spotAsk:s.ask,perpBid:p.bid,perpAsk:p.ask,mark:m.mark,markHigh:m.high,settles:!!f,fundingRate:f?.rate??0,...(f?{settlementMark:f.mark}:{})});
 }
 return {status:"INPUT_CONTRACT_PASS_NOT_EXECUTION_PROOF",audit,rows};
}

function tests15(){
 const h=3600000, cfg={start:h,end:3*h,stepMs:h,maxAgeMs:100,maxSkewMs:50,quantity:1,venue:"example",symbol:"BTCUSDT",expectedFundingTimes:[2*h]};
 const q=(t,b=100)=>({ts:t-10,exchangeTs:t-20,bid:b,ask:b+1,bidSize:2,askSize:2});
 const d={meta:{venue:"example",symbol:"BTCUSDT",perpType:"linear",quantityUnit:"base",quoteAsset:"USDT",researchRightsConfirmed:true,sourceRevision:"synthetic",coverageAttested:true},spot:[q(h),q(2*h),q(3*h)],perp:[q(h,101),q(2*h,101),q(3*h,101)],marks:[h,2*h,3*h].map(ts=>({ts,intervalStart:ts-h,mark:101,high:102})),funding:[{ts:2*h,rate:.001,mark:101,kind:"SETTLED"}]};
 let n=0;const a=(x,m)=>{if(!x)throw Error(m);n++},bad=(mut,m,cfg2=cfg)=>{let e=false;try{const x=JSON.parse(JSON.stringify(d));mut(x);align15(x,cfg2)}catch{e=true}a(e,m)};
 const r=align15(d,cfg);a(r.rows.length===3&&r.audit.maxObservedAgeMs===20,"grid");a(r.rows[1].settles&&r.rows[1].settlementMark===101&&!r.rows[0].settles,"funding join");
 a(align15({...d,spot:[...d.spot,{...q(3*h+500),bid:500,ask:501}]},cfg).rows[2].spotBid===100,"future quote excluded");
 bad(x=>x.spot.shift(),"no initial quote");bad(x=>x.spot[1].exchangeTs-=1000,"stale exchange");bad(x=>{x.perp[1].ts-=60;x.perp[1].exchangeTs-=60},"skew");
 bad(x=>x.perp[1].askSize=.5,"depth");bad(x=>x.spot[1].bid=105,"crossed");bad(x=>x.marks.splice(1,1),"missing marks");bad(x=>x.marks[1].intervalStart+=1,"wrong interval");bad(x=>x.funding=[],"missing settlement");bad(x=>x.funding[0].kind="PREDICTED","predicted not settled");bad(x=>x.funding.push(x.funding[0]),"duplicate");bad(x=>x.meta.researchRightsConfirmed=false,"rights");bad(x=>x.meta.symbol="ETHUSDT","wrong symbol");bad(x=>x.meta.coverageAttested=false,"coverage");bad(x=>x.spot.reverse(),"capture order");
 a(align15({...d,funding:[]},{...cfg,expectedFundingTimes:[]}).rows.every(r=>!r.settles),"explicit no funding");
 return {checks:n,fixtureAudit:r.audit};
}
export {align15,tests15};
