import {readFileSync,writeFileSync} from "node:fs";
function visual30(r){
 const txt=(x,y,s,size=16,color="#e8f0fc",ext="")=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${ext}>${String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text>`,rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/>`,pct=n=>(n>=0?"+":"")+(100*n).toFixed(2)+"%";
 let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="565" viewBox="0 0 1200 565" role="img" aria-label="Daily market regime diagnostic"><rect width="1200" height="565" rx="18" fill="#0b1220"/><g font-family="Arial, Helvetica, sans-serif">';
 b+=txt(42,48,"Daily regime selection | Stress exposes fragility",29,"#e8f0fc",'font-weight="700"')+txt(42,78,"BTC/ETH spot · 2026 Jan 1–Nov 28 · historical simulation only",17,"#a4b5ce");
 const rows=r.results.at(-1).out,arms=[["sma","Fixed SMA"],["momentum","Momentum"],["blend","Equal blend"],["adaptive","Daily regime"]];
 b+=txt(42,122,"Strategy",16,"#a4b5ce")+txt(300,122,"Base return",16,"#a4b5ce")+txt(590,122,"Stress return",16,"#a4b5ce")+txt(880,122,"Base drawdown",16,"#a4b5ce");
 for(let i=0;i<arms.length;i++){const [arm,label]=arms[i],a=rows.find(x=>x.arm===arm&&x.bps===10&&x.delay===0),s=rows.find(x=>x.arm===arm&&x.bps===25&&x.delay===1),y=137+i*65;b+=rect(42,y,1116,55,"#152237")+txt(58,y+34,label,20)+txt(300,y+34,pct(a.return),23,"#51d7ae",'font-weight="700"')+txt(590,y+34,pct(s.return),23,s.return<0?"#ff8393":"#51d7ae",'font-weight="700"')+txt(880,y+34,(100*a.maxDrawdown).toFixed(2)+"%",22,"#ffc46b")}
 const a=rows.find(x=>x.arm==="adaptive"&&x.bps===10&&x.delay===0);b+=txt(42,430,"Daily classifier choices (331 decisions)",17,"#a4b5ce");let x=42;for(const [k,c] of [["cash","#65758c"],["sma","#62a8ff"],["momentum","#51d7ae"]]){const n=a.regimeCounts[k],w=1116*n/331;b+=rect(x,443,w-2,38,c)+txt(x+w/2,467,k.toUpperCase()+" "+n,15,"#0b1220",'text-anchor="middle" font-weight="700"');x+=w}
 b+=txt(42,536,"Phase 30 • Stress: 25 bps and one extra day delay. Reused historical inputs; no strategy promotion.",14,"#a4b5ce")+"</g></svg>\n";return b;
}
const r=JSON.parse(readFileSync(new URL("daily-regime-v30.json",import.meta.url),"utf8"));writeFileSync(new URL("assets/daily-regime.svg",import.meta.url),visual30(r));
