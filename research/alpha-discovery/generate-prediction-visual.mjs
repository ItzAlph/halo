import {readFileSync,writeFileSync} from "node:fs";
function visual38(r){
 const t=(x,y,s,size=16,c="#e8f0fc",extra="")=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" ${extra}>${String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text>`;
 const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>`;
 let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="560" viewBox="0 0 1200 560" role="img" aria-label="Synthetic microstructure prediction calibration"><rect width="1200" height="560" rx="18" fill="#0b1220"/><g font-family="Arial, Helvetica, sans-serif">';
 b+=t(42,48,"Prediction accuracy is not trading profitability",30,"#e8f0fc",'font-weight="700"')+t(42,78,"SYNTHETIC ONLY · 128 seeds per scenario · 192,000 test opportunities",17,"#ffc46b");
 b+=t(42,124,"Net bps per opportunity (5 bps fee per side)",19)+t(760,124,"Predictor results under higher fees",19);
 const colors={alwaysLong:"#ff8393",imbalance:"#62a8ff",regression:"#51d7ae"},labels={alwaysLong:"Always long",imbalance:"Imbalance",regression:"Cost-aware"};
 for(let i=0;i<r.study.scenarios.length;i++){const s=r.study.scenarios[i],y=155+i*100;
 b+=t(42,y+15,s.scenario.toUpperCase(),16,"#a4b5ce",'font-weight="700"');
 for(const [j,k] of ["alwaysLong","imbalance","regression"].entries()){const x=s.rows.find(a=>a.arm===k&&a.feeBps===5),v=x.meanNetBps,z=y+j*25;b+=t(150,z+14,labels[k],14)+rect(470+Math.min(0,v)*10,z,Math.abs(v)*10,17,colors[k])+t(470+v*10+(v<0?-5:5),z+14,v.toFixed(2),13,colors[k],v<0?'text-anchor="end"':"")}
 const a=s.rows.find(x=>x.arm==="regression"&&x.feeBps===15);
 b+=t(760,y+15,"15 bps/side: "+a.meanNetBps.toFixed(2)+" bps",19,a.meanNetBps>0?"#51d7ae":"#a4b5ce")+t(760,y+40,"Trade frequency "+(a.meanTradeFraction*100).toFixed(1)+"%",15,"#a4b5ce")+t(760,y+62,"Positive seeds: "+a.positiveSeeds+"/128",15,"#a4b5ce");
 }
 b+='<path d="M470 147 V445" stroke="#a4b5ce" stroke-width="1"/>'+t(42,482,"Weak signal: 127/128 seeds improved MSE, but no cost-aware trades.",17,"#ffc46b")+t(42,520,"No actual exchange observations, AI inference, fills or market edge. Repeated synthetic seeds are not independent market evidence.",14,"#a4b5ce")+"</g></svg>\n";return b;
}
const r=JSON.parse(readFileSync(new URL("microstructure-prediction-v38.json",import.meta.url),"utf8"));writeFileSync(new URL("assets/microstructure-prediction.svg",import.meta.url),visual38(r));
