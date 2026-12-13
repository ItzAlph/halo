// Read-only Bitstamp diagnostic collector. Does NOT create prospective events or submit orders.
const DAY=86400000,markets={BTC:"btcusd",ETH:"ethusd"};
function parseBook25(body,receivedTs){
 if(!body||typeof body.microtimestamp!=="string"||!/^\d+$/.test(body.microtimestamp))throw Error("missing exchange timestamp");
 const ts=Math.floor(Number(body.microtimestamp)/1000);
 if(!Number.isSafeInteger(ts)||ts>receivedTs||receivedTs-ts>5000)throw Error("stale or future book");
 const side=(rows,descending)=>{if(!Array.isArray(rows)||!rows.length)throw Error("empty side");let previous=null;for(const row of rows){if(!Array.isArray(row)||row.length<2||!row.slice(0,2).every(x=>typeof x==="string"&&x.trim()&&Number.isFinite(Number(x))&&Number(x)>0))throw Error("invalid level");const p=Number(row[0]);if(previous!==null&&(descending?p>=previous:p<=previous))throw Error("unsorted or ungrouped book");previous=p}return rows[0].slice(0,2).map(Number)};
 const [bid,bidSize]=side(body.bids,true),[ask,askSize]=side(body.asks,false);if(bid>=ask)throw Error("locked/crossed book");
 return {ts,bid,ask,bidSize,askSize};
}
function parseCandles25(body,receivedTs,boundary,market){
 if(!Number.isSafeInteger(boundary)||boundary%DAY||!Number.isSafeInteger(receivedTs))throw Error("invalid clock");
 if(body?.data?.pair!==market.toUpperCase().replace("USD","/USD")&&body?.data?.pair!==market.toUpperCase())throw Error("unexpected market");
 const rows=body.data.ohlc;if(!Array.isArray(rows))throw Error("missing candles");
 const seen=new Map();for(const r of rows){if(typeof r.timestamp!=="string"||!/^\d+$/.test(r.timestamp))throw Error("invalid candle time");const ts=Number(r.timestamp)*1000;if(!Number.isSafeInteger(ts)||ts%DAY||seen.has(ts))throw Error("duplicate or unaligned candle");const [o,h,l,c,v]=["open","high","low","close","volume"].map(k=>typeof r[k]==="string"&&r[k].trim()?Number(r[k]):NaN);if(![o,h,l,c].every(x=>Number.isFinite(x)&&x>0)||!Number.isFinite(v)||v<0||h<Math.max(o,l,c)||l>Math.min(o,h,c))throw Error("bad candle");if(ts+DAY>receivedTs||ts>=boundary)throw Error("incomplete or future candle");seen.set(ts,{ts,close:c,observedTs:receivedTs})}
 return Array.from({length:50},(_,i)=>{const r=seen.get(boundary-(50-i)*DAY);if(!r)throw Error("missing candle");return r});
}
async function capture25({boundary,rightsConfirmed,fetcher=fetch,clock=Date.now}){
 if(rightsConfirmed!==true)throw Error("data rights attestation required");
 const get=async(path)=>{const requestedTs=clock(),res=await fetcher("https://www.bitstamp.net/api/v2/"+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(4000),headers:{accept:"application/json"}});if(!res.ok)throw Error("HTTP "+res.status);const raw=await res.text();if(raw.length>2000000)throw Error("response too large");const receivedTs=clock();if(receivedTs<requestedTs)throw Error("clock reversal");return {requestedTs,receivedTs,body:JSON.parse(raw)}};
 const pairs=await Promise.all(Object.entries(markets).map(async([asset,market])=>{const [c,q]=await Promise.all([get("ohlc/"+market+"/?step=86400&limit=50&end="+(boundary/1000-1)+"&exclude_current_candle=true"),get("order_book/"+market+"/?group=1")]);return {asset,market,candles:parseCandles25(c.body,c.receivedTs,boundary,market),quote:parseBook25(q.body,q.receivedTs),raw:{candles:c,book:q}}}));
 const receivedTs=Math.max(...pairs.flatMap(p=>[p.raw.candles.receivedTs,p.raw.book.receivedTs]));
 if(Math.abs(pairs[0].quote.ts-pairs[1].quote.ts)>1000||pairs.some(p=>receivedTs-p.quote.ts>5000))throw Error("cross-leg timing");
 return {status:"CAPTURE_DIAGNOSTIC_ONLY",venue:"Bitstamp",boundary,receivedTs,pairs,strictBoundaryCompatible:pairs.every(p=>p.candles.every(c=>c.observedTs<=boundary)),limitations:"Receipt time is not historical publication time. No prospective event is created."};
}
function tests25(){
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},bad=(f,m)=>{let ok=false;try{f()}catch{ok=true}a(ok,m)};
 const t=Date.UTC(2026,11,14),book={microtimestamp:String((t+500)*1000),bids:[["100","2"],["99","3"]],asks:[["101","4"],["102","5"]]};
 a(parseBook25(book,t+1000).bidSize===2,"size");bad(()=>parseBook25(book,t+6000),"stale");bad(()=>parseBook25({...book,asks:[["99","1"]]},t+1000),"cross");bad(()=>parseBook25({...book,bids:[["99","1"],["100","1"]]},t+1000),"sort");
 const data={data:{pair:"BTC/USD",ohlc:Array.from({length:50},(_,i)=>({timestamp:String((t-(50-i)*DAY)/1000),open:"100",high:"102",low:"99",close:"101",volume:"1"}))}};
 a(parseCandles25(data,t+1000,t,"btcusd").at(-1).observedTs===t+1000,"actual receipt");bad(()=>parseCandles25(data,t-1,t,"btcusd"),"incomplete");bad(()=>parseCandles25(data,t+1000,t,"ethusd"),"symbol");bad(()=>parseCandles25({data:{...data.data,ohlc:data.data.ohlc.slice(1)}},t+1000,t,"btcusd"),"gap");
 bad(()=>parseCandles25({data:{...data.data,ohlc:[...data.data.ohlc,data.data.ohlc[0]]}},t+1000,t,"btcusd"),"duplicate");return {checks};
}
export {parseBook25,parseCandles25,capture25,tests25};
