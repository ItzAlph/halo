// Phase 36: diagnostic Coinbase Exchange level2_batch consumer.
// No order execution, no claim of lossless local delivery. Reconnect requires new state.
const PRODUCTS=Object.freeze(["BTC","ETH","SOL","XRP","ADA","AVAX","LINK","DOGE"].map(x=>x+"-USD"));
const MAX_LEVELS=100000;
function decimal36(s,zero=false){
 if(typeof s!=="string"||!/^[0-9]{1,16}(?:\.[0-9]{1,12})?$/.test(s))throw Error("invalid decimal");
 const [a,b=""]=s.split("."),v=BigInt(a)*1000000000000n+BigInt(b.padEnd(12,"0")||"0");
 if(v<0n||(!zero&&v===0n))throw Error("nonpositive decimal");return v;
}
function init36(products=PRODUCTS){
 if(!Array.isArray(products)||!products.length||new Set(products).size!==products.length||products.some(x=>!PRODUCTS.includes(x)))throw Error("invalid products");
 return {products:[...products],status:"CONNECTING",lastReceipt:null,books:new Map(products.map(p=>[p,{bids:new Map(),asks:new Map(),snapshot:false,updateTs:null,updateReceipt:null,heartbeatTs:null,heartbeatReceipt:null,heartbeatSequence:null}])),reason:null};
}
function invalidate36(s,reason){s.status="INVALID";s.reason=reason;for(const b of s.books.values()){b.bids.clear();b.asks.clear();b.snapshot=false}return s}
function best36(map,bid){let key=null;for(const k of map.keys())if(key===null||(bid?k>key:k<key))key=k;return key===null?null:[key,map.get(key)]}
function checkBook36(b){if(b.bids.size>MAX_LEVELS||b.asks.size>MAX_LEVELS)throw Error("book limit");const bid=best36(b.bids,true),ask=best36(b.asks,false);if(!bid||!ask||bid[0]>=ask[0])throw Error("empty or crossed book");return {bid,ask}}
function time36(s,receipt){if(typeof s!=="string"||!s.endsWith("Z"))throw Error("invalid exchange timestamp");const t=Date.parse(s);if(!Number.isSafeInteger(t)||t>receipt||receipt-t>5000)throw Error("stale or future event");return t}
function apply36(s,m,receipt){
 if(s.status==="INVALID")throw Error("new snapshot generation required");
 try{
 if(!Number.isSafeInteger(receipt)||s.lastReceipt!==null&&receipt<s.lastReceipt)throw Error("receipt clock reversal");s.lastReceipt=receipt;
 if(!m||typeof m.type!=="string")throw Error("invalid message");
 if(m.type==="error")throw Error("exchange error");
 if(m.type==="subscriptions"){const channels=m.channels;if(!Array.isArray(channels)||!["level2_batch","heartbeat"].every(name=>channels.some(c=>c.name===name&&Array.isArray(c.product_ids)&&s.products.every(p=>c.product_ids.includes(p)))))throw Error("subscription mismatch");return s}
 if(!["snapshot","l2update","heartbeat"].includes(m.type))return s;
 const b=s.books.get(m.product_id);if(!b)throw Error("unexpected product");
 if(m.type==="snapshot"){
 if(b.snapshot)throw Error("unexpected replacement snapshot");
 for(const [side,rows] of [["bids",m.bids],["asks",m.asks]]){if(!Array.isArray(rows)||rows.length>MAX_LEVELS)throw Error("invalid snapshot");for(const row of rows){if(!Array.isArray(row)||row.length!==2)throw Error("invalid snapshot level");const p=decimal36(row[0]),q=decimal36(row[1]);if(b[side].has(p))throw Error("duplicate price");b[side].set(p,q)}}
 checkBook36(b);b.snapshot=true; // no exchange timestamp in documented snapshot
 }else if(m.type==="heartbeat"){
 const t=time36(m.time,receipt);if(!Number.isSafeInteger(m.sequence)||m.sequence<0||b.heartbeatSequence!==null&&m.sequence<b.heartbeatSequence||b.heartbeatTs!==null&&t<b.heartbeatTs)throw Error("heartbeat reversal");
 b.heartbeatTs=t;b.heartbeatReceipt=receipt;b.heartbeatSequence=m.sequence; // NOT a contiguous L2 sequence
 }else{
 if(!b.snapshot)throw Error("update before snapshot");const t=time36(m.time,receipt);
 if(b.updateTs!==null&&t<b.updateTs||!Array.isArray(m.changes)||!m.changes.length||m.changes.length>MAX_LEVELS)throw Error("invalid update");
 for(const row of m.changes){if(!Array.isArray(row)||row.length!==3||!["buy","sell"].includes(row[0]))throw Error("invalid update level");const side=row[0]==="buy"?b.bids:b.asks,p=decimal36(row[1]),q=decimal36(row[2],true);if(q===0n)side.delete(p);else side.set(p,q)}
 checkBook36(b);b.updateTs=t;b.updateReceipt=receipt;
 }
 s.status=[...s.books.values()].every(b=>b.snapshot&&b.updateTs!==null&&b.heartbeatTs!==null)?"SYNCED_DIAGNOSTIC":"CONNECTING";return s;
 }catch(e){invalidate36(s,String(e.message));throw e}
}
function quotes36(s,now,{maxAgeMs=5000,maxSkewMs=1000}={}){
 if(s.status!=="SYNCED_DIAGNOSTIC"||!Number.isSafeInteger(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||maxAgeMs>5000||!Number.isSafeInteger(maxSkewMs)||maxSkewMs<0||maxSkewMs>1000)return {status:"UNAVAILABLE",reason:s.reason??"not synchronized or invalid limits"};
 const quotes={};for(const [p,b] of s.books){
 if([b.updateTs,b.updateReceipt,b.heartbeatTs,b.heartbeatReceipt].some(t=>t===null||t>now||now-t>maxAgeMs))return {status:"UNAVAILABLE",reason:"stale product: "+p};
 const {bid,ask}=checkBook36(b),num=v=>Number(v)/1e12;
 quotes[p]={bid:num(bid[0]),ask:num(ask[0]),bidSize:num(bid[1]),askSize:num(ask[1]),eventTs:b.updateTs,receivedTs:b.updateReceipt,heartbeatTs:b.heartbeatTs};
 }
 const ts=Object.values(quotes).map(q=>q.eventTs);
 if(Math.max(...ts)-Math.min(...ts)>maxSkewMs)return {status:"UNAVAILABLE",reason:"cross-product skew"};
 return {status:"DIAGNOSTIC_ONLY",quotes,observedTs:now,prospectiveEvidence:false,liveExecutionAllowed:false,sequenceVerified:false};
}
function tests36(){
 const t=Date.UTC(2026,0,1),iso=n=>new Date(n).toISOString(),p="BTC-USD",snapshot={type:"snapshot",product_id:p,bids:[["100","2"],["99","4"]],asks:[["101","3"],["102","4"]]},update=(time,changes)=>({type:"l2update",product_id:p,time:iso(time),changes}),heartbeat=(time,sequence)=>({type:"heartbeat",product_id:p,time:iso(time),sequence});
 let n=0;const a=(x,m)=>{if(!x)throw Error(m);n++},bad=f=>{let ok=false;try{f()}catch{ok=true}a(ok,"reject")};
 let s=init36([p]);apply36(s,snapshot,t);a(quotes36(s,t).status==="UNAVAILABLE","snapshot not timestamped");
 apply36(s,update(t+10,[["buy","100.00","5"]]),t+20);apply36(s,heartbeat(t+20,10),t+30);let q=quotes36(s,t+30);a(q.status==="DIAGNOSTIC_ONLY"&&q.quotes[p].bidSize===5,"absolute size");
 apply36(s,update(t+40,[["buy","100","0"]]),t+50);a(quotes36(s,t+50).quotes[p].bid===99,"delete zero");
 apply36(s,heartbeat(t+5100,999),t+5101);a(quotes36(s,t+5101).status==="UNAVAILABLE","heartbeat not quote freshness");
 apply36(s,update(t+5200,[["sell","101","2"]]),t+5210);a(quotes36(s,t+5210).status==="DIAGNOSTIC_ONLY","new quote");
 bad(()=>apply36(s,update(t+5220,[["buy","103","1"]]),t+5230));a(s.status==="INVALID"&&quotes36(s,t+5230).status==="UNAVAILABLE","crossed invalidates");
 bad(()=>apply36(s,snapshot,t+5240));s=init36([p]);apply36(s,snapshot,t+5250);a(quotes36(s,t+5250).status==="UNAVAILABLE","fresh snapshot generation");
 s=init36([p]);bad(()=>apply36(s,update(t,[["buy","100","1"]]),t));a(s.status==="INVALID","pre-snapshot");
 s=init36([p]);bad(()=>apply36(s,{...snapshot,bids:[["100","1"],["100.0","2"]]},t));
 s=init36([p]);apply36(s,snapshot,t);bad(()=>apply36(s,update(t-6000,[["buy","100","1"]]),t));
 s=init36([p]);apply36(s,snapshot,t);apply36(s,heartbeat(t,20),t);bad(()=>apply36(s,heartbeat(t+1,19),t+1));
 s=init36([p]);bad(()=>apply36(s,{type:"subscriptions",channels:[]},t));
 s=init36([p]);apply36(s,snapshot,t);bad(()=>apply36(s,snapshot,t+1));
 s=init36([p]);apply36(s,snapshot,t);bad(()=>apply36(s,heartbeat(t-1,1),t-1));
 s=init36([p,"ETH-USD"]);for(const product_id of s.products){apply36(s,{...snapshot,product_id},t);apply36(s,{...update(t,[["buy","100","2"]]),product_id},t);apply36(s,{...heartbeat(t,1),product_id},t)}apply36(s,update(t+1500,[["buy","100","3"]]),t+1500);a(quotes36(s,t+1500).status==="UNAVAILABLE","cross-product skew");
 return {checks:n};
}
export {PRODUCTS,init36,invalidate36,apply36,quotes36,tests36};
