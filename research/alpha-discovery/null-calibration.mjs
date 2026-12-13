// Phase 12 synthetic null calibration; not a trading strategy.
function rng12(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/4294967296}}

function nullMarket(rand,n,drift){let v=0;return Array.from({length:n},()=>{const z=Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand());v=.2*v+.04*Math.sqrt(1-.2**2)*z;return drift+v})}

function schedule(rand,n){let state=rand()<.5;return Array.from({length:n},(_,i)=>{if(i&&rand()>.75)state=!state;return state})}

function logs12(r,d,bps=10){const c=bps/10000;let state=false,entries=0,exits=0;const out=r.map((x,i)=>{let v=d[i]?x:0;if(d[i]&&!state){v-=Math.log1p(c);entries++}if(!d[i]&&state){v+=Math.log1p(-c);exits++}state=d[i];if(i===r.length-1&&state){v+=Math.log1p(-c);exits++}return v});return {out,entries,exits}}

function bounds12(x){const n=x.length,b=5,rand=rng12(74231),s=Array.from({length:n},(_,i)=>{let sum=0;for(let j=0;j<b;j++)sum+=x[(i+j)%n];return sum}),draws=6000,vs=[];for(let k=0;k<draws;k++){let sum=0;for(let j=0;j<Math.floor(n/b);j++)sum+=s[Math.floor(rand()*n)];if(n%b){const i=Math.floor(rand()*n);for(let j=0;j<n%b;j++)sum+=x[(i+j)%n]}vs.push(sum/n)}vs.sort((a,b)=>a-b);return {corrected:vs[Math.floor(.05/16*draws)],nominal:vs[Math.floor(.025*draws)]}}

function wilson(k,n){const z=1.95996398454,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,m-h),Math.min(1,m+h)]}

function study12(){const rand=rng12(120031),results=[];for(const drift of [0,.003]){let trialsCorrected=0,trialsNominal=0,armsCorrected=0,armsNominal=0,eligible=0;for(let k=0;k<128;k++){const r=nullMarket(rand,144,drift),bh=logs12(r,r.map(()=>true)).out;let c=0,u=0;for(let j=0;j<4;j++){const d=schedule(rand,r.length),a=logs12(r,d);if(a.entries<10)continue;eligible++;const ab=bounds12(a.out),ex=bounds12(a.out.map((x,i)=>x-bh[i]));if(ab.corrected>0&&ex.corrected>0)c++;if(ab.nominal>0&&ex.nominal>0)u++}armsCorrected+=c;armsNominal+=u;trialsCorrected+=Number(c>0);trialsNominal+=Number(u>0)}results.push({drift,trials:128,arms:512,eligible,trialsCorrected,trialsNominal,armsCorrected,armsNominal,correctedCI:wilson(trialsCorrected,128),nominalCI:wilson(trialsNominal,128),illustrative12CycleRiskCorrected:1-(1-trialsCorrected/128)**12,illustrative12CycleRiskNominal:1-(1-trialsNominal/128)**12})}return results}

function tests12(){let n=0;const a=(x,m)=>{if(!x)throw Error(m);n++};const r=[.02,-.01,.03],b=logs12(r,[true,true,true]);a(b.entries===1&&b.exits===1,"hold costs");a(Math.abs(b.out.reduce((s,x)=>s+x,0)-(.04+Math.log(.999/1.001)))<1e-12,"log accounting");a(logs12(r,[false,false,false]).out.every(x=>x===0),"cash");a(logs12(r,[true,false,true]).entries===2,"entries");a(bounds12(Array(144).fill(0)).corrected===0,"zero bound");a(wilson(0,128)[1]>0,"zero does not prove zero risk");a(JSON.stringify(nullMarket(rng12(1),10,0))===JSON.stringify(nullMarket(rng12(1),10,0)),"seed");return n}
export {study12,tests12};
