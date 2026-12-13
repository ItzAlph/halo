import {readFileSync} from "node:fs";
import {catalog,descriptors,invoke,testTools} from "./research-tools.mjs";
const reports=Object.fromEntries(Object.entries(catalog).map(([id,m])=>[id,JSON.parse(readFileSync(new URL(m.file,import.meta.url),"utf8"))]));
const [name,arg]=process.argv.slice(2);
const result=name==="--schema"?descriptors:name==="--self-test"?testTools(catalog,reports):invoke(catalog,reports,name,arg?JSON.parse(arg):{});
console.log(JSON.stringify(result,null,2));
