import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {runStudy,selfTest} from "./signal-engine.mjs";

const args=process.argv.slice(2);
if(args.length===1&&args[0]==="--self-test"){
  process.stdout.write(JSON.stringify(selfTest(),null,2)+"\n");
}else{
  if(args.length!==2)throw Error("Usage: node run-study.mjs INPUT.json OUTPUT.json (or --self-test)");
  const [input,output]=args;
  const raw=readFileSync(input,"utf8"),data=JSON.parse(raw);
  for(const k of ["symbol","venue","source","rights","adjustmentPolicy"])if(typeof data[k]!=="string"||!data[k].trim())throw Error("Missing metadata: "+k);
  if(data.frequency!=="daily")throw Error("Expected daily bars");
  const hash=createHash("sha256").update(raw).digest("hex");
  const engineHash=createHash("sha256").update(readFileSync(new URL("./signal-engine.mjs",import.meta.url))).digest("hex");
  const report={inputSHA256:hash,engineSHA256:engineHash,metadata:{symbol:data.symbol,venue:data.venue,source:data.source,rights:data.rights,adjustmentPolicy:data.adjustmentPolicy,frequency:data.frequency},...runStudy(data.bars)};
  writeFileSync(output,JSON.stringify(report,null,2)+"\n",{flag:"wx"});
  process.stdout.write("Research-only report written to "+output+"\n");
}
