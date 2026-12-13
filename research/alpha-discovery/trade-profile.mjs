// Exact trade-price volume profiles from normalized integer trade prints. Research only.
function assertCoverage(coverage,start,end){
 if(!coverage||typeof coverage.source!=="string"||!coverage.source.trim()||typeof coverage.venue!=="string"||!coverage.venue.trim()||typeof coverage.symbol!=="string"||!coverage.symbol.trim()||!Number.isSafeInteger(coverage.startMs)||!Number.isSafeInteger(coverage.endMs)||coverage.startMs>start||coverage.endMs<end||coverage.complete!==true)throw Error("Complete coverage manifest required; cannot infer completeness from trade timestamps");
}

function validateTrades(trades){
 if(!Array.isArray(trades))throw Error("Trade prints required; OHLCV is not a trade tape");
 const seen=new Set();let previous=-1;
 for(const t of trades){
 if(!t||typeof t.id!=="string"||!t.id||seen.has(t.id)||!Number.isSafeInteger(t.ts)||t.ts<0||t.ts<previous||!Number.isSafeInteger(t.priceTicks)||t.priceTicks<=0||!Number.isSafeInteger(t.sizeLots)||t.sizeLots<=0||!["buy","sell","unknown"].includes(t.aggressor))throw Error("Invalid, duplicate, unsorted, or non-normalized trade print");
 seen.add(t.id);previous=t.ts;
 }
}

function add(a,b){const s=a+b;if(!Number.isSafeInteger(s))throw Error("Integer overflow in volume accounting");return s}

function buildProfile(trades,{startMs,endMs,asOfMs,binTicks,coverage,vaNumerator=70,vaDenominator=100}){
 if(![startMs,endMs,asOfMs,binTicks,vaNumerator,vaDenominator].every(Number.isSafeInteger)||startMs<0||endMs<=startMs||asOfMs<=startMs||binTicks<1||vaNumerator<1||vaDenominator<vaNumerator)throw Error("Invalid profile settings");
 const cutoff=Math.min(endMs,asOfMs);assertCoverage(coverage,startMs,cutoff);validateTrades(trades);
 const sparse=new Map();let total=0,buy=0,sell=0,unknown=0,first=Infinity,last=-Infinity,tradeCount=0,closeTicks=null;
 for(const t of trades){if(t.ts<startMs||t.ts>=cutoff)continue;const bin=Math.floor(t.priceTicks/binTicks);const row=sparse.get(bin)??{volumeLots:0,buyLots:0,sellLots:0,unknownLots:0};
 row.volumeLots=add(row.volumeLots,t.sizeLots);const k=t.aggressor==="buy"?"buyLots":t.aggressor==="sell"?"sellLots":"unknownLots";row[k]=add(row[k],t.sizeLots);
 sparse.set(bin,row);total=add(total,t.sizeLots);if(k==="buyLots")buy=add(buy,t.sizeLots);else if(k==="sellLots")sell=add(sell,t.sizeLots);else unknown=add(unknown,t.sizeLots);
 first=Math.min(first,bin);last=Math.max(last,bin);tradeCount++;closeTicks=t.priceTicks;
 }
 if(!total)throw Error("No trades in profile window");if(last-first>50000||!Number.isSafeInteger((last+1)*binTicks))throw Error("Unsafe price bin range");
 const bins=[];for(let i=first;i<=last;i++){const q=sparse.get(i)??{volumeLots:0,buyLots:0,sellLots:0,unknownLots:0};bins.push({index:i,lowerTicks:i*binTicks,upperExclusiveTicks:(i+1)*binTicks,...q})}
 let poc=0;for(let i=1;i<bins.length;i++)if(bins[i].volumeLots>bins[poc].volumeLots)poc=i;
 let lo=poc,hi=poc,included=bins[poc].volumeLots;const target=Number((BigInt(total)*BigInt(vaNumerator)+BigInt(vaDenominator)-1n)/BigInt(vaDenominator));
 while(included<target){const left=lo>0?bins[lo-1].volumeLots:-1,right=hi<bins.length-1?bins[hi+1].volumeLots:-1;if(left>=right){lo--;included=add(included,bins[lo].volumeLots)}else{hi++;included=add(included,bins[hi].volumeLots)}}
 const hvn=[],lvn=[];for(let i=1;i<bins.length-1;i++){const v=bins[i].volumeLots,a=bins[i-1].volumeLots,b=bins[i+1].volumeLots;if(v>a&&v>b)hvn.push(bins[i].index);if(v<a&&v<b)lvn.push(bins[i].index)}
 return {kind:"EXACT_TRADE_BIN_PROFILE",state:asOfMs>=endMs?"FROZEN":"DEVELOPING",startMs,endMs,asOfMs,observedUntilExclusiveMs:cutoff,coverage:{...coverage},binTicks,vaNumerator,vaDenominator,tradeCount,totalLots:total,buyLots:buy,sellLots:sell,unknownLots:unknown,closeTicks,poc:bins[poc],valueArea:{lowerTicks:bins[lo].lowerTicks,upperExclusiveTicks:bins[hi].upperExclusiveTicks,volumeLots:included,fraction:included/total},highVolumeNodeIndices:hvn,lowVolumeNodeIndices:lvn,bins};
}

