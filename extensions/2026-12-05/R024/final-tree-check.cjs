function compare(a,b){
 let checks=[];
 function walk(x,y,path){
 if(path==="metadata/timestamp_utc")return;
 let obj=z=>z!==null&&typeof z==="object"&&!Array.isArray(z);
 if(obj(x)&&obj(y)){for(const k of [...new Set([...Object.keys(x),...Object.keys(y)])].sort()){let p=path?path+"/"+k:k;if(!Object.hasOwn(x,k)||!Object.hasOwn(y,k))checks.push({path:p,actual:x[k]??null,expected:y[k]??null,passed:false,reason:"missing key"});else walk(x[k],y[k],p)}return}
 if(Array.isArray(x)&&Array.isArray(y)){if(x.length!==y.length)checks.push({path,actual:x.length,expected:y.length,passed:false,reason:"array length"});for(let i=0;i<Math.min(x.length,y.length);i++)walk(x[i],y[i],path+"/"+i);return}
 let leaf=path.split("/").pop(),passed=x===y;
 if(typeof x==="number"&&typeof y==="number"){
  if(leaf.startsWith("n_")||["bootstrap_nsim","stage_ordinal","is_post_trained"].includes(leaf))passed=x===y;
  else{let pv=leaf.startsWith("p_")||leaf.endsWith("_p");passed=Math.abs(x-y)<=Math.max(pv?1e-12:1e-4,(pv?.05:.001)*Math.max(Math.abs(x),Math.abs(y)))}
 }
 checks.push({path,actual:x,expected:y,passed});
 }walk(a,b,"");
 return {total:checks.length,passed:checks.filter(c=>c.passed).length,failures:checks.filter(c=>!c.passed),boolean_checks:checks.filter(c=>typeof c.expected==="boolean").length,boolean_failures:checks.filter(c=>typeof c.expected==="boolean"&&!c.passed).length}
}
module.exports=compare;
if(require.main===module){const fs=require('node:fs');let [a,b]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));console.log(JSON.stringify(compare(a.actual??a,b),null,2));}
