// Fixed-universe long-only spot diagnostic.
const UNIVERSE35=Object.freeze(["BTC","ETH","SOL","XRP","ADA","AVAX","LINK","DOGE"]),D=86400000;
function day35(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error("ISO day required");const t=Date.parse(s);if(!Number.isSafeInteger(t)||new Date(t).toISOString().slice(0,10)!==s)throw Error("invalid day");return t}
function validate35(data,start,end){
 const begin=day35(start),finish=day35(end),days=(finish-begin)/D;
 if(days<1||days+366>4000||!data||Object.keys(data).sort().join(",")!==[...UNIVERSE35].sort().join(","))throw Error("invalid universe/window");
 const tapes=UNIVERSE35.map(k=>{const rows=data[k];if(!Array.isArray(rows)||rows.length!==days+366)throw Error("incomplete universe");for(let i=0;i<rows.length;i++){const b=rows[i];if(!b||b.t!==begin+(i-365)*D||![b.open,b.high,b.low,b.close,b.volume].every(x=>Number.isFinite(x)&&x>0)||b.high<Math.max(b.open,b.close,b.low)||b.low>Math.min(b.open,b.close,b.high))throw Error("invalid aligned bar")}return rows});
 return {tapes,days,begin,finish};
}
function replay35(data,start,end){
 const {tapes,days,begin}=validate35(data,start,end),n=UNIVERSE35.length,zero=()=>Array(n).fill(0),out=[];
 const signal=(j,arm)=>{
 if(arm==="cash")return zero();
 if(arm==="sma")return tapes.map(t=>t[j].close>t.slice(j-49,j+1).reduce((s,b)=>s+b.close/50,0)?1/n:0);
 const ranked=tapes.map((t,k)=>({k,ret:t[j].close/t[j-20].close-1,trend:t[j].close>t.slice(j-99,j+1).reduce((s,b)=>s+b.close/100,0)})).filter(x=>x.ret>0&&(arm!=="top3Trend"||x.trend)).sort((a,b)=>b.ret-a.ret||(UNIVERSE35[a.k]<UNIVERSE35[b.k]?-1:1)).slice(0,3);
 const w=zero();for(const r of ranked)w[r.k]=1/3;return w;
 };
 for(const arm of ["cash","passive","sma","top3","top3Trend"])for(const bps of [10,25])for(const delay of [0,1]){
 let E=1,w=zero(),peak=1,dd=0,turnover=0,fees=0,gross=0,concentration=0,rebalanceDays=0;
 for(let i=365;i<=365+days;i++){
 if(i>365){const grown=w.map((v,k)=>v*tapes[k][i].open/tapes[k][i-1].open),factor=1-w.reduce((s,v)=>s+v,0)+grown.reduce((s,v)=>s+v,0);if(!(factor>0))throw Error("invalid NAV");E*=factor;w=grown.map(v=>v/factor)}
 const last=i===365+days,first=i===365,weekly=first||new Date(begin+(i-365)*D).getUTCDay()===1;
 const target=last?zero():arm==="passive"?(first?Array(n).fill(1/n):null):arm.startsWith("top3")&&!weekly?null:signal(i-1-delay,arm);
 if(target){let lo=0,hi=1;for(let j=0;j<64;j++){const m=(lo+hi)/2,cost=bps/10000*target.reduce((s,v,k)=>s+Math.abs(v*m-w[k]),0);if(m+cost>1)hi=m;else lo=m}const f=(lo+hi)/2,traded=target.reduce((s,v,k)=>s+Math.abs(v*f-w[k]),0);if(traded>1e-10)rebalanceDays++;turnover+=traded;fees+=E*(1-f);E*=f;w=target.slice()}
 if(!last){gross+=w.reduce((s,v)=>s+v,0);concentration+=Math.max(...w)}peak=Math.max(peak,E);dd=Math.max(dd,1-E/peak);
 }
 out.push({arm,bps,delay,return:E-1,maxDrawdown:dd,turnover,fees,meanGross:gross/days,meanLargestWeight:concentration/days,rebalanceDays});
 }
 return {status:"RETROSPECTIVE_FIXED_UNIVERSE_ONLY",start,end,universe:[...UNIVERSE35],days,results:out,prospectiveEvidence:false,liveExecutionAllowed:false};
}
function tests35(){
 const t=Date.UTC(2025,0,1),start="2025-01-01",end="2025-03-02",data=Object.fromEntries(UNIVERSE35.map((a,k)=>[a,Array.from({length:426},(_,i)=>{const p=100+i*(k+1)/10;return {t:t+(i-365)*D,open:p,high:p+1,low:p-1,close:p,volume:10}})]));
 let checks=0;const a=(x,m)=>{if(!x)throw Error(m);checks++},bad=f=>{let ok=false;try{f()}catch{ok=true}a(ok,"reject")},r=replay35(data,start,end);
 a(r.results.length===20,"scenario count");a(r.results.every(x=>Number.isFinite(x.return)&&x.meanGross<=1+1e-12&&x.meanLargestWeight<=1+1e-12),"finite unlevered");a(r.results.filter(x=>x.arm==="cash").every(x=>x.return===0&&x.turnover===0),"cash");
 a(r.results.filter(x=>x.arm==="top3").every(x=>x.return>0&&x.rebalanceDays<=11),"weekly momentum");a(r.results.filter(x=>x.arm==="sma").every(x=>x.return>0),"trend");
 for(const arm of ["passive","sma","top3","top3Trend"]){a(r.results.find(x=>x.arm===arm&&x.bps===25&&x.delay===0).return<=r.results.find(x=>x.arm===arm&&x.bps===10&&x.delay===0).return,"cost direction")}
 bad(()=>replay35({...data,DOGE:data.DOGE.slice(1)},start,end));bad(()=>replay35({...data,EXTRA:data.BTC},start,end));
 const altered=JSON.parse(JSON.stringify(data));altered.BTC[400].t+=D;bad(()=>replay35(altered,start,end));
 const down=Object.fromEntries(UNIVERSE35.map(k=>[k,data[k].map((b,i)=>({...b,open:1000-i,high:1001-i,low:999-i,close:1000-i}))]));a(replay35(down,start,end).results.filter(x=>x.arm==="top3"||x.arm==="top3Trend"||x.arm==="sma").every(x=>x.return===0),"falling market abstention");
 a(!r.liveExecutionAllowed&&!r.prospectiveEvidence,"no promotion");return {checks,fixtureScenarios:r.results.length};
}

export {UNIVERSE35,day35,validate35,replay35,tests35};
