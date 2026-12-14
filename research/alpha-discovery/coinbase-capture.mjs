// Phase 33: Coinbase Exchange public read-only data adapter. No private endpoints or orders.
const DAY=86400000,BASE="https://api.exchange.coinbase.com",products=["BTC-USD","ETH-USD","SOL-USD","XRP-USD","ADA-USD","AVAX-USD","LINK-USD","DOGE-USD"];
function requireConsent33(rights,now){
 if(!rights||rights.reviewed!==true||rights.aiResearchWrittenConsent!==true||typeof rights.aiConsentReference!=="string"||!rights.aiConsentReference.trim()||!rights.scopes||rights.scopes.internalResearch!==true||!Number.isSafeInteger(now))throw Error("reviewed Coinbase written consent required");
 const review=Date.parse(rights.reviewDate),expiry=rights.expires===null?Infinity:Date.parse(rights.expires);
 if(!Number.isFinite(review)||review>now||Number.isNaN(expiry)||expiry<now)throw Error("invalid or expired consent date");
}
function parseCoinbaseCandles33(rows,start,end,now){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start%DAY||end%DAY||end<=start||(end-start)/DAY>250||end>now||!Array.isArray(rows)||rows.length>300)throw Error("invalid candle window");
 const map=new Map();
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==6||!row.every(Number.isFinite))throw Error("invalid candle tuple");
  const [sec,low,high,open,close,volume]=row,t=sec*1000;
  if(!Number.isSafeInteger(t)||t%DAY||![low,high,open,close].every(x=>x>0)||high<Math.max(open,close,low)||low>Math.min(open,close,high)||volume<=0)throw Error("invalid candle values");
  if(t<start||t>=end)continue;
  if(map.has(t)||t+DAY>now)throw Error("duplicate or incomplete candle");
  map.set(t,{t,open,high,low,close,volume,trades:null});
 }
 const out=Array.from({length:(end-start)/DAY},(_,i)=>map.get(start+i*DAY));
 if(out.some(x=>!x))throw Error("missing candle");return out;
}
function parseCoinbaseBook33(body,receivedTs){
 if(!body||!Number.isSafeInteger(body.sequence)||body.sequence<0||body.auction_mode===true||!Number.isSafeInteger(receivedTs)||typeof body.time!=="string")throw Error("invalid book");
 const ts=Date.parse(body.time);if(!Number.isSafeInteger(ts)||ts>receivedTs||receivedTs-ts>5000)throw Error("stale or future book");
 const level=side=>{if(!Array.isArray(side)||side.length!==1||!Array.isArray(side[0])||side[0].length!==3)throw Error("invalid level 1");const [p,q,n]=side[0];if(typeof p!=="string"||typeof q!=="string"||!p.trim()||!q.trim()||![+p,+q].every(x=>Number.isFinite(x)&&x>0)||!Number.isSafeInteger(n)||n<1)throw Error("invalid level");return [+p,+q]};
 const [bid,bidSize]=level(body.bids),[ask,askSize]=level(body.asks);if(bid>=ask)throw Error("locked or crossed book");
 return {ts,receivedTs,bid,ask,bidSize,askSize,sequence:body.sequence};
}
async function read33(path,{rights,fetcher=fetch,clock=Date.now}){
 requireConsent33(rights,clock());const requestTs=clock(),res=await fetcher(BASE+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(10000),headers:{accept:"application/json","user-agent":"AuroraResearch/1.0"}});
 if(!res.ok)throw Error("Coinbase HTTP "+res.status);const raw=await res.text();if(raw.length>2000000)throw Error("response too large");const receivedTs=clock();if(receivedTs<requestTs)throw Error("clock reversal");return {body:JSON.parse(raw),requestTs,receivedTs};
}
async function historicalCoinbase33({product,start,end,rights,fetcher=fetch,clock=Date.now}){
 requireConsent33(rights,clock());if(!products.includes(product)||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start%DAY||end%DAY||end<=start||end>clock()||(end-start)/DAY>4000)throw Error("invalid historical request");
 const rows=[],requests=[];
 for(let a=start;a<end;a+=250*DAY){const b=Math.min(end,a+250*DAY),path="/products/"+product+"/candles?granularity=86400&start="+encodeURIComponent(new Date(a).toISOString())+"&end="+encodeURIComponent(new Date(b).toISOString()),r=await read33(path,{rights,fetcher,clock});rows.push(...parseCoinbaseCandles33(r.body,a,b,r.receivedTs));requests.push({path,requestTs:r.requestTs,receivedTs:r.receivedTs});}
 return {status:"AUTHORIZED_ATTESTATION_HISTORICAL_ONLY",product,rows,requests,prospectiveEvidence:false,tradeCountAvailable:false};
}
async function bookCoinbase33({product,rights,fetcher=fetch,clock=Date.now}){
 requireConsent33(rights,clock());if(!products.includes(product))throw Error("unsupported product");
 const r=await read33("/products/"+product+"/book?level=1",{rights,fetcher,clock});
 return {status:"DIAGNOSTIC_ONLY",product,...parseCoinbaseBook33(r.body,r.receivedTs),requestTs:r.requestTs,prospectiveEvidence:false};
}
function csvCoinbase33(rows){return "timestamp,open,high,low,close,volume\n"+rows.map(x=>[x.t/1000,x.open,x.high,x.low,x.close,x.volume].join(",")).join("\n")+"\n"}
function tests33(){
 const t=Date.UTC(2026,0,1),now=t+3*DAY,rows=[[t/1000+DAY/1000,98,103,100,102,12],[t/1000,97,102,99,100,10]],book={sequence:123,time:new Date(now-500).toISOString(),bids:[["100","2",1]],asks:[["101","3",1]]},rights={reviewed:true,aiResearchWrittenConsent:true,aiConsentReference:"synthetic fixture",reviewDate:"2025-12-31",expires:null,scopes:{internalResearch:true}};
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},bad=(f,m)=>{let ok=false;try{f()}catch{ok=true}a(ok,m)};
 const p=parseCoinbaseCandles33(rows,t,t+2*DAY,now);a(p[0].open===99&&p[0].low===97&&p[0].high===102&&p[0].trades===null,"tuple order");
 a(csvCoinbase33(p).split("\n")[1].split(",").length===6,"six fields");
 bad(()=>parseCoinbaseCandles33(rows.slice(1),t,t+2*DAY,now),"missing");
 bad(()=>parseCoinbaseCandles33([...rows,rows[0]],t,t+2*DAY,now),"duplicate");
 bad(()=>parseCoinbaseCandles33(rows,t,t+2*DAY,t+DAY),"incomplete");
 bad(()=>parseCoinbaseCandles33([[t/1000,110,102,99,100,10],rows[0]],t,t+2*DAY,now),"bad OHLC");
 a(parseCoinbaseBook33(book,now).askSize===3,"book size");
 bad(()=>parseCoinbaseBook33(book,now+6000),"stale");
 bad(()=>parseCoinbaseBook33({...book,time:new Date(now+1).toISOString()},now),"future");
 bad(()=>parseCoinbaseBook33({...book,asks:[["99","2",1]]},now),"crossed");
 bad(()=>parseCoinbaseBook33({...book,auction_mode:true},now),"auction");
 bad(()=>requireConsent33({...rights,aiResearchWrittenConsent:false},now),"consent");
 bad(()=>requireConsent33({...rights,expires:"2025-12-31"},now),"expiry");
 requireConsent33(rights,now);a(true,"reviewed fixture consent");
 return {checks};
}
export {requireConsent33,parseCoinbaseCandles33,parseCoinbaseBook33,historicalCoinbase33,bookCoinbase33,csvCoinbase33,tests33};
