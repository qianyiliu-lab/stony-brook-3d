"""Compress the browser's skeletal poses into editable local-space Blender keys.

Run node cast/sample-motion.cjs first. Only NumPy is needed for curve fitting.
The short clips blend across a half-second transition. Foot paths and the
surveyed treads keep their full one-minute timing.
"""
from pathlib import Path
import argparse
from collections import Counter
import hashlib
import json
import base64
import math
import time
import numpy as np

HERE=Path(__file__).resolve().parent
CACHE=HERE/'cache'

def normalize(q):
    return q/np.maximum(.0000001,np.linalg.norm(q,axis=-1,keepdims=True))

def mult(a,b):
    """Quaternion multiplication in x,y,z,w order."""
    w=a[...,3:]*b[...,3:]-(a[...,:3]*b[...,:3]).sum(-1,keepdims=True)
    xyz=a[...,3:]*b[...,:3]+b[...,3:]*a[...,:3]+np.cross(a[...,:3],b[...,:3])
    return np.concatenate((xyz,w),axis=-1)

def rotate(q,v):
    a=q[...,:3]
    t=2*np.cross(a,v)
    return v+q[...,3:]*t+np.cross(a,t)

def coordinates(v):
    return v[...,[0,2,1]]*np.array([1,-1,1],v.dtype)

def consistent(q):
    """Remove signs that describe the same orientation but force a 360-degree detour."""
    dots=(q[1:]*q[:-1]).sum(-1,keepdims=True)
    q[1:]*=np.where(dots<0,-1.,1.).cumprod(axis=0)
    return q

def lod_sources(meta):
    src=(HERE/'cache'/'cast-lod.js').read_bytes()
    if hashlib.sha256(src).hexdigest()!=meta['sha256']:
        raise ValueError('Actor assets changed, resample the motion')
    asset=json.loads(src.split(b'window.SBU_CAST=',1)[1].rstrip()[:-1])
    assert asset['bones']==meta['bones']
    geometry={}
    for k,person in enumerate(asset['characters']):
        blob=base64.b64decode(person['data'])
        n=person['nv'];nt=person['nt']
        rest=np.frombuffer(blob,dtype='<i2',count=3*n).reshape(-1,3)
        tri=np.frombuffer(blob,dtype='<u2',count=3*nt,offset=10*n).reshape(-1,3)
        off=10*n+nt*6
        normal=np.frombuffer(blob,dtype='i1',count=3*n,offset=off).reshape(-1,3)
        skin=np.frombuffer(blob,dtype='u1',count=8*n,offset=off+3*n).reshape(2,n,4)
        tint=np.frombuffer(blob,dtype='u1',count=n,offset=off+12*n)
        assert len(blob)==off+13*n and skin[1].sum(1).min()==255
        prefix='profile'+str(k)+'_'
        geometry[prefix+'p']=coordinates(rest)
        geometry[prefix+'t']=tri
        geometry[prefix+'n']=coordinates(normal)
        geometry[prefix+'w']=skin
        geometry[prefix+'tint']=tint
        geometry[prefix+'bag']=((tint[tri[:,0]]>=5)&(tint[tri[:,0]]<=7))
    joints=np.array([row['joints'] for row in asset['characters']],np.float32)
    geometry['joints']=coordinates(joints)
    meta['profiles']=[r['name'] for r in asset['characters']]
    return geometry,joints

def clip(a,n,wrap):
    """Crossfade a repeated action in joint space, independent of the route."""
    if not wrap:return a
    t=(np.arange(1,wrap+1)/wrap).reshape(-1,1,1)
    weight=t*t*(3-2*t)
    out=a[wrap:wrap+n].copy()
    out[-wrap:]=out[-wrap:]*(1-weight)+a[1:wrap+1]*weight
    out[-1]=out[0]
    return out

