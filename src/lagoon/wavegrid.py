"""Metric adaptive mesh for Cycles. Build after exporting the animation paths.
Tessellate the measured outline, putting extra samples in swimmer corridors.
The pond is continuous, with no overlapping quads or disjoint detail discs.
"""
import json
import numpy as np
from pathlib import Path
from scipy.spatial import Delaunay,cKDTree
from shapely.geometry import Polygon
import shapely
where=Path(__file__).resolve().parent
campus=json.loads((where.parent/'campus.json').read_text('utf8'))
poses=json.loads((where/'pose.json').read_text('utf8'))
p=Polygon(campus['water'][2]).buffer(.109,join_style='round',quad_segs=7)
a,b,c,d=p.bounds
paths=[np.asarray(q['values'])[:,:2]*[1,-1] for q in poses['birds']]
idx=cKDTree(np.concatenate(paths))
tight=cKDTree(np.concatenate(paths[:2]))
inside=p.buffer(-.024)
pieces=[]
def keep(q):
    return q[shapely.contains_xy(inside,q[:,0],q[:,1])]
# Triangular lattice. A small deterministic stagger avoids co-circular edges.
rng=np.random.default_rng(441)
for n,(pitch,band) in enumerate([(.288,1.e4),(.144,4.24),(.072,2.84),(.036,1.42),(.018,.808)]):
    if n==4:
        crop=np.concatenate(paths[:2])
        L,W=crop.min(0)-1.1;E,S=crop.max(0)+1.1
    else:L,W,E,S=a,b,c,d
    q0=np.arange(L,E,pitch)
    q1=np.arange(W,S,pitch*.8660254038)
    hits=0
    for k in range(0,len(q1),96):
        x,z=np.meshgrid(q0,q1[k:k+96]);x[1::2]+=.5*pitch
        q=keep(np.column_stack([x.ravel(),z.ravel()]))
        ds=(tight if n==4 else idx).query(q,distance_upper_bound=band)[0]
        w=q[ds<band]
        if n<4:w=w[idx.query(w,distance_upper_bound=[4.27,2.87,1.448,.831][n])[0]==np.inf] if n<3 else w[tight.query(w,distance_upper_bound=.832)[0]==np.inf]
        w=w+rng.uniform(-pitch*.068,pitch*.068,w.shape)
        pieces.append(w);hits+=len(w)
    print('pitch',pitch,'vertices',hits,flush=True)
q=np.asarray(p.exterior.coords)
for A,B in zip(q[:-1],q[1:]):
    n=max(1,int(np.ceil(np.linalg.norm(B-A)/.077)))
    pieces.append(np.linspace(A,B,n,endpoint=False))
q=np.concatenate(pieces)
# Winding in Blender is x, north and UP.
q[:,1]*=-1
t=Delaunay(q).simplices
mid=q[t].mean(1)
t=t[shapely.contains_xy(p,mid[:,0],-mid[:,1])]
a,b,c=q[t[:,0]],q[t[:,1]],q[t[:,2]]
area=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
print('diagnostics',area.min(),area.max(),len(area),np.sum(area<=1.e-8),area.sum()/2.-p.area)
keepFaces=area>1.e-8
t=t[keepFaces];area=area[keepFaces]
assert (area>1.e-9).all() and abs(area.sum()/2.-p.area)<.5
points=np.column_stack([q,np.full(len(q),campus['siteSurvey']['pond'])]).astype('<f4')
np.savez_compressed(where/'wavegrid.npz',points=points,faces=t.astype('<i4'))
print('area',area.sum()/2,p.area,'triangles',len(t),'spacing',cKDTree(q).query(np.concatenate(paths[:2])*[1,-1])[0].max())
