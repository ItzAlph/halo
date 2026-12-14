// Phase 32: end-to-end private replay tests; all inputs generated, no market data.
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,readFileSync,rmSync,mkdirSync,existsSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
const hash=s=>createHash("sha256").update(s,"utf8").digest("hex"),day=86400000,start=Date.UTC(2025,0,1),end=start+60*day;
const dir=mkdtempSync(join(tmpdir(),"aurora-replication-"));
const script=fileURLToPath(new URL("run-private-replication.mjs",import.meta.url));
let checks=0;
try{
 const files={};for(const asset of ["BTC","ETH"]){const raw=Array.from({length:426},(_,i)=>{const price=100+(asset==="BTC"?i:0.25*i);return [(start-365*day+i*day)/1000,price,price+1,price-1,price,2,10].join(",")}).join("\n")+"\n";const path=join(dir,asset+".csv");writeFileSync(path,raw);files[asset]={raw,path};}
 const manifest={version:1,sourceClass:"SYNTHETIC_FIXTURE",venue:"Kraken",marketType:"spot",quote:"USD",intervalMinutes:1440,purpose:"internalResearch",studyKind:"VENUE_REPLICATION",start:"2025-01-01",end:"2025-03-02",rights:{reference:"SYNTHETIC_FIXTURE_ONLY",reviewer:"fixture",reviewed:true,reviewDate:"2025-01-01",expires:null,scopes:{internalResearch:true,commercialResearch:false,modelTraining:false,derivedPublication:false,liveUse:false}},files:["BTC","ETH"].map(asset=>({asset,symbol:asset==="BTC"?"XBTUSD":"ETHUSD",sourceRevision:"SYNTHETIC_FIXTURE_ONLY",sourceUrl:"https://example.invalid/fixture",sha256:hash(files[asset].raw)}))};
 const mp=join(dir,"manifest.json"),out=join(dir,"result.json"),save=m=>writeFileSync(mp,JSON.stringify(m)),run=(dest=out)=>spawnSync(process.execPath,[script,mp,files.BTC.path,files.ETH.path,dest],{encoding:"utf8",timeout:10000});
 save(manifest);let r=run();assert.equal(r.status,0,r.stderr);checks++;
 const report=JSON.parse(readFileSync(out,"utf8"));assert.equal(report.results.length,16);checks++;
 assert.equal(report.status,"SYNTHETIC_END_TO_END_ONLY");assert.equal(report.sourceClass,"SYNTHETIC_FIXTURE");checks++;
 assert.deepEqual([...new Set(report.results.map(x=>x.arm))].sort(),["cash","momentum","passive","sma"]);checks++;
 assert.ok(report.results.filter(x=>x.arm==="cash").every(x=>x.return===0));checks++;
 assert.ok(report.results.filter(x=>x.arm==="momentum").every(x=>x.return>0));checks++;
 assert.equal(report.liveExecutionAllowed,false);assert.equal(report.prospectiveEvidence,false);assert.equal(report.publicDerivedAllowed,false);checks++;
 assert.ok(!Object.hasOwn(report,"data"));assert.ok(!r.stdout.includes("SYNTHETIC_FIXTURE_ONLY"));checks++;
 if(process.platform!=="win32"){assert.equal(statSync(out).mode&0o077,0);checks++}
 const before=readFileSync(out,"utf8");r=run();assert.notEqual(r.status,0);assert.equal(readFileSync(out,"utf8"),before);checks++;
 const badout=join(dir,"bad.json");save({...manifest,purpose:"commercialResearch"});r=run(badout);assert.notEqual(r.status,0);assert.ok(!existsSync(badout));checks++;
 save(manifest);writeFileSync(files.BTC.path,files.BTC.raw+"\n");r=run(badout);assert.notEqual(r.status,0);assert.ok(!existsSync(badout));checks++;writeFileSync(files.BTC.path,files.BTC.raw);
 const git=join(dir,"mock-repo");mkdirSync(git);mkdirSync(join(git,".git"));const gitOut=join(git,"report.json");r=run(gitOut);assert.notEqual(r.status,0);assert.ok(!existsSync(gitOut));checks++;
 console.log(JSON.stringify({checks,qualification:"SYNTHETIC_END_TO_END_ONLY"}));
}finally{rmSync(dir,{recursive:true,force:true})}
