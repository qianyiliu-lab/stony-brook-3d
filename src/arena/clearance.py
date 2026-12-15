"""Compare actual campusWalk samples to the isolated stadium mesh.

Each point tests the central body line and a 0.233 m radius shoulder area.
The tolerance near the feet allows one riser. This is visual QA, not an
engineering or accessibility certification. Run after arena/check.cjs model.
"""
from pathlib import Path
import sys
import json
import numpy as np
from audit import load


def geometry(path):
    if path.suffix=='.bin':
        return (np.fromfile(path,dtype='<f4').reshape(-1,3,3),
                json.loads(path.with_name('ranges.json').read_text(encoding='utf8')))
    doc,_,get=load(path)
    meshes=[]
    spans=[]
    for mesh in doc['meshes']:
        for part in mesh['primitives']:
            v=get(part['attributes']['POSITION'])
            idx=get(part['indices']).reshape(-1,3)
            meshes.append(v[idx])
            spans.append((doc['materials'][part['material']]['name'],len(idx)))
    return np.concatenate(meshes,axis=0),spans


def inspect(path,radius=.233):
    tri,ranges=geometry(path)
    paths=json.loads(path.with_name('paths.json').read_text(encoding='utf8'))
    keys=np.cumsum([n for _,n in ranges])
    lo=tri.min(axis=1)-[radius,.03,radius]
    hi=tri.max(axis=1)+[radius,.03,radius]
    x0,y0,z0=np.ascontiguousarray(lo.T)
    x1,y1,z1=np.ascontiguousarray(hi.T)
    def ray(x,y,z):
        ids=np.flatnonzero((x0<=x)&(x<=x1)&(z0<=z)&(z<=z1)&(y0<y+1.82)&(y1>y-.35))
        t=tri[ids].astype(float)-[x,y,z]
        a,b,c=np.swapaxes(t,0,1)
        ab,ac=b-a,c-a
        den=ab[:,0]*ac[:,2]-ab[:,2]*ac[:,0]
        valid=abs(den)>1e-12
        den[~valid]=1.
        u=(ac[:,0]*a[:,2]-ac[:,2]*a[:,0])/den
        v=(ab[:,2]*a[:,0]-ab[:,0]*a[:,2])/den
        inside=valid&(u>=-1e-5)&(v>=-1e-5)&(u+v<=1.00001)
        contact=a[:,1]+u*ab[:,1]+v*ac[:,1]
        nearest=float(np.min(abs(contact[inside]),initial=999))
        block=inside&(contact>.281)&(contact<1.789)
        # Check all edge segments, including walls parallel to the ray.
        nxt=t[:,[1,2,0],:]
        d=nxt-t
        dd=d[:,:,0]**2+d[:,:,2]**2
        dz=dd<1.e-13
        dd[dz]=1.
        q=-(t[:,:,0]*d[:,:,0]+t[:,:,2]*d[:,:,2])/dd
        q[dz]=.5
        gap=radius**2-(t[:,:,0]+q*d[:,:,0])**2-(t[:,:,2]+q*d[:,:,2])**2
        w=np.sqrt(np.maximum(gap,0)/dd)
        w[dz]=.5
        first=np.maximum(0,q-w)
        last=np.minimum(1,q+w)
        f=t[:,:,1]+d[:,:,1]*first
        l=t[:,:,1]+d[:,:,1]*last
        hit=(gap>=0)&(last>=first)&(np.maximum(f,l)>.281)&(np.minimum(f,l)<1.789)
        return nearest,ids[block|hit.any(axis=1)]
    results=[]
    for route in paths:
        gaps=[]
        hits=[]
        distance=[]
        for p in route['samples']:
            n,ids=ray(*p)
            if n>.074:gaps.append(p)
            else:distance.append(n)
            if len(ids):
                k=int(ids[0])
                hits.append(dict(xyz=p,face=k,material=ranges[int(np.searchsorted(keys,k,side='right'))][0]))
        record=dict(name=route['name'],probes=len(route['samples']),obstructed=len(hits),
                    missingSurface=len(gaps),bad=hits[:6],unsupported=gaps[:6],
                    maxGroundGap=round(max(distance,default=0),4))
        results.append(record)
        print(record['name'],record['probes'],len(hits),len(gaps),ascii(hits[0] if hits else gaps[0] if gaps else ''))
    report={'radius':radius,'paths':results}
    path.with_name('clearance.json').write_text(json.dumps(report,indent=1),encoding='utf8')
    return report


if __name__=='__main__':
    inspect(Path(sys.argv[1]),float(sys.argv[2]) if len(sys.argv)>2 else .233)
