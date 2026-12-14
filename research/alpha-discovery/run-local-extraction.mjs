// Private operator-invoked inference; no deployment, no orders.
import {localModel41} from "./local-extraction-model.mjs";
import {readFileSync,writeFileSync,realpathSync,lstatSync,existsSync} from "node:fs";
import {dirname,resolve,join,basename} from "node:path";
import {createHash} from "node:crypto";
const [configArg,sourceArg,outArg,...extra]=process.argv.slice(2);
if(!configArg||!sourceArg||!outArg||extra.length)throw Error("usage: node run-local-extraction.mjs PRIVATE_CONFIG PRIVATE_SOURCE NEW_PRIVATE_PROPOSAL");
function outside(p){for(let d=p;;d=dirname(d)){if(existsSync(join(d,".git")))throw Error("private paths must be outside Git worktrees");if(dirname(d)===d)break}}
function load(arg,max){const p=realpathSync(resolve(arg));outside(dirname(p));const st=lstatSync(p);if(!st.isFile()||st.size>max)throw Error("invalid private input");return readFileSync(p,"utf8")}
const config=JSON.parse(load(configArg,100000)),raw=load(sourceArg,80000),parent=realpathSync(dirname(resolve(outArg))),out=join(parent,basename(resolve(outArg)));outside(parent);if(existsSync(out))throw Error("output exists");
const {endpoint,model,revision,sourcePermissionConfirmed}=config;
const r=await localModel41({raw,endpoint,model,revision,sourcePermissionConfirmed});
const output={version:"profitquarry-proposal-bundle-v41",sourceSha256:createHash("sha256").update(raw,"utf8").digest("hex"),model:r.model,revision:r.revision,revisionVerified:false,proposal:r.proposal,qualification:r.qualification};
writeFileSync(out,JSON.stringify(output,null,2)+"\n",{flag:"wx",mode:0o600});
console.log("Private unconfirmed model proposal written. Human semantic review required.");