function closeClassification(profile){
 if(profile.state!=="FROZEN")throw Error("Prior session is not finalized");
 return profile.closeTicks<profile.valueArea.lowerTicks?"BELOW":profile.closeTicks>=profile.valueArea.upperExclusiveTicks?"ABOVE":"INSIDE";
}

function firstPocTouch(profile,trades,{asOfMs,coverage}){
 if(profile.kind!=="EXACT_TRADE_BIN_PROFILE"||profile.state!=="FROZEN"||!Number.isSafeInteger(asOfMs)||asOfMs<profile.endMs)throw Error("Frozen profile required");
 assertCoverage(coverage,profile.endMs,asOfMs);if(coverage.source!==profile.coverage.source||coverage.venue!==profile.coverage.venue||coverage.symbol!==profile.coverage.symbol)throw Error("Mismatched trade tape");validateTrades(trades);
 const touch=trades.find(t=>t.ts>=profile.endMs&&t.ts<asOfMs&&t.priceTicks>=profile.poc.lowerTicks&&t.priceTicks<profile.poc.upperExclusiveTicks);
 return {state:touch?"TOUCHED":"UNTOUCHED_IN_DECLARED_COVERAGE",profileEndMs:profile.endMs,asOfMs,firstTouch:touch?{id:touch.id,ts:touch.ts,priceTicks:touch.priceTicks}:null};
}

function compareProfiles(prior,current){
 if(prior.state!=="FROZEN"||prior.endMs>current.startMs||prior.binTicks!==current.binTicks||prior.coverage.venue!==current.coverage.venue||prior.coverage.symbol!==current.coverage.symbol||prior.coverage.source!==current.coverage.source||prior.vaNumerator!==current.vaNumerator||prior.vaDenominator!==current.vaDenominator)throw Error("Profiles must be comparable and ordered");
 const a=prior.valueArea,b=current.valueArea,overlap=Math.max(0,Math.min(a.upperExclusiveTicks,b.upperExclusiveTicks)-Math.max(a.lowerTicks,b.lowerTicks));
 let relationship="OVERLAP_MIXED";if(b.lowerTicks>=a.upperExclusiveTicks)relationship="HIGHER";else if(b.upperExclusiveTicks<=a.lowerTicks)relationship="LOWER";else if(b.lowerTicks>=a.lowerTicks&&b.upperExclusiveTicks<=a.upperExclusiveTicks)relationship="INSIDE";else if(b.lowerTicks>a.lowerTicks&&b.upperExclusiveTicks>a.upperExclusiveTicks)relationship="OVERLAP_HIGHER";else if(b.lowerTicks<a.lowerTicks&&b.upperExclusiveTicks<a.upperExclusiveTicks)relationship="OVERLAP_LOWER";else if(b.lowerTicks<=a.lowerTicks&&b.upperExclusiveTicks>=a.upperExclusiveTicks)relationship="OUTSIDE";
 return {relationship,overlapTicks:overlap,pocMigrationTicks:current.poc.lowerTicks-prior.poc.lowerTicks,currentState:current.state,currentAsOfMs:current.asOfMs};
}

