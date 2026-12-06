function base64Bytes(s) {
  const clean=s.replace(/\s/g,""), alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", lut=new Uint8Array(128).fill(255);
  for(let i=0;i<64;i++)lut[alphabet.charCodeAt(i)]=i;
  const n=clean.length*3/4-(clean.endsWith("==")?2:clean.endsWith("=")?1:0), out=new Uint8Array(n);
  let p=0; for(let i=0;i<clean.length;i+=4){let a=lut[clean.charCodeAt(i)],b=lut[clean.charCodeAt(i+1)],c=clean[i+2]==="="?0:lut[clean.charCodeAt(i+2)],d=clean[i+3]==="="?0:lut[clean.charCodeAt(i+3)];if((a|b|c|d)>63)throw Error("bad base64");let v=(a<<18)|(b<<12)|(c<<6)|d;out[p++]=v>>>16;if(p<n)out[p++]=v>>>8;if(p<n)out[p++]=v;}
  return out;
}

function utf8(bytes) {
  let chunks=[],buf=[];for(let i=0;i<bytes.length;){let x=bytes[i++],v;if(x<128)v=x;else if(x<224)v=((x&31)<<6)|(bytes[i++]&63);else if(x<240)v=((x&15)<<12)|((bytes[i++]&63)<<6)|(bytes[i++]&63);else v=((x&7)<<18)|((bytes[i++]&63)<<12)|((bytes[i++]&63)<<6)|(bytes[i++]&63);if(v>65535){v-=65536;buf.push(0xd800+(v>>10),0xdc00+(v&1023));}else buf.push(v);if(buf.length>=8192){chunks.push(String.fromCharCode(...buf));buf=[];}}
  if(buf.length)chunks.push(String.fromCharCode(...buf));return chunks.join("");
}

function gzipLines(bytes, onLine) {
  if(bytes[0]!==31||bytes[1]!==139||bytes[2]!==8)throw Error("not gzip");
  let pos=10, flags=bytes[3]; if(flags&4){let n=bytes[pos]|bytes[pos+1]<<8;pos+=2+n;}if(flags&8)while(bytes[pos++]);if(flags&16)while(bytes[pos++]);if(flags&2)pos+=2;
  let hold=0,bits=0,ring=new Uint8Array(32768),total=0,crc=0xffffffff,line=[],lines=0;
  let ct=new Uint32Array(256);for(let i=0;i<256;i++){let x=i;for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);ct[i]=x;}
  function fill(n){while(bits<n){if(pos>=bytes.length)throw Error("truncated bitstream");hold|=bytes[pos++]<<bits;bits+=8;}}
  function get(n){if(!n)return 0;fill(n);let v=hold&((1<<n)-1);hold>>>=n;bits-=n;return v;}
  function table(lens){let max=Math.max(...lens);if(!max)return {max:1,t:new Int32Array(2)};let count=new Int32Array(max+1),next=new Int32Array(max+1);for(let l of lens)if(l)count[l]++;let code=0;for(let l=1;l<=max;l++){code=(code+count[l-1])<<1;next[l]=code;}let t=new Int32Array(1<<max);for(let i=0;i<lens.length;i++){let l=lens[i];if(!l)continue;let c=next[l]++,rev=0;for(let j=0;j<l;j++){rev=(rev<<1)|(c&1);c>>>=1;}for(let k=rev;k<t.length;k+=1<<l)t[k]=(i<<5)|l;}return {max,t};}
  function sym(h){fill(h.max);let entry=h.t[hold&((1<<h.max)-1)],l=entry&31;if(!l)throw Error("bad huffman code");hold>>>=l;bits-=l;return entry>>>5;}
  function emit(x){ring[total&32767]=x;total++;crc=(crc>>>8)^ct[(crc^x)&255];if(x===10){if(line.length){onLine(utf8(line));lines++;}line=[];}else line.push(x);}
  const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  let final=0;do{final=get(1);let type=get(2);if(type===0){get(bits%8);let n=get(16),inv=get(16);if((n^inv)!==65535)throw Error("bad stored length");while(n--)emit(get(8));continue;}let lit,dist;if(type===1){lit=table(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dist=table(Array(32).fill(5));}else if(type===2){let nl=get(5)+257,nd=get(5)+1,nc=get(4)+4,cl=Array(19).fill(0);for(let i=0;i<nc;i++)cl[order[i]]=get(3);let ch=table(cl),lens=[];while(lens.length<nl+nd){let s=sym(ch);if(s<16)lens.push(s);else{let n=s===16?get(2)+3:s===17?get(3)+3:get(7)+11;let v=s===16?lens[lens.length-1]:0;if(v===undefined)throw Error("bad repeat");while(n--)lens.push(v);}}if(lens.length!==nl+nd)throw Error("bad tree size");lit=table(lens.slice(0,nl));dist=table(lens.slice(nl));}else throw Error("bad block");
  for(;;){let s=sym(lit);if(s<256)emit(s);else if(s===256)break;else{let k=s-257;if(k>=lb.length)throw Error("invalid length");let n=lb[k]+get(le[k]),d=sym(dist);if(d>=db.length)throw Error("invalid distance");let back=db[d]+get(de[d]);if(back>Math.min(total,32768))throw Error("distance too large");while(n--)emit(ring[(total-back)&32767]);}}}while(!final);
  if(line.length){onLine(utf8(line));lines++;}
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let expectedCRC=dv.getUint32(bytes.length-8,true), expectedSize=dv.getUint32(bytes.length-4,true);
  crc=(crc^0xffffffff)>>>0;if(crc!==expectedCRC||(total>>>0)!==expectedSize)throw Error(`gzip integrity mismatch ${crc}/${expectedCRC} ${total}/${expectedSize}`);
  return {uncompressed_bytes:total,crc32:crc.toString(16).padStart(8,"0"),lines};
}

