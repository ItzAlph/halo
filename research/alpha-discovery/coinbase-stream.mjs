// Bounded, operator-invoked read-only WebSocket diagnostic. No automatic trading or persistence.
import {requireConsent33} from "./coinbase-capture.mjs";
import {PRODUCTS,init36,invalidate36,apply36,quotes36} from "./coinbase-stream-state.mjs";
import {microstructure37} from "./microstructure.mjs";
const URL36="wss://ws-feed.exchange.coinbase.com";
export function stream36({rights,products=PRODUCTS,durationMs=15000,clock=Date.now,Socket=globalThis.WebSocket,onDiagnostic=()=>{},includeMicrostructure=false}){
 requireConsent33(rights,clock());
 if(!Number.isSafeInteger(durationMs)||durationMs<1000||durationMs>60000||typeof Socket!=="function"||typeof onDiagnostic!=="function"||typeof includeMicrostructure!=="boolean")throw Error("invalid bounded diagnostic config");
 const state=init36(products);
 return new Promise((resolve,reject)=>{
 let socket,done=false,opened=false,observations=0,heartbeatTimer,deadline;
 const finish=(reason,error)=>{if(done)return;done=true;clearInterval(heartbeatTimer);clearTimeout(deadline);invalidate36(state,reason);try{socket?.close()}catch{};const result={status:"ENDED_DIAGNOSTIC_ONLY",reason,observations,liveExecutionAllowed:false,prospectiveEvidence:false};if(error)reject(error);else resolve(result)};
 try{socket=new Socket(URL36)}catch(e){finish("connect failure",e);return}
 deadline=setTimeout(()=>finish("bounded duration elapsed"),durationMs);
 heartbeatTimer=setInterval(()=>{if(done)return;try{requireConsent33(rights,clock());const q=quotes36(state,clock());onDiagnostic(includeMicrostructure?{...q,microstructure:microstructure37(state,q.observedTs??clock())}:q);if(q.status==="DIAGNOSTIC_ONLY")observations++}catch(e){finish("diagnostic or consent failure",e)}},1000);
 socket.addEventListener("open",()=>{if(done)return;try{requireConsent33(rights,clock());opened=true;socket.send(JSON.stringify({type:"subscribe",product_ids:[...state.products],channels:["level2_batch","heartbeat"]}))}catch(e){finish("subscribe failure",e)}});
 socket.addEventListener("message",e=>{if(done)return;try{requireConsent33(rights,clock());if(!opened||typeof e.data!=="string"||e.data.length>20000000)throw Error("unsupported or oversized message");apply36(state,JSON.parse(e.data),clock())}catch(err){finish("invalid stream; fresh connection required",err)}});
 socket.addEventListener("error",()=>finish("socket error",Error("WebSocket error")));
 socket.addEventListener("close",()=>finish("socket closed"));
 });
}
