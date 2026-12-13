// Binance spot aggregate-trade CSV adapter. Explicit timestamp units and decimal steps; never asserts completeness.
function parseDecimal(v){
 if(typeof v!=="string"||!/^\d+(?:\.\d+)?$/.test(v))throw Error("Expected unsigned decimal string");
 const [a,b=""]=v.split(".");if(a.length+b.length>40||b.length>18)throw Error("Decimal precision limit");
 return {n:BigInt(a+b),scale:10n**BigInt(b.length)};
}

function exactUnits(value,step){
 const a=parseDecimal(value),b=parseDecimal(step);if(!b.n||!a.n)throw Error("Zero price, quantity or step");
 const top=a.n*b.scale,bottom=b.n*a.scale;if(top%bottom)throw Error("Value is not an exact multiple of instrument step");
 const n=top/bottom;if(n>BigInt(Number.MAX_SAFE_INTEGER))throw Error("Unsafe integer units");return Number(n);
}

function uint(s){if(!/^\d+$/.test(s)||s.length>24)throw Error("Invalid unsigned integer");return BigInt(s)}

function parseAggTrades(csv,{symbol,tickSize,lotSize,timeUnit,startMs,endMs,source}){
 if(typeof symbol!=="string"||!/^[A-Z0-9]{2,30}$/.test(symbol)||!["ms","us"].includes(timeUnit)||typeof source!=="string"||!source.trim()||!Number.isSafeInteger(startMs)||!Number.isSafeInteger(endMs)||startMs>=endMs)throw Error("Invalid import manifest");
 parseDecimal(tickSize);parseDecimal(lotSize);
 const lines=csv.trim().split(/\r?\n/);if(!lines.length)throw Error("Empty tape");
 if(!/^\d+,/.test(lines[0])){const header=lines.shift().toLowerCase().replace(/[\s_]/g,"");if(!["aggtradeid,price,quantity,firsttradeid,lasttradeid,transacttime,isbuyermaker,isbestmatch","aggregatetradeid,price,quantity,firsttradeid,lasttradeid,timestamp,wasthebuyerthemaker,wasthetradethebestpricematch","aggtradeid,price,quantity,firsttradeid,lasttradeid,timestamp,isbuyermaker,isbestmatch"].includes(header))throw Error("Unrecognized spot aggTrades CSV header")}
 let priorId=null,priorRawTime=null,idGaps=0;const trades=[];
 for(const line of lines){
 const cols=line.split(",");if(cols.length!==8)throw Error("Expected eight spot aggregate-trade columns");
 const [id,p,q,first,last,ts,maker,best]=cols;
 const ix=uint(id),lo=uint(first),hi=uint(last),raw=uint(ts);if(hi<lo||priorId!==null&&ix<=priorId||priorRawTime!==null&&raw<priorRawTime)throw Error("Unsorted or duplicate trade IDs/times");
 if(priorId!==null&&ix!==priorId+1n)idGaps++;priorId=ix;priorRawTime=raw;
 const ms=Number(timeUnit==="us"?raw/1000n:raw);if(!Number.isSafeInteger(ms)||ms<Date.UTC(2010,0,1)||ms>=Date.UTC(2100,0,1))throw Error("Timestamp unit mismatch or unreasonable timestamp");
 if(!["true","false","True","False","TRUE","FALSE","0","1"].includes(maker)||!["true","false","True","False","TRUE","FALSE","0","1"].includes(best))throw Error("Invalid boolean column");
 if(ms<startMs||ms>=endMs)throw Error("Trade outside declared half-open interval");
 trades.push({id:ix.toString(),ts:ms,priceTicks:exactUnits(p,tickSize),sizeLots:exactUnits(q,lotSize),aggressor:["true","1"].includes(maker.toLowerCase())?"sell":"buy"});
 }
 if(!trades.length)throw Error("No trades");
 return {trades,manifest:{source,venue:"BINANCE_SPOT",symbol,startMs,endMs,complete:false,tickSize,lotSize,timeUnit,tradeCount:trades.length,idGaps,firstId:trades[0].id,lastId:trades.at(-1).id,firstTimestampMs:trades[0].ts,lastTimestampMs:trades.at(-1).ts,warning:"This parser does not establish full session coverage. Verify exchange archive checksum, source entitlement, interval boundaries, and missing trade IDs independently before attesting complete=true."}};
}

function selfTest(){
 let checks=0;const a=(v,s)=>{if(!v)throw Error(s);checks++},reject=(fn,s)=>{let failed=false;try{fn()}catch{failed=true}a(failed,s)};
 const t=1735689600000,o={symbol:"BTCUSDT",tickSize:"0.01",lotSize:"0.00001",timeUnit:"us",startMs:t,endMs:t+1000,source:"synthetic"};
 const csv="10,100.02,0.00003,20,22,1735689600000001,true,true\n11,100.01,0.00002,23,23,1735689600123000,false,true";
 const r=parseAggTrades(csv,o);
 a(r.trades[0].priceTicks===10002&&r.trades[0].sizeLots===3,"integer exactness");a(r.trades[0].aggressor==="sell"&&r.trades[1].aggressor==="buy","maker side");
 a(r.trades[1].ts===t+123,"microseconds");a(r.manifest.complete===false&&r.manifest.idGaps===0,"not coverage proof");
 a(parseAggTrades(csv.replace("\n11,","\n12,"),o).manifest.idGaps===1,"missing id diagnostic");
 reject(()=>parseAggTrades(csv,{...o,timeUnit:"ms"}),"unit mismatch");
 reject(()=>parseAggTrades(csv.replace("100.02","100.021"),o),"nonintegral tick");
 reject(()=>parseAggTrades(csv.replace("\n11,","\n10,"),o),"duplicate id");
 reject(()=>parseAggTrades(csv,{...o,endMs:t+100}),"interval boundary");
 reject(()=>parseAggTrades(csv.replace("false,true","unknown,true"),o),"bad boolean");
 return {checks,fixture:r};
}
export {exactUnits,parseAggTrades,selfTest};
