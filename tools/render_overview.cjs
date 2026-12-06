'use strict';
// Render the current overview from the counted study inventory; no experiments run.
function renderOverview(data){
 const rows=data.studies;
 const n=rows.length,s=data.strict_central,k=data.bounded_or_precision_supported_near,q=data.qualified_near;
 const window=["Main","Extended","Post-cutoff"].map(w=>rows.filter(r=>r.window===w).length);
 const routes=[rows.filter(r=>r.route==="Fresh simulation").length,rows.filter(r=>r.route==="Original-checkpoint inference").length];
 // Original route labels may differ; use explicit source record matching rather than assumed labels.
 const fresh=rows.filter(r=>/fresh simulation/i.test(r.route)).length;
 const inference=rows.filter(r=>/checkpoint inference/i.test(r.route)).length;
 const released=n-fresh-inference;
 const unknown=rows.filter(r=>r.citations==null).length;
 if(n!==data.count||s+k+q!==n||window.reduce((a,b)=>a+b,0)!==n)throw Error("Inconsistent overview counts");
 const tile=(x,v,l,c)=>`<rect x="${x}" y="106" width="216" height="122" rx="14" fill="#fff" stroke="#dfe6ee"/><text x="${x+18}" y="155" font-size="39" font-weight="700" fill="${c}">${v}</text><text x="${x+18}" y="193" font-size="15" fill="#53657a">${l}</text>`;
 const bar=(x,y,w,label,val,c,max)=>`<text x="${x}" y="${y+14}" font-size="15" fill="#182b42">${label}</text><rect x="${x}" y="${y+23}" width="${w}" height="15" rx="7" fill="#e0e6ed"/><rect x="${x}" y="${y+23}" width="${w*val/max}" height="15" rx="7" fill="${c}"/><text x="${x+w+12}" y="${y+36}" font-size="16" font-weight="700" fill="#182b42">${val}</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="660" viewBox="0 0 1200 660" role="img" aria-labelledby="title desc">
<title id="title">${n} counted central-result reproductions</title><desc id="desc">${s} strict, ${k} bounded or precision-supported near, ${q} qualified near; ${unknown} unverified citation counts. No whole-paper reproductions.</desc>
<rect width="1200" height="660" fill="#f3f6fa"/><g font-family="DejaVu Sans, Arial, sans-serif">
<text x="35" y="46" font-size="29" font-weight="700" fill="#182b42">AI safety and adjacent research</text><text x="35" y="77" font-size="16" fill="#53657a">Counted central-result studies · updated 6 December 2026</text>
${tile(35,n,"Central-result studies","#182b42")}${tile(265,s,"Strict central","#197c74")}${tile(495,k,"Precision-supported near","#3569a8")}${tile(725,q,"Qualified near","#976518")}${tile(955,data.whole_paper_reproductions,"Whole-paper reproductions","#53657a")}
<rect x="35" y="249" width="558" height="260" rx="14" fill="#fff" stroke="#dfe6ee"/><rect x="607" y="249" width="564" height="260" rx="14" fill="#fff" stroke="#dfe6ee"/>
<text x="55" y="285" font-size="19" font-weight="700" fill="#182b42">Computational route</text>
${bar(55,305,470,"Released-data / published-effect reanalysis",released,"#3569a8",n)}
${bar(55,365,470,"Fresh CPU simulation",fresh,"#197c74",n)}
${bar(55,425,470,"Original-checkpoint inference",inference,"#976518",n)}
<text x="627" y="285" font-size="19" font-weight="700" fill="#182b42">Selection cohorts</text>
${bar(627,305,470,"Original main window",window[0],"#3569a8",n)}
${bar(627,365,470,"Original earlier extension",window[1],"#8595ab",n)}
${bar(627,425,470,"Post-cutoff · explicitly admitted",window[2],"#976518",n)}
<text x="35" y="551" font-size="17" font-weight="700" fill="#182b42">${s} strict + ${k+q} near = ${n} counted studies.</text>
<text x="35" y="581" font-size="15" fill="#53657a">The two post-cutoff near successes are counted by explicit direction; citation eligibility is unverified.</text>
<text x="35" y="609" font-size="15" fill="#53657a">Original citation observations are unchanged. No whole-paper or causal validation is claimed.</text>
<text x="35" y="637" font-size="14" fill="#53657a">Outcome labels describe declared central scopes and do not grade paper validity.</text>
</g></svg>\n`;
}
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'STUDIES.json'), 'utf8'));
fs.writeFileSync(path.join(root, 'visuals/programme_overview.svg'), renderOverview(data));
