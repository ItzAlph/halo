// Phase 2 research-only accounting and evaluation.
import * as base from './signal-engine.mjs';
function parseBTC(csv){
 const rows=csv.trim().split(/\r?\n/);
 if(rows.shift()!=="date_utc,open,high,low,close,volume,source,fetched_at_utc")throw Error("Unexpected header");
 const bars=rows.map(line=>{const [date,o,h,l,c,v,venue]=line.split(",");if(venue!=="bitstamp")throw Error("Mixed venue");return {date,open:Number(o),high:Number(h),low:Number(l),close:Number(c),volume:Number(v)}}).filter(b=>b.date>="2016-01-01"&&b.date<="2026-12-12");
 for(let i=1;i<bars.length;i++)if(Date.parse(bars[i].date)-Date.parse(bars[i-1].date)!==86400000)throw Error("Nonconsecutive UTC days");
 return bars;
}

function mean2(x){return x.reduce((s,v)=>s+v,0)/x.length}

function seeded(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

function interval(x,tail=.025,block=5,draws=6000){
 if(x.length<30)return null;const rng=seeded(74231),s=[];
 for(let k=0;k<draws;k++){let sum=0,n=0;while(n<x.length){const i=Math.floor(rng()*x.length);for(let j=0;j<block&&n<x.length;j++,n++)sum+=x[(i+j)%x.length]}s.push(sum/x.length)}
 s.sort((a,b)=>a-b);return [s[Math.floor(tail*draws)],s[Math.min(draws-1,Math.floor((1-tail)*draws))]];
}

function ledger(bars,rows,decisions,bps){
 if(rows.length!==decisions.length||!rows.length||!Number.isFinite(bps)||bps<0||bps>=10000)throw Error("Invalid ledger inputs");
 let cash=1,qty=0,peak=1,dd=0,turnover=0,fees=0,entries=0,exits=0;const c=bps/10000,equity=[],period=[],before=[];
 for(let k=0;k<rows.length;k++){
 const r=rows[k];if(k&&rows[k-1].exit!==r.entry)throw Error("Ledger requires adjacent periods");
 const p=bars[r.entry].open,old=cash+qty*p;before.push(old);
 if(decisions[k]&&!qty){qty=cash/(p*(1+c));fees+=qty*p*c;turnover+=qty*p/old;cash=0;entries++}
 if(!decisions[k]&&qty){fees+=qty*p*c;turnover+=qty*p/old;cash=qty*p*(1-c);qty=0;exits++}
 for(let j=r.entry;j<r.exit;j++){const marks=[cash+qty*bars[j].open,cash+qty*bars[j].close];for(const e of marks){peak=Math.max(peak,e);dd=Math.max(dd,1-e/peak)}equity.push({date:bars[j].date,equity:marks[1]})}
 let end=cash+qty*bars[r.exit].open;
 if(k===rows.length-1&&qty){fees+=qty*bars[r.exit].open*c;turnover+=qty*bars[r.exit].open/end;cash=end*(1-c);qty=0;exits++;end=cash}
 peak=Math.max(peak,end);dd=Math.max(dd,1-end/peak);period.push(end/old-1);
 if(k===rows.length-1)equity.push({date:bars[r.exit].date,equity:end});
 }
 return {netReturn:cash-1,maxDrawdown:dd,entries,exits,coverage:decisions.filter(Boolean).length/rows.length,turnover,feesInStartingEquity:fees,period, equity};
}

function studyV2(base,bars){
 const bps=10,h=5,margin=.001,rows=base.events(bars,h),s=base.split(rows,bars.length,h);
 if(Math.min(s.train.length,s.dev.length,s.test.length)<30)throw Error("Too few observations");
 const r=base.ridge(s.train),g=base.boostedStumps(s.train);
 const arms=[["cash",()=>false],["buy-and-hold",()=>true],["momentum",e=>e.x[2]>0],["reversal",e=>e.x[1]<0],["ridge",e=>base.netReturn(r(e.x),bps)>margin],["boosted-stumps",e=>base.netReturn(g(e.x),bps)>margin]];
 const compact=({period,equity,...m})=>m;
 const assess=(set,fn,cost,tail)=>{const decision=set.map(fn),a=ledger(bars,set,decision,cost),bh=ledger(bars,set,set.map(()=>true),cost);
 const excess=a.period.map((v,i)=>v-bh.period[i]),rng=seeded(119),random=[];
 for(let k=0;k<128;k++){const d=decision.slice();for(let i=d.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[d[i],d[j]]=[d[j],d[i]]}random.push(ledger(bars,set,d,cost).netReturn)}
 random.sort((a,b)=>a-b);
 return {...compact(a),meanPeriodReturn:mean2(a.period),meanExcess:mean2(excess),absoluteCI:interval(a.period,tail),excessCI:interval(excess,tail),benchmark:compact(bh),matchedRandom:{median:random[64],p95:random[121],n:128},equity:a.equity};};
 // Four candidate arms, two required endpoints; Bonferroni two-sided intervals.
 const dev=arms.map(([name,fn])=>({name,...assess(s.dev,fn,bps,.05/(2*4*2))}));
 const qualified=dev.filter(x=>!["cash","buy-and-hold"].includes(x.name)&&x.entries>=10&&x.absoluteCI?.[0]>0&&x.excessCI?.[0]>0).sort((a,b)=>b.meanPeriodReturn-a.meanPeriodReturn);
 const selected=qualified[0]?.name??"cash",fn=arms.find(a=>a[0]===selected)[1],holdout=assess(s.test,fn,bps,.025),stress=assess(s.test,fn,2*bps,.025);
 const reduce=({equity,...x})=>x;
 return {status:"RESEARCH_ONLY",parameters:{horizon:h,bpsPerSide:bps,margin,developmentTail:.05/(2*4*2)},counts:{train:s.train.length,dev:s.dev.length,test:s.test.length},dates:Object.fromEntries(Object.entries(s).filter(([k])=>k!=="boundaries").map(([k,v])=>[k,[v[0].date,v.at(-1).exitDate]])),development:dev.map(reduce),selected,holdout:reduce(holdout),stress:reduce(stress),holdoutEquity:holdout.equity.filter((_,i,a)=>i%30===0||i===a.length-1),evidence:selected!=="cash"&&holdout.entries>=10&&holdout.absoluteCI?.[0]>0&&holdout.excessCI?.[0]>0&&stress.netReturn>0?"EXPLORATORY_PASS":"NO_EDGE_ESTABLISHED"};
}

function testV2(base){
 let n=0;const a=(x,msg)=>{if(!x)throw Error(msg);n++};
 const b=base.synthetic(),rows=base.events(b),s=base.split(rows,b.length,5),d=s.test.map(()=>true),p=ledger(b,s.test,d,10);
 a(p.entries===1&&p.exits===1,"continuous hold");a(Math.abs(p.netReturn-base.netReturn(b[s.test.at(-1).exit].open/b[s.test[0].entry].open-1,10))<1e-10,"hold accounting");
 a(ledger(b,s.test,d.map(()=>false),10).netReturn===0,"cash");a(ledger(b,s.test,d,20).netReturn<p.netReturn,"cost stress");
 a(Math.abs(p.period.reduce((s,x)=>s*(1+x),1)-1-p.netReturn)<1e-10,"period accounting");
 const positive=studyV2(base,b),negative=studyV2(base,base.synthetic(1800,false,27));
 a(positive.selected!=="cash"&&positive.holdout.netReturn>0,"planted edge");a(negative.selected==="cash","null abstention");
 a(positive.dates.train[1]<positive.dates.dev[0]&&positive.dates.dev[1]<positive.dates.test[0],"chronology");
 return {checks:n,positive:{selected:positive.selected,evidence:positive.evidence},negative:{selected:negative.selected,evidence:negative.evidence}};
}
export {parseBTC,ledger,interval,studyV2,testV2};
