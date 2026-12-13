// Phase 23: frozen prospective paper-only spot engine. No network or orders.
function init23({venue,sourceId,mode="SYNTHETIC",feeBps=10,capital=10000}){
 if(typeof venue!=="string"||!venue.trim()||typeof sourceId!=="string"||!sourceId.trim()||!["SYNTHETIC","PROSPECTIVE_PAPER"].includes(mode)||![10,25].includes(feeBps)||!Number.isFinite(capital)||capital<=0)throw Error("invalid configuration");
 const accounts=Object.fromEntries(["sma","momentum","passive","cash"].map(k=>[k,{cash:capital,qty:{BTC:0,ETH:0},peak:capital,maxDrawdown:0,equity:capital}]));
 return {version:"spot-forward-v1",status:"ACTIVE",nextTs:Date.UTC(2026,11,14),steps:0,venue,sourceId,mode,feeBps,accounts};
}

function paper23(state,event){
 const day=86400000,start=Date.UTC(2026,11,14),end=start+180*day,assets=["BTC","ETH"],rules=["sma","momentum","passive","cash"],finite=Number.isFinite;
 if(!state||state.version!=="spot-forward-v1"||state.status!=="ACTIVE"||!Number.isSafeInteger(state.nextTs)||!rules.every(k=>state.accounts[k]))throw Error("invalid paper state");
 if(!event||event.ts!==state.nextTs||event.ts<start||event.ts>end||!Number.isSafeInteger(event.receivedTs)||event.receivedTs<event.ts||event.receivedTs>event.ts+60000||event.venue!==state.venue||event.sourceId!==state.sourceId||event.mode!==state.mode)throw Error("missing, late, or mismatched event");
 if(!Array.isArray(event.history)||event.history.length!==50)throw Error("50 completed days required");
 for(let i=0;i<50;i++){const h=event.history[i];if(h.ts!==event.ts-(50-i)*day||!Number.isSafeInteger(h.availableTs)||h.availableTs<h.ts+day||h.availableTs>event.ts||!assets.every(k=>finite(h.close?.[k])&&h.close[k]>0))throw Error("future or incomplete history")}
 for(const k of assets){const q=event.quotes?.[k];if(!q||!Number.isSafeInteger(q.ts)||q.ts<event.ts||q.ts>event.receivedTs||event.receivedTs-q.ts>5000||![q.bid,q.ask,q.bidSize,q.askSize].every(x=>finite(x)&&x>0)||q.bid>q.ask)throw Error("invalid quote")}
 if(Math.abs(event.quotes.BTC.ts-event.quotes.ETH.ts)>1000)throw Error("quote skew");
 const next=JSON.parse(JSON.stringify(state)),last=event.ts===end,first=event.ts===start,close=event.history.at(-1).close;
 const r=assets.map(k=>close[k]/event.history[35].close[k]-1),winner=r[0]>=r[1]?0:1,weights={sma:assets.map(k=>close[k]>event.history.reduce((s,h)=>s+h.close[k]/50,0)?.5:0),momentum:assets.map((_,i)=>i===winner&&r[winner]>0?1:0),passive:first?[.5,.5]:null,cash:[0,0]};
 const entries=[];
 for(const rule of rules){const a=next.accounts[rule],before=state.accounts[rule];if(!finite(a.cash)||a.cash<0||!assets.every(k=>finite(a.qty[k])&&a.qty[k]>=0)||!finite(a.peak)||a.peak<=0)throw Error("bad account");
 const q=assets.map(k=>event.quotes[k]),mid=q.map(x=>(x.bid+x.ask)/2),held=assets.map(k=>a.qty[k]),equity=a.cash+held.reduce((s,x,i)=>s+x*mid[i],0),fee=state.feeBps/10000,target=last?[0,0]:weights[rule];
 if(!finite(equity)||equity<=0)throw Error("invalid equity");
 const trades=[];
 if(target){
 const cashAfter=v=>a.cash+held.reduce((s,x,i)=>{const d=target[i]*v/mid[i]-x;return s-(d>=0?d*q[i].ask*(1+fee):d*q[i].bid*(1-fee))},0);
 // Target marked NAV adjusted for exact spread and fees, with self-financing budget.
 const loss=v=>held.reduce((s,x,i)=>{const d=target[i]*v/mid[i]-x;return s+(d>=0?d*(q[i].ask*(1+fee)-mid[i]):-d*(mid[i]-q[i].bid*(1-fee)))},0);
 let lo=0,hi=equity;for(let j=0;j<70;j++){const v=(lo+hi)/2;if(v+loss(v)>equity)hi=v;else lo=v}
 const v=(lo+hi)/2,cash=cashAfter(v);if(cash< -1e-7||Math.abs(v+loss(v)-equity)>1e-7)throw Error("self financing failure");
 for(let i=0;i<2;i++){const k=assets[i],qty=target[i]*v/mid[i],delta=qty-held[i];if(Math.abs(delta)<1e-12)continue;const ask=delta>0,px=ask?q[i].ask:q[i].bid;if(Math.abs(delta)>(ask?q[i].askSize:q[i].bidSize))throw Error("displayed depth insufficient");trades.push({asset:k,side:ask?"BUY":"SELL",qty:Math.abs(delta),price:px,fee:Math.abs(delta)*px*fee});a.qty[k]=qty;}
 a.cash=Math.max(0,cash);
 }
 const marked=a.cash+assets.reduce((s,k,i)=>s+a.qty[k]*mid[i],0);a.peak=Math.max(a.peak,marked);a.maxDrawdown=Math.max(a.maxDrawdown,1-marked/a.peak);a.equity=marked;
 entries.push({rule,preTradeEquity:equity,equity:marked,drawdown:a.maxDrawdown,trades,priorCash:before.cash});
 }
 next.nextTs=event.ts+day;next.status=last?"COMPLETE":"ACTIVE";next.steps++;return {state:next,ledger:{ts:event.ts,receivedTs:event.receivedTs,mode:state.mode,sourceId:event.sourceId,venue:state.venue,feeBps:state.feeBps,entries,final:last,qualification:"SIMULATED_QUOTE_FILLS_NOT_REAL_EXECUTION"}};
}

