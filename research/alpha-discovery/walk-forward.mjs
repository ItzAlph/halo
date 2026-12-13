// Phase 4 research-only walk-forward simulation.
function parseETH(csv){
 const lines=csv.trim().split(/\r?\n/);if(lines.shift()!=="Date,Open,High,Low,Close,Adj Close,Volume")throw Error("unexpected ETH header");
 return lines.filter(l=>l.slice(0,10)>="2016-01-01"&&l.slice(0,10)<="2020-04-16").map(l=>{const [date,o,h,low,c,adj,v]=l.split(",");if(Number(c)!==Number(adj))throw Error("Adjustment ambiguity");return {date,open:Number(o),high:Number(h),low:Number(low),close:Number(c),volume:Number(v)}})
}

function verifyDaily(base,bars){base.validate(bars);for(let i=1;i<bars.length;i++)if(Date.parse(bars[i].date)-Date.parse(bars[i-1].date)!==86400000)throw Error("Missing calendar day "+bars[i].date)}

function average(x){return x.length?x.reduce((s,v)=>s+v,0)/x.length:0}

function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

function blockInterval(x,tail=.025,draws=4000){
 if(x.length<30)return null;const rand=rng(9237),out=[];
 for(let j=0;j<draws;j++){let sum=0,k=0;while(k<x.length){const p=Math.floor(rand()*x.length);for(let l=0;l<5&&k<x.length;l++,k++)sum+=x[(p+l)%x.length]}out.push(sum/x.length)}
 out.sort((a,b)=>a-b);return [out[Math.floor(draws*tail)],out[Math.min(draws-1,Math.floor(draws*(1-tail)))]];
}

function buildRows(base,bars){
 const a=base.events(bars,5).filter(e=>e.t>=60);
 for(const e of a){
 const t=e.t,close=bars[t].close;
 const sma=average(bars.slice(t-49,t+1).map(x=>x.close));
 const returns=bars.slice(t-20,t+1).slice(1).map((b,i)=>Math.log(b.close/bars[t-20+i].close)),mu=average(returns);
 const vol=Math.sqrt(average(returns.map(x=>(x-mu)**2)));
 e.regime={up:close>sma,vol,relativeVolume:e.x[4]};
 e.x=[...e.x,close/sma-1,Math.log(close/bars[t-60].close),vol];
 }
 return a
}

function policies(base,train){
 const r=base.ridge(train),g=base.boostedStumps(train),bps=10,margin=.001;
 const vol=train.map(e=>e.regime.vol).sort((a,b)=>a-b),cut=vol[Math.floor(vol.length*.75)];
 return [
 ["cash",()=>false],["buy-hold",()=>true],
 ["momentum",e=>e.x[2]>0],["reversal",e=>e.x[1]<0],
 ["regime-trend",e=>e.regime.up&&e.regime.vol<=cut],
 ["regime-pullback",e=>e.regime.up&&e.x[1]<0&&e.regime.vol<=cut],
 ["ridge",e=>base.netReturn(r(e.x),bps)>margin],
 ["boosted-stumps",e=>base.netReturn(g(e.x),bps)>margin]
 ];
}

function assess(v2,bars,rows,fn,bps,tail=.025){
 const d=rows.map(fn),a=v2.ledger(bars,rows,d,bps),bh=v2.ledger(bars,rows,rows.map(()=>true),bps);
 const log=a.period.map(x=>Math.log1p(x)),excess=log.map((x,i)=>x-Math.log1p(bh.period[i]));
 return {return:a.netReturn,drawdown:a.maxDrawdown,entries:a.entries,coverage:a.coverage,meanLog:average(log),meanExcessLog:average(excess),absoluteCI:blockInterval(log,tail),excessCI:blockInterval(excess,tail),benchmark:bh.netReturn,log,excess};
}

function strip({log,excess,...r}){return r}

function walkForward(base,v2,bars){
 verifyDaily(base,bars);const rows=buildRows(base,bars),folds=[],allLog=[],allExcess=[],allBenchmarkLog=[],tails=.05/(2*6*2);let total=1,bh=1,stressTotal=1;
 for(let start=0;start+244<=rows.length;start+=60){
 const train=rows.slice(start,start+120),dev=rows.slice(start+122,start+182),test=rows.slice(start+184,start+244);
 const arm=policies(base,train),results=arm.map(([name,fn])=>({name,...strip(assess(v2,bars,dev,fn,10,tails))}));
 const eligible=results.filter(x=>!["cash","buy-hold"].includes(x.name)&&x.entries>=5&&x.absoluteCI?.[0]>0&&x.excessCI?.[0]>0).sort((a,b)=>b.meanLog-a.meanLog);
 const selected=eligible[0]?.name??"cash",fn=arm.find(x=>x[0]===selected)[1];
 const a=assess(v2,bars,test,fn,10),stress=assess(v2,bars,test,fn,20);
 total*=1+a.return;bh*=1+a.benchmark;stressTotal*=1+stress.return;allLog.push(...a.log);allExcess.push(...a.excess);
 allBenchmarkLog.push(...a.log.map((x,i)=>x-a.excess[i]));
 folds.push({train:[train[0].date,train.at(-1).exitDate],dev:[dev[0].date,dev.at(-1).exitDate],test:[test[0].date,test.at(-1).exitDate],selected,development:results,testMetrics:strip(a),costStress:strip(stress)});
 }
 if(!folds.length)throw Error("Insufficient data");
 return {status:"DIAGNOSTIC_ONLY",rows:rows.length,folds,aggregate:{folds:folds.length,activeFolds:folds.filter(f=>f.selected!=="cash").length,events:allLog.length,entries:folds.reduce((s,f)=>s+f.testMetrics.entries,0),netReturn:total-1,continuousHoldWithinFolds:bh-1,stressReturn:stressTotal-1,meanLog:average(allLog),meanExcessLog:average(allExcess),absoluteCI:blockInterval(allLog),excessCI:blockInterval(allExcess),benchmarkMeanLog:average(allBenchmarkLog)}};
}

function testWalk(base,v2){
 let checks=0;const a=(x,s)=>{if(!x)throw Error(s);checks++};
 const bars=base.synthetic(2400,true,27),r=walkForward(base,v2,bars),nullR=walkForward(base,v2,base.synthetic(2400,false,27));
 a(r.folds.every(f=>f.train[1]<f.dev[0]&&f.dev[1]<f.test[0]),"purge");
 a(r.folds.every((f,i)=>i===0||r.folds[i-1].test[1]<f.test[1]),"rolling windows");
 a(r.aggregate.activeFolds>0&&r.aggregate.netReturn>0,"planted");
 a(nullR.aggregate.activeFolds===0,"null");
 a(Math.abs(Math.exp(r.aggregate.meanLog*r.aggregate.events)-1-r.aggregate.netReturn)<1e-9,"log compounding");
 const b=buildRows(base,bars),changed=bars.map((x,i)=>i>200?{...x,open:x.open*2,close:x.close*2,high:x.high*2,low:x.low*2}:x);a(JSON.stringify(b.find(x=>x.t===200).x)===JSON.stringify(buildRows(base,changed).find(x=>x.t===200).x),"causality");
 return {checks,positive:r.aggregate,negative:nullR.aggregate};
}
export {parseETH,verifyDaily,buildRows,walkForward,testWalk};
