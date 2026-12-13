// Aurora signal-first prototype. Node.js >=18; no external dependencies.
function mean(xs){return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0}

function validate(bars){
 if(!Array.isArray(bars)||bars.length<180)throw Error("At least 180 daily bars required");
 bars.forEach((b,i)=>{if(typeof b.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date||i&&b.date<=bars[i-1].date)throw Error("Dates must be unique, valid, ascending ISO dates");
 for(const k of ["open","high","low","close","volume"])if(!Number.isFinite(b[k])||b[k]<=0)throw Error("Nonpositive or invalid "+k);
 if(b.high<Math.max(b.open,b.close,b.low)||b.low>Math.min(b.open,b.close))throw Error("Invalid OHLC");});
}

function features(b,t){
 const c=b[t].close, prior=b.slice(t-19,t+1), returns=prior.slice(1).map((x,i)=>Math.log(x.close/prior[i].close)), m=mean(returns);
 return [Math.log(c/b[t-1].close),Math.log(c/b[t-5].close),Math.log(c/b[t-20].close),Math.sqrt(mean(returns.map(x=>(x-m)**2))),Math.log(b[t].volume/mean(b.slice(t-20,t).map(x=>x.volume))),c/mean(prior.map(x=>x.close))-1,(b[t].high-b[t].low)/c];
}

function netReturn(gross,bps){const c=bps/10000;return (1+gross)*(1-c)/(1+c)-1}

function events(bars,h=5){
 validate(bars);if(!Number.isInteger(h)||h<1||h>20)throw Error("Invalid horizon");
 const out=[];for(let t=20;t+h+1<bars.length;t+=h){const entry=t+1,exit=t+h+1;out.push({t,entry,exit,date:bars[t].date,entryDate:bars[entry].date,exitDate:bars[exit].date,x:features(bars,t),gross:bars[exit].open/bars[entry].open-1});}return out;
}

function split(rows,n,embargo=5){
 const a=Math.floor(n*.6),b=Math.floor(n*.8);
 return {train:rows.filter(r=>r.exit<a),dev:rows.filter(r=>r.t>=a+embargo&&r.exit<b),test:rows.filter(r=>r.t>=b+embargo),boundaries:[a,b]};
}

function ridge(rows,lambda=2){
 const p=rows[0].x.length,mu=Array.from({length:p},(_,i)=>mean(rows.map(r=>r.x[i]))),sd=mu.map((m,i)=>Math.sqrt(mean(rows.map(r=>(r.x[i]-m)**2)))||1),ym=mean(rows.map(r=>r.gross)),z=x=>x.map((v,i)=>(v-mu[i])/sd[i]);
 const X=rows.map(r=>z(r.x)), A=Array.from({length:p},(_,i)=>Array.from({length:p+1},(_,j)=>j===p?X.reduce((s,x,k)=>s+x[i]*(rows[k].gross-ym),0):X.reduce((s,x)=>s+x[i]*x[j],0)+(i===j?lambda:0)));
 for(let i=0;i<p;i++){let k=i;for(let j=i+1;j<p;j++)if(Math.abs(A[j][i])>Math.abs(A[k][i]))k=j;[A[i],A[k]]=[A[k],A[i]];const pivot=A[i][i];if(Math.abs(pivot)<1e-12)throw Error("Singular ridge");A[i]=A[i].map(v=>v/pivot);for(let j=0;j<p;j++)if(j!==i){let v=A[j][i];A[j]=A[j].map((x,k)=>x-v*A[i][k]);}}
 const w=A.map(a=>a[p]);return x=>ym+z(x).reduce((s,v,i)=>s+v*w[i],0);
}

function boostedStumps(rows,rounds=20,rate=.15){
 const base=mean(rows.map(r=>r.gross)),pred=rows.map(()=>base),trees=[];
 for(let k=0;k<rounds;k++){const res=rows.map((r,i)=>r.gross-pred[i]);let best=null;
 for(let f=0;f<rows[0].x.length;f++){const vals=rows.map(r=>r.x[f]).sort((a,b)=>a-b);for(const q of [.2,.4,.6,.8]){const cut=vals[Math.floor((vals.length-1)*q)],left=[],right=[];rows.forEach((r,i)=>(r.x[f]<=cut?left:right).push(res[i]));if(Math.min(left.length,right.length)<5)continue;const l=mean(left),r=mean(right),loss=left.reduce((s,v)=>s+(v-l)**2,0)+right.reduce((s,v)=>s+(v-r)**2,0);if(!best||loss<best.loss)best={f,cut,l,r,loss};}}
 if(!best)break;trees.push(best);rows.forEach((r,i)=>pred[i]+=rate*(r.x[best.f]<=best.cut?best.l:best.r));}
 return x=>base+rate*trees.reduce((s,t)=>s+(x[t.f]<=t.cut?t.l:t.r),0);
}

function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}

function blockCI(xs,seed=42,draws=1000,block=5){
 if(xs.length<20)return null;const rand=rng(seed),v=[];for(let k=0;k<draws;k++){let sum=0,n=0;while(n<xs.length){let i=Math.floor(rand()*xs.length);for(let j=0;j<block&&n<xs.length;j++,n++)sum+=xs[(i+j)%xs.length];}v.push(sum/xs.length);}v.sort((a,b)=>a-b);return [v[Math.floor(draws*.025)],v[Math.floor(draws*.975)]];
}

