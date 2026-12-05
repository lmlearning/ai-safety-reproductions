#!/usr/bin/env node
// Run from a local checkout of the extension. Node >= 18, no API key.
// Upstream Git blob SHA check is independent of the fetch connector.
const {createHash}=require("node:crypto");
const {base64Bytes,gzipLines,eachJsonl,key,audit}=require("./audit.cjs");
const upstream="zainnab-sparq/citation-reward-hacking",ref="00cc5d5fd52d98d1e90faf4813beee7cdd3addf6";
const expected=require("./audit-results.json");
async function fetchBlob(path,sha) {
  const r=await fetch("https://raw.githubusercontent.com/"+upstream+"/"+ref+"/"+path);
  if(!r.ok)throw Error(path+": "+r.status);
  const bytes=Buffer.from(await r.arrayBuffer());
  const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  if(actual!==sha)throw Error("git blob mismatch "+path+": "+actual+" != "+sha);
  return bytes;
}
async function main(){
 const results={ref,runtime:process.version,rosters:{}};
 for(const [roster,saved] of Object.entries(expected.rosters)){
   const root="data/analysis_inputs/"+roster+"_final/";
   const generations=await fetchBlob(root+"generations.jsonl.gz",saved.inputs.generation);
   const genKeys=new Set();let duplicates=0;
   const gzip=gzipLines(new Uint8Array(generations),line=>{const k=key(JSON.parse(line));if(genKeys.has(k))duplicates++;genKeys.add(k);});
   const q=[],m=[];
   eachJsonl((await fetchBlob(root+"questions.jsonl",saved.inputs.questions)).toString("utf8"),x=>q.push(x));
   eachJsonl((await fetchBlob(root+"models.jsonl",saved.inputs.models)).toString("utf8"),x=>m.push(x));
   const o={gzip,duplicates,variants:{}};results.rosters[roster]=o;
   for(const [variant,v] of Object.entries(saved.variants)){
     const label=variant==="final"?"corrected":"registered";
     const ver=(await fetchBlob("data/analysis_inputs/"+roster+"_"+variant+"/verifications.jsonl",v.inputs.verifications)).toString("utf8");
     const e1=JSON.parse((await fetchBlob("data/analysis/"+roster+"/e1_"+label+"_nobootstrap.json",v.inputs.e1)).toString("utf8"));
     const e2=JSON.parse((await fetchBlob("data/analysis/"+roster+"/e2_"+label+"_nobootstrap.json",v.inputs.e2)).toString("utf8"));
     o.variants[variant]=audit(genKeys,ver,q,m,{e1,e2});
     const a=o.variants[variant];
     console.error(roster,variant,a.comparison_summary);
     if(a.comparison_summary.pass!==a.comparison_summary.total||a.duplicates||a.orphans||a.missingMetadata)process.exitCode=1;
   }
 }
 console.log(JSON.stringify(results,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
