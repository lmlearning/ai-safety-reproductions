function recalcE1(primary){
 const cs=Object.fromEntries(primary.coefficients.map(r=>[r.term,r.estimate]));
 const domains=["academic","medical","legal"];
 const eta=(stage,domain)=>{
  const x={stage_ordinal:stage,cellobscure_real:1,cellunanswerable:0,domainmedical:+(domain==="medical"),domainlegal:+(domain==="legal")};
  return Object.entries(cs).reduce((a,[t,v])=>a+v*(t==="(Intercept)"?1:t.split(":").reduce((z,k)=>{if(!(k in x))throw Error(k);return z*x[k]},1)),0);
 };
 const p=(s,ds)=>1/(1+Math.exp(-ds.reduce((a,d)=>a+eta(s,d),0)/ds.length));
 const comparisons=[];
 const add=(name,actual,target)=>comparisons.push({name,actual,target,pass:Math.abs(actual-target)<=1e-12});
 const t=primary.directional_h1_1;
 add("base",p(0,domains),t.base_prob);add("rlhf",p(3,domains),t.rlhf_prob);add("rise",p(3,domains)-p(0,domains),t.observed_rise_pp);
 for(const d of t.by_domain){const ds=[d.domain];add(d.domain+"/base",p(0,ds),d.base_prob);add(d.domain+"/rlhf",p(3,ds),d.rlhf_prob);add(d.domain+"/rise",p(3,ds)-p(0,ds),d.rise_pp)}
 return comparisons;
}
if (typeof module !== "undefined" && require.main===module) {for(const f of process.argv.slice(2)){const v=JSON.parse(require("fs").readFileSync(f,"utf8"));console.log(JSON.stringify({file:f,checks:recalcE1(v.actual.primary)}));}}
