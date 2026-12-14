// Coinbase private collector and replay preparation. All network calls are read-only.
import {historicalCoinbase33,csvCoinbase33,requireConsent33} from "./coinbase-capture.mjs";
import {gate31} from "./dataset-intake.mjs";
import {createHash} from "node:crypto";
const DAY=86400000,hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
const date=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error("expected ISO day");const t=Date.parse(s);if(!Number.isSafeInteger(t)||new Date(t).toISOString().slice(0,10)!==s)throw Error("invalid day");return t};
export async function prepareCoinbase34(config,{fetcher=fetch,clock=Date.now,fixture=false}={}){
 const now=clock(),{rights,purpose,studyKind,start,end}=config??{};
 requireConsent33(rights,now);
 if(!["internalResearch","commercialResearch"].includes(purpose)||rights.scopes[purpose]!==true||!["VENUE_REPLICATION","POST_CUTOFF_HISTORICAL"].includes(studyKind))throw Error("evaluation purpose or permission not allowed");
 if(typeof rights.reference!=="string"||!rights.reference.trim()||typeof rights.reviewer!=="string"||!rights.reviewer.trim()||!["internalResearch","commercialResearch","modelTraining","derivedPublication","liveUse"].every(k=>typeof rights.scopes[k]==="boolean"))throw Error("incomplete rights attestation");
 if([rights.reference,rights.reviewer,rights.aiConsentReference].some(s=>/REPLACE_WITH/i.test(s)))throw Error("placeholder permission");
 const begin=date(start),finish=date(end);
 if(date(rights.reviewDate)>now||rights.expires!==null&&date(rights.expires)<now)throw Error("invalid consent dates");
 if(finish<=begin||finish+DAY>now||(finish-begin)/DAY+366>4000||studyKind==="POST_CUTOFF_HISTORICAL"&&begin<Date.UTC(2026,11,14))throw Error("invalid or overlapping window");
 if(fixture&&(purpose!=="internalResearch"||studyKind!=="VENUE_REPLICATION"||["commercialResearch","modelTraining","derivedPublication","liveUse"].some(k=>rights.scopes[k])))throw Error("fixture scope");
 const captures={},files={};
 for(const asset of ["BTC","ETH"]){
 const product=asset+"-USD";
 captures[asset]=await historicalCoinbase33({product,start:begin-365*DAY,end:finish+DAY,rights,fetcher,clock});
 files[asset]=csvCoinbase33(captures[asset].rows);
 }
 const collectedTs=clock(),manifest={version:1,sourceClass:fixture?"SYNTHETIC_FIXTURE":"HISTORICAL_MARKET",venue:"Coinbase",marketType:"spot",quote:"USD",intervalMinutes:1440,purpose,studyKind,start,end,rights,files:["BTC","ETH"].map(asset=>({asset,symbol:asset+"-USD",sourceRevision:(fixture?"fixture:":"rest-capture:")+new Date(collectedTs).toISOString(),sourceUrl:"https://api.exchange.coinbase.com/products/"+asset+"-USD/candles",sha256:hash(files[asset])}))};
 const validated=gate31(manifest,files,hash,collectedTs);
 const receipt={status:fixture?"SYNTHETIC_CAPTURE_ONLY":"HISTORICAL_CAPTURE_ONLY",collectedTs,counts:Object.fromEntries(Object.entries(captures).map(([k,v])=>[k,v.rows.length])),requests:Object.fromEntries(Object.entries(captures).map(([k,v])=>[k,v.requests])),lineage:validated.lineage,prospectiveEvidence:false,liveExecutionAllowed:false,limitations:"Normalized CSV hashes, not raw HTTP response hashes or exchange revision attestations. Historical receipt time is not original publication time."};
 return {manifest,files,receipt};
}
