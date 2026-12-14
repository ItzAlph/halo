// Local-only fixed-rule venue replication. No download, model training or orders.
import {readFileSync,writeFileSync,realpathSync,existsSync,lstatSync} from "node:fs";
import {resolve,dirname,join,basename} from "node:path";
import {createHash} from "node:crypto";
import {gate31} from "./dataset-intake.mjs";
import {regime30} from "./daily-regime.mjs";
const hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
function privatePath(input,output=false){
 const p=resolve(input),parent=realpathSync(dirname(p)),actual=output?join(parent,basename(p)):realpathSync(p);
 for(let dir=output?parent:dirname(actual);;dir=dirname(dir)){if(existsSync(join(dir,".git")))throw Error("private input/output must be outside Git worktrees");if(dirname(dir)===dir)break;}
 if(output&&existsSync(actual))throw Error("output already exists");
 return actual;
}
const [manifestPath,btcPath,ethPath,outPath,...extra]=process.argv.slice(2);
if(!manifestPath||!btcPath||!ethPath||!outPath||extra.length)throw Error("usage: node run-private-replication.mjs MANIFEST BTC.csv ETH.csv OUTPUT.json");
const load=(path,max)=>{const p=privatePath(path),st=lstatSync(p);if(!st.isFile()||st.size>max)throw Error("input too large or not a regular file");const bytes=readFileSync(p);if(bytes.some(b=>b>127))throw Error("ASCII-only input contract");return bytes.toString("utf8")};
const dest=privatePath(outPath,true),manifest=JSON.parse(load(manifestPath,100000)),files={BTC:load(btcPath,4000000),ETH:load(ethPath,4000000)},checked=gate31(manifest,files,hash,Date.now());
if(checked.purpose==="modelTraining")throw Error("this runner is evaluation only");
const {data,...meta}=checked,r=regime30(data,meta.start,meta.end);
const result={...meta,status:meta.sourceClass==="SYNTHETIC_FIXTURE"?"SYNTHETIC_END_TO_END_ONLY":"PRIVATE_RETROSPECTIVE_REPLICATION_ONLY",engine:"daily-regime-v30",manifestHash:hash(JSON.stringify(manifest)),results:r.out.filter(x=>["cash","passive","sma","momentum"].includes(x.arm)),notes:"Fixed four Phase 19 arms only. Same historical market dates on another venue are not independent economic outcomes. Not prospective or executable evidence."};
writeFileSync(dest,JSON.stringify(result,null,2)+"\n",{flag:"wx",mode:0o600});
console.log("Private report written; no market prices printed or uploaded.");
