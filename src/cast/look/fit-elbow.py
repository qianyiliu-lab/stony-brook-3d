"""Fit a reader's forearm above a bent knee for a compact seated pose."""
from pathlib import Path
import os,json,sys,subprocess,importlib.util
if os.environ.get('SBU_CAST_THREADS'):
    import psutil
    me=psutil.Process()
    me.cpu_affinity(me.cpu_affinity()[:int(os.environ['SBU_CAST_THREADS'])])
import numpy as np
HERE=Path(__file__).resolve().parent
CACHE=HERE/'cache'
spec=importlib.util.spec_from_file_location('proof',HERE/'proof-joints.py')
proof=importlib.util.module_from_spec(spec);spec.loader.exec_module(proof)
from scipy.spatial import cKDTree
rest,norm,f,ids,weights,tint,j=proof.body(9)
legs=f[tint[f[:,0]]==2]
tx=np.abs(rest[f,0].mean(1))
arms=f[(tint[f[:,0]]==1)&(tx>.217)]
subset=np.unique(np.r_[legs.ravel(),arms.ravel()])
indices=np.full(len(rest),-1,int)
indices[subset]=np.arange(len(subset))
legs=indices[legs];arms=indices[arms];edges=proof.edges(arms)
a=np.unique(legs);b=np.unique(arms)
source=json.loads((CACHE/'cross-results.json').read_text())
active=[83,104,269,287,209]
weights=weights[subset].astype('f4')/255.
ids=ids[subset]
p=rest[subset].astype('f4')
params=[];keys=[]
for k in active:
    for lift in [.021,.039,.056]:
        for pole in [1.22,1.42,1.58,1.73,1.85,2.014,2.24]:
            params.append(source[k][-11:]+[pole,lift]);keys.append([k,lift,pole])
(CACHE/'cross-grid.json').write_text(json.dumps(params))
subprocess.run(['node',str(HERE/'cross-grid.cjs'),'67'],cwd=HERE.parents[1],check=True)
trans=np.fromfile(CACHE/'cross-sample.bin',dtype='f4').reshape(len(params),-1,4,4)
results=[]
for mats,key in zip(trans,keys):
    M=np.einsum('ij,ijkl->ikl',weights,mats[ids])
    v=np.einsum('ij,ijk->ik',p,M[:,:3,:3])+M[:,3,:3]
    crossings=proof.intersections(v,edges,legs)
    gap=cKDTree(v[a]).query(v[b])[0].min()
    score=len(crossings)+200*abs(gap-.009)+abs(key[2]-.452)*1.21+key[1]*16
    results.append([score,*key,len(crossings),round(gap*1000)])
for k in active:
    print(k,sorted(r for r in results if r[1]==k)[:3])
