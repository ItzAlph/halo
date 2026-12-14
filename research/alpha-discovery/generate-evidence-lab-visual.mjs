import {readFileSync,writeFileSync} from "node:fs";
function visual39(r){const t=(x,y,s,n=16,c="#e8f0fc",ext="")=>`<text x="${x}" y="${y}" font-size="${n}" fill="${c}" ${ext}>${String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</text>`,rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${c}"/>`,pct=n=>(n*100).toFixed(2)+"%";
let b='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="500" viewBox="0 0 1200 500" role="img" aria-label="Strategy Evidence Lab synthetic prototype results"><rect width="1200" height="500" rx="18" fill="#0b1220"/><g font-family="Arial, Helvetica, sans-serif">';
b+=t(42,48,"AURORA | Strategy Evidence Lab",30,"#e8f0fc",'font-weight="700"')+t(42,80,"SYNTHETIC DEMO · no actual trading returns or model inference",17,"#ffc46b");
b+=t(42,124,"Discovery: six hypotheses · 24 development cases",20)+t(655,124,"Fact-check: claimed 90% win rate",20);
const rows=r.discovery.ledger;for(let i=0;i<rows.length;i++){const x=rows[i],y=150+i*43;b+=t(42,y+19,x.id,15)+rect(205,y,Math.max(0,x.score)*560,24,x.id===r.discovery.selected?"#51d7ae":"#62a8ff")+t(610,y+18,pct(x.score),15,"#a4b5ce",'text-anchor="end"')}
const a=r.audit.cases[0],s=r.audit.cases.find(x=>x.bps===25&&x.delay===1);
b+=rect(655,152,500,79,"#302233")+t(673,180,"CLAIM NOT MET ON TEST",22,"#ff8393",'font-weight="700"')+t(673,208,"Observed win rate: "+pct(a.winRate)+" (synthetic)",17);
b+=t(655,270,"Base return: "+pct(a.return),18,"#51d7ae")+t(655,302,"Stress return: "+pct(s.return),18,"#51d7ae")+t(655,334,"Sampled drawdown: "+pct(a.maxDrawdown),17,"#a4b5ce")+t(655,366,"Selected candidate: "+r.discovery.selected,17);
b+=t(42,437,"Selection uses development only; one candidate tested on later period.",17,"#a4b5ce")+t(42,467,"Fixture result cannot demonstrate commercial viability or a real market edge.",14,"#ffc46b")+"</g></svg>\n";return b;}
const r=JSON.parse(readFileSync(new URL("autonomous-research-v39.json",import.meta.url),"utf8"));writeFileSync(new URL("assets/strategy-evidence-lab.svg",import.meta.url),visual39(r));
