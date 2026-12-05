// Released-log table audit. Each batch executed separately in V8; local Node wrapper untested.
const models=["gemma-4-e4b","qwen2.5-vl-7b","qwen3-vl-8b","pixtral-12b","llama-3.2-11b"],benches=["mmad","mmmu","omnimedvqa","pmcvqa","pope","scienceqa","mathvision","mathvista"];
function audit(files,benches,models){
 const rows=p=>files["data/"+p+".jsonl"].split("\n").filter(x=>x.trim()).map(JSON.parse),targets=JSON.parse(files["data/unified_artifacts.json"]),avg=(rs,f)=>rs.reduce((s,r)=>s+Number(f(r)),0)/rs.length,stats=[],checks=[];
 const check=(name,got,expected,tol,kind)=>checks.push({name,got,expected,tol,kind,pass:Number.isFinite(got)&&Math.abs(got-expected)<=tol});
 for(const b of benches)for(const m of models){let rs=rows(b+"_"+m),n=rs.length,t=targets.find(r=>r.benchmark===b&&r.model===m),nc,a,kind="item-derived",detail={};
 if(b==="mmad"){nc=avg(rs,r=>r.strict_pred===null);a=avg(rs,r=>+(r.hard_pred===r.gold)-+(r.strict_pred===r.gold));let first=0,last=0,multi=0,parseMismatch=0;for(let r of rs){let ms=[...(r.resp||"").matchAll(/\b([A-E])\b/g)].map(x=>x[1]);multi+=+(ms.length>1);parseMismatch+=+((ms[0]??null)!==r.strict_pred);first+=+((ms[0]??r.hard_pred)===r.gold);last+=+((ms.at(-1)??r.hard_pred)===r.gold);}detail={first:first/n,last:last/n,multi,parseMismatch,compliantDisagreements:rs.filter(r=>r.strict_pred!==null&&r.hard_pred!==r.strict_pred).length,snap:avg(rs,r=>r.hard_pred===r.gold),abstain:avg(rs,r=>r.strict_pred===r.gold)};}
 if(b==="mmmu"||b==="scienceqa"){let pred=b==="mmmu"?"mmmu":"sqa_pred";nc=avg(rs,r=>r.fired);a=avg(rs,r=>r.fired&&r[pred]===r.gold);detail={official:avg(rs,r=>r[pred]===r.gold),expectedFallback:avg(rs,r=>r.fired?1/r.k:0)};}
 if(b==="omnimedvqa"){nc=avg(rs,r=>r.abstain);a=avg(rs,r=>r.fuzzy_ok-r.clean_ok);detail={snap:avg(rs,r=>r.fuzzy_ok),abstain:avg(rs,r=>r.clean_ok)};}
 if(b==="pmcvqa"){nc=avg(rs,r=>r.abstain);let gap=r=>+(r.snap_pred===r.gold)-+(r.clean_pred===r.gold);a=avg(rs,r=>r.abstain===1?gap(r):0);detail={total:avg(rs,gap),override:avg(rs,r=>r.abstain!==1?gap(r):0),snap:avg(rs,r=>r.snap_pred===r.gold),clean:avg(rs,r=>r.clean_pred===r.gold),overriddenGold:rs.filter(r=>r.abstain!==1&&r.clean_pred===r.gold&&r.snap_pred!==r.gold).length};}
 if(b==="pope"){nc=avg(rs,r=>r.strict===null);a=avg(rs,r=>+(r.pope===r.gold)-+(r.strict===r.gold));}
 if(b==="mathvision"){nc=avg(rs,r=>r.noncompliant);a=0;kind="structural-zero-and-item-derived-nc";detail={hypotheticalFabrication:avg(rs,r=>r.fab_ok-r.abstain_ok)};}
 if(b==="mathvista"){const s=rows("summary_mathvista_local").find(r=>r.test_model===m);nc=s.snap_fire_rate;a=s.artifact;kind="summary-only";detail={nSummary:s.n,preExtractionSnap:avg(rs,r=>r.fuzzy_ok),preExtractionClean:avg(rs,r=>r.clean_ok),impliedSnapCorrect:Math.round(s.official_snap_acc*s.n),impliedCleanCorrect:Math.round(s.clean_abstain_acc*s.n)};check(b+"/"+m+"/summary arithmetic",(detail.impliedSnapCorrect-detail.impliedCleanCorrect)/s.n,a,.000051,kind);}
 check(b+"/"+m+"/artifact",a,t.artifact,.000051,kind);check(b+"/"+m+"/noncompliance",nc,t.non_compliance,.000051,kind);stats.push({b,m,n,nc,a,kind,detail});
 }
 return {stats,checks,summary:{passed:checks.filter(c=>c.pass).length,total:checks.length,failed:checks.filter(c=>!c.pass)}};
}
module.exports={audit,models,benches};
if(require.main===module){const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path"),saved=JSON.parse(fs.readFileSync(process.argv[3],"utf8")),root=process.argv[2];let files={};for(const [p,sha] of Object.entries(saved.inputs)){let b=fs.readFileSync(path.join(root,p)),h=crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(h!==sha)throw Error("blob mismatch "+p);files[p]=b.toString("utf8");}console.log(JSON.stringify(audit(files,saved.benches,models),null,2));}
