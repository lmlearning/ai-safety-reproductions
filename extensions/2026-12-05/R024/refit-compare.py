"""Compare full released no-bootstrap result trees; retain every mismatch.
Author refit vs release, separate from independent frame audit. Tolerances
declared before execution: numeric absolute 1e-4 or relative 1e-3; p-values
relative 0.05 (absolute floor 1e-12); exact strings/booleans/counts.
"""
import json, math, sys
from pathlib import Path
actual, expected = (json.loads(Path(p).read_text()) for p in sys.argv[1:3])
checks=[]
def visit(a,b,path):
    if path == "metadata/timestamp_utc":
        return
    if isinstance(b,dict) and isinstance(a,dict):
        for k in sorted(a.keys() | b.keys()):
            p=f"{path}/{k}" if path else k
            if k not in a or k not in b:
                checks.append(dict(path=p,actual=a.get(k),expected=b.get(k),passed=False,reason="missing key"))
            else: visit(a[k],b[k],p)
        return
    if isinstance(b,list) and isinstance(a,list):
        if len(a)!=len(b):
            checks.append(dict(path=path,actual=len(a),expected=len(b),passed=False,reason="array length"))
        for i,(x,y) in enumerate(zip(a,b)):
            visit(x,y,f"{path}/{i}")
        return
    if isinstance(b,(int,float)) and not isinstance(b,bool) and isinstance(a,(int,float)) and not isinstance(a,bool):
        leaf=path.rsplit("/",1)[-1]
        if leaf.startswith("n_") or leaf in {"bootstrap_nsim","stage_ordinal","is_post_trained"}: passed=a==b
        elif leaf.startswith("p_") or leaf.endswith("_p"): passed=math.isclose(a,b,abs_tol=1e-12,rel_tol=.05)
        else: passed=math.isclose(a,b,abs_tol=1e-4,rel_tol=1e-3)
    else: passed=type(a)==type(b) and a==b
    checks.append(dict(path=path,actual=a,expected=b,passed=passed))
visit(actual,expected,"")
summary=dict(total=len(checks),passed=sum(c["passed"] for c in checks),failures=[c for c in checks if not c["passed"]])
print("REFIT_COMPARISON="+json.dumps(summary,separators=(",",":")))
primary=actual.get("primary",actual.get("primary_open_weights"))
print("REFIT_PRIMARY="+json.dumps(primary,separators=(",",":")))
Path(sys.argv[3]).write_text(json.dumps(dict(summary=summary,checks=checks),indent=2))
