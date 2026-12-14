// Phase 37: static displayed-depth diagnostics; not an execution simulator.
import {quotes36,init36,apply36} from "./coinbase-stream-state.mjs";
const SCALE=1000000000000n,BANDS=[10,25,50],NOTIONALS=[100,1000,10000];
const decimal=v=>Number(v)/1e12;
const ratio=(a,b)=>b===0n?null:Number(a)/Number(b);
const sorted=(m,bid)=>[...m.entries()].sort((a,b)=>a[0]===b[0]?0:(a[0]>b[0]?(bid?-1:1):(bid?1:-1)));
function band37(rows,mid2,bps){
 let quantity=0n,notional=0n,levels=0;
 for(const [p,q] of rows){const dist=2n*p-mid2;if((dist<0n?-dist:dist)*10000n>mid2*BigInt(bps))break;quantity+=q;notional+=p*q;levels++}
 return {quantity,notional,levels};
}
function sweep37(rows,target,mid2,buy){
 let remaining=target,total=0n,levels=0;
 for(const [p,q] of rows){if(remaining===0n)break;const take=q<remaining?q:remaining;remaining-=take;total+=p*take;levels++}
 const filled=target-remaining;
 if(remaining!==0n||filled===0n)return {status:"INSUFFICIENT_DISPLAYED_DEPTH",requestedBase:decimal(target),availableBase:decimal(filled),coverage:ratio(filled,target),vwap:null,costBps:null,levels};
 const signed=buy?2n*total-mid2*target:mid2*target-2n*total;
 return {status:"DISPLAYED_DEPTH_ONLY",requestedBase:decimal(target),availableBase:decimal(filled),coverage:1,vwap:ratio(total,target)/1e12,costBps:10000*ratio(signed,mid2*target),levels};
}
function microstructure37(state,now){
 const gate=quotes36(state,now);
 if(gate.status!=="DIAGNOSTIC_ONLY")return {...gate,prospectiveEvidence:false,liveExecutionAllowed:false};
 const products={};
 for(const [product,b] of state.books){
 const bids=sorted(b.bids,true),asks=sorted(b.asks,false),[bp,bq]=bids[0],[ap,aq]=asks[0],mid2=bp+ap;
 const bands=BANDS.map(bps=>{
 const bid=band37(bids,mid2,bps),ask=band37(asks,mid2,bps);
 return {bps,bidLevels:bid.levels,askLevels:ask.levels,bidBase:decimal(bid.quantity),askBase:decimal(ask.quantity),bidUsd:Number(bid.notional)/1e24,askUsd:Number(ask.notional)/1e24,imbalance:ratio(bid.quantity-ask.quantity,bid.quantity+ask.quantity)};
 });
 const sweeps=NOTIONALS.map(usd=>{const target=BigInt(usd)*2n*SCALE*SCALE/mid2;if(target===0n)return {referenceUsd:usd,buy:{status:"BELOW_QUANTITY_RESOLUTION"},sell:{status:"BELOW_QUANTITY_RESOLUTION"}};return {referenceUsd:usd,buy:sweep37(asks,target,mid2,true),sell:sweep37(bids,target,mid2,false)}});
 products[product]={mid:decimal(mid2)/2,spreadBps:20000*ratio(ap-bp,mid2),topImbalance:ratio(bq-aq,bq+aq),microprice:ratio(ap*bq+bp*aq,bq+aq)/1e12,bands,sweeps,eventTs:b.updateTs,receivedTs:b.updateReceipt};
 }
 return {status:"DISPLAYED_BOOK_DIAGNOSTIC_ONLY",products,observedTs:now,sequenceVerified:false,prospectiveEvidence:false,liveExecutionAllowed:false,limitations:"Static displayed book; no queue, cancellations, fees, latency, hidden liquidity or actual fill probability."};
}
function tests37(){
 const t=Date.UTC(2026,0,1),p="BTC-USD",s=init36([p]),iso=new Date(t).toISOString();
 const snapshot={type:"snapshot",product_id:p,bids:[["99.9","2"],["99.7","10"],["99.4","50"]],asks:[["100.1","1"],["100.3","20"],["100.6","50"]]};
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},near=(x,y)=>Math.abs(x-y)<1e-8;
 apply36(s,snapshot,t);a(microstructure37(s,t).status==="UNAVAILABLE","snapshot alone");
 apply36(s,{type:"l2update",product_id:p,time:iso,changes:[["buy","99.90","2"]]},t);apply36(s,{type:"heartbeat",product_id:p,time:iso,sequence:10},t);
 const r=microstructure37(s,t),m=r.products[p];
 a(r.status==="DISPLAYED_BOOK_DIAGNOSTIC_ONLY"&&!r.liveExecutionAllowed&&!r.sequenceVerified,"diagnostic only");
 a(near(m.mid,100)&&near(m.spreadBps,20),"mid and spread");
 a(near(m.topImbalance,1/3)&&near(m.microprice,100+1/30),"top imbalance and microprice");
 a(m.bands[0].bidLevels===1&&m.bands[0].askLevels===1,"exact inclusive band edge");
 a(m.bands[1].bidLevels===1&&m.bands[2].bidLevels===2&&m.bands[2].askLevels===2,"nested band");
 a(near(m.bands[2].bidUsd,1196.8)&&near(m.bands[2].askUsd,2106.1),"USD depth");
 a(near(m.sweeps[0].buy.vwap,100.1)&&near(m.sweeps[0].buy.costBps,10),"buy at touch");
 a(near(m.sweeps[0].sell.vwap,99.9)&&near(m.sweeps[0].sell.costBps,10),"sell at touch");
 a(near(m.sweeps[1].buy.vwap,100.28)&&near(m.sweeps[1].sell.vwap,99.74),"walk multiple levels");
 a(m.sweeps[2].buy.status==="INSUFFICIENT_DISPLAYED_DEPTH"&&m.sweeps[2].buy.vwap===null&&near(m.sweeps[2].buy.coverage,.71),"insufficient depth no extrapolation");
 a(m.sweeps[2].sell.status==="INSUFFICIENT_DISPLAYED_DEPTH"&&near(m.sweeps[2].sell.coverage,.62),"sell insufficient");
 a(microstructure37(s,t+5001).status==="UNAVAILABLE","stale");
 apply36(s,{type:"l2update",product_id:p,time:new Date(t+1).toISOString(),changes:[["sell","100.1","0"]]},t+1);
 a(microstructure37(s,t+1).products[p].spreadBps>m.spreadBps,"deletion widens spread");
 a(JSON.stringify(microstructure37(s,t+1))===JSON.stringify(microstructure37(s,t+1)),"determinism");
 return {checks,fixture:r};
}
export {microstructure37,tests37};
