"""Compare isolated Wang GLB roof heights to single-return 2024 samples.
 
python spire/deckfit.py baseline candidate
Each GLB must come from spire/audit.cjs --glb. The original building frame and
survey datum remain fixed. A geometric fit check, not independent validation.
"""
from survey import CACHE,returns
import json,struct,sys
import numpy as np
from numba import njit

def triangles(path,outer_only=False):
    with path.open('rb') as f:
        assert f.read(4)==b'glTF'
        f.seek(12)
        n,typ=struct.unpack('<II',f.read(8))
        obj=json.loads(f.read(n))
        m,typ=struct.unpack('<II',f.read(8))
        data=f.read(m)
    def attr(k):
        desc=obj['accessors'][k]
        view=obj['bufferViews'][desc['bufferView']]
        dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[desc['componentType']]
        width={'SCALAR':1,'VEC3':3}[desc['type']]
        size=np.dtype(dtype).itemsize
        return np.ndarray((desc['count'],width),dtype,data,
                    view.get('byteOffset',0)+desc.get('byteOffset',0),
                    strides=(view.get('byteStride',size*width),size))
    def visit(i,parent,external=False):
        node=obj['nodes'][i]
        external=external or 'outer envelope' in node.get('name','')
        if 'Wang Center' in node.get('name','') and 'architec' in node['name']:
            m=np.eye(4)
        elif 'matrix' in node:
            m=parent@np.asarray(node['matrix']).reshape(4,4).T
        else:
            m=np.eye(4)
            if 'rotation' in node:
                from scipy.spatial.transform import Rotation
                m[:3,:3]=Rotation.from_quat(node['rotation']).as_matrix()
            m[:3,:3]*=np.array(node.get('scale',[1,1,1]))
            m[:3,3]=node.get('translation',[0,0,0])
            m=parent@m
        for kid in node.get('children',[]):
            yield from visit(kid,m,external)
        if 'mesh' in node and (not outer_only or external):
            for part in obj['meshes'][node['mesh']]['primitives']:
                assert part.get('mode',4)==4
                p=attr(part['attributes']['POSITION'])
                p=(p@m[:3,:3].T+m[:3,3]).astype('f')
                f=attr(part['indices']).ravel() if 'indices' in part else np.arange(len(p))
                yield p[f].reshape(-1,3,3)
    chunks=[]
    for i in obj['scenes'][obj.get('scene',0)]['nodes']:
        chunks.extend(visit(i,np.eye(4)))
    a=np.concatenate(chunks)
    assert a[:,:,0].min()< -64 and a[:,:,0].max()>64, 'Expected local frame'
    return a

@njit(cache=False)
def top(x,z,tris,min_height=-4.65):
    out=np.full(x.shape,-99.0)
    for tri in tris:
        x0,y0,z0=tri[0]
        x1,y1,z1=tri[1]
        x2,y2,z2=tri[2]
        if max(y0,y1,y2)<min_height:
            continue
        a,c=x1-x0,z1-z0
        b,d=x2-x0,z2-z0
        det=a*d-b*c
        if abs(det)<1e-9:
            continue
        i=np.searchsorted(x,min(x0,x1,x2))
        end=np.searchsorted(x,max(x0,x1,x2),side='right')
        for k in range(i,end):
            dx,dz=x[k]-x0,z[k]-z0
            p=(dx*d-dz*b)/det
            if p<0.0 or p>1.0:
                continue
            q=(dz*a-dx*c)/det
            if q<0.0 or p+q>1.0:
                continue
            out[k]=max(out[k],y0+(y1-y0)*p+(y2-y0)*q)
    return out

# Interior portions of broad surfaces only. The points exclude the tower,
# pines, paths and gardens, the lantern void, and the main public skylights.
# The adjacent changing-height bands are checked separately.
zones={
  'east flat':[ (28.8,41.3,-23.4,5.4),(17.2,27.2,-6.8,5.4)],
  'lecture':['r',(33.5,7.8,13.7),(34.,47.5,8.45,22.8),(18.9,29.2,7.55,19.6)],
  'east low':[(43.5,57.0,-34.3,-3.7),(50.1,57.0,-38.2,-34.3)],
  'east tower':[(29.0,41.1,-33.8,-25.5)],
  'east hall':[(16.7,26.3,-25.5,-11.9)],
  'west mechanical':[(-56.2,-47.2,-28.7,-11.9)],
  'north west':[(-45.3,-41.3,-38.3,-11.3),(-41.3,-34.8,-38.8,-24.2)],
  'west spine':[(-67.2,-58.8,-9.2,11.0)],
  'west gates':[(-66.4,-57.9,23.3,28.6),(-56.4,-46.3,21.4,25.3)],
  'south terrace':[(-37.6,-20.2,10.9,19.34)],
  'central plateau':[(-14.5,-6.2,-8.9,8.9),(6.2,14.5,-8.9,8.9)]
}

def report(tags):
    x,z,h,c,_,count=returns()
    loc=np.argsort(x)
    x,z,h,c,count=(arr[loc] for arr in [x,z,h,c,count])
    valid=(c==1)&(count==1)&(h>-4.61)&(h<9.9)
    masks={}
    for name,spec in zones.items():
        sel=np.zeros(x.shape,bool)
        for k,rect in enumerate(spec):
            if spec[0]=='r' and k<2: continue
            a,b,d,e=rect
            clip=(x>a)&(x<b)&(z>d)&(z<e)
            if spec[0]=='r' and k==2:
                u,v,r=spec[1]
                clip&=(x-u)**2+(z-v)**2<r*r
            sel|=clip
        masks[name]=sel&valid
    masks['overall']=np.logical_or.reduce(list(masks.values()))
    info={}
    metrics=[]
    for tag in tags:
        tri=triangles(CACHE/(tag+'.glb'))
        deck=top(x,z,tri)
        stats={}
        for k,mask in masks.items():
            fit=mask&(deck>-80)
            delta=deck[fit]-h[fit]
            err=np.abs(delta)
            stats[k]={
              'samples':int(mask.sum()),'hit':int(fit.sum()),'median_abs':round(float(np.median(err)),3),
              'mae':round(float(err.mean()),3),'p90':round(float(np.percentile(err,90)),3),
              'bias':round(float(delta.mean()),3),'frac_25cm':round(float(np.sum(err<=.25)/mask.sum()),3)}
        info[tag]=stats
        metrics.append([tag,' '.join(f'{k}={v["mae"]}' for k,v in stats.items())])
    print('Absolute height error in metres on single returns. In-sample.')
    for row in metrics:print(*row)
    f=CACHE/(tags[-1]+'-fit.json')
    f.write_text(json.dumps(info,indent=2),encoding='utf-8')

if __name__=='__main__':
    report(sys.argv[1:] or ['baseline'])
