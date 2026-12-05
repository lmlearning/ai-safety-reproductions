import csv, json, math, sys, itertools
import numpy as np
import pyarrow.parquet as pq
from collections import Counter
SEED=20261205
N=1000
rng=np.random.default_rng(SEED)
judges=['opus','sonnet','haiku','oai','gem']
sources=['human']+judges+['majority']
economy=['haiku','oai','gem']
b=[r for r in pq.read_table('data/derived/battles.parquet').to_pylist() if r['split']=='confirm']
b.sort(key=lambda r:r['battle_id'])
ids={r['battle_id']:i for i,r in enumerate(b)}
assert len(ids)==4000
systems=sorted({r[k] for r in b for k in ('model_a','model_b')})
assert len(systems)==9
sidx={x:i for i,x in enumerate(systems)}
a=np.array([sidx[r['model_a']] for r in b]); z=np.array([sidx[r['model_b']] for r in b])
flip=a>z
pairs=sorted(set(zip(np.minimum(a,z),np.maximum(a,z))))
assert len(pairs)==33
groups=[np.flatnonzero((np.minimum(a,z)==i)&(np.maximum(a,z)==j)) for i,j in pairs]
data=np.full((4000,7),np.nan)
data[:,0]=[{'a':1.,'b':0.}[r['human_winner']] for r in b]
records=pq.read_table('data/derived/parsed.parquet').to_pylist()
parsed={}
for r in records:
    if r['split']=='confirm':
        k=(r['battle_id'],r['judge'],r['rep'],r['order'])
        assert k not in parsed
        parsed[k]=r['verdict']
assert len(parsed)==50000
def resolve(x,y):
    x,y=x.lower(),y.lower()
    if x not in ('a','b','tie') or y not in ('a','b','tie'):return np.nan
    y={'a':'b','b':'a','tie':'tie'}[y]
    return {'a':1.,'b':0.,'tie':0.5}[x] if x==y else 0.5
mismatches=[]
for r in pq.read_table('data/derived/verdicts.parquet').to_pylist():
    k=(r['battle_id'],r['judge'],r['rep'])
    if k[0] not in ids:continue
    x,y=parsed[k+('ab',)],parsed[k+('ba',)]
    v=resolve(x,y)
    stored=r['score']
    if (stored is None and not np.isnan(v)) or (stored is not None and (np.isnan(v) or stored!=v)) or x!=r['verdict_ab'] or y!=r['verdict_ba']:
        mismatches.append(k)
    if r['rep']==0:data[ids[k[0]],1+judges.index(k[1])]=v
data[:,-1]=.5+.5*np.sign(np.sum(data[:,1:6]==1,axis=1)-np.sum(data[:,1:6]==0,axis=1))
oriented=np.where(flip[:,None],1-data,data)

# Source review showed the author iterates all pairs, then all sources,
# with a single RNG and grid including 200. The independent-seed audit
# retains its original results; this is a separate seeded reconciliation.
import yaml
config=yaml.safe_load(open("config.yaml"))
pair_keys=sorted({r["pair_key"] for r in b})
groups=[np.array([i for i,r in enumerate(b) if r["pair_key"]==key]) for key in pair_keys]
check=[]; detail={}
def record(label,x,y,tol=1e-10):
    if x is None or y is None:
        ok=x is None and y is None
    else: ok=abs(x-y)<=tol
    check.append(dict(label=label,actual=x,expected=y,passed=bool(ok)))
def ref(name):
    with open("outputs/tables/"+name+".csv",encoding="utf-8") as f:return list(csv.DictReader(f))
rng=np.random.default_rng(config["seed"]+201)
curves={(r["source"],r["pair_key"],int(r["sample_n"])):r for r in ref("nstar_curves")}
stars={(r["source"],r["pair_key"]):r for r in ref("nstar")}
hist={j:Counter() for j in sources}
for pair,g in zip(pair_keys,groups):
    direction=np.sign(oriented[g,0].mean()-.5)
    eligible=abs(oriented[g,0].mean()-.5)>=.1
    for j,key in enumerate(sources):
        v=oriented[g,j];v=v[np.isfinite(v)]
        nstar=None
        for n in config["analysis"]["n_grid"]:
            if n>len(v):continue
            pp=float(np.mean(np.sign(rng.choice(v,(1000,n),replace=True).mean(1)-.5)==direction)) if direction else 0.
            target=curves.pop((key,pair,n))
            record("H3/curve/"+key+"/"+pair+"/"+str(n),pp,float(target["p_agree"]))
            if nstar is None and pp>=.95:nstar=n
        expected=float(stars.pop((key,pair))["nstar"])
        record("H3/nstar/"+key+"/"+pair,nstar,None if not np.isfinite(expected) else expected,0)
        if eligible:hist[key][str(nstar or "censored")]+=1
