import assert from "node:assert/strict";
import {collect35,replayBundle35} from "./multiasset-collection.mjs";
import {UNIVERSE35,tests35} from "./multiasset-replay.mjs";
import {createHash} from "node:crypto";
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const now=Date.UTC(2026,0,1),clock=()=>now,D=86400000;
const config={start:"2025-01-01",end:"2025-03-02",purpose:"internalResearch",studyKind:"VENUE_REPLICATION",rights:{reference:"fixture only",reviewer:"fixture",reviewed:true,reviewDate:"2025-01-01",expires:null,aiResearchWrittenConsent:true,aiConsentReference:"fixture only",scopes:{internalResearch:true,commercialResearch:false,modelTraining:false,derivedPublication:false,liveUse:false}}};
const requests=[];
const fetcher=async (url,opt)=>{
 const u=new URL(url),symbol=u.pathname.split("/")[2],k=UNIVERSE35.indexOf(symbol.replace("-USD",""));
 assert.equal(u.origin,"https://api.exchange.coinbase.com");assert.equal(opt.method,"GET");assert.ok(k>=0);
 const a=Date.parse(u.searchParams.get("start")),b=Date.parse(u.searchParams.get("end"));assert.ok((b-a)/D<=250);requests.push(symbol);
 return {ok:true,text:async()=>JSON.stringify(Array.from({length:(b-a)/D},(_,i)=>{const t=a+i*D,p=100+(t-Date.UTC(2024,0,1))/D*(k+1)/10;return [t/1000,p-1,p+1,p,p,10]}).reverse())};
};
let checks=0;const a=(v,m)=>{assert.ok(v,m);checks++},bad=async f=>{await assert.rejects(f);checks++};
const b=await collect35(config,{fetcher,clock,fixture:true});
a(requests.length===16&&new Set(requests).size===8,"pagination");
a(b.manifest.files.length===8&&Object.values(b.files).every(s=>s.trim().split("\n").length===427),"full coverage");
a(b.report.status==="SYNTHETIC_REPLAY_ONLY"&&b.report.results.length===20&&!b.report.prospectiveEvidence,"classification");
a(JSON.stringify(replayBundle35(b.manifest,b.files,now))===JSON.stringify(b.report),"reproducible");
await bad(async()=>replayBundle35(b.manifest,{...b.files,BTC:b.files.BTC+"\n"},now));
const missing={...b.files};delete missing.SOL;await bad(async()=>replayBundle35(b.manifest,missing,now));
const count=requests.length;await bad(()=>collect35({...config,rights:{...config.rights,aiResearchWrittenConsent:false}},{fetcher,clock,fixture:true}));a(requests.length===count,"no unauthorized traffic");
const m=JSON.parse(JSON.stringify(b.manifest)),f={...b.files},lines=f.LINK.trim().split("\n");lines.splice(100,1);f.LINK=lines.join("\n")+"\n";m.files.find(x=>x.asset==="LINK").sha256=createHash("sha256").update(f.LINK,"utf8").digest("hex");await bad(async()=>replayBundle35(m,f,now));
const dir=mkdtempSync(join(tmpdir(),"aurora-multiasset-"));
try{
 const cli=fileURLToPath(new URL("run-multiasset-private.mjs",import.meta.url)),out=join(dir,"out.json");
 for(const asset of UNIVERSE35)writeFileSync(join(dir,asset+".csv"),b.files[asset]);
 writeFileSync(join(dir,"manifest.json"),JSON.stringify(b.manifest));
 const run=()=>spawnSync(process.execPath,[cli,"replay",dir,out],{encoding:"utf8",timeout:10000});
 a(run().status!==0&&!existsSync(out),"incomplete bundle blocked");
 writeFileSync(join(dir,"COMPLETE"),"synthetic fixture");
 const r=run();a(r.status===0,r.stderr);a(JSON.parse(readFileSync(out,"utf8")).status==="SYNTHETIC_REPLAY_ONLY","private report label");a(run().status!==0,"no overwrite");
}finally{rmSync(dir,{recursive:true,force:true})}
console.log(JSON.stringify({simulator:tests35().checks,integration:checks,qualification:"MOCK_HTTP_AND_SYNTHETIC_ONLY"}));