function selfTest(){
 let checks=0;const a=(x,s)=>{if(!x)throw Error(s);checks++},reject=(fn,s)=>{let fail=false;try{fn()}catch{fail=true}a(fail,s)};
 const coverage={source:"synthetic-fixture",venue:"TEST",symbol:"XYZ",startMs:0,endMs:300,complete:true};
 const trades=[{id:"a",ts:1,priceTicks:100,sizeLots:2,aggressor:"buy"},{id:"b",ts:2,priceTicks:110,sizeLots:5,aggressor:"sell"},{id:"c",ts:3,priceTicks:120,sizeLots:3,aggressor:"unknown"},{id:"d",ts:4,priceTicks:130,sizeLots:1,aggressor:"buy"},{id:"e",ts:110,priceTicks:110,sizeLots:2,aggressor:"unknown"},{id:"f",ts:120,priceTicks:150,sizeLots:5,aggressor:"buy"}];
 const opts={startMs:0,endMs:100,asOfMs:100,binTicks:10,coverage};const p=buildProfile(trades,opts);
 a(p.totalLots===11&&p.buyLots===3&&p.sellLots===5&&p.unknownLots===3,"volume conservation");
 a(p.poc.lowerTicks===110&&p.poc.volumeLots===5,"POC");
 a(p.valueArea.lowerTicks===110&&p.valueArea.upperExclusiveTicks===130&&p.valueArea.volumeLots===8,"70% VA");
 a(p.tradeCount===4&&p.state==="FROZEN"&&closeClassification(p)==="ABOVE","frozen close");
 a(JSON.stringify(p)===JSON.stringify(buildProfile(trades.slice(0,4),opts)),"future invariance");
 const developing=buildProfile(trades,{...opts,asOfMs:3});a(developing.totalLots===7&&developing.state==="DEVELOPING","as-of cutoff");
 reject(()=>closeClassification(developing),"developing not prior session");
 const tie=buildProfile([{...trades[0],sizeLots:5},{...trades[1],sizeLots:5}],opts);a(tie.poc.lowerTicks===100,"lower POC tie break");
 const gap=buildProfile([{...trades[0],sizeLots:5},{...trades[3],sizeLots:5}],opts);a(gap.bins.length===4&&gap.bins[1].volumeLots===0&&gap.valueArea.volumeLots===10,"dense bins and contiguous value area");
 a(firstPocTouch(p,trades,{asOfMs:110,coverage}).firstTouch===null,"half-open observation cutoff");
 a(firstPocTouch(p,trades,{asOfMs:111,coverage}).firstTouch.id==="e","first trade touch");
 reject(()=>firstPocTouch(p,trades,{asOfMs:111,coverage:{...coverage,complete:false}}),"fail closed incomplete tape");
 reject(()=>buildProfile([...trades,trades.at(-1)],opts),"duplicates");
 reject(()=>buildProfile([{date:"2025-01-01",open:100,close:100,volume:1}],opts),"reject OHLCV as trade prints");
 reject(()=>buildProfile(trades,{...opts,coverage:{...coverage,endMs:99}}),"coverage gap");
 const next=buildProfile(trades,{...opts,startMs:100,endMs:200,asOfMs:200});a(compareProfiles(p,next).relationship==="HIGHER"&&compareProfiles(p,next).pocMigrationTicks===40,"profile comparison");
 reject(()=>compareProfiles(p,{...next,coverage:{...coverage,symbol:"OTHER"}}),"different instrument");
 return {checks,fixture:{poc:p.poc,valueArea:p.valueArea,closeClassification:closeClassification(p),totalLots:p.totalLots,firstTouch:firstPocTouch(p,trades,{asOfMs:121,coverage}),comparison:compareProfiles(p,next)}};
}
export {buildProfile,closeClassification,firstPocTouch,compareProfiles,selfTest};
