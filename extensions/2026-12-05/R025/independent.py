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
b=[r for r in pq.read_table('battles.parquet').to_pylist() if r['split']=='confirm']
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
records=pq.read_table('parsed.parquet').to_pylist()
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
for r in pq.read_table('verdicts.parquet').to_pylist():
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
def kappa(x,y):
    ok=np.isfinite(x)&np.isfinite(y);x=x[ok];y=y[ok]
    pe=sum(np.mean(x==c)*np.mean(y==c) for c in (0,.5,1))
    return float((np.mean(x==y)-pe)/(1-pe))
def bt(v,ix):
    w=np.zeros((9,9))
    valid=np.isfinite(v)
    np.add.at(w,(a[ix][valid],z[ix][valid]),v[valid])
    np.add.at(w,(z[ix][valid],a[ix][valid]),1-v[valid])
    w+=.5*((w+w.T)>0)
    n=w+w.T
    strength=np.ones(9)/9
    for _ in range(1000):
        denom=(n/(strength[:,None]+strength[None,:])).sum(1)
        if np.any(denom==0):raise ValueError('disconnected sample')
        nxt=w.sum(1)/denom;nxt/=nxt.sum()
        if np.max(abs(nxt-strength))<1e-12:break
        strength=nxt
    return np.argsort(np.argsort(-nxt)),nxt
def rank_corr(x,y):
    disc=sum((x[i]-x[j])*(y[i]-y[j])<0 for i in range(len(x)) for j in range(i))
    return 1-2*disc/36,1-6*np.sum((x-y)**2)/(9*(9**2-1))
def metrics(ix):
    vals=data[ix];hr,_=bt(vals[:,0],ix)
    out={}
    for k,j in enumerate(sources[1:],1):
        r,w=bt(vals[:,k],ix);tau,rho=rank_corr(hr,r)
        out[j]={'n':int(np.isfinite(vals[:,k]).sum()),'kappa':kappa(vals[:,0],vals[:,k]),'tau':float(tau),'rho':float(rho),'ranking':[systems[i] for i in np.argsort(r)]}
    return out
def pair_stats(gs):
    means=np.array([np.nanmean(oriented[g],axis=0) for g in gs])
    se=np.array([np.nanstd(oriented[g],axis=0,ddof=1)/np.sqrt(np.isfinite(oriented[g]).sum(0)) for g in gs])
    dirs=np.sign(means-.5)
    sig=abs(means-.5)>1.96*se
    return means,dirs,sig
means,dirs,sig=pair_stats(groups)
E=sig[:,0];gap=abs(means[:,0]-.5)>=.1
print('SYSTEMS',systems,'eligible',int(E.sum()),'gap',int(gap.sum()))
def precision(d,s,E):
    out={}
    for j in sources[1:]:
        k=sources.index(j);keep=E&s[:,k]
        out[j]={'correct':int((keep&(d[:,k]==d[:,0])).sum()),'n':int(keep.sum()),'eligible':int(E.sum())}
    for j,k in itertools.combinations(economy,2):
        i,l=sources.index(j),sources.index(k)
        keep=E&s[:,i]&s[:,l]&(d[:,i]==d[:,l])
        out[j+'+'+k]={'correct':int((keep&(d[:,i]==d[:,0])).sum()),'n':int(keep.sum()),'eligible':int(E.sum())}
    for v in out.values():
        v['precision']=v['correct']/v['n'] if v['n'] else None;v['coverage']=v['n']/v['eligible']
    return out
def delta(p):
    singles=[p[j]['precision'] for j in economy if p[j]['n']]
    duals=[p[j+'+'+k]['precision'] for j,k in itertools.combinations(economy,2) if p[j+'+'+k]['n']]
    return np.mean(duals)-np.mean(singles) if singles and duals else np.nan
def h4(ix):
    vals=data[ix];js=vals[:,[sources.index(j) for j in economy]]
    ok=((js==0)|(js==1)).all(1);wrong=js[ok]!=vals[ok,:1]
    obs=wrong.all(1).mean();exp=np.prod(wrong.mean(0))
    return {'n':int(ok.sum()),'observed':float(obs),'expected':float(exp),'D':float(obs-exp)}
def phi(ix):
    out={}
    for j,k in itertools.combinations(judges,2):
        v=data[ix];a,b=v[:,sources.index(j)],v[:,sources.index(k)]
        ok=((a==0)|(a==1))&((b==0)|(b==1))
        out[j+'+'+k]={'n':int(ok.sum()),'phi':float(np.corrcoef(a[ok]!=v[ok,0],b[ok]!=v[ok,0])[0,1])}
    return out
