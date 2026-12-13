// Single-host, single-writer paper journal. No exchange/network operations.
import {createHash,randomUUID} from "node:crypto";
import {mkdirSync,openSync,closeSync,writeFileSync,readFileSync,readdirSync,fsyncSync,linkSync,unlinkSync} from "node:fs";
import {join} from "node:path";
import {journal24} from "./paper-journal.mjs";
import {init23,paper23} from "./forward-paper.mjs";
export const sha256=s=>createHash("sha256").update(s,"utf8").digest("hex");
export const journal=journal24({init23,paper23},sha256);
const filename=n=>String(n).padStart(8,"0")+".json";
function syncDir(dir){const fd=openSync(dir,"r");try{fsyncSync(fd)}finally{closeSync(fd)}}
function locked(dir,fn){
 mkdirSync(dir,{recursive:true,mode:0o700});
 const path=join(dir,".writer.lock"),fd=openSync(path,"wx",0o600);
 try{writeFileSync(fd,JSON.stringify({pid:process.pid,createdAt:new Date().toISOString()}));fsyncSync(fd);return fn()}
 finally{closeSync(fd);unlinkSync(path);syncDir(dir)}
}
function read(dir){
 const names=readdirSync(dir);
 if(names.some(x=>!/^\d{8}\.json$/.test(x)&&x!==".writer.lock"))throw Error("unexpected file or incomplete write; operator inspection required");
 const files=names.filter(x=>/^\d{8}\.json$/.test(x)).sort();
 const records=files.map((p,i)=>{if(p!==filename(i))throw Error("journal sequence gap");return JSON.parse(readFileSync(join(dir,p),"utf8"))});
 if(records.length)journal.verify(records);return records;
}
function persist(dir,record){
 const tmp=join(dir,".pending-"+randomUUID()),dest=join(dir,filename(record.seq)),fd=openSync(tmp,"wx",0o600);
 try{writeFileSync(fd,journal.canonical(record)+"\n");fsyncSync(fd)}finally{closeSync(fd)}
 // Atomic no-clobber publication on same local filesystem; fail closed on abandoned pending file.
 linkSync(tmp,dest);syncDir(dir);unlinkSync(tmp);syncDir(dir);
}
export function createSession(dir,config){
 return locked(dir,()=>{if(read(dir).length)throw Error("session exists");const records=journal.init(config);persist(dir,records[0]);return journal.verify(records)});
}
export function inspectSession(dir){return locked(dir,()=>journal.verify(read(dir)))}
export function advanceSession(dir,event){
 return locked(dir,()=>{const records=read(dir);const result=journal.advance(records,event,Date.now());if(result.appended)persist(dir,result.records.at(-1));return {state:result.state,appended:result.appended,head:result.records.at(-1).hash}});
}
// No automatic stale-lock removal. A crash requires operator inspection; never silently truncate.