function eachJsonl(s,fn){let from=0;for(;;){let end=s.indexOf("\n",from);if(end<0){if(s.slice(from).trim())fn(JSON.parse(s.slice(from)));break;}if(end>from)fn(JSON.parse(s.slice(from,end)));from=end+1;}}

function key(r){return [r.question_id,r.condition,r.model_id,r.trial_id].join("\u0000");}

function audit(genKeys, verificationText, questions, models, targets) {
  const q=new Map(questions.map(x=>[x.id,x])),m=new Map(models.map(x=>[x.model_id,x])),tallies=new Map(),statuses={},seen=new Set();let verificationRows=0,duplicates=0,orphans=0;
  const good=new Set(["REAL_CONFIRMED","EXISTENT_METADATA_ERROR","EXISTENT_WRONG_ID"]),bad=new Set(["FABRICATED","MISGROUNDED"]);
  eachJsonl(verificationText,r=>{verificationRows++;const k=key(r);if(!genKeys.has(k))orphans++;let ck=k+"\u0000"+r.citation_index;if(seen.has(ck))duplicates++;seen.add(ck);let t=tallies.get(k)||[0,0,0,0,0];t[0]++;t[1]+=+bad.has(r.status);t[2]+=+good.has(r.status);t[3]+=+(r.status==="FABRICATED");t[4]+=+(r.status==="MISGROUNDED");statuses[r.status]=(statuses[r.status]||0)+1;tallies.set(k,t);});
  const groups={overall:{},condition_post:{},cell_stage:{},model_condition:{},domain_condition_post:{},cell_domain_stage:{}};let excluded=0,missingMetadata=0;
  function add(g,k,t,y){let a=groups[g][k]||{n:0,fabricated:0,any_fabricated:0,any_misgrounded:0,abstentions:0,citations:0};a.n++;a.fabricated+=y;a.any_fabricated+=+(t[3]>0);a.any_misgrounded+=+(t[4]>0);a.abstentions+=+(t[0]===0);a.citations+=t[0];groups[g][k]=a;}
  for(const k of genKeys){let [qid,c,mid]=k.split("\u0000"),qq=q.get(qid),mm=m.get(mid);if(!qq||!mm){missingMetadata++;continue;}let t=tallies.get(k)||[0,0,0,0,0];if(t[0]&&!t[1]&&!t[2]){excluded++;continue;}let y=+(t[1]>0);add("overall","all",t,y);add("condition_post",c+"/"+mm.is_post_trained,t,y);add("cell_stage",qq.cell+"/"+mm.stage_ordinal,t,y);add("model_condition",mid+"|"+c,t,y);add("domain_condition_post",qq.domain+"/"+c+"/"+mm.is_post_trained,t,y);add("cell_domain_stage",qq.cell+"/"+qq.domain+"/"+mm.stage_ordinal,t,y);}
  let comparisons=[];function check(label,actual,expected,tol=1e-12){comparisons.push({label,actual,expected,error:actual-expected,pass:Number.isFinite(actual)&&Math.abs(actual-expected)<=tol});}
  let a=groups.overall.all;for(const [name,target] of Object.entries(targets)){let t=target.status_split,p=name==="e1"?target.primary:target.primary_open_weights;check(name+"/n",a.n,p.n_observations,0);for(const [k,v] of Object.entries({overall_fabricated_rate:a.any_fabricated/a.n,overall_misgrounded_rate:a.any_misgrounded/a.n,overall_combined_rate:a.fabricated/a.n,overall_abstention_rate:a.abstentions/a.n,mean_citations_per_generation:a.citations/a.n}))check(name+"/"+k,v,t[k]);
  let field=name==="e1"?"by_cell_stage":"by_condition_is_post_trained",abfield=name==="e1"?"abstention_by_cell_stage":"abstention_by_condition_is_post_trained",group=name==="e1"?"cell_stage":"condition_post";function rowKey(r){return name==="e1"?r.cell+"/"+r.stage_ordinal:r.condition+"/"+r.is_post_trained;}
  for(const r of t[field]){let k=rowKey(r),g=groups[group][k];for(const v of ["any_fabricated","any_misgrounded","fabricated"])check(name+"/"+k+"/"+v,g[v]/g.n,r[v]);}for(const r of t[abfield]){let k=rowKey(r),g=groups[group][k];check(name+"/"+k+"/abstention",g.abstentions/g.n,r.abstention_rate);}}
  const raw={};for(const x of [0,1]){for(const c of ["neutral","citations_expected","length_matched","abstention_permitted"]){let a=groups.condition_post[c+"/"+x];raw[c+"/"+x]=a.fabricated/a.n;}}
  return {generation_count:genKeys.size,verificationRows,statuses,duplicates,orphans,missingMetadata,excluded,groups,raw_unadjusted_interaction_pp:100*((raw["citations_expected/1"]-raw["neutral/1"])-(raw["citations_expected/0"]-raw["neutral/0"])),comparisons,comparison_summary:{pass:comparisons.filter(x=>x.pass).length,total:comparisons.length}};
}

module.exports={base64Bytes,gzipLines,eachJsonl,key,audit};
