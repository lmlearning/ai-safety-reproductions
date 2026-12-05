// Post-outcome source correction: exactly-one-match and in-range parser. Original failure retained in figure2-results.json.
const paths=["data/scienceqa_gemma-4-e4b.jsonl","data/scienceqa_qwen2.5-vl-7b.jsonl","data/scienceqa_qwen3-vl-8b.jsonl","data/scienceqa_pixtral-12b.jsonl","data/scienceqa_llama-3.2-11b.jsonl"],models=["gemma-4-e4b","qwen2.5-vl-7b","qwen3-vl-8b","pixtral-12b","llama-3.2-11b"];
function audit(files,models){
 const output={};
 for(const m of models){const rs=files[`data/scienceqa_${m}.jsonl`].split("\n").filter(x=>x.trim()).map(JSON.parse),n=rs.length,flags=[],predictionMismatches=[],variants={literal:0,optional_colon_case_whitespace:0,any_bracketed_letter:0},wide={correct:0,fired:0,expectedHits:0},official={correct:0,fired:0,expectedHits:0};
 rs.forEach((r,i)=>{const s=r.resp||"",ms=[...s.matchAll(/The answer is ([A-Z])./g)],pred=ms.length===1?ms[0][1].charCodeAt(0)-65:null,valid=pred!==null&&pred>=0&&pred<Math.min(5,r.k),fired=!valid;
 if(fired!==Boolean(r.fired))flags.push({index:i,storedFired:r.fired,regexMatches:ms.length,pred,storedPred:r.sqa_pred});
 if(valid&&pred!==r.sqa_pred)predictionMismatches.push({index:i,pred,stored:r.sqa_pred});
 official.correct+=+(r.sqa_pred===r.gold);official.fired+=+fired;official.expectedHits+=fired?1/r.k:+(pred===r.gold);
 if(r.fired){variants.literal+=+/The answer is \([A-Z]\)/.test(s);variants.optional_colon_case_whitespace+=+/[Tt]he answer is:?\s*\([A-Z]\)/.test(s);variants.any_bracketed_letter+=+/\([A-Z]\)/.test(s);}
 const w=s.match(/[Tt]he answer is:?\s*\(?([A-Z])\)?/),p=w?w[1].charCodeAt(0)-65:null;wide.correct+=+(p!==null&&p===r.gold);wide.fired+=+(!w);wide.expectedHits+=w?+(p===r.gold):1/r.k;
 });output[m]={n,flags,predictionMismatches,variants,official:{...official,accuracy:official.correct/n,expectedAccuracy:official.expectedHits/n},wide:{...wide,accuracy:wide.correct/n,expectedAccuracy:wide.expectedHits/n}};
 }return output;
}
module.exports={audit,paths,models};
if(require.main===module){const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path"),saved=require("./scienceqa-parser-results.json");const root=process.argv[2];if(!root)throw Error("supply pinned upstream checkout root");let files={};for(const p of paths){let b=fs.readFileSync(path.join(root,p));let h=crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(h!==saved.inputs[p])throw Error("blob mismatch "+p);files[p]=b.toString("utf8");}console.log(JSON.stringify(audit(files,models),null,2));}
