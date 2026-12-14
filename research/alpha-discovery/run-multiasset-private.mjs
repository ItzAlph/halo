// Operator-run local collection, no upload or orders.
import {collect35,replayBundle35} from "./multiasset-collection.mjs";
import {UNIVERSE35} from "./multiasset-replay.mjs";
import {readFileSync,writeFileSync,realpathSync,existsSync,lstatSync,mkdirSync,rmSync} from "node:fs";
import {dirname,resolve,basename,join} from "node:path";
const [mode,inputArg,outputArg,...extra]=process.argv.slice(2);
if(!["collect","replay"].includes(mode)||!inputArg||!outputArg||extra.length)throw Error("usage: node run-multiasset-private.mjs collect PRIVATE_CONFIG NEW_DIRECTORY | replay PRIVATE_BUNDLE NEW_REPORT");
function outsideGit(p){for(let d=p;;d=dirname(d)){if(existsSync(join(d,".git")))throw Error("private paths must be outside Git worktrees");if(dirname(d)===d)break}}
const input=realpathSync(resolve(inputArg)),parent=realpathSync(dirname(resolve(outputArg))),output=join(parent,basename(resolve(outputArg)));
outsideGit(mode==="collect"?dirname(input):input);outsideGit(parent);if(existsSync(output))throw Error("output exists");
function load(p,max){const st=lstatSync(p);if(!st.isFile()||st.size>max)throw Error("invalid private file");return readFileSync(p,"utf8")}
const save=(p,s)=>writeFileSync(p,s,{flag:"wx",mode:0o600}),json=x=>JSON.stringify(x,null,2)+"\n";
if(mode==="collect"){
 const b=await collect35(JSON.parse(load(input,100000)));mkdirSync(output,{mode:0o700});
 try{for(const a of UNIVERSE35)save(join(output,a+".csv"),b.files[a]);save(join(output,"manifest.json"),json(b.manifest));save(join(output,"receipt.json"),json(b.receipt));save(join(output,"report.json"),json(b.report));save(join(output,"COMPLETE"),"Input contract verified; not release qualification.\n")}catch(e){rmSync(output,{recursive:true,force:true});throw e}
}else{
 load(join(input,"COMPLETE"),1000);const m=JSON.parse(load(join(input,"manifest.json"),100000)),files=Object.fromEntries(UNIVERSE35.map(a=>[a,load(join(input,a+".csv"),4000000)]));save(output,json(replayBundle35(m,files)));
}
console.log("Private multi-asset operation completed. No prices printed.");
