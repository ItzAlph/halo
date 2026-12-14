// Local browser smoke test; no user data, external web traffic or dependencies.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawn} from "node:child_process";
import {setTimeout as sleep} from "node:timers/promises";
const files={"/":"index.html","/index.html":"index.html","/style.css":"style.css","/app.mjs":"app.mjs","/research-core.mjs":"research-core.mjs","/transcript-extractor.mjs":"transcript-extractor.mjs"};
const types={html:"text/html",css:"text/css",mjs:"text/javascript"};
const server=createServer((req,res)=>{const name=files[req.url];if(!name){res.writeHead(404);res.end();return}res.writeHead(200,{"Content-Type":types[name.split(".").at(-1)]});res.end(readFileSync(new URL(name,import.meta.url)))});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const profile=mkdtempSync(join(tmpdir(),"aurora-browser-")),chrome=process.env.CHROME_BIN??"/usr/bin/google-chrome",proc=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--remote-debugging-port=0","--user-data-dir="+profile,"--window-size=1280,1000","about:blank"],{stdio:"ignore",detached:true});
let ws,spawnError;proc.on("error",e=>spawnError=e);
async function until(f,limit=300){for(let i=0;i<limit;i++){if(spawnError)throw spawnError;const x=await f();if(x)return x;await sleep(100)}throw Error("browser timeout")}
try{
 const portFile=join(profile,"DevToolsActivePort");await until(()=>existsSync(portFile));const port=readFileSync(portFile,"utf8").split("\n")[0];
 const page=await until(async()=>{try{return (await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(x=>x.type==="page")}catch{return null}});
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});
 let next=0;const pending=new Map();ws.addEventListener("message",e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(m.error.message)):resolve(m.result)}});
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>{const r=await cmd("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error("browser eval failed");return r.result.value};
 await cmd("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"});
 await until(()=>ev("document.querySelector('#strategy')?.options.length===6"));assert.match(await ev("document.title"),/ProfitQuarry/);
 const click=id=>ev("document.getElementById("+JSON.stringify(id)+").click();true");
 const change=(id,value)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('change'));return true})()");
 let checks=0;
 await click("run");await until(()=>ev("document.getElementById('error').textContent.includes('confirm')"));checks++;
 await click("confirmed");await click("run");await until(()=>ev("!document.getElementById('export').disabled"));assert.match(await ev("document.getElementById('report').textContent"),/CLAIM NOT MET ON TEST/);checks++;
 assert.match(await ev("document.getElementById('classification').textContent"),/SYNTHETIC DEMO/);checks++;
 await cmd("Page.enable");const shot=await cmd("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});writeFileSync("audit-demo.png",Buffer.from(shot.data,"base64"));
 await change("claim-source","transcript");await click("load-example");await click("extract");await until(()=>ev("document.getElementById('error').textContent.includes('permission')"));checks++;
 await click("transcript-rights");await click("extract");await until(()=>ev("document.getElementById('extraction').textContent.includes('READY FOR CONFIRMATION')"));checks++;
 await click("confirmed");await click("run");await until(()=>ev("!document.getElementById('export').disabled"));assert.match(await ev("document.getElementById('report').textContent"),/Transcript-linked hypothetical audit/);checks++;
 const shot3=await cmd("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});writeFileSync("transcript-demo.png",Buffer.from(shot3.data,"base64"));
 await ev("(()=>{const x=document.getElementById('transcript');x.value+='\\nUse 10x leverage';x.dispatchEvent(new Event('input'));return true})()");assert.equal(await ev("document.getElementById('export').disabled"),true);checks++;
 await click("transcript-rights");await click("extract");await until(()=>ev("document.getElementById('extraction').textContent.includes('INSUFFICIENT SPECIFICATION')"));checks++;
 await click("confirmed");await click("run");await until(()=>ev("document.getElementById('error').textContent.includes('Extract complete')"));checks++;
 await change("mode","discover");await click("run");await until(()=>ev("!document.getElementById('export').disabled"));assert.match(await ev("document.getElementById('report').textContent"),/Development ledger/);checks++;
 const shot2=await cmd("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});writeFileSync("discovery-demo.png",Buffer.from(shot2.data,"base64"));
 await change("source","local");await click("run");await until(()=>ev("document.getElementById('error').textContent.includes('permission')"));checks++;
 assert.equal(await ev("document.getElementById('export').disabled"),true);checks++;
 console.log(JSON.stringify({browserChecks:checks,qualification:"SYNTHETIC_BROWSER_ONLY"}));
}finally{try{ws?.close()}catch{};try{process.kill(-proc.pid,"SIGTERM")}catch{};await sleep(300);try{process.kill(-proc.pid,"SIGKILL")}catch{};server.closeAllConnections();await new Promise(r=>server.close(r));try{rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100})}catch(e){console.warn("Ephemeral runner profile cleanup:",e.code)}}
