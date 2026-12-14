import {CATALOG,fixture39,validate39,discovery39,audit39} from "./research-core.mjs";
import {EXAMPLE,extract40} from "./transcript-extractor.mjs";
import {DEMO,fixtureProposal41,proposal41,confirm41} from "./model-evidence-review.mjs";
import {parse44} from "./caption-intake.mjs";
const $=id=>document.getElementById(id),text=(el,s)=>{el.textContent=s},make=(tag,s,cls)=>{const el=document.createElement(tag);if(s!==undefined)text(el,s);if(cls)el.className=cls;return el},pct=n=>n===null?"N/A":(100*n).toFixed(2)+"%",date=t=>new Date(t).toISOString().slice(0,10);
let latest=null,extracted=null,modelReview=null,captionReceipt=null;
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
for(const r of CATALOG){const o=make("option",r.id);o.value=r.id;$("strategy").append(o)}
function ruleDescription(){const r=CATALOG.find(r=>r.id===$("strategy").value);text($("rule-description"),r.family==="sma"?`Long when completed close exceeds its ${r.lookback}-day SMA; otherwise cash.`:r.family==="momentum"?`Long when completed close exceeds close ${r.lookback} days earlier; otherwise cash.`:`Enter on close above prior ${r.lookback}-day high; exit below prior ${r.exit}-day low.`)}
function clear(){latest=null;$("export").disabled=true;$("report").replaceChildren(make("div","Ready for a new test.","empty"));text($("error"),"")}
function sync(){const local=$("source").value==="local",audit=$("mode").value==="audit";$("local").hidden=!local;$("audit-fields").hidden=!audit;$("discovery-fields").hidden=audit;const fromTranscript=audit&&$("claim-source").value==="transcript",fromModel=audit&&$("claim-source").value==="model";$("transcript-fields").hidden=!fromTranscript;$("model-fields").hidden=!fromModel;for(const id of ["strategy","metric","minimum"])$(id).disabled=fromTranscript||fromModel;$("minimum").max=$("metric").value==="winRate"?"100":"10000";ruleDescription();clear()}
for(const id of ["source","mode","claim-source","strategy","metric","minimum","budget","confirmed","rights","csv"])$(id).addEventListener("change",()=>{if(["source","mode","claim-source","strategy","metric","minimum"].includes(id))$("confirmed").checked=false;if(id==="source"||id==="csv")$("rights").checked=false;sync()});
sync();
function resetExtraction(){extracted=null;$("confirmed").checked=false;$("extraction").replaceChildren();clear()}
function clearCaption(){captionReceipt=null;text($("caption-status"),"");$("caption-rights").checked=false}
$("caption-file").addEventListener("change",()=>{clearCaption();$("transcript").value="";$("transcript-rights").checked=false;resetExtraction()});
$("caption-rights").addEventListener("change",()=>{if(!$("caption-rights").checked){clearCaption();$("transcript").value="";$("transcript-rights").checked=false;resetExtraction()}});
$("caption-import").addEventListener("click",async()=>{
 captionReceipt=null;$("transcript").value="";$("transcript-rights").checked=false;resetExtraction();text($("caption-status"),"");
 const controls=[...document.querySelectorAll("aside input,aside select,aside textarea,aside button")];controls.forEach(el=>el.disabled=true);
 try{
 if(!$("caption-rights").checked)throw Error("Confirm caption processing permission.");
 const f=$("caption-file").files[0];if(!f||f.size>200000)throw Error("Choose an SRT or VTT file under 200 KB.");
 const format=f.name.toLowerCase().split(".").at(-1),bytes=await f.arrayBuffer();
 const raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes),parsed=parse44(raw,format);
 const originalSha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 captionReceipt={...parsed,originalSha256,originalBytes:bytes.byteLength,normalizedSha256:await sha(parsed.transcript),sourcePermissionAttested:true};
 $("transcript").value=parsed.transcript;
 text($("caption-status"),parsed.cues.length+" cues imported · timestamps preserved · transcription unverified. Review and confirm transcript permission separately.");
 }catch(e){text($("error"),String(e.message))}finally{controls.forEach(el=>el.disabled=false);for(const id of ["strategy","metric","minimum"])$(id).disabled=true}
});
$("transcript").addEventListener("input",()=>{clearCaption();$("transcript-rights").checked=false;resetExtraction()});
$("transcript-rights").addEventListener("change",resetExtraction);
$("load-example").addEventListener("click",()=>{clearCaption();$("transcript").value=EXAMPLE;$("transcript-rights").checked=false;resetExtraction()});
$("extract").addEventListener("click",()=>{
 resetExtraction();try{
 if(!$("transcript-rights").checked)throw Error("Confirm permission to process the transcript.");
 const r=extract40($("transcript").value);const out=$("extraction");out.append(make("strong",r.status.replaceAll("_"," ")));
 if(r.missing.length)out.append(make("p","Missing: "+r.missing.join(", ")));
 if(r.conflicts.length)out.append(make("p","Conflicts: "+r.conflicts.join(", ")));
 if(r.unmatched.length)out.append(make("p","Unsupported text on lines: "+r.unmatched.join(", ")));
 const list=make("ul");for(const e of r.evidence)list.append(make("li",(e.timestamp??"Line "+e.line)+" · "+e.field+" · "+e.quote));out.append(list);
 if(r.claim){extracted=r;$("strategy").value=r.claim.id;$("metric").value=r.claim.metric;$("minimum").value=String(r.claim.minimum*100);ruleDescription()}
 out.append(make("p",r.limitations.join(" · "),"muted"));
 }catch(e){text($("error"),String(e.message))}
});
function resetModel(){modelReview=null;$("confirmed").checked=false;$("model-rule-confirm").checked=false;$("model-claim-confirm").checked=false;$("model-evidence").replaceChildren();clear()}
for(const id of ["model-source","model-bundle"])$(id).addEventListener("input",()=>{$("model-rights").checked=false;resetModel()});
$("model-rights").addEventListener("change",resetModel);
for(const id of ["model-rule-confirm","model-claim-confirm"])$(id).addEventListener("change",()=>{$("confirmed").checked=false;clear()});
$("model-example").addEventListener("click",async()=>{
 resetModel();$("model-rights").checked=false;
 $("model-source").value=DEMO;$("model-bundle").value=JSON.stringify({version:"profitquarry-proposal-bundle-v41",sourceSha256:await sha(DEMO),model:"MOCK_FIXTURE_NO_INFERENCE",revision:"fixture",revisionVerified:false,proposal:fixtureProposal41(),qualification:"MOCK_MODEL_ONLY"},null,2);
});
async function checkBundle(){
 const raw=$("model-source").value,b=JSON.parse($("model-bundle").value);
 if(!b||b.version!=="profitquarry-proposal-bundle-v41"||typeof b.model!=="string"||!b.model.trim()||b.model.length>200||typeof b.revision!=="string"||!b.revision.trim()||b.revision.length>200||b.sourceSha256!==await sha(raw))throw Error("Proposal bundle or exact source hash mismatch.");
 return {bundle:b,review:proposal41(raw,b.proposal)};
}
$("model-review").addEventListener("click",async()=>{
 resetModel();const controls=[...document.querySelectorAll("aside input,aside select,aside textarea,aside button")];controls.forEach(el=>el.disabled=true);
 try{
 if(!$("model-rights").checked)throw Error("Confirm source processing permission.");
 const {bundle,review}=await checkBundle();modelReview={bundle,review};const out=$("model-evidence");out.append(make("strong",review.status.replaceAll("_"," ")),make("p","Model: "+bundle.model+" · revision not verified"));
 for(const field of ["missing","uncovered","unresolved"])if(review[field].length)out.append(make("p",field+": "+JSON.stringify(review[field])));
 for(const line of review.sourceLines){const label=make("label",undefined,"check"),check=make("input");check.type="checkbox";check.dataset.reviewLine=String(line.line);check.addEventListener("change",()=>{$("confirmed").checked=false;clear()});label.append(check,make("span","Line "+line.line+" · "+line.text));out.append(label)}
 const list=make("ul");for(const e of review.evidence)list.append(make("li","Line "+e.line+" · "+e.field+" · "+e.quote));out.append(list,make("p",review.limitations.join(" · "),"muted"));
 if(review.candidate){$("strategy").value=review.candidate.id;$("metric").value=review.candidate.metric;$("minimum").value=String(review.candidate.minimum*100);ruleDescription()}
 }catch(e){text($("error"),String(e.message))}finally{controls.forEach(el=>el.disabled=false);for(const id of ["strategy","metric","minimum"])$(id).disabled=true}
});
function parseCsv(raw){
 const lines=raw.trim().split(/\r?\n/);if(lines.shift()!=="date,open,high,low,close")throw Error("Exact CSV header required: date,open,high,low,close");
 const bars=lines.map(line=>{const x=line.split(",");if(x.length!==5||!/^\d{4}-\d{2}-\d{2}$/.test(x[0])||x.slice(1).some(v=>!v.trim()||!Number.isFinite(Number(v))))throw Error("Invalid CSV row");const t=Date.parse(x[0]);if(!Number.isSafeInteger(t)||date(t)!==x[0])throw Error("Invalid date");const [open,high,low,close]=x.slice(1).map(Number);return {t,open,high,low,close}});
 validate39(bars);if(bars.at(-1).t+86400000>Date.now())throw Error("Incomplete final candle");return bars;
}
function table(headers,rows){const wrap=make("div",undefined,"scroll"),t=make("table"),head=make("tr");headers.forEach(x=>head.append(make("th",x)));t.append(head);for(const row of rows){const tr=make("tr");row.forEach(x=>tr.append(make("td",String(x))));t.append(tr)}wrap.append(t);return wrap}
function chart(points){const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 600 200");svg.setAttribute("class","chart");svg.setAttribute("role","img");svg.setAttribute("aria-label","Simulated equity at daily opens");const vals=points.map(x=>x.value),lo=Math.min(1,...vals)*.99,hi=Math.max(1,...vals)*1.01,y=v=>185-170*(v-lo)/(hi-lo),path=document.createElementNS(ns,"path");path.setAttribute("d",vals.map((v,i)=>(i?"L":"M")+(15+i*570/(vals.length-1))+" "+y(v)).join(" "));path.setAttribute("fill","none");path.setAttribute("stroke","#63e2b4");path.setAttribute("stroke-width","2.5");svg.append(path);return svg}
function render(r){
 const out=$("report");out.replaceChildren(make("p",r.verdict.replaceAll("_"," "),"verdict"));
 const cases=r.cases??r.holdout,base=cases.find(x=>x.bps===10&&x.delay===0),stress=cases.find(x=>x.bps===25&&x.delay===1);
 if(base){const grid=make("div",undefined,"metrics");for(const [k,v] of [["Base return",pct(base.return)],["Stress return",pct(stress.return)],["Max drawdown",pct(base.maxDrawdown)],["Win rate",pct(base.winRate)],["Round trips",String(base.roundTrips)],["Test period",date(base.start)+" – "+date(base.end)]]){const el=make("div",undefined,"metric");el.append(make("small",k),make("strong",v));grid.append(el)}out.append(grid,chart(base.equity),table(["Fee / side","Extra delay","Return","Drawdown","Trades"],cases.map(x=>[x.bps+" bps",x.delay,pct(x.return),pct(x.maxDrawdown),x.roundTrips])))}
 if(r.ledger){out.append(make("h3","Development ledger · "+(r.selected??"no selection")),table(["Rule","Stress return","Status","Reasons"],r.ledger.map(x=>[x.id,pct(x.cases.find(c=>c.bps===25&&c.delay===1).return),x.status,x.reasons.join(", ")||"Passed development screen"])));out.append(make("p","Only the selected candidate receives a later-period test. Re-running the same input can contaminate the holdout.","muted"))}
 if(r.claim)out.append(make("p","Confirmed claim: "+r.claim.id+" "+r.claim.metric+" ≥ "+pct(r.claim.minimum)));if(r.sourceEvidence)out.append(make("p","Transcript-linked hypothetical audit; original market, dates and costs not verified.","muted"));if(r.sourceEvidence?.captionIntake)out.append(make("p","Caption-linked audit · "+r.sourceEvidence.captionIntake.cues.length+" cues · speech accuracy unverified.","muted"));
 out.append(make("p",r.limitations.join(" · "),"muted"));
}
$("run").addEventListener("click",async()=>{
 clear();const controls=[...document.querySelectorAll("aside input,aside select,aside textarea,aside button")];controls.forEach(el=>el.disabled=true);
 try{
 const local=$("source").value==="local";let bars,raw,sourceClass;
 if(local){if(!$("rights").checked)throw Error("Reviewed dataset permission required");const f=$("csv").files[0];if(!f||f.size>1000000)throw Error("Choose a CSV under 1 MB");raw=await f.text();bars=parseCsv(raw);sourceClass="USER_ATTESTED_PRIVATE_HISTORICAL"}else{bars=fixture39();raw=JSON.stringify(bars);sourceClass="SYNTHETIC_FIXTURE"}
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw)),sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 const transcriptMode=$("mode").value==="audit"&&$("claim-source").value==="transcript";
 const modelMode=$("mode").value==="audit"&&$("claim-source").value==="model";
 let sourceEvidence=null;
 if(modelMode){
 if(!$("model-rights").checked||!modelReview||!$("confirmed").checked)throw Error("Review model proposal and explicitly confirm before running.");
 const fresh=await checkBundle();if(JSON.stringify(fresh)!==JSON.stringify(modelReview))throw Error("Source or proposal changed; review again.");
 const approved=confirm41(fresh.review,{reviewedLines:[...document.querySelectorAll("[data-review-line]:checked")].map(e=>Number(e.dataset.reviewLine)),ruleMeaningConfirmed:$("model-rule-confirm").checked,claimMeaningConfirmed:$("model-claim-confirm").checked,testAssumptionsConfirmed:$("confirmed").checked,sourcePermissionConfirmed:$("model-rights").checked});
 sourceEvidence={...fresh.review,claim:approved.claim,qualification:approved.qualification,sha256:fresh.bundle.sourceSha256,model:fresh.bundle.model,revision:fresh.bundle.revision,revisionVerified:false,originalClaimContextVerified:false};
 }
 if(transcriptMode){
 if(!$("transcript-rights").checked||!extracted||extracted.status!=="READY_FOR_CONFIRMATION"||!$("confirmed").checked)throw Error("Extract complete authorized evidence and confirm before running.");
 const rechecked=extract40($("transcript").value);
 if(JSON.stringify(rechecked)!==JSON.stringify(extracted))throw Error("Transcript changed; extract and confirm again.");
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode($("transcript").value));
 sourceEvidence={...rechecked,sha256:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join(""),rightsAttested:true,claim:{...rechecked.claim,confirmed:true},originalClaimContextVerified:false};if(captionReceipt){if(!$("caption-rights").checked||captionReceipt.normalizedSha256!==sourceEvidence.sha256)throw Error("Caption provenance changed; import again.");sourceEvidence.captionIntake=captionReceipt;}
 }
 const r=$("mode").value==="audit"?audit39(bars,(transcriptMode||modelMode)?sourceEvidence.claim:{id:$("strategy").value,metric:$("metric").value,minimum:$("minimum").valueAsNumber/100,confirmed:$("confirmed").checked}):discovery39(bars,{budget:$("budget").valueAsNumber});
 latest={...r,product:"ProfitQuarry",sourceEvidence,sourceClass,sha256,rightsAttested:local,sourceRows:bars.length,privateOnly:true};text($("classification"),local?"User-attested historical data; provenance and rights not independently verified. No public sharing.":"SYNTHETIC DEMO — invented market prices. No actual market edge.");render(latest);$("export").disabled=false;
 }catch(e){text($("error"),String(e.message));}finally{controls.forEach(el=>el.disabled=false);if($("mode").value==="audit"&&["transcript","model"].includes($("claim-source").value))for(const id of ["strategy","metric","minimum"])$(id).disabled=true}
});
$("export").addEventListener("click",()=>{if(!latest)return;const url=URL.createObjectURL(new Blob([JSON.stringify(latest,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="profitquarry-private-evidence.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
