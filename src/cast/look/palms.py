"""Find crossings between finger edges and trouser triangles at representative poses."""
from pathlib import Path
import json,sys,base64
import numpy as np
from collections import defaultdict
HERE=Path(__file__).resolve().parent
BASE=HERE.parent
sys.path.insert(0,str(BASE/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
def profile(row):
    raw=base64.b64decode(row['data']);n=row['nv'];nt=row['nt'];off=10*n+6*nt
    p=np.frombuffer(raw,dtype='<i2',count=3*n).reshape(-1,3)/14000.
    tri=np.frombuffer(raw,dtype='<u2',count=3*nt,offset=10*n).astype('i4').reshape(-1,3)
    bones,weights=np.frombuffer(raw,dtype='u1',count=n*8,offset=off+3*n).reshape(2,n,4)
    tint=np.frombuffer(raw,dtype='u1',count=n,offset=off+12*n)
    leg=tri[tint[tri[:,0]]==2]
    hands=[]
    for s,w in enumerate([10,16]):
        selected=np.isin(bones[:,0],[w]+list(range(24+s*5,29+s*5)))&(tint==0)
        a=tri[np.all(selected[tri],axis=1)]
        edges=np.stack((a.ravel(),np.roll(a,1,axis=1).ravel()),axis=1)
        edges=np.unique(np.sort(edges,axis=1),axis=0)
        hands.append(edges)
    return p,leg,bones,weights,hands
asset=json.loads((HERE/'cache'/'people-data.js').read_bytes().split(b'window.SBU_CAST=',1)[1].rstrip()[:-1])
models=[profile(row) for row in asset['characters']]
actors=json.loads((HERE/'cache'/('gestures.json' if 'gestures' in sys.argv else 'palms.json')).read_text())
hits={}
rests=[]
for a in actors:
    if 'quick' in sys.argv and a['t']!=0:continue
    p,leg,bones,weight,hands=models[a['shape']]
    m=np.asarray(a['m'],dtype=np.float32).reshape(-1,4,4)
    posed=np.zeros_like(p,dtype='f4')
    for j in range(4):
        idx=weight[:,j]>0
        matrices=m[bones[idx,j]]
        v=np.einsum('ij,ijk->ik',p[idx],matrices[:,:3,:3])+matrices[:,3,:3]
        posed[idx]+=v*(weight[idx,None,j]/255)
    alt=posed[leg[:,0],1].max()
    scene=None
    for side,edges in enumerate(hands):
        start=posed[edges[:,0]];end=posed[edges[:,1]]
        if min(start[:,1].min(),end[:,1].min())>alt and not('rests' in sys.argv and 67<=a['id']<=70):continue
        if scene is None:
            scene=EmbreeScene()
            geom=TriangleMesh(scene,posed,leg)
        if 'rests' in sys.argv and a['t']==0 and a['role'] in ('sit','seat','phone','talk','listen','read') and (a['id']>=32):
            p=posed[np.unique(edges.ravel())]
            d=np.zeros_like(p);d[:,1]=-1
            vert=scene.run(p,d,query='DISTANCE')
            v=vert[(vert>0)&(vert<.3)]
            if len(v):rests.append((a['id'],side,a['shape'],int(v.min()*1000)))
            if 67<=a['id']<=70:
                from scipy.spatial import cKDTree
                print('lawn hand',a['id'],side,'mm to trouser point',round(cKDTree(posed[np.unique(leg)]).query(p)[0].min()*1000))
        delta=end-start
        length=np.linalg.norm(delta,axis=1)
        t=scene.run(start,np.ascontiguousarray(delta/length[:,None].clip(.000001),'f4'),query='DISTANCE')
        strike=(t>.00003)&(t<length-.00003)
        key=(a['id'],a['role'],side)
        if np.any(strike) and strike.sum()>hits.get(key,(0,))[0]:
            pts=start[strike]+t[strike,None]*delta[strike]/length[strike,None]
            hits[key]=int(strike.sum()),a['t'],pts.mean(0).round(3).tolist()
print('Tests',len(actors),'hand crossings',len(hits))
if rests:print('finger gaps',sorted(rests))
for key,val in sorted(hits.items(),key=lambda a:-a[1][0])[:24]:print(*key,val[:2],np.round(val[2],3))