assert not curves and not stars
detail["seeded_histograms"]={k:dict(v) for k,v in hist.items()}
# Provider preference: orient judge-human residual toward a single provider.
provider_of=config["system_providers"]
p1=np.array([provider_of.get(r["model_a"],"unknown") for r in b])
p2=np.array([provider_of.get(r["model_b"],"unknown") for r in b])
providers=sorted((set(p1)|set(p2)|{j["provider"] for j in config["judges"]})-{"unknown","TBD"})
cells={(r["judge"],r["provider"]):r for r in ref("provider_preference")}
contrasts={r["judge"]:r for r in ref("provider_preference_contrast")}
pref=[]
for j,judge in enumerate(config["judges"],1):
    key=judge["key"];own=judge["provider"]
    residual=data[:,j]-data[:,0]
    x=np.array([np.where((p1==p)^(p2==p),np.where(p1==p,residual,-residual),np.nan) for p in providers]).T
    # Compute marginal means via sums and finite counts, independently from table values.
    def means(y):
        count=np.isfinite(y).sum(0)
        return np.divide(np.nansum(y,axis=0),count,out=np.full(y.shape[1],np.nan),where=count>0)
    vals=means(x)
    rng=np.random.default_rng(20261205+j)
    boots=np.array([means(x[np.concatenate([rng.choice(g,len(g),replace=True) for g in groups])]) for _ in range(1000)])
    def finite(v):return float(v) if np.isfinite(v) else None
    def parse(r,k):
        try:return finite(float(r[k]))
        except (ValueError,TypeError):return None
    for k,p in enumerate(providers):
        target=cells.pop((key,p));count=int(np.isfinite(x[:,k]).sum())
        record("provider/"+key+"/"+p+"/n",count,int(target["n"]),0)
        record("provider/"+key+"/"+p+"/mean",finite(vals[k]),parse(target,"mean_d"))
        ci=np.nanquantile(boots[:,k],[.025,.975]) if count else [np.nan,np.nan]
        for field,v in zip(("ci_low","ci_high"),ci):record("provider/"+key+"/"+p+"/"+field,finite(v),parse(target,field),.02)
        pref.append(dict(judge=key,provider=p,n=count,mean=finite(vals[k]),ci=[finite(v) for v in ci]))
    k=providers.index(own);other=[i for i in range(len(providers)) if i!=k and np.isfinite(vals[i])]
    delta=vals[k]-vals[other].mean() if other else np.nan
    boot=boots[:,k]-boots[:,other].mean(1) if other else np.full(1000,np.nan)
    ci=np.nanquantile(boot,[.025,.975]) if np.isfinite(boot).any() else [np.nan,np.nan]
    target=contrasts.pop(key)
    record("contrast/"+key+"/difference",finite(delta),parse(target,"difference"))
    record("contrast/"+key+"/self_n",int(np.isfinite(x[:,k]).sum()),int(target["self_n"]),0)
    record("contrast/"+key+"/other_cells",len(other),int(target["other_provider_cells"]),0)
    for field,v in zip(("ci_low","ci_high"),ci):record("contrast/"+key+"/"+field,finite(v),parse(target,field),.02)
    pref.append(dict(judge=key,contrast=finite(delta),ci=[finite(v) for v in ci]))
assert not cells and not contrasts
detail["provider_preference"]=pref
out=dict(detail=detail,checks=check,total=len(check),passed=sum(r["passed"] for r in check),seeded_h3_seed=config["seed"]+201,provider_seed_base=20261205,python=sys.version,numpy=np.__version__,resolution_mismatches=len(mismatches))
print("SECONDARY_AUDIT="+json.dumps(out,allow_nan=False,separators=(",",":")))
