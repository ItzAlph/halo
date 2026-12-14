// Explicit local operator command. No upload, order submission or model training.
import {prepareCoinbase34} from "./coinbase-collection.mjs";
import {readFileSync,writeFileSync,realpathSync,existsSync,lstatSync,mkdirSync,rmSync} from "node:fs";
import {dirname,resolve,basename,join} from "node:path";
const [configArg,outputArg,...extra]=process.argv.slice(2);
if(!configArg||!outputArg||extra.length)throw Error("usage: node collect-coinbase-private.mjs PRIVATE_CONFIG.json NEW_PRIVATE_DIRECTORY");
function outsideGit(path){for(let d=path;;d=dirname(d)){if(existsSync(join(d,".git")))throw Error("private paths must be outside Git worktrees");if(dirname(d)===d)break}}
const input=realpathSync(resolve(configArg)),parent=realpathSync(dirname(resolve(outputArg))),output=join(parent,basename(resolve(outputArg)));
outsideGit(dirname(input));outsideGit(parent);
const st=lstatSync(input);if(!st.isFile()||st.size>100000||existsSync(output))throw Error("invalid private config or output exists");
const config=JSON.parse(readFileSync(input,"utf8"));
const bundle=await prepareCoinbase34(config);
// Exclusive directory publication: no files written until all requested data pass intake.
mkdirSync(output,{mode:0o700});
try{
 const save=(name,content)=>writeFileSync(join(output,name),content,{flag:"wx",mode:0o600});
 save("BTC.csv",bundle.files.BTC);save("ETH.csv",bundle.files.ETH);save("manifest.json",JSON.stringify(bundle.manifest,null,2)+"\n");save("receipt.json",JSON.stringify(bundle.receipt,null,2)+"\n");
 save("COMPLETE","Validated input contract; not permission proof or prospective evidence.\n");
}catch(e){rmSync(output,{recursive:true,force:true});throw e}
console.log("Private Coinbase capture complete. No prices or rights references printed.");