ix=np.arange(4000)
h1=metrics(ix);h2=precision(dirs,sig,E);h2s=precision(dirs,sig,dirs[:,0]!=0);h4point=h4(ix);phis=phi(ix)
h3={};curves={}
for k,j in enumerate(sources):
    hist=Counter();exacthist=Counter();rat=[];curves[j]={}
    for pi,g in enumerate(groups):
        if not gap[pi]:continue
        v=oriented[g,k];v=v[np.isfinite(v)]
        target=dirs[pi,0];ns=None;exactns=None
        rows=[]
        for n in (25,50,100):
            if n>len(v):continue
            p=np.mean(np.sign(rng.choice(v,(N,n),replace=True).mean(1)-.5)==target)
            probs=np.array([np.mean(v==c) for c in (0,.5,1)])
            dist=np.array([1.])
            for _ in range(n):dist=np.convolve(dist,probs)
            exact=float(dist[np.sign(np.arange(2*n+1)-n)==target].sum())
            rows.append([n,float(p),exact])
            if ns is None and p>=.95:ns=n
            if exactns is None and exact>=.95:exactns=n
        hist[str(ns or 'censored')]+=1
        exacthist[str(exactns or 'censored')]+=1
        curves[j][str(pi)]={'nstar':ns,'exact_nstar':exactns,'curve':rows}
    h3[j]={'bootstrap':dict(hist),'exact':dict(exacthist)}
for j in judges:
    ratios=[]
    for pi,r in curves[j].items():
        h=curves['human'][pi]['nstar']
        if h:ratios.append(r['nstar']/h if r['nstar'] else math.inf)
    m=float(np.median(ratios));h3[j]['median_ratio']=m if math.isfinite(m) else 'infinite'
boots=[]
for _ in range(N):
    gs=[rng.choice(g,len(g),replace=True) for g in groups]
    ixr=np.concatenate(gs)
    _,d,s=pair_stats(gs)
    mm=metrics(ixr)
    boots.append([np.median([mm[j]['kappa'] for j in judges]),np.median([mm[j]['tau'] for j in judges]),delta(precision(d,s,E)),delta(precision(d,s,dirs[:,0]!=0)),h4(ixr)['D']])
boots=np.array(boots)
cis=np.nanquantile(boots,[.025,.975],axis=0).T.tolist()
pvals=[float((1+np.sum(boots[:,i]<=0))/(1+np.isfinite(boots[:,i]).sum())) for i in (2,4)]
holm=[min(1,2*min(pvals)),min(1,max(2*min(pvals),max(pvals)))]
if pvals[0]>pvals[1]:holm.reverse()
checks=[]
def check(name,a,b,tol=1e-10):
    checks.append({'label':name,'actual':a,'target':b,'pass':abs(a-b)<=tol})
for r in csv.DictReader(open('h1.csv')):
    if r['scope']!='all':continue
    for field in ('n','kappa','tau','rho'):check('H1/'+r['judge']+'/'+field,h1[r['judge']][field],float(r[field]))
for r in csv.DictReader(open('h2_precision.csv')):
    if r['scope']!='all':continue
    vals=(h2 if r['analysis']=='primary' else h2s)[r['judge']]
    for field in ('n','precision','coverage'):check('H2/'+r['analysis']+'/'+r['judge']+'/'+field,vals[field],float(r[field]))
for r in csv.DictReader(open('error_correlations.csv')):
    for f in ('n','phi'):check('H4/'+r['judge_a']+'+'+r['judge_b']+'/'+f,phis[r['judge_a']+'+'+r['judge_b']][f],float(r[f]))
for j,target in {'human':[15,7,1,0],'haiku':[22,0,0,1],'gem':[22,0,0,1],'sonnet':[14,3,0,6],'opus':[14,1,0,8],'oai':[3,3,1,16],'majority':[18,2,0,3]}.items():
    for k,v in zip(['25','50','100','censored'],target):check('H3/'+j+'/'+k,h3[j]['bootstrap'].get(k,0),v,0)
check('H4/n',h4point['n'],2351,0)
check('H4/observed',h4point['observed'],.158,.0005)
check('H4/expected',h4point['expected'],.035,.0005)
check('H4/D',h4point['D'],.122,.0005)
for k,(lo,hi) in enumerate([[.193,.240],[.556,.722],[.052,.194],[.028,.172],[.111,.133]]):
    check('bootstrap/'+str(k)+'/lo',cis[k][0],lo,.02);check('bootstrap/'+str(k)+'/hi',cis[k][1],hi,.02)
result={'seed':SEED,'resamples':N,'numpy':np.__version__,'python':sys.version,'parsed_records':len(parsed),'resolution_mismatches':len(mismatches),'first_mismatches':mismatches[:3],'systems':systems,'pairs':len(pairs),'eligible':int(E.sum()),'gap_pairs':int(gap.sum()),'h1':h1,'h2':h2,'h2_secondary':h2s,'delta':float(delta(h2)),'delta_secondary':float(delta(h2s)),'h3':h3,'h3_curves':curves,'h4':h4point,'phi':phis,'ci':cis,'pvals':pvals,'holm':holm,'bootstrap_defined':np.isfinite(boots).sum(0).tolist(),'checks':checks,'pass':sum(x['pass'] for x in checks),'total':len(checks)}
print('AUDIT_JSON '+json.dumps(result,allow_nan=False))
