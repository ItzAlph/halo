// Phase 24: replayable paper ledger. Caller supplies cryptographic hash in production.
function journal24(api,hash){
 const canonical=x=>{if(x===null||typeof x==="boolean"||typeof x==="string")return JSON.stringify(x);if(typeof x==="number"&&Number.isFinite(x))return JSON.stringify(x);if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";if(x&&typeof x==="object"&&Object.getPrototypeOf(x)===Object.prototype)return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";throw Error("noncanonical value")};
 const seal=(seq,prev,payload)=>{const body={seq,prev,payload};return {...body,hash:hash(canonical(body))}};
 const verify=records=>{
 if(!Array.isArray(records)||!records.length)throw Error("missing genesis");
 let state=null,prev="GENESIS";
 for(let i=0;i<records.length;i++){
 const rec=records[i];if(!rec||rec.seq!==i||rec.prev!==prev||rec.hash!==seal(i,prev,rec.payload).hash)throw Error("journal integrity failure at "+i);
 const p=rec.payload;
 if(i===0){if(p.kind!=="GENESIS")throw Error("bad genesis");state=api.init23(p.config);if(canonical(state)!==canonical(p.state))throw Error("genesis replay mismatch")}
 else{
 if(state.status!=="ACTIVE")throw Error("record after terminal status");
 if(p.kind==="EVENT"){const result=api.paper23(state,p.event);if(canonical(result)!==canonical(p.result))throw Error("transition replay mismatch");state=result.state}
 else if(p.kind==="INVALID"){if(!Number.isSafeInteger(p.observedTs)||p.observedTs<state.nextTs||!["MISSED_BOUNDARY","REJECTED_INPUT","SOURCE_OUTAGE"].includes(p.reason)||p.expectedTs!==state.nextTs)throw Error("invalid terminal record");state={...state,status:"INVALID",invalidReason:p.reason}}
 else throw Error("unsupported record");
 }
 prev=rec.hash;
 }
 return {state,head:prev,count:records.length};
 };
 const init=config=>[seal(0,"GENESIS",{kind:"GENESIS",config,state:api.init23(config)})];
 const advance=(records,event,observedTs)=>{
 const v=verify(records),s=v.state;if(s.status!=="ACTIVE")throw Error("closed session");
 if(!Number.isSafeInteger(observedTs)||observedTs<s.nextTs)throw Error("boundary not due");
 if(s.mode==="PROSPECTIVE_PAPER"&&event&&(!Number.isSafeInteger(event.receivedTs)||observedTs<event.receivedTs))throw Error("untrusted clock order");
 let payload;
 if(observedTs>s.nextTs+60000)payload={kind:"INVALID",reason:"MISSED_BOUNDARY",expectedTs:s.nextTs,observedTs};
 else if(!event)return {records,state:s,appended:false};
 else{try{const result=api.paper23(s,event);payload={kind:"EVENT",event,result}}catch{payload={kind:"INVALID",reason:"REJECTED_INPUT",expectedTs:s.nextTs,observedTs}}}
 const next=[...records,seal(v.count,v.head,payload)];return {records:next,state:verify(next).state,appended:true};
 };
 return {canonical,seal,verify,init,advance};
}

function tests24(api,hash){
 const j=journal24(api,hash),cfg={venue:"fixture",sourceId:"fixture",mode:"SYNTHETIC",capital:10000},r=j.init(cfg),t=j.verify(r).state.nextTs,d=86400000;
 const e={ts:t,receivedTs:t+1000,venue:cfg.venue,sourceId:cfg.sourceId,mode:cfg.mode,history:Array.from({length:50},(_,i)=>({ts:t-(50-i)*d,availableTs:t-(49-i)*d,close:{BTC:100+i,ETH:100-i*.5}})),quotes:{BTC:{ts:t+500,bid:148,ask:150,bidSize:1000,askSize:1000},ETH:{ts:t+500,bid:74,ask:76,bidSize:1000,askSize:1000}}};
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},reject=(f,m)=>{let x=false;try{f()}catch{x=true}a(x,m)},copy=x=>JSON.parse(JSON.stringify(x));
 const n=j.advance(r,e,t+1000);a(n.appended&&n.state.steps===1,"advance");a(j.verify(copy(n.records)).state.accounts.sma.equity===n.state.accounts.sma.equity,"restart");a(r.length===1,"original unchanged");
 a(!j.advance(r,null,t+1000).appended,"wait within boundary");reject(()=>j.advance(r,e,t-1),"early");
 const missed=j.advance(r,null,t+60001);a(missed.state.status==="INVALID"&&missed.state.invalidReason==="MISSED_BOUNDARY","missed");reject(()=>j.advance(missed.records,e,t+60002),"terminal");
 const bad=j.advance(r,{...e,venue:"wrong"},t+1000);a(bad.state.invalidReason==="REJECTED_INPUT","reject persisted");
 const tamper=copy(n.records);tamper[1].payload.event.history[0].close.BTC=99;reject(()=>j.verify(tamper),"tampered input");
 const rehash=copy(n.records);rehash[1].payload.result.state.accounts.sma.cash+=1;rehash[1]=j.seal(1,rehash[0].hash,rehash[1].payload);reject(()=>j.verify(rehash),"rehashed incorrect output");
 reject(()=>j.verify([n.records[1]]),"missing genesis");reject(()=>j.verify([r[0],n.records[1],n.records[1]]),"duplicate record");reject(()=>j.canonical({x:Infinity}),"nonfinite");a(j.canonical({b:1,a:2})===j.canonical({a:2,b:1}),"canonical keys");
 const p=j.init({...cfg,mode:"PROSPECTIVE_PAPER"});reject(()=>j.advance(p,{...e,mode:"PROSPECTIVE_PAPER"},t),"clock order");return {checks};
}
export {journal24,tests24};
