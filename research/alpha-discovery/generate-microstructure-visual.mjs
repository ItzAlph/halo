import {readFileSync,writeFileSync} from "node:fs";
function visual37(r){
 const m=r.fixture.products["BTC-USD"],t=(x,y,s,z=16,c="#e8f0fc",ext="")=>`<text x="${x}" y="${y}" font-size="${z}" fill="${c}" ${ext}>${String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text>`,rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/>`;
 let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="520" viewBox="0 0 1200 520" role="img" aria-label="Synthetic displayed order book depth and cost diagnostic"><rect width="1200" height="520" rx="18" fill="#0b1220"/><g font-family="Arial, Helvetica, sans-serif">';
 b+=t(42,48,"Market microstructure | Displayed liquidity and cost",29,"#e8f0fc",'font-weight="700"')+t(42,79,"SYNTHETIC FIXTURE ONLY · invented prices, not Coinbase observations",17,"#ffc46b");
 b+=t(42,122,"Liquidity within midpoint bands",19)+t(655,122,"Hypothetical sweep (same base quantity)",19);
 for(let i=0;i<m.bands.length;i++){const a=m.bands[i],y=151+i*83;b+=t(42,y+14,a.bps+" bps",15)+rect(130,y,420*a.bidUsd/2200,18,"#51d7ae")+rect(130,y+24,420*a.askUsd/2200,18,"#ff8393")+t(565,y+14,"$"+a.bidUsd.toFixed(1),14,"#51d7ae",'text-anchor="end"')+t(565,y+39,"$"+a.askUsd.toFixed(1),14,"#ff8393",'text-anchor="end"')}
 for(let i=0;i<m.sweeps.length;i++){const s=m.sweeps[i],y=151+i*83;b+=t(655,y+14,"$"+s.referenceUsd.toLocaleString("en-US"),17,"#e8f0fc",'font-weight="700"');for(const [j,k] of ["buy","sell"].entries()){const v=s[k],color=k==="buy"?"#62a8ff":"#ffc46b";b+=t(800,y+14+j*25,k.toUpperCase(),14,color)+t(875,y+14+j*25,v.costBps===null?(v.coverage*100).toFixed(0)+"% depth only":v.costBps.toFixed(1)+" bps",17,color)}}
 b+=t(42,431,"Bid depth (green) · Ask depth (red)",15,"#a4b5ce")+t(655,431,"Spread: "+m.spreadBps.toFixed(1)+" bps · No fees included",15,"#a4b5ce")+t(42,490,"No queue, latency, hidden liquidity, cancellations or fill guarantee. No predictive edge measured.",14,"#a4b5ce")+"</g></svg>\n";return b;
}
const r=JSON.parse(readFileSync(new URL("microstructure-fixture-v37.json",import.meta.url),"utf8"));writeFileSync(new URL("assets/microstructure-depth.svg",import.meta.url),visual37(r));
