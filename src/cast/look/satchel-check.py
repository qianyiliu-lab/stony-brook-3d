"""Validate posed fingertip contacts, wrist flexion and chest crossings."""
import numpy as np,sys,json,base64
from pathlib import Path
from scipy.spatial.transform import Rotation as R
from hands import decode,envelope,CACHE
sys.path.insert(0,str(CACHE.parents[1]/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from functools import lru_cache
@lru_cache(None)
def model(i,side):
    data=decode(i);p,j,bones,w,row=data
    raw=base64.b64decode(row['data']);n=row['nv'];nt=row['nt'];off=10*n+6*nt
    tri=np.frombuffer(raw,dtype='<u2',count=3*nt,offset=10*n).astype('i4').reshape(-1,3)
    tint=np.frombuffer(raw,dtype='u1',count=n,offset=off+12*n)
    shoulder=8+side*6
    hand=np.isin(bones[:,0],[shoulder+2,*range(24+side*5,29+side*5)])&(tint==0)
    tags,envelopes=envelope(data,side)[-2:]
    tips=[np.flatnonzero(hand)[t] for t in tags]
    fingers=[np.flatnonzero(hand)[t] for t in envelopes]
    active=np.any(np.isin(bones[tri[:,0],:1],[0,1,2,3,4]),axis=1)
    garment=np.isin(tint[tri[:,0]],[1,5,6,7,14,15,18,19,20])&active
    handfaces=tri[np.all(hand[tri],axis=1)]
    edges=np.unique(np.sort(np.stack((handfaces.ravel(),np.roll(handfaces,-1,axis=1).ravel()),axis=1)),axis=0)
    return data,tri,tint,garment,tips,fingers,edges
def hit(a):
    i=a['avatar'];side=a['side']
    data,tri,tint,garment,tips,fingers,edges=model(i,side)
    p,j,bones,w,row=data
    m=np.asarray(a['m'],dtype=np.float32).reshape(-1,4,4)
    m[:,3,:3]*=1000.
    posed=np.zeros_like(p,dtype='f4')
    for k in range(4):
        ix=w[:,k]>0
        mats=m[bones[ix,k]]
        v=np.einsum('ij,ijk->ik',p[ix],mats[:,:3,:3])+mats[:,3,:3]
        posed[ix]+=v*(w[ix,None,k]/255)
    if '--inspect' in sys.argv and a['id']==166 and a['frame']==40:
        cam=json.loads((CACHE/'fit-strapside166.json').read_text())
        world=np.ascontiguousarray(R.from_euler('y',a['yaw']).apply(posed)*a['scale'],'f4')
        full=EmbreeScene();face=TriangleMesh(full,world,tri)
        coords=[[334,176],[335,177],[336,170],[309,191],[279,206],[329,173]]
        dirs=np.column_stack(((np.array(coords)-[512,320])/[320,-320]*np.tan(np.deg2rad(cam['fov']/2)),np.full(len(coords),-1)))
        rays=np.ascontiguousarray(R.from_quat(cam['rotation']).apply(dirs),'f4')
        pos=np.array([cam['position']]*len(coords),'f4')*1000
        idx=full.run(pos,rays,query='INTERSECT')
        print('Ray labels',idx,tint[tri[idx,0]],world[tri[idx]].mean(1).round(1),a['yaw'],a['scale'])
    shoulder=8+6*side
    joints=np.array(a['j'])*1000
    front=R.from_quat(a['q'][2]).apply([0,0,1])
    palm=joints[24+5*side+2]-joints[shoulder+2]
    fore=joints[shoulder+2]-joints[shoulder+1]
    twist=np.arccos(palm@fore/np.linalg.norm(palm)/np.linalg.norm(fore))*180/np.pi
    scene=EmbreeScene();mesh=TriangleMesh(scene,posed,tri[garment])
    gaps=[];mins=[]
    for subset in fingers:
        src=posed[subset].copy();src+=front*86
        rays=np.array([-front]*len(src),'f4')
        ds=scene.run(src,rays,query='DISTANCE')-86
        gaps.append(ds.min())
    start=posed[edges[:,0]];end=posed[edges[:,1]]
    line=end-start;d=np.linalg.norm(line,axis=1)
    if '--clearance' in sys.argv and a['id']==166:
        # Translate the complete hand by a fraction of a millimetre to see
        # whether the few flagged edges touch the strap's thicker piping.
        offsets=np.stack(np.meshgrid(np.arange(-2.,2.01,.5),np.arange(-2.,2.01,.5),np.arange(-1.05,1.26,.27)),axis=-1).reshape(-1,3)
        offsets=offsets[np.argsort(np.linalg.norm(offsets,axis=1))]
        if '--press' in sys.argv:offsets=offsets[offsets[:,2]<-.95]
        r=R.from_quat(a['q'][2])
        dirs=np.ascontiguousarray(line/d[:,None].clip(.00001),'f4')
        for v in offsets[:100]:
            t=scene.run(np.ascontiguousarray(start+r.apply(v),'f4'),dirs,query='DISTANCE')
            if not np.any((t>.03)&(t<d-.03)):
                print('correction',a['frame'],v.round(2))
                break
    t=scene.run(start,np.ascontiguousarray(line/d[:,None].clip(.00001),'f4'),query='DISTANCE')
    strike=(t>.03)&(t<d-.03)
    if '--self' in sys.argv and a['frame']==0:
        from scipy.spatial.distance import cdist
        from scipy.spatial.transform import Rotation
        D=cdist(posed[fingers[0]],posed[fingers[1]])
        a0,b0=np.unravel_index(D.argmin(),D.shape)
        thumb=fingers[0][a0];nail=fingers[1][b0]
        local=R.from_quat(a['q'][2]).inv().apply(posed-joints[2])
        print('thumb/index mm',D.min().round(2),local[[thumb,nail]].round(1))
        if strike.any():
            x=edges[strike].ravel()
            print('crossing min',local[x].min(0).round(1),'max',local[x].max(0).round(1),'labels',np.unique(bones[x,0]))
    return [twist,*gaps,strike.sum()]
actors=json.loads((CACHE/'straps.json').read_text())
for i in sorted(set(a['id'] for a in actors)):
    results=np.stack([hit(a) for a in actors if a['id']==i])
    print('id',i,'twist, finger gaps, strikes',results.min(0).round(2),results.max(0).round(2))
