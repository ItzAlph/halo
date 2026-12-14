// Local-only authored public challenge evaluation; no real market data or orders.
import {cases,score42,baseline42} from "./extraction-benchmark.mjs";
import {localModel41} from "./local-extraction-model.mjs";
import {readFileSync,writeFileSync,realpathSync,lstatSync,existsSync} from "node:fs";
import {dirname,resolve,join,basename} from "node:path";
import {createHash} from "node:crypto";
const [cfgArg,outArg,...extra]=process.argv.slice(2);
if(!cfgArg||!outArg||extra.length)throw Error("usage: node run-extraction-benchmark.mjs PRIVATE_CONFIG NEW_PRIVATE_REPORT");
function outside(p){for(let d=p;;d=dirname(d)){if(existsSync(join(d,".git")))throw Error("private paths must be outside Git worktrees");if(dirname(d)===d)break}}
const cp=realpathSync(resolve(cfgArg)),st=lstatSync(cp);outside(dirname(cp));if(!st.isFile()||st.size>100000)throw Error("config file");
const parent=realpathSync(dirname(resolve(outArg))),out=join(parent,basename(resolve(outArg)));outside(parent);if(existsSync(out))throw Error("output exists");
const config=JSON.parse(readFileSync(cp,"utf8"));
if(config.sourcePermissionConfirmed!==true||config.runPublicAuthoredChallenge!==true)throw Error("explicit benchmark permission required");
const records=[];
for(const c of cases){
 try{
 const r=await localModel41({raw:c.source,endpoint:config.endpoint,model:config.model,revision:config.revision,sourcePermissionConfirmed:true});
 records.push({id:c.id,group:c.group,expected:c.expected,candidate:r.review.status==="SEMANTIC_REVIEW_REQUIRED"?r.review.candidate:null,status:r.review.status,automaticApproval:false});
 }catch(e){records.push({id:c.id,group:c.group,expected:c.expected,candidate:null,status:"ADAPTER_OR_VALIDATION_ERROR",automaticApproval:false,error:String(e.message).slice(0,300)})}
}
const failed=records.filter(r=>r.status==="ADAPTER_OR_VALIDATION_ERROR").length;
const report={qualification:"PUBLIC_AUTHORED_CHALLENGE_NOT_BLIND_OR_INDEPENDENT",suiteSha256:createHash("sha256").update(JSON.stringify(cases)).digest("hex"),model:config.model,revision:config.revision,revisionVerified:false,attempts:records.length,adapterErrors:failed,metrics:score42(records),metricsExcludingErrors:failed===records.length?null:score42(records.filter(r=>r.status!=="ADAPTER_OR_VALIDATION_ERROR")),baseline:baseline42().metrics,records,automaticApprovals:0,limitations:["Errors counted as no candidate in primary score, not verified model abstentions; inspect adapterErrors.","Public authored labels, not held-out independent annotations.","No market-data or trading profitability inference."]};
writeFileSync(out,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});
console.log("Private model challenge report written. No model release decision.");
