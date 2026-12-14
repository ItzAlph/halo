// Private eight-asset collection and replay. Source classes and rights are operator attestations.
import {historicalCoinbase33,csvCoinbase33,requireConsent33} from "./coinbase-capture.mjs";
import {UNIVERSE35,day35,validate35,replay35} from "./multiasset-replay.mjs";
import {createHash} from "node:crypto";
const D=86400000,hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
function config35(c,now,fixture){
 if(!c||!Number.isSafeInteger(now))throw Error("invalid config");
 requireConsent33(c.rights,now);
 const r=c.rights;
 if(!["internalResearch","commercialResearch"].includes(c.purpose)||r.scopes[c.purpose]!==true||!["VENUE_REPLICATION","POST_CUTOFF_HISTORICAL"].includes(c.studyKind)||!["internalResearch","commercialResearch","modelTraining","derivedPublication","liveUse"].every(k=>typeof r.scopes[k]==="boolean")||![r.reference,r.reviewer,r.aiConsentReference].every(x=>typeof x==="string"&&x.trim()&&!/REPLACE_WITH/i.test(x)))throw Error("invalid reviewed scope");
 if(day35(r.reviewDate)>now||r.expires!==null&&day35(r.expires)<now)throw Error("invalid permission dates");
 const a=day35(c.start),b=day35(c.end);
 if(b<=a||b+D>now||(b-a)/D+366>4000||c.studyKind==="POST_CUTOFF_HISTORICAL"&&a<Date.UTC(2026,11,14))throw Error("invalid window");
 if(fixture&&(c.purpose!=="internalResearch"||c.studyKind!=="VENUE_REPLICATION"||["commercialResearch","modelTraining","derivedPublication","liveUse"].some(k=>r.scopes[k])))throw Error("fixture scope");
 return {a,b};
}
export async function collect35(config,{fetcher=fetch,clock=Date.now,fixture=false}={}){
 const {a,b}=config35(config,clock(),fixture),files={},requests={};
 for(const asset of UNIVERSE35){
 const r=await historicalCoinbase33({product:asset+"-USD",start:a-365*D,end:b+D,rights:config.rights,fetcher,clock});
 files[asset]=csvCoinbase33(r.rows);requests[asset]=r.requests;
 }
 const collectedTs=clock(),manifest={version:"multiasset-1",venue:"Coinbase",sourceClass:fixture?"SYNTHETIC_FIXTURE":"HISTORICAL_MARKET",start:config.start,end:config.end,purpose:config.purpose,studyKind:config.studyKind,rights:config.rights,collectedTs,files:UNIVERSE35.map(asset=>({asset,symbol:asset+"-USD",sha256:hash(files[asset]),sourceUrl:"https://api.exchange.coinbase.com/products/"+asset+"-USD/candles"}))};
 const report=replayBundle35(manifest,files,collectedTs);
 return {manifest,files,receipt:{status:fixture?"SYNTHETIC_CAPTURE_ONLY":"HISTORICAL_CAPTURE_ONLY",collectedTs,requests,normalizedHashes:manifest.files,prospectiveEvidence:false},report};
}
export function replayBundle35(m,files,now=Date.now()){
 if(!m||m.version!=="multiasset-1"||m.venue!=="Coinbase"||!["SYNTHETIC_FIXTURE","HISTORICAL_MARKET"].includes(m.sourceClass)||!Number.isSafeInteger(m.collectedTs)||m.collectedTs>now)throw Error("manifest");
 const fixture=m.sourceClass==="SYNTHETIC_FIXTURE";config35(m,now,fixture);config35(m,m.collectedTs,fixture);
 if(!Array.isArray(m.files)||m.files.length!==8||new Set(m.files.map(x=>x.asset)).size!==8||!files||Object.keys(files).sort().join(",")!==[...UNIVERSE35].sort().join(","))throw Error("universe manifest");
 const data={};
 for(const asset of UNIVERSE35){
 const d=m.files.find(x=>x.asset===asset),raw=files[asset];
 if(!d||d.symbol!==asset+"-USD"||d.sourceUrl!=="https://api.exchange.coinbase.com/products/"+asset+"-USD/candles"||typeof raw!=="string"||raw.length>4000000||hash(raw)!==d.sha256)throw Error("invalid source hash or symbol");
 const lines=raw.trim().split(/\r?\n/);if(lines.shift()!=="timestamp,open,high,low,close,volume")throw Error("CSV header");
 data[asset]=lines.map(l=>{const a=l.split(",");if(a.length!==6||a.some(x=>!x.trim()||!Number.isFinite(Number(x))))throw Error("CSV numeric");const [sec,open,high,low,close,volume]=a.map(Number);return {t:sec*1000,open,high,low,close,volume}});
 }
 validate35(data,m.start,m.end);return {...replay35(data,m.start,m.end),status:fixture?"SYNTHETIC_REPLAY_ONLY":"PRIVATE_HISTORICAL_FIXED_UNIVERSE_ONLY",sourceClass:m.sourceClass,manifestHash:hash(JSON.stringify(m)),publicDerivedAllowed:m.rights.scopes.derivedPublication,limitations:"Fixed ex-post universe; no point-in-time listing reconstruction, spread/depth/latency or cash yield. No prospective evidence or live release."};
}
