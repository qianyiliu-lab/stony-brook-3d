"""Measure skinned finger pads against actual posed trouser surfaces."""
import sys,json,base64,os
from pathlib import Path
import numpy as np
HERE=Path(__file__).resolve().parent
CACHE=HERE/'cache'
sys.path.insert(0,str(HERE.parent/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from collections import defaultdict
source=(HERE/'palms.py').read_text(encoding='utf8')
exec(source[source.index('def profile('):source.index('hits={}')])
scores=defaultdict(list)
for a in actors:
    i,k=a['id'],a['shape']
    if a['t']!=0:continue
    if i<32 or a['role'] not in ('seat','sit','phone','listen','talk'):continue
    if 41<=i<=66:continue
    p,leg,bones,weight,hands=models[k]
    m=np.asarray(a['m'],dtype=np.float32).reshape(-1,4,4)
    M=np.einsum('ij,ijkl->ikl',weight/255.,m[bones])
    posed=np.asarray(np.einsum('ij,ijk->ik',p,M[:,:3,:3])+M[:,3,:3],'f4')
    scene=EmbreeScene()
    geom=TriangleMesh(scene,posed,leg)
    for side,edges in enumerate(hands):
        v=posed[np.unique(edges)]
        d=np.zeros_like(v);d[:,1]=-1
        origin=v.copy();origin[:,1]+=.062
        vert=scene.run(origin,d,query='DISTANCE')
        gap=vert.min()-.062
        if gap<-.025 or gap>.017:continue
        scores[k].append((i,side,round(float(1000*gap),1)))
for k,tests in sorted(scores.items()):print(k,tests)
