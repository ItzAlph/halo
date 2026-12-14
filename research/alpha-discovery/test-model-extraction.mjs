import assert from "node:assert/strict";
import {DEMO,fixtureProposal41,tests41,proposal41,confirm41} from "./model-evidence-review.mjs";
import {localModel41,endpoint41} from "./local-extraction-model.mjs";
import {audit39,fixture39} from "./autonomous-research.mjs";
let checks=0,calls=0;
const cfg={raw:DEMO,endpoint:"http://127.0.0.1:8080/v1/chat/completions",model:"fixture-model",revision:"fixture-revision",sourcePermissionConfirmed:true};
const proposal=fixtureProposal41(),wrap=p=>JSON.stringify({choices:[{finish_reason:"stop",message:{content:JSON.stringify(p)}}]});
const good=async(url,opt)=>{calls++;assert.equal(url,cfg.endpoint);assert.equal(opt.method,"POST");assert.equal(opt.redirect,"error");assert.equal(JSON.parse(opt.body).messages[1].role,"user");return {ok:true,text:async()=>wrap(proposal)}};
const a=(x,m)=>{assert.ok(x,m);checks++},bad=async f=>{await assert.rejects(f);checks++};
const r=await localModel41({...cfg,fetcher:good});a(calls===1&&!r.revisionVerified&&r.review.status==="SEMANTIC_REVIEW_REQUIRED","proposal only");
const approval={reviewedLines:[1,2,3,4,5],ruleMeaningConfirmed:true,claimMeaningConfirmed:true,testAssumptionsConfirmed:true,sourcePermissionConfirmed:true};
a(audit39(fixture39(),confirm41(r.review,approval).claim).verdict==="CLAIM_NOT_MET_ON_TEST","manual confirmed synthetic audit");
for(const endpoint of ["https://example.com/v1/chat/completions","http://localhost:8080/v1/chat/completions","http://127.0.0.1:8080/v1/chat/completions?x=1","http://user@127.0.0.1:8080/v1/chat/completions","http://127.0.0.1:8080/other"])await bad(()=>localModel41({...cfg,endpoint,fetcher:good}));
await bad(()=>localModel41({...cfg,sourcePermissionConfirmed:false,fetcher:good}));a(calls===1,"blocked before network");
await bad(()=>localModel41({...cfg,fetcher:async()=>({ok:false,status:503})}));
await bad(()=>localModel41({...cfg,fetcher:async()=>({ok:true,text:async()=>JSON.stringify({choices:[{finish_reason:"length",message:{content:"{}"}}]})})}));
await bad(()=>localModel41({...cfg,fetcher:async()=>({ok:true,text:async()=>wrap({...proposal,confirmed:true})})}));
await bad(()=>localModel41({...cfg,fetcher:async()=>({ok:true,text:async()=>"x".repeat(200001)})}));
const cases=[
 {name:"complete paraphrase",source:DEMO,proposal,expected:"SEMANTIC_REVIEW_REQUIRED"},
 {name:"omitted exit",source:DEMO.replace("otherwise cash.",""),proposal:fixtureProposal41(DEMO.replace("otherwise cash.","")),expected:"SEMANTIC_REVIEW_REQUIRED",humanMustReject:true},
 {name:"negated direction",source:DEMO.replace("above the 20-day SMA","below the 20-day SMA"),proposal:fixtureProposal41(DEMO.replace("above the 20-day SMA","below the 20-day SMA")),expected:"SEMANTIC_REVIEW_REQUIRED",humanMustReject:true},
 {name:"extra stop",source:DEMO+"\nUse a 3% stop loss.",proposal,expected:"INCOMPLETE_REVIEW_REQUIRED"},
 {name:"unresolved conflicting claim",source:DEMO,proposal:{...proposal,unresolved:[{line:5,reason:"unclear claim"}]},expected:"INCOMPLETE_REVIEW_REQUIRED"},
 {name:"missing claim",source:DEMO,proposal:{...proposal,fields:proposal.fields.slice(0,4)},expected:"INCOMPLETE_REVIEW_REQUIRED"}
];
const results=cases.map(c=>{const v=proposal41(c.source,c.proposal);a(v.status===c.expected&&!v.automaticCompilationAllowed,c.name);return {name:c.name,status:v.status,humanMustReject:c.humanMustReject===true,autoApproved:false}});
console.log(JSON.stringify({reviewChecks:tests41().checks,adapterAndFixtureChecks:checks,results,qualification:"MOCK_MODEL_ONLY_NOT_EXTRACTION_ACCURACY"}));
