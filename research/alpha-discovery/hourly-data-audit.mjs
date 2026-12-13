// Fail-closed hourly market-data audit; not a trading strategy.
function auditHourly(csv,start="2020-01-01",end="2026-04-30"){
 const rows=csv.trim().split(/\r?\n/);if(rows.shift()!=="timestamp,open,high,low,close,volume,close_time,quote_vol,trades,taker_buy_vol,taker_buy_quote,datetime")throw Error("unexpected schema");
 const from=Date.parse(start),to=Date.parse(end)+86400000,seen=new Set(),invalid=[],duplicates=[],outOfOrder=[];let prev=-Infinity,within=0;
 for(const [i,line] of rows.entries()){const a=line.split(","),t=Number(a[0]);if(!Number.isSafeInteger(t))throw Error("bad timestamp line "+(i+2));if(t<from||t>=to)continue;within++;
 const iso=new Date(t).toISOString();if(seen.has(t))duplicates.push(iso);if(t<prev)outOfOrder.push(iso);seen.add(t);prev=t;
 const [o,h,l,c,v]=a.slice(1,6).map(Number),buy=Number(a[9]);const issues=[];
 if(t%3600000!==0)issues.push("not hour-aligned");
 if(![o,h,l,c,v].every(x=>Number.isFinite(x)&&x>0)||h<Math.max(o,c,l)||l>Math.min(o,c))issues.push("invalid OHLCV");
 if(!Number.isFinite(buy)||buy<0||buy>v)issues.push("invalid taker buy volume");
 if(Number(a[6])!==t+3599999)issues.push("close time mismatch");
 if(issues.length)invalid.push({date:iso,line:i+2,issues});
 }
 const missing=[];for(let t=from;t<to;t+=3600000)if(!seen.has(t))missing.push(new Date(t).toISOString());
 return {start,end,expectedHours:(to-from)/3600000,within,missing,duplicates,outOfOrder,invalid,monthStartMissing:missing.filter(s=>s.slice(8,13)==="01T00").length,eligible:missing.length===0&&duplicates.length===0&&outOfOrder.length===0&&invalid.length===0};
}

function tests10(){
 const h="timestamp,open,high,low,close,volume,close_time,quote_vol,trades,taker_buy_vol,taker_buy_quote,datetime",t=Date.parse("2020-01-01"),row=i=>`${t+i*3600000},100,102,99,101,1000,${t+i*3600000+3599999},100000,100,500,50000,unused`,rows=Array.from({length:24},(_,i)=>row(i));
 let n=0;const a=(x,m)=>{if(!x)throw Error(m);n++},run=rs=>auditHourly([h,...rs].join("\n"),"2020-01-01","2020-01-01");
 a(run(rows).eligible,"complete");a(!run(rows.slice(1)).eligible&&run(rows.slice(1)).missing.length===1,"missing");a(run([...rows,rows[0]]).duplicates.length===1,"duplicate");a(run([...rows.slice(1),rows[0]]).outOfOrder.length===1,"order");a(!run(rows.map((s,i)=>i===0?s.replace(",500,50000,",",1001,50000,"):s)).eligible,"invalid volume");return n;
}
export {auditHourly,tests10};
