import {readFileSync,writeFileSync} from "node:fs";
function chart28(q){
 const colors=["#ef7887","#f6c46b","#a5b7d1","#4ad6aa"],esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"),txt=(x,y,s,z=18,c="#e8f0fc",ext="")=>`<text x="${x}" y="${y}" font-size="${z}" fill="${c}" ${ext}>${esc(s)}</text>`;
 let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="460" viewBox="0 0 1200 460"><rect width="1200" height="460" rx="18" fill="#0b1220"/><g font-family="Arial, Helvetica, sans-serif">';
 b+=txt(42,47,"Aurora-R1 | Profitability failure audit",30,"#e8f0fc",'font-weight="700"')+txt(42,78,"60 saved upstream equity benchmark cases · not new inference or crypto backtests",16,"#a4b5ce");
 let x=42;for(let i=0;i<q.bins.length;i++){const v=q.bins[i],w=1116*v.count/60;b+=`<rect x="${x}" y="110" width="${w}" height="55" fill="${colors[i]}"/>`;if(w>45)b+=txt(x+w/2,144,v.count,21,"#0b1220",'font-weight="700" text-anchor="middle"');x+=w;}
 for(let i=0;i<q.bins.length;i++){let x=42+(i%2)*558,y=207+Math.floor(i/2)*40;b+=`<rect x="${x}" y="${y-14}" width="15" height="15" rx="3" fill="${colors[i]}"/>`+txt(x+25,y,q.bins[i].label+" · "+q.bins[i].count,16);}
 const g=q.groups[0];b+=txt(42,322,"Mean return",17,"#a4b5ce")+txt(42,359,g.meanReturn.toFixed(2)+"%",32,colors[0],'font-weight="700"')+txt(432,322,"Mean excess vs benchmark",17,"#a4b5ce")+txt(432,359,g.meanAlpha.toFixed(2)+" pp",32,colors[0],'font-weight="700"')+txt(850,322,"Positive and outperforming",17,"#a4b5ce")+txt(850,359,q.bins[3].count+"/60",32,colors[3],'font-weight="700"');
 b+=txt(42,429,"Source: pinned upstream nine-model report · overlapping templates disclosed · retrospective outcomes only.",14,"#a4b5ce")+"</g></svg>\n";return b;
}
const q=JSON.parse(readFileSync(new URL("aurora-benchmark-audit-v28.json",import.meta.url),"utf8"));writeFileSync(new URL("assets/aurora-failure-audit.svg",import.meta.url),chart28(q));
