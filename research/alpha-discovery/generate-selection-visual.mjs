import {readFileSync,writeFileSync} from "node:fs";
function chart29(r){
 const t=(x,y,s,size=16,color="#e8f0fc",ext="")=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${ext}>${String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text>`,rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/>`,pct=n=>(n>=0?"+":"")+(100*n).toFixed(1)+"%";
 let b=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="625" viewBox="0 0 1200 625" role="img" aria-label="Annual strategy selection diagnostic"><rect width="1200" height="625" rx="18" fill="#0b1220"/><g font-family="Arial, Helvetica, sans-serif">`;
 b+=t(42,46,"Strategy selector | Does switching add value?",29,"#e8f0fc",'font-weight="700"')+t(42,77,"2021–Nov 28, 2026 · compound annual-reset simulations · retrospective only",17,"#a4b5ce");
 b+=t(42,115,"Annual selection using previous two complete years",17,"#a4b5ce");
 for(let i=0;i<r.decisions.length;i++){const d=r.decisions[i],x=42+i*187;b+=rect(x,133,174,86,d.chosen==="cash"?"#29374c":"#163b37")+t(x+15,157,d.year,15,"#a4b5ce")+t(x+15,184,d.chosen==="cash"?"CASH":d.chosen==="sma"?"SMA":"MOMENTUM",19,d.chosen==="cash"?"#a4b5ce":"#51d7ae",'font-weight="700"')+t(x+15,204,pct(d.outcomes.selector.stress)+" stress",14,d.outcomes.selector.stress<0?"#ff8393":"#e8f0fc")}
 b+=t(42,261,"Compounded outcomes",19,"#e8f0fc",'font-weight="700"')+t(330,261,"Base (green) / combined stress (blue)",15,"#a4b5ce");
 const labels={selector:"Lagged selector",sma:"Fixed SMA",momentum:"Fixed momentum",passive:"Buy & hold",cash:"Cash"};
 const max=Math.max(...Object.values(r.compound).flatMap(x=>[x.base,x.stress]));let i=0;for(const [k,v] of Object.entries(r.compound)){const y=286+i++*54;b+=t(42,y+23,labels[k],16)+rect(250,y,740*v.base/max,18,"#51d7ae")+rect(250,y+22,740*v.stress/max,16,"#62a8ff")+t(1010,y+14,pct(v.base),15,"#51d7ae")+t(1010,y+35,pct(v.stress),15,"#62a8ff")}
 b+=t(42,595,"Phase 29 • Selector underperformed fixed SMA and missed two recovery years. No live or prospective qualification.",14,"#a4b5ce")+"</g></svg>\n";return b
}
const r=JSON.parse(readFileSync(new URL("candidate-selection-v29.json",import.meta.url),"utf8"));writeFileSync(new URL("assets/selection-diagnostic.svg",import.meta.url),chart29(r));
