import assert from "node:assert/strict";
import {stream36} from "./coinbase-stream.mjs";
import {tests36} from "./coinbase-stream-state.mjs";
const t=Date.UTC(2026,0,1),rights={reviewed:true,aiResearchWrittenConsent:true,aiConsentReference:"fixture",reviewDate:"2025-12-31",expires:null,scopes:{internalResearch:true}};
let constructed=0,subscriptions=[];
class FakeSocket{
 constructor(url){assert.equal(url,"wss://ws-feed.exchange.coinbase.com");constructed++;this.handlers={};queueMicrotask(()=>this.emit("open",{}))}
 addEventListener(name,fn){this.handlers[name]=fn}
 emit(name,e){this.handlers[name]?.(e)}
 send(raw){subscriptions.push(JSON.parse(raw));queueMicrotask(()=>this.emit("close",{}))}
 close(){}
}
let checks=0;
const a=(v,m)=>{assert.ok(v,m);checks++};
assert.throws(()=>stream36({rights:{...rights,aiResearchWrittenConsent:false},Socket:FakeSocket,clock:()=>t}));a(constructed===0,"consent before connection");
const r=await stream36({rights,products:["BTC-USD"],Socket:FakeSocket,clock:()=>t,durationMs:1000});a(r.reason==="socket closed"&&!r.liveExecutionAllowed,"close invalidation");
a(JSON.stringify(subscriptions[0])===JSON.stringify({type:"subscribe",product_ids:["BTC-USD"],channels:["level2_batch","heartbeat"]}),"public subscription");
class BadSocket extends FakeSocket{send(){queueMicrotask(()=>this.emit("message",{data:"not json"}))}}
await assert.rejects(()=>stream36({rights,products:["BTC-USD"],Socket:BadSocket,clock:()=>t,durationMs:1000}));checks++;
console.log(JSON.stringify({state:tests36().checks,transport:checks,qualification:"MOCK_STREAM_ONLY"}));
