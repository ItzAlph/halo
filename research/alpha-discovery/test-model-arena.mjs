import assert from "node:assert/strict";
import {createServer} from "node:http";
import {cases} from "./extraction-benchmark.mjs";
import {extract40} from "./transcript-extractor.mjs";
import {source41} from "./model-evidence-review.mjs";
import {arena43,config43,usage43,summarize43} from "./model-arena.mjs";
let checks=0;const a=(v,m)=>{assert.ok(v,m);checks++};
const clone=x=>JSON.parse(JSON.stringify(x));
const requests=[];
function proposal(source,candidate){
 if(!candidate)return {fields:[],unresolved:[{line:source41(source)[0].line,reason:"mock abstention"}]};
 const lines=source41(source),values=["daily","long_cash_full","next_open",candidate.id,{metric:candidate.metric,minimum:candidate.minimum}];
 return {fields:["timeframe","position","execution","id","claim"].map((field,i)=>({field,value:values[i],citations:[{line:lines[i].line,start:0,end:lines[i].text.length,quote:lines[i].text}]})),unresolved:[]};
}
const server=createServer(async(req,res)=>{
 try{
 assert.equal(req.method,"POST");assert.equal(req.url,"/v1/chat/completions");
 const chunks=[];for await(const chunk of req)chunks.push(chunk);
 const body=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 assert.equal(body.temperature,0);assert.equal(body.messages.length,2);
 const source=JSON.parse(body.messages[1].content).sourceLines.map(l=>l.text).join("\n");
 const c=cases.find(x=>source41(x.source).map(l=>l.text).join("\n")===source);assert.ok(c);
 requests.push({id:body.model,caseId:c.id});
 if(body.model==="broken"&&c.id==="intraday"){res.writeHead(503);res.end();return}
 const wrong=["missing-exit","wrong-direction","intraday","different-execution"].includes(c.id);
 const candidate=body.model==="overconfident"&&wrong?{id:"sma20",metric:"winRate",minimum:.9}:extract40(c.source).claim;
 const payload={model:body.model,choices:[{finish_reason:"stop",message:{content:JSON.stringify(proposal(source,candidate))}}]};
 if(body.model!=="overconfident")payload.usage={prompt_tokens:100,completion_tokens:20,total_tokens:120};
 res.setHeader("content-type","application/json");res.end(JSON.stringify(payload));
 }catch(e){res.writeHead(500);res.end(String(e.message))}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
try{
 const endpoint="http://127.0.0.1:"+server.address().port+"/v1/chat/completions";
 const config={runPublicAuthoredChallenge:true,sourcePermissionConfirmed:true,models:["strict","overconfident","broken"].map(id=>({id,endpoint,model:id,revision:"synthetic-fixture",ratesUsdPerMillion:{input:1,output:2}}))};
 const duplicate=clone(config);duplicate.models[1].id="strict";assert.throws(()=>config43(duplicate));checks++;
 const external=clone(config);external.models[0].endpoint="https://example.com/v1/chat/completions";assert.throws(()=>config43(external));checks++;
 const denied=clone(config);denied.sourcePermissionConfirmed=false;assert.throws(()=>config43(denied));checks++;
 a(usage43({prompt_tokens:1,completion_tokens:2,total_tokens:4})===null,"inconsistent usage");
 const r=await arena43(config,{fixture:true}),[strict,over,broken]=r.models.map(x=>x.metrics);
 a(requests.length===75&&r.casesPerModel===25,"all attempts");
 a(requests.slice(0,6).map(x=>x.id).join(",")==="strict,overconfident,broken,overconfident,broken,strict","rotating order");
 a(strict.correct===7&&strict.correctAbstention===12&&strict.errors===0,"strict baseline parity");
 a(over.falseAccept===4&&over.correctAbstention===8,"semantic errors surfaced");
 a(broken.errors===1&&broken.correctAbstention===11&&broken.exactDecisionAccuracy===18/25,"error not correct abstention");
 a(r.comparisonOrder.join(",")==="strict,overconfident","errors excluded, safety first");
 a(strict.usage.complete&&Math.abs(strict.estimatedCostUsd-.0035)<1e-12,"estimated token cost");
 a(over.estimatedCostUsd===null&&!over.usage.complete&&broken.estimatedCostUsd===null,"unknown usage not free");
 a(r.models.every(x=>x.metrics.latencyMs.p95>=x.metrics.latencyMs.p50&&x.records.every(z=>!z.automaticApproval)),"latency and no approval");
 a(!r.liveExecutionAllowed&&r.qualification==="MOCK_HTTP_ONLY","fixture qualification");
 const all=summarize43([{expected:null,status:"ERROR",candidate:null,latencyMs:1,usage:null}],undefined);a(all.exactDecisionAccuracy===0&&all.unsupportedAbstention===0&&all.estimatedCostUsd===null,"all errors");
 const stable={qualification:r.qualification,casesPerModel:r.casesPerModel,comparisonOrder:r.comparisonOrder,models:r.models.map(({id,metrics:m})=>({id,correct:m.correct,missed:m.missed,correctAbstention:m.correctAbstention,falseAccept:m.falseAccept,errors:m.errors,exactDecisionAccuracy:m.exactDecisionAccuracy,estimatedCostUsd:m.estimatedCostUsd})),automaticApprovals:0};
 console.log(JSON.stringify({phase43:checks,stable}));
}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
