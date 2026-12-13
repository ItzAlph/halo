import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createSession,inspectSession,sha256} from "./paper-store.mjs";
import {tests24} from "./paper-journal.mjs";
import {init23,paper23} from "./forward-paper.mjs";
const core=tests24({init23,paper23},sha256);
const dir=mkdtempSync(join(tmpdir(),"aurora-paper-"));
let checks=0;
try{
 const g=createSession(dir,{venue:"fixture",sourceId:"fixture",mode:"SYNTHETIC"});
 assert.equal(inspectSession(dir).head,g.head);checks++;
 assert.throws(()=>createSession(dir,{venue:"fixture",sourceId:"fixture"}));checks++;
 const lock=join(dir,".writer.lock");writeFileSync(lock,"occupied");assert.throws(()=>inspectSession(dir));checks++;rmSync(lock);
 const pending=join(dir,".pending-fixture");writeFileSync(pending,"partial");assert.throws(()=>inspectSession(dir));checks++;rmSync(pending);
 const path=join(dir,"00000000.json"),record=JSON.parse(readFileSync(path,"utf8"));record.payload.config.capital=42;writeFileSync(path,JSON.stringify(record));assert.throws(()=>inspectSession(dir));checks++;
}finally{rmSync(dir,{recursive:true,force:true})}
console.log(JSON.stringify({core:core.checks,disk:checks}));
