function diagnose(actual,expected) {
 const families={};
 for (const [family,m] of Object.entries(actual)) {
  if(!Array.isArray(m?.coefficients)) continue;
  const e=expected[family]; if(!Array.isArray(e?.coefficients)) throw Error("missing family "+family);
  const em=new Map(e.coefficients.map(c=>[c.term,c]));
  if(em.size!==e.coefficients.length || m.coefficients.length!==em.size || new Set(m.coefficients.map(c=>c.term)).size!==em.size) throw Error("term mismatch "+family);
  const rows=m.coefficients.map(a=>{
   const b=em.get(a.term); if(!b)throw Error("missing term "+a.term);
   for(const k of ["estimate","std_error","p_value"])if(typeof a[k]!=="number"||typeof b[k]!=="number"||!Number.isFinite(a[k])||!Number.isFinite(b[k]))throw Error("invalid "+k+" "+a.term);
   return {term:a.term,estimate_actual:a.estimate,estimate_expected:b.estimate,se_actual:a.std_error,se_expected:b.std_error,absolute_log_odds_error:Math.abs(a.estimate-b.estimate),estimate_error_in_published_se:Math.abs(a.estimate-b.estimate)/b.std_error,relative_se_error:Math.abs(a.std_error/b.std_error-1),sign_flip:Math.sign(a.estimate)!==Math.sign(b.estimate),nominal_alpha_crossing:(a.p_value<.05)!==(b.p_value<.05),p_actual:a.p_value,p_expected:b.p_value,holm_decision_changed:a.significant_holm!==b.significant_holm};
  });
  const worst=k=>rows.reduce((a,b)=>a[k]>=b[k]?a:b);
  families[family]={n:rows.length,converged_actual:m.converged??null,converged_expected:e.converged??null,singular_actual:m.is_singular??null,singular_expected:e.is_singular??null,worst_log_odds:worst("absolute_log_odds_error"),worst_se_scaled:worst("estimate_error_in_published_se"),worst_relative_se:worst("relative_se_error"),sign_flips:rows.filter(x=>x.sign_flip),nominal_crossings:rows.filter(x=>x.nominal_alpha_crossing),holm_changes:rows.filter(x=>x.holm_decision_changed),rows};
 }
 return families;
}
module.exports=diagnose;
if(require.main===module){const fs=require('node:fs');const a=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const b=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));console.log(JSON.stringify(diagnose(a.actual??a,b),null,2));}
