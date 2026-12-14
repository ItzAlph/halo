// Phase 31: strict private-data intake. Rights are reviewed attestations, not legal proof.
const DAY=86400000;
const scopes=["internalResearch","commercialResearch","modelTraining","derivedPublication","liveUse"];
function gate31(manifest,files,hash,now){
 const fail=m=>{throw Error(m)},date=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))fail("bad date");const t=Date.parse(s);if(!Number.isSafeInteger(t)||new Date(t).toISOString().slice(0,10)!==s)fail("bad date");return t};
 if(!manifest||manifest.version!==1||!["Kraken","Bitstamp","Coinbase"].includes(manifest.venue)||manifest.marketType!=="spot"||manifest.quote!=="USD"||manifest.intervalMinutes!==1440||!["internalResearch","commercialResearch","modelTraining"].includes(manifest.purpose))fail("unsupported manifest");
 if(!["HISTORICAL_MARKET","SYNTHETIC_FIXTURE"].includes(manifest.sourceClass))fail("source classification required");
 const right=manifest.rights;if(!right||typeof right.reference!=="string"||!right.reference.trim()||typeof right.reviewer!=="string"||!right.reviewer.trim()||right.reviewed!==true||!right.scopes||!scopes.every(k=>typeof right.scopes[k]==="boolean")||right.scopes[manifest.purpose]!==true)fail("rights gate");
 if(manifest.sourceClass==="SYNTHETIC_FIXTURE"&&(manifest.purpose!=="internalResearch"||right.scopes.commercialResearch||right.scopes.modelTraining||right.scopes.derivedPublication||right.scopes.liveUse||manifest.studyKind!=="VENUE_REPLICATION"))fail("fixture scope");
 if(manifest.venue==="Coinbase"&&manifest.sourceClass==="HISTORICAL_MARKET"&&(right.aiResearchWrittenConsent!==true||typeof right.aiConsentReference!=="string"||!right.aiConsentReference.trim()))fail("Coinbase AI research written consent required");
 const review=date(right.reviewDate);if(!Number.isSafeInteger(now)||review>now)fail("review clock");if(right.expires!==null&&date(right.expires)<now)fail("rights expired");
 const start=date(manifest.start),end=date(manifest.end),warmup=365,first=start-warmup*DAY;
 if(end<=start||end+DAY>now||(end-first)/DAY>10000)fail("invalid coverage window");
 if(!["VENUE_REPLICATION","POST_CUTOFF_HISTORICAL"].includes(manifest.studyKind))fail("invalid study kind");
 if(manifest.studyKind==="POST_CUTOFF_HISTORICAL"&&start<Date.UTC(2026,11,14))fail("overlaps prior examined period");
 if(!Array.isArray(manifest.files)||manifest.files.length!==2||new Set(manifest.files.map(x=>x.asset)).size!==2)fail("requires two assets");
 const data={},lineage=[];
 for(const m of manifest.files){
  if(!["BTC","ETH"].includes(m.asset)||m.symbol!==(manifest.venue==="Coinbase"?m.asset+"-USD":manifest.venue==="Kraken"&&m.asset==="BTC"?"XBTUSD":m.asset+"USD")||typeof m.sourceRevision!=="string"||!m.sourceRevision.trim()||typeof m.sourceUrl!=="string"||!m.sourceUrl.startsWith("https://")||!/^([a-f0-9]{64})$/.test(m.sha256)||!Object.hasOwn(files,m.asset))fail("invalid source descriptor");
  const raw=files[m.asset];if(typeof raw!=="string"||raw.length>4000000||hash(raw)!==m.sha256)fail("source checksum mismatch");
  const coinbase=manifest.venue==="Coinbase",lines=raw.trim().split(/\r?\n/),header="timestamp,open,high,low,close,volume"+(coinbase?"":",trades");
  if(lines[0]===header)lines.shift();
  const bars=[];let prev=null;
  for(const line of lines){const a=line.split(",");if(a.length!==(coinbase?6:7)||!a.every(x=>x.trim()!==""&&/^(?:\d+(?:\.\d+)?|\d*\.\d+)(?:[eE][+-]?\d+)?$/.test(x)))fail("bad numeric CSV");
   const [sec,open,high,low,close,volume,trades]=a.map(Number),t=sec*1000;
   if(!Number.isSafeInteger(sec)||!Number.isSafeInteger(t)||t%DAY||prev!==null&&t<=prev||t+DAY>now||![open,high,low,close].every(x=>Number.isFinite(x)&&x>0)||high<Math.max(open,close,low)||low>Math.min(open,close,high)||!Number.isFinite(volume)||volume<=0||(!coinbase&&(!Number.isSafeInteger(trades)||trades<=0)))fail("invalid daily bar");
   prev=t;if(t>=first&&t<=end)bars.push({t,open,high,low,close,volume,trades:coinbase?null:trades});
  }
  if(bars.length!==(end-first)/DAY+1||bars.some((b,i)=>b.t!==first+i*DAY))fail("gap in required window");
  data[m.asset]=bars;lineage.push({asset:m.asset,symbol:m.symbol,sha256:m.sha256,sourceRevision:m.sourceRevision,sourceUrl:m.sourceUrl,rows:bars.length,tradeCountAvailable:!coinbase});
 }
 return {status:"INPUT_CONTRACT_PASS_NOT_PERMISSION_PROOF",sourceClass:manifest.sourceClass,studyKind:manifest.studyKind,purpose:manifest.purpose,venue:manifest.venue,start:manifest.start,end:manifest.end,lineage,rightsReference:manifest.rights.reference,publicDerivedAllowed:manifest.rights.scopes.derivedPublication,prospectiveEvidence:false,liveExecutionAllowed:false,data};
}
function tests31(hash){
 const start=Date.UTC(2026,0,1),end=start+2*DAY,now=end+DAY,raw=Array.from({length:368},(_,i)=>[(start-365*DAY+i*DAY)/1000,100,102,99,101,2,10].join(",")).join("\n"),files={BTC:raw,ETH:raw};
 const m={version:1,sourceClass:"HISTORICAL_MARKET",venue:"Kraken",marketType:"spot",quote:"USD",intervalMinutes:1440,purpose:"commercialResearch",studyKind:"VENUE_REPLICATION",start:"2026-01-01",end:"2026-01-03",rights:{reference:"synthetic fixture only",reviewer:"fixture",reviewed:true,reviewDate:"2026-01-01",expires:null,scopes:{internalResearch:true,commercialResearch:true,modelTraining:false,derivedPublication:false,liveUse:false}},files:["BTC","ETH"].map(asset=>({asset,symbol:asset==="BTC"?"XBTUSD":"ETHUSD",sourceRevision:"fixture",sourceUrl:"https://example.invalid/fixture",sha256:hash(raw)}))};
 let checks=0;const a=(x,s)=>{if(!x)throw Error(s);checks++},reject=(f,s)=>{let ok=false;try{f()}catch{ok=true}a(ok,s)},copy=x=>JSON.parse(JSON.stringify(x));
 const v=gate31(m,files,hash,now);a(v.data.BTC.length===368&&v.data.ETH.length===368,"coverage");a(!v.prospectiveEvidence&&!v.liveExecutionAllowed&&!v.publicDerivedAllowed,"separate scopes");
 reject(()=>gate31({...m,purpose:"modelTraining"},files,hash,now),"training denied");
 reject(()=>gate31({...m,studyKind:"POST_CUTOFF_HISTORICAL"},files,hash,now),"cutoff");
 const c=copy(m);c.rights.reviewed=false;reject(()=>gate31(c,files,hash,now),"review");
 const d=copy(m);d.rights.expires="2026-01-01";reject(()=>gate31(d,files,hash,now),"expiry");
 reject(()=>gate31(m,{...files,BTC:raw+"\n"},hash,now),"tamper");
 const gap=raw.split("\n").filter((_,i)=>i!==100).join("\n"),e=copy(m);e.files[0].sha256=hash(gap);reject(()=>gate31(e,{...files,BTC:gap},hash,now),"gap");
 const duplicate=raw.split("\n");duplicate[100]=duplicate[99];const dup=duplicate.join("\n"),f=copy(m);f.files[0].sha256=hash(dup);reject(()=>gate31(f,{...files,BTC:dup},hash,now),"duplicate");
 reject(()=>gate31(m,files,hash,now-1),"incomplete last bar");
 const g=copy(m);g.files[0].symbol="BTCUSDT";reject(()=>gate31(g,files,hash,now),"symbol");
 const h=copy(m);h.rights.scopes.commercialResearch=false;reject(()=>gate31(h,files,hash,now),"commercial scope");
 const fixture=copy(m);fixture.sourceClass="SYNTHETIC_FIXTURE";reject(()=>gate31(fixture,files,hash,now),"fixture cannot be commercial");
 fixture.purpose="internalResearch";fixture.rights.scopes.commercialResearch=false;a(gate31(fixture,files,hash,now).sourceClass==="SYNTHETIC_FIXTURE","fixture classification retained");
 reject(()=>gate31({...m,sourceClass:undefined},files,hash,now),"classification missing");
 const cb=copy(m);cb.venue="Coinbase";const six=raw.split("\n").map(x=>x.split(",").slice(0,6).join(",")).join("\n");const cbFiles={BTC:six,ETH:six};for(const d of cb.files){d.symbol=d.asset+"-USD";d.sha256=hash(six)}
 reject(()=>gate31(cb,cbFiles,hash,now),"Coinbase AI consent");
 cb.rights.aiResearchWrittenConsent=true;cb.rights.aiConsentReference="test-only consent fixture";
 a(gate31(cb,cbFiles,hash,now).data.BTC.every(b=>b.trades===null),"no invented counts");
 a(gate31(cb,cbFiles,hash,now).lineage.every(x=>!x.tradeCountAvailable),"trade count metadata");
 const wrong=copy(cb);wrong.files[0].symbol="BTCUSD";reject(()=>gate31(wrong,cbFiles,hash,now),"Coinbase product mapping");
 const badcb=copy(cb);badcb.files[0].sha256=hash(raw);reject(()=>gate31(badcb,{...cbFiles,BTC:raw},hash,now),"Coinbase six-column contract");
 return {checks};
}
export {gate31,tests31};