def local_pose(raw,actor,meta,rest):
    # Positions in world metres use an object track. Each bone rotates about its
    # own centre, relative to its parent, with Y-up converted to Z-up.
    n=len(raw);size=len(rest)
    parent=np.array(meta['parents'])
    joints=raw[:,11:].reshape(n,size,7)
    p=joints[:,:,:3]
    q=normalize(joints[:,:,3:])
    parent_q=q[:,parent].copy()
    parent_q[:,0]=[0,0,0,1]
    parent_q[:,:,:3]*=-1
    parent_p=p[:,parent].copy();parent_p[:,0]=0
    relative=rotate(parent_q,p-parent_p)
    delta=rest-rest[parent];delta[0]=rest[0]
    out=np.zeros((n,size+2,7),np.float32)
    out[:,:size,:3]=coordinates(relative-delta)
    local=mult(parent_q,q)
    out[:,:size,3]=local[:,:,3]
    out[:,:size,4:]=coordinates(local[:,:,:3])
    out[:,size,:3]=coordinates(raw[:,:3])
    out[:,size,3]=np.unwrap(raw[:,3])
    out[:,size+1,:3]=coordinates(raw[:,4:7])
    out[:,size+1,3]=raw[:,10]
    out[:,size+1,4:]=coordinates(raw[:,7:10])
    consistent(out[:,:size,3:]);consistent(out[:,size+1,3:])
    if not actor['moving']:
        # Match equal orientations across the seam, including half-turns.
        wrap=meta['overlap']
        out=clip(out,meta['clip']*meta['fps']+1,wrap)
        out[:,:size,3:]=normalize(out[:,:size,3:]);out[:,size+1,3:]=normalize(out[:,size+1,3:])
    assert np.isfinite(out).all()
    return out

def reduce_keys(data,tolerance):
    """Vectorized adaptive subdivision. Test the actual straight-line playback."""
    n=len(data)
    active=np.max(np.abs(data-data[0]),axis=0)>tolerance*.27
    if not active.any():return None
    mask=sum(1<<i for i,v in enumerate(active) if v)
    data=data[:,active]
    if np.max(np.sum((data-data[0])**2,axis=1))<tolerance**2:return None
    ids=np.arange(n);selected=np.zeros(n,bool);selected[0]=selected[-1]=True
    for _ in range(144):
        a=np.maximum.accumulate(np.where(selected,ids,0))
        b=np.minimum.accumulate(np.where(selected,ids,n-1)[::-1])[::-1]
        s=((ids-a)/np.maximum(1,b-a))[:,None]
        test=data[a]+s*(data[b]-data[a])
        err=np.sum((test-data)**2,axis=1)
        if err.max()<=tolerance*tolerance:break
        ix=np.flatnonzero(selected)
        worst=np.maximum.reduceat(err,ix)
        choice=(err>=worst[selected.cumsum()-1])&(err>tolerance*tolerance)
        selected|=choice
    else:
        # A pathological dense trace must fall back to its original samples.
        selected[:]=True
    return np.flatnonzero(selected),mask

def predict(source,keys,bits):
    dst=np.broadcast_to(source[0],source.shape).copy()
    for i in range(source.shape[1]):
        if bits&(1<<i):dst[:,i]=np.interp(np.arange(len(dst)),keys,source[keys,i])
    return dst

