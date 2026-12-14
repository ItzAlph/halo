// Phase 43: comparable local-model evaluation; public authored challenge, not blind accuracy.
import {cases,baseline42} from "./extraction-benchmark.mjs";
import {endpoint41,request41} from "./local-extraction-model.mjs";
import {proposal41} from "./model-evidence-review.mjs";
import {createHash} from "node:crypto";
import {performance} from "node:perf_hooks";
const SUITE_HASH=createHash("sha256").update(JSON.stringify(cases)).digest("hex");
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const same=(a,b)=>!!a&&!!b&&a.id===b.id&&a.metric===b.metric&&a.minimum===b.minimum&&a.confirmed===false;
const quantile=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(p*a.length)-1]:null;
function config43(c){
 if(!c||c.runPublicAuthoredChallenge!==true||c.sourcePermissionConfirmed!==true||!Array.isArray(c.models)||c.models.length<1||c.models.length>4)throw Error("explicit authorized challenge and 1–4 models required");
 const ids=new Set();
 for(const m of c.models){
  if(!m||typeof m.id!=="string"||!/^[a-zA-Z0-9_-]{1,40}$/.test(m.id)||ids.has(m.id)||typeof m.model!=="string"||!m.model.trim()||m.model.length>200||typeof m.revision!=="string"||!m.revision.trim()||m.revision.length>200)throw Error("unique model ID and attested revision required");
  ids.add(m.id);endpoint41(m.endpoint);
  if(m.ratesUsdPerMillion!==undefined&&(!m.ratesUsdPerMillion||!finite(m.ratesUsdPerMillion.input)||!finite(m.ratesUsdPerMillion.output)))throw Error("invalid operator-supplied rates");
 }
}
function usage43(u){
 if(!u||!Number.isSafeInteger(u.prompt_tokens)||u.prompt_tokens<0||!Number.isSafeInteger(u.completion_tokens)||u.completion_tokens<0||!Number.isSafeInteger(u.total_tokens)||u.total_tokens!==u.prompt_tokens+u.completion_tokens)return null;
 return {input:u.prompt_tokens,output:u.completion_tokens,total:u.total_tokens};
}
async function attempt43(m,c,{fetcher=fetch,clock=()=>performance.now()}={}){
 const start=clock();let usage=null,reportedModel=null,status="ERROR",candidate=null,error=null;
 try{
  const res=await fetcher(endpoint41(m.endpoint),{method:"POST",redirect:"error",headers:{"content-type":"application/json"},body:JSON.stringify(request41(c.source,m.model)),signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error("HTTP "+res.status);
  const raw=await res.text();if(raw.length>200000)throw Error("response exceeds cap");
  const x=JSON.parse(raw);usage=usage43(x.usage);reportedModel=typeof x.model==="string"?x.model.slice(0,200):null;
  if(!Array.isArray(x.choices)||x.choices.length!==1||x.choices[0]?.finish_reason!=="stop"||typeof x.choices[0]?.message?.content!=="string"||x.choices[0].message.tool_calls?.length)throw Error("unsupported completion");
  const review=proposal41(c.source,JSON.parse(x.choices[0].message.content));
  status=review.status;candidate=status==="SEMANTIC_REVIEW_REQUIRED"?review.candidate:null;
 }catch(e){error=String(e.message).slice(0,180)}
 const latencyMs=clock()-start;if(!finite(latencyMs))throw Error("invalid monotonic clock");
 return {caseId:c.id,group:c.group,expected:c.expected,status,candidate,error,latencyMs,usage,reportedModel,automaticApproval:false};
}
function summarize43(records,rates){
 if(!records.length)throw Error("no attempts");
 const count={correct:0,wrong:0,missed:0,correctAbstention:0,falseAccept:0,errors:0,supported:0,unsupported:0};
 for(const r of records){
  const expected=r.expected;count[expected?"supported":"unsupported"]++;
  if(r.status==="ERROR"){count.errors++;continue}
  if(expected){if(!r.candidate)count.missed++;else if(same(r.candidate,expected))count.correct++;else count.wrong++}
  else if(r.candidate)count.falseAccept++;else count.correctAbstention++;
 }
 const completed=records.length-count.errors,proposed=count.correct+count.wrong+count.falseAccept,known=records.filter(x=>x.usage!==null);
 const input=known.reduce((s,x)=>s+x.usage.input,0),output=known.reduce((s,x)=>s+x.usage.output,0);
 const estimatedCostUsd=rates&&known.length===records.length?(input*rates.input+output*rates.output)/1000000:null;
 return {...count,total:records.length,completed,exactDecisionAccuracy:(count.correct+count.correctAbstention)/records.length,candidatePrecision:proposed?count.correct/proposed:null,supportedRecall:count.supported?count.correct/count.supported:null,unsupportedAbstention:count.unsupported?count.correctAbstention/count.unsupported:null,latencyMs:{p50:quantile(records.map(x=>x.latencyMs),.5),p95:quantile(records.map(x=>x.latencyMs),.95),total:records.reduce((s,x)=>s+x.latencyMs,0)},usage:{reportedAttempts:known.length,totalAttempts:records.length,inputKnown:input,outputKnown:output,complete:known.length===records.length},estimatedCostUsd,costQualification:estimatedCostUsd===null?"UNKNOWN_INCOMPLETE_USAGE_OR_RATES":"OPERATOR_RATE_ESTIMATE_NOT_BILLING",eligibleForComparison:count.errors===0,automaticApprovals:0};
}
async function arena43(config,{fetcher=fetch,clock=()=>performance.now(),fixture=false}={}){
 config43(config);const models=config.models,records=new Map(models.map(m=>[m.id,[]]));
 // Rotate starting model each case; single sequential request, no concurrency.
 for(let i=0;i<cases.length;i++)for(let j=0;j<models.length;j++){
  const m=models[(i+j)%models.length];records.get(m.id).push(await attempt43(m,cases[i],{fetcher,clock}));
 }
 const reports=models.map(m=>({id:m.id,model:m.model,revision:m.revision,revisionVerified:false,metrics:summarize43(records.get(m.id),m.ratesUsdPerMillion),records:records.get(m.id)}));
 const comparable=reports.filter(r=>r.metrics.eligibleForComparison).sort((a,b)=>a.metrics.falseAccept-b.metrics.falseAccept||b.metrics.exactDecisionAccuracy-a.metrics.exactDecisionAccuracy||a.id.localeCompare(b.id));
 return {version:"profitquarry-model-arena-v43",qualification:fixture?"MOCK_HTTP_ONLY":"OPERATOR_LOCAL_RUNTIME_PUBLIC_AUTHORED_CHALLENGE",suiteSha256:SUITE_HASH,casesPerModel:cases.length,baseline:baseline42().metrics,models:reports,comparisonOrder:comparable.map(x=>x.id),rankingRule:"fewest unsupported candidates, then all-attempt exact accuracy, then ID; no release selection",automaticApprovals:0,liveExecutionAllowed:false,limitations:["Public authored challenge, not independent holdout.","Adapter errors are neither correct abstentions nor correct decisions.","Latency includes transport and validation; sequential local machine conditions differ.","Token counts and model names are server-reported, not independently verified; estimated cost excludes hardware/electricity."]};
}
export {SUITE_HASH,config43,usage43,attempt43,summarize43,arena43};
