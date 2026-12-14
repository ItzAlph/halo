// ProfitQuarry v41: untrusted model proposals, exact source references, human review required.
import {RULES} from "./transcript-extractor.mjs";
const FIELDS=["id","timeframe","position","execution","claim"],IDS=RULES.map(x=>x[0]);
const LIMIT=20000,plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
function exactKeys(o,keys){return plain(o)&&Object.keys(o).sort().join("|")===[...keys].sort().join("|")}
function source41(raw){
 if(typeof raw!=="string"||!raw.trim()||raw.length>LIMIT)throw Error("invalid source length");
 const lines=raw.split(/\r?\n/).map((text,i)=>({line:i+1,text})).filter(x=>x.text.trim());
 if(lines.length>300)throw Error("too many source lines");return lines;
}
function value41(field,v){
 if(field==="id")return IDS.includes(v);
 if(field==="timeframe")return v==="daily";
 if(field==="position")return v==="long_cash_full";
 if(field==="execution")return v==="next_open";
 return field==="claim"&&exactKeys(v,["metric","minimum"])&&["return","winRate"].includes(v.metric)&&typeof v.minimum==="number"&&Number.isFinite(v.minimum)&&v.minimum>=0&&v.minimum<=(v.metric==="winRate"?1:100);
}
function proposal41(raw,proposal){
 const lines=source41(raw),byLine=new Map(lines.map(l=>[l.line,l.text]));
 if(!exactKeys(proposal,["fields","unresolved"])||!Array.isArray(proposal.fields)||proposal.fields.length>5||!Array.isArray(proposal.unresolved)||proposal.unresolved.length>300)throw Error("invalid proposal schema");
 const found=new Map(),covered=new Set(),evidence=[];
 for(const item of proposal.fields){
 if(!exactKeys(item,["field","value","citations"])||!FIELDS.includes(item.field)||found.has(item.field)||!value41(item.field,item.value)||!Array.isArray(item.citations)||!item.citations.length||item.citations.length>8)throw Error("invalid or conflicting field");
 const seen=new Set();for(const c of item.citations){
 if(!exactKeys(c,["line","start","end","quote"])||!Number.isSafeInteger(c.line)||!Number.isSafeInteger(c.start)||!Number.isSafeInteger(c.end)||typeof c.quote!=="string"||!c.quote.trim()||!byLine.has(c.line)||c.start<0||c.end<=c.start||c.end>byLine.get(c.line).length||byLine.get(c.line).slice(c.start,c.end)!==c.quote)throw Error("citation not exact source span");
 const key=[c.line,c.start,c.end].join(":");if(seen.has(key))throw Error("duplicate citation");seen.add(key);covered.add(c.line);evidence.push({field:item.field,...c});
 }found.set(item.field,item.value);
 }
 const unresolved=[];for(const u of proposal.unresolved){if(!exactKeys(u,["line","reason"])||!byLine.has(u.line)||typeof u.reason!=="string"||!u.reason.trim()||u.reason.length>300)throw Error("invalid unresolved item");unresolved.push({line:u.line,reason:u.reason})}
 const missing=FIELDS.filter(f=>!found.has(f)),uncovered=lines.filter(l=>!covered.has(l.line)).map(l=>l.line);
 const candidate=missing.length?null:{id:found.get("id"),...found.get("claim"),confirmed:false};
 return {version:"profitquarry-model-review-v41",status:missing.length||unresolved.length||uncovered.length?"INCOMPLETE_REVIEW_REQUIRED":"SEMANTIC_REVIEW_REQUIRED",candidate,evidence,missing,uncovered,unresolved,sourceLines:lines,semanticVerified:false,automaticCompilationAllowed:false,liveExecutionAllowed:false,limitations:["Exact citation verifies text presence, not meaning or completeness.","Every source line and normalized rule requires human semantic review.","Never treat model output as a confirmed claim."]};
}
// Manual approval is a separate, explicit action; no model response can approve itself.
function confirm41(review,approval){
 if(!review||review.status!=="SEMANTIC_REVIEW_REQUIRED"||!review.candidate||review.missing.length||review.uncovered.length||review.unresolved.length)throw Error("incomplete proposal cannot be approved");
 if(!exactKeys(approval,["reviewedLines","ruleMeaningConfirmed","claimMeaningConfirmed","testAssumptionsConfirmed","sourcePermissionConfirmed"])||!["ruleMeaningConfirmed","claimMeaningConfirmed","testAssumptionsConfirmed","sourcePermissionConfirmed"].every(k=>approval[k]===true)||!Array.isArray(approval.reviewedLines)||approval.reviewedLines.length!==review.sourceLines.length||new Set(approval.reviewedLines).size!==approval.reviewedLines.length||review.sourceLines.some(l=>!approval.reviewedLines.includes(l.line)))throw Error("explicit human review required");
 return {claim:{...review.candidate,confirmed:true},qualification:"USER_ATTESTED_SEMANTIC_REVIEW_NOT_INDEPENDENT_VERIFICATION",liveExecutionAllowed:false};
}
const DEMO=["I use daily bars only.","All capital is either long or in cash.","Orders execute at the next open.","Stay long when the completed close is above the 20-day SMA, otherwise cash.","I claim a win rate of at least 90%."].join("\n");
function fixtureProposal41(raw=DEMO){const lines=source41(raw),values=["daily","long_cash_full","next_open","sma20",{metric:"winRate",minimum:.9}],fields=["timeframe","position","execution","id","claim"];return {fields:fields.map((field,i)=>({field,value:values[i],citations:[{line:lines[i].line,start:0,end:lines[i].text.length,quote:lines[i].text}]})),unresolved:[]}}
function tests41(){
 let checks=0;const a=(v,m)=>{if(!v)throw Error(m);checks++},bad=f=>{let rejected=false;try{f()}catch{rejected=true}a(rejected,"expected rejection")},copy=x=>JSON.parse(JSON.stringify(x));
 const p=fixtureProposal41(),r=proposal41(DEMO,p);a(r.status==="SEMANTIC_REVIEW_REQUIRED"&&!r.candidate.confirmed&&!r.semanticVerified&&!r.automaticCompilationAllowed,"no auto approval");
 const approval={reviewedLines:[1,2,3,4,5],ruleMeaningConfirmed:true,claimMeaningConfirmed:true,testAssumptionsConfirmed:true,sourcePermissionConfirmed:true};
 a(confirm41(r,approval).claim.confirmed===true,"manual confirmation");
 bad(()=>confirm41(r,{...approval,reviewedLines:[1,2,3,4]}));bad(()=>confirm41(r,{...approval,ruleMeaningConfirmed:false}));
 let x=copy(p);x.fields[3].citations[0].quote="invented";bad(()=>proposal41(DEMO,x));
 x=copy(p);x.fields[3].citations[0].start=1;bad(()=>proposal41(DEMO,x));
 x=copy(p);x.fields[3].value="arbitrary-code";bad(()=>proposal41(DEMO,x));
 x=copy(p);x.fields.push(x.fields[0]);bad(()=>proposal41(DEMO,x));
 x=copy(p);x.confirmed=true;bad(()=>proposal41(DEMO,x));
 x=copy(p);x.fields[4].value.minimum=1.1;bad(()=>proposal41(DEMO,x));
 x=copy(p);x.fields.pop();a(proposal41(DEMO,x).missing.includes("claim"),"missing claim");
 x=copy(p);x.unresolved=[{line:4,reason:"ambiguous entry"}];a(proposal41(DEMO,x).status==="INCOMPLETE_REVIEW_REQUIRED","explicit uncertainty");
 const extra=proposal41(DEMO+"\nUse 10x leverage.",p);a(extra.uncovered.includes(6)&&extra.status==="INCOMPLETE_REVIEW_REQUIRED","uncovered risk instruction");bad(()=>confirm41(extra,{...approval,reviewedLines:[1,2,3,4,5,6]}));
 // Adversarial semantic mismatch: exact text alone is not proof.
 const neg=DEMO.replace("above the 20-day SMA","below the 20-day SMA"),mis=proposal41(neg,fixtureProposal41(neg));a(mis.status==="SEMANTIC_REVIEW_REQUIRED"&&!mis.semanticVerified&&!mis.automaticCompilationAllowed,"semantic mismatch not auto-promoted");
 bad(()=>proposal41("x".repeat(20001),p));bad(()=>proposal41(DEMO,{fields:[],unresolved:[{line:99,reason:"fake"}]}));
 return {checks,fixture:{status:r.status,fields:r.evidence.length,uncovered:r.uncovered,semanticVerified:r.semanticVerified,automaticCompilationAllowed:r.automaticCompilationAllowed}};
}
export {source41,proposal41,confirm41,DEMO,fixtureProposal41,tests41};