function tests23(){
 const day=86400000,init=()=>init23({venue:"fixture",sourceId:"fixture"}),s=init(),event=t=>({ts:t,receivedTs:t+1000,venue:"fixture",sourceId:"fixture",mode:"SYNTHETIC",history:Array.from({length:50},(_,i)=>({ts:t-(50-i)*day,availableTs:t-(49-i)*day,close:{BTC:100+i,ETH:100-i*.5}})),quotes:{BTC:{ts:t+500,bid:148,ask:150,bidSize:1000,askSize:1000},ETH:{ts:t+500,bid:74,ask:76,bidSize:1000,askSize:1000}}});
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},reject=(fn,m)=>{let bad=false;try{fn()}catch{bad=true}a(bad,m)};
 const e=event(s.nextTs),r=paper23(s,e);a(s.steps===0&&s.accounts.sma.cash===10000,"immutable");a(r.state.accounts.sma.qty.BTC>0&&r.state.accounts.sma.qty.ETH===0,"SMA");a(r.state.accounts.momentum.qty.BTC>r.state.accounts.sma.qty.BTC&&r.state.accounts.momentum.cash<1e-6,"momentum");a(r.state.accounts.passive.qty.ETH>0,"passive");a(r.state.accounts.cash.equity===10000,"cash");a(r.state.accounts.momentum.equity<10000,"spread and fee");a(r.state.nextTs===s.nextTs+day,"sequence");
 reject(()=>paper23(r.state,e),"duplicate");reject(()=>paper23(s,event(s.nextTs+day)),"gap");reject(()=>paper23(s,{...e,mode:"PROSPECTIVE_PAPER"}),"mode");reject(()=>paper23(s,{...e,venue:"wrong"}),"venue");reject(()=>paper23(s,{...e,receivedTs:e.ts+61000}),"late");
 const bad=JSON.parse(JSON.stringify(e));bad.history[49].availableTs=e.ts+1;reject(()=>paper23(s,bad),"future");
 const shallow=JSON.parse(JSON.stringify(e));shallow.quotes.BTC.askSize=.001;reject(()=>paper23(s,shallow),"depth");
 const stale=JSON.parse(JSON.stringify(e));stale.quotes.BTC.ts=e.ts-1;reject(()=>paper23(s,stale),"preboundary quote");
 const crossed=JSON.parse(JSON.stringify(e));crossed.quotes.BTC.bid=151;reject(()=>paper23(s,crossed),"crossed");
 const next=paper23(r.state,event(r.state.nextTs));a(next.ledger.entries.find(x=>x.rule==="passive").trades.length===0,"passive no rebalance");
 let cur=r.state;for(let i=1;i<=180;i++)cur=paper23(cur,event(cur.nextTs)).state;
 a(cur.status==="COMPLETE"&&cur.steps===181&&Object.values(cur.accounts).every(x=>x.qty.BTC===0&&x.qty.ETH===0),"final liquidation");
 reject(()=>paper23(cur,event(cur.nextTs)),"closed");
 return {checks,syntheticEvents:181,finalStatus:cur.status};
}
export {init23,paper23,tests23};
