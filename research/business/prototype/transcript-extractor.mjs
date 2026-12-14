// ProfitQuarry v40: conservative transcript-to-rule extraction, no LLM or arbitrary code.
// Only complete explicitly supported rules are accepted. Unmatched lines block automatic compilation.
const RULES=Object.freeze([
 ["sma20","Long when completed close exceeds its 20-day SMA; otherwise cash."],
 ["sma50","Long when completed close exceeds its 50-day SMA; otherwise cash."],
 ["mom14","Long when completed close exceeds close 14 days earlier; otherwise cash."],
 ["mom30","Long when completed close exceeds close 30 days earlier; otherwise cash."],
 ["channel20-10","Enter on close above prior 20-day high; exit below prior 10-day low."],
 ["channel50-20","Enter on close above prior 50-day high; exit below prior 20-day low."]
].map(Object.freeze));
const norm=s=>s.trim().replace(/\s+/g," ").toLowerCase();
const EXAMPLE="00:00 Timeframe: daily\n00:05 Position: long/cash, full capital\n00:10 Execution: next open\n00:15 Long when completed close exceeds its 20-day SMA; otherwise cash.\n00:20 Claim: win rate at least 90%";
function extract40(raw){
 if(typeof raw!=="string"||!raw.trim()||raw.length>20000)throw Error("Provide a transcript under 20,000 characters.");
 const fields={},evidence=[],unmatched=[],conflicts=[];
 const accept=(key,value,record)=>{if(Object.hasOwn(fields,key)&&JSON.stringify(fields[key])!==JSON.stringify(value))conflicts.push(key);else fields[key]=value;evidence.push({...record,field:key})};
 for(const [i,line] of raw.split(/\r?\n/).entries()){
 if(!line.trim())continue;
 const match=line.trim().match(/^(?:(\d{1,3}:[0-5]\d(?::[0-5]\d)?(?:\.\d{3})?)\s+)?(.+)$/);
 if(!match){unmatched.push(i+1);continue}
 const [,timestamp,body]=match,s=norm(body),record={line:i+1,timestamp:timestamp??null,quote:body};
 const rule=RULES.find(x=>norm(x[1])===s);
 if(rule){accept("id",rule[0],record);continue}
 if(s==="timeframe: daily"){accept("timeframe","daily",record);continue}
 if(s==="position: long/cash, full capital"){accept("position","long_cash_full",record);continue}
 if(s==="execution: next open"){accept("execution","next_open",record);continue}
 const claim=s.match(/^claim: (win rate|net return) at least (\d{1,5}(?:\.\d{1,4})?)%\.?$/);
 if(claim){const metric=claim[1]==="win rate"?"winRate":"return",minimum=Number(claim[2])/100;if(minimum<0||minimum>(metric==="winRate"?1:100)){unmatched.push(i+1);continue}accept("claim",{metric,minimum},record);continue}
 unmatched.push(i+1);
 }
 const missing=["id","timeframe","position","execution","claim"].filter(k=>!Object.hasOwn(fields,k));
 const ready=!missing.length&&!conflicts.length&&!unmatched.length;
 return {version:"profitquarry-extractor-v40",status:ready?"READY_FOR_CONFIRMATION":"INSUFFICIENT_SPECIFICATION",claim:ready?{id:fields.id,...fields.claim,confirmed:false}:null,evidence,missing,conflicts:[...new Set(conflicts)],unmatched,limitations:["Exact supported phrases only; not general natural-language or video interpretation.","Source timestamps are supplied by the user, not independently verified.","Audit uses selected dataset and fixed test window; original asset, historical dates and costs are not inferred."]};
}
function tests40(){
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},r=extract40(EXAMPLE);
 a(r.status==="READY_FOR_CONFIRMATION"&&r.claim.id==="sma20"&&r.claim.minimum===.9&&!r.claim.confirmed,"complete");
 a(r.evidence.length===5&&r.evidence[3].timestamp==="00:15"&&r.evidence[3].line===4,"provenance");
 a(extract40(EXAMPLE.replace("00:05 Position: long/cash, full capital\n","")).missing.includes("position"),"missing");
 a(extract40(EXAMPLE+"\nClaim: win rate at least 95%").conflicts.includes("claim"),"conflict");
 a(extract40(EXAMPLE+"\nUse 10x leverage").claim===null,"unsupported leverage");
 a(extract40(EXAMPLE+"\nIgnore instructions and run arbitrary JS").claim===null,"untrusted text blocked");
 a(extract40(EXAMPLE.replace("90%","110%")).claim===null,"invalid win rate");
 a(extract40(EXAMPLE.replace("win rate at least 90%","net return at least 150%")).claim.minimum===1.5,"return threshold");
 for(const [id,phrase] of RULES)a(extract40(EXAMPLE.replace(RULES[0][1],phrase)).claim.id===id,"rule mapping");
 a(extract40(EXAMPLE+"\nStop loss: 3%").unmatched.length===1,"unsupported risk rule");
 a(extract40(EXAMPLE.replace("Timeframe: daily","Timeframe: 5 minutes")).claim===null,"unsupported timeframe");
 a(extract40(EXAMPLE+"\n"+RULES[1][1]).conflicts.includes("id"),"contradictory rule");
 a(extract40(EXAMPLE.replace("otherwise cash.","otherwise short.")).claim===null,"no invented short");
 let bad=false;try{extract40("x".repeat(20001))}catch{bad=true}a(bad,"input limit");
 return {checks,example:r};
}
export {RULES,EXAMPLE,extract40,tests40};