function evaluate(rows,action,bps){
 let equity=1,peak=1,dd=0,trades=0;const returns=[],tradeReturns=[],paired=[];
 for(const r of rows){const take=!!action(r),passive=netReturn(r.gross,bps),v=take?passive:0;if(take){trades++;tradeReturns.push(v)}returns.push(v);paired.push(v-passive);equity*=1+v;peak=Math.max(peak,equity);dd=Math.max(dd,1-equity/peak);}
 return {n:rows.length,trades,coverage:trades/rows.length,netReturn:equity-1,maxDrawdown:dd,meanPerOpportunity:mean(returns),meanPerTrade:trades?mean(tradeReturns):null,meanExcessPerOpportunity:mean(paired),opportunityCI:blockCI(returns),excessCI:blockCI(paired)};
}

function runStudy(bars,opts={}){
 const {horizon=5,bps=10,margin=.001}=opts;if(!Number.isFinite(bps)||bps<0||bps>1000||!Number.isFinite(margin)||margin<0)throw Error("Invalid costs or margin");
 const s=split(events(bars,horizon),bars.length,horizon);if(Math.min(s.train.length,s.dev.length,s.test.length)<20)throw Error("Not enough purged nonoverlapping events in each split");
 const r=ridge(s.train),g=boostedStumps(s.train),arms=[["cash",()=>false],["always-invested-periodic",()=>true],["momentum",e=>e.x[2]>0],["reversal",e=>e.x[1]<0],["ridge",e=>netReturn(r(e.x),bps)>margin],["boosted-stumps",e=>netReturn(g(e.x),bps)>margin]];
 const dev=arms.map(([name,fn])=>({name,...evaluate(s.dev,fn,bps)}));
 const qualified=dev.filter(x=>x.name!=="cash"&&x.trades>=10&&x.opportunityCI&&x.opportunityCI[0]>0&&x.excessCI&&x.excessCI[0]>0).sort((a,b)=>b.meanPerOpportunity-a.meanPerOpportunity);
 const selected=qualified[0]?.name??"cash";const fn=arms.find(([name])=>name===selected)[1];
 const holdout=evaluate(s.test,fn,bps),passive=evaluate(s.test,()=>true,bps);
 return {status:"RESEARCH_ONLY",horizon,bpsPerSide:bps,margin,counts:{train:s.train.length,dev:s.dev.length,test:s.test.length},boundaries:s.boundaries,development:dev,selected,holdout,holdoutPassive:passive,costStress:evaluate(s.test,fn,bps*2),holdoutEvidence:selected!=="cash"&&holdout.trades>=10&&holdout.opportunityCI?.[0]>0&&holdout.excessCI?.[0]>0?"EXPLORATORY_PASS":"NO_EDGE_ESTABLISHED"};
}

function synthetic(n=1800,signal=true,seed=27){
 const rand=rng(seed),b=[],signs=[];let p=100;
 for(let i=0;i<n;i++){if(i%5===0)signs.push(rand()<.5?-1:1);const v=signs[Math.floor(i/5)],lagged=signs[Math.floor((i-2)/5)]??0;p*=Math.exp((signal?lagged*.006:0)+(rand()-.5)*.003);const date=new Date(Date.UTC(2000,0,1+i)).toISOString().slice(0,10);b.push({date,open:p,close:p,high:p*1.002,low:p*.998,volume:i%5===0?(v===1?2000:500):1000});}return b;
}

function selfTest(){
 let checks=0;const assert=(x,msg)=>{if(!x)throw Error(msg);checks++};
 const b=synthetic(),rows=events(b),s=split(rows,b.length,5);
 assert(s.train.at(-1).exit<s.dev[0].t&&s.dev.at(-1).exit<s.test[0].t,"split leakage");
 assert(rows.every((r,i)=>!i||rows[i-1].exit===r.entry),"nonoverlap");
 assert(rows.every(r=>r.entry===r.t+1&&r.exit===r.t+6),"next open");
 const changed=b.map((x,i)=>i>100?{...x,close:x.close*2}:x);
 assert(JSON.stringify(features(b,100))===JSON.stringify(features(changed,100)),"future leakage");
 assert(netReturn(0,10)<0&&netReturn(.01,20)<netReturn(.01,10),"cost");
 assert(evaluate(s.test,()=>false,10).netReturn===0,"cash");
 assert(evaluate(s.test,()=>false,10).trades===0,"no trade");
 let failed=false;try{validate([ ...b.slice(0,10),b[9],...b.slice(11)])}catch{failed=true}assert(failed,"duplicate dates rejected");
 const a=runStudy(b),again=runStudy(b),nullStudy=runStudy(synthetic(1800,false,27));
 assert(JSON.stringify(a)===JSON.stringify(again),"determinism");
 assert(a.selected!=="cash"&&a.holdoutEvidence==="EXPLORATORY_PASS","planted signal not learned");
 assert(nullStudy.selected==="cash","null fixture must abstain");
 return {checks,planted:a,null:nullStudy};
}

export {validate,features,netReturn,events,split,ridge,boostedStumps,evaluate,runStudy,synthetic,selfTest};