def global_pose(p,meta,rest,scale):
    # Forward kinematics for an independent numerical comparison, including the
    # translation of the actor and the swept stair path.
    q=normalize(p[:,:len(rest),[4,5,6,3]])
    xyz=p[:,:len(rest),:3].copy()
    xyz[:,0]+=rest[0]
    for i,par in enumerate(meta['parents']):
        if i==0:continue
        xyz[:,i]=xyz[:,par]+rotate(q[:,par],xyz[:,i]+rest[i]-rest[par])
        q[:,i]=mult(q[:,par],q[:,i])
    yaw=p[:,-2,3]*.5
    turn=np.stack([np.zeros_like(yaw),np.zeros_like(yaw),np.sin(yaw),np.cos(yaw)],axis=-1)
    return p[:,-2,None,:3]+scale*rotate(turn[:,None,:],xyz)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--error',type=float,default=.25,help='uniform tolerance multiplier')
    opt=parser.parse_args()
    start=time.perf_counter()
    meta=json.loads((CACHE/'joints.json').read_text())
    geometry,rests=lod_sources(meta)
    raw=np.memmap(CACHE/'joints.bin',dtype='<f4',mode='r').reshape(-1,meta['stride'])
    cursor=0;at=0;B=len(meta['bones'])
    bases=[];tracks=[];frame_ids=[];samples=[]
    totals=Counter()
    stats=[]
    for actor in meta['actors']:
        idx=actor['id'];frames=actor['frames'];profile=actor['profile']
        data=local_pose(raw[cursor:cursor+frames],actor,meta,rests[profile]);cursor+=frames
        bases.append(data[0])
        estimate=np.broadcast_to(data[0],data.shape).copy()
        stairs=actor['role']=='Stairs'
        for target in range(B+2):
            if target==B+1 and not actor['prop']:continue
            for chan in (0,1):
                sl=slice(None,3) if chan==0 else slice(3,4 if target==B else 7)
                src=data[:,target,sl]
                if chan==0:
                    tol=.00062 if target!=B else .00046
                elif target==B:tol=.00068
                elif target>=24:tol=.0063
                elif target>=17:tol=.0031
                elif target in [0,1,2,5,6,11,12]:tol=.00142
                elif target in [7,13]:tol=.00282
                else:tol=.0027
                if stairs and target in [0,5,6,7,11,12,13,B]:tol*=.52
                reduced=reduce_keys(src,opt.error*tol)
                if reduced is None:continue
                keys,bits=reduced
                tracks.append((idx,target,chan,at,len(keys),bits))
                v=np.zeros((len(keys),4),np.float32);v[:,:src.shape[1]]=src[keys]
                frame_ids.append(keys.astype(np.uint16)+1);samples.append(v);at+=len(keys)
                totals[actor['role']]+=len(keys)*bits.bit_count()
                estimate[:,target,sl]=predict(src,keys,bits)
        ref=global_pose(data,meta,geometry['joints'][profile],actor['scale'])
        got=global_pose(estimate,meta,geometry['joints'][profile],actor['scale'])
        e=1000*np.linalg.norm(ref-got,axis=2)
        stats.append(dict(id=idx,role=actor['role'],worst=float(e.max()),feet=float(e[:,[7,13]].max()),
                          wrist=float(e[:,[10,16]].max()),avg=float(e.mean())))
        if idx%35==0:print('Actor',idx,'keys',sum(totals.values()),'time',round(time.perf_counter()-start,2),flush=True)
    assert cursor==len(raw)
    report=dict(totalKeys=sum(totals.values()),totalVectors=at,channelGroups=len(tracks),
                byRole=totals,actors=stats)
    (CACHE/'motion-accuracy.json').write_text(json.dumps(report,indent=1))
    archive=HERE/'motion.npz'
    tmp=archive.with_suffix('.building')
    with tmp.open('wb') as dst:
        np.savez_compressed(dst,header=np.frombuffer(json.dumps(meta).encode(),dtype=np.uint8),
            base=np.stack(bases),tracks=np.array(tracks,np.int32),frames=np.concatenate(frame_ids),
            values=np.concatenate(samples),**geometry)
    tmp.replace(archive)
    print('Total',sum(totals.values()),'keys on',len(tracks),'groups',totals)
    print('Maximum errors in mm',{c:round(max(a[c] for a in stats),3) for c in ['worst','feet','wrist','avg']})
    print('Saved',archive.name,archive.stat().st_size,'bytes in',round(time.perf_counter()-start,2),'s')
if __name__=='__main__':main()
