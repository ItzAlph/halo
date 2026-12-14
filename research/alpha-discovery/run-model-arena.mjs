// Private operator-run local inference only. No model download, cloud provider, or orders.
import {arena43,config43} from "./model-arena.mjs";
import {readFileSync,writeFileSync,realpathSync,lstatSync,existsSync} from "node:fs";
import {dirname,resolve,join,basename} from "node:path";
const [cfgArg,outArg,...extra]=process.argv.slice(2);
if(!cfgArg||!outArg||extra.length)throw Error("usage: node run-model-arena.mjs PRIVATE_CONFIG NEW_PRIVATE_REPORT");
function outside(p){for(let d=p;;d=dirname(d)){if(existsSync(join(d,".git")))throw Error("private paths must be outside Git worktrees");if(dirname(d)===d)break}}
const cp=realpathSync(resolve(cfgArg)),st=lstatSync(cp);outside(dirname(cp));if(!st.isFile()||st.size>100000)throw Error("config file");
const parent=realpathSync(dirname(resolve(outArg))),out=join(parent,basename(resolve(outArg)));outside(parent);if(existsSync(out))throw Error("output exists");
const config=JSON.parse(readFileSync(cp,"utf8"));config43(config);
const result=await arena43(config);
writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx",mode:0o600});
console.log("Private arena report written. No automatic model or trading release.");
