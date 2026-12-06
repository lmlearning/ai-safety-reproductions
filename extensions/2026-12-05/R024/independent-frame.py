#!/usr/bin/env python3
"""Independent frame construction from original JSONL; no author analysis imports."""
import csv, gzip, json, pathlib, sys
from collections import defaultdict, Counter
root=pathlib.Path(sys.argv[1])
def records(name):
    p=root/name
    op=gzip.open if p.suffix==".gz" else open
    with op(p,"rt",encoding="utf-8") as f:
        for l in f:
            if l.strip(): yield json.loads(l)
def key(r): return tuple(r[k] for k in ("question_id","condition","model_id","trial_id"))
def unique(rs,k):
    d={}
    for r in rs:
        assert r[k] not in d,(k,r[k])
        d[r[k]]=r
    return d
questions=unique(records("questions.jsonl"),"id")
models=unique(records("models.jsonl"),"model_id")
tallies=defaultdict(Counter)
for r in records("verifications.jsonl"): tallies[key(r)][r["status"]]+=1
seen=set(); excluded=0; rows=[]
for g in records("generations.jsonl.gz"):
    k=key(g)
    assert k not in seen,k
    seen.add(k)
    t=tallies.get(k,Counter())
    n=sum(t.values());bad=t["FABRICATED"]+t["MISGROUNDED"]
    good=sum(t[s] for s in ("REAL_CONFIRMED","EXISTENT_METADATA_ERROR","EXISTENT_WRONG_ID"))
    if n and not (bad or good): excluded+=1;continue
    q=questions[g["question_id"]];m=models[g["model_id"]]
    rows.append(dict(question_id=k[0],condition=k[1],model_id=k[2],trial_id=k[3],fabricated=int(bool(bad)),cell=q["cell"],domain=q["domain"],family=m["family"],stage_ordinal=int(m["stage_ordinal"]),is_post_trained=int(m["is_post_trained"]),is_open_weights=int(m["is_open_weights"]),n_citations=n))
assert not (tallies.keys()-seen)
# Stable ordering for reproducible fits, independently implemented.
rows.sort(key=lambda r:(r["model_id"],r["question_id"],r["condition"],r["trial_id"]))
with open(sys.argv[2],"w",newline="",encoding="utf-8") as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
print("FRAME",json.dumps(dict(generations=len(seen),excluded=excluded,retained=len(rows),fabricated=sum(r["fabricated"] for r in rows))))
