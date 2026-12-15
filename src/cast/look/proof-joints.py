"""Report opposite leg intersections from a headless articulated lawn dump."""
import sys,json,base64
import numpy as np
from pathlib import Path
CACHE=Path(__file__).resolve().parent/'cache'
sys.path.insert(0,str(CACHE.parents[1]/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

def body(index):
    row=json.loads((CACHE/('body-%02d.json'%index)).read_text())
    n=row['nv'];m=row['nt'];raw=base64.b64decode(row['data'])
    rest=np.frombuffer(raw,dtype='<i2',count=n*3).reshape(n,3)/14000.
    norm=np.frombuffer(raw,dtype='i1',count=n*3,offset=10*n+6*m).reshape(n,3)/127.
    tri=np.frombuffer(raw,dtype='<u2',count=m*3,offset=10*n).astype('i4').reshape(m,3)
    ids,weights=np.frombuffer(raw,dtype='u1',count=n*8,offset=13*n+6*m).reshape(2,n,4)
    tint=np.frombuffer(raw,dtype='u1',count=n,offset=22*n+6*m)
    return rest,norm,tri,ids,weights,tint,np.asarray(row['joints'])

def edges(poly):
    return np.unique(np.sort(np.stack((poly.ravel(),np.roll(poly,1,axis=1).ravel()),axis=1),axis=1),axis=0)

def intersections(vertices,lines,triangles):
    scene=EmbreeScene()
    p=np.ascontiguousarray(vertices,dtype='f4')
    geom=TriangleMesh(scene,p,np.ascontiguousarray(triangles,'i4'))
    start=p[lines[:,0]];delta=p[lines[:,1]]-start
    length=np.linalg.norm(delta,axis=1).clip(.000001)
    ray=delta/length[:,None]
    d=scene.run(start,ray,query='DISTANCE')
    sel=(d>.00001)&(d<length-.00001)
    return (start+ray*d[:,None])[sel]

def check(index,p,n=None,verbose=True):
    rest,norm,f,ids,weights,tint,j=body(index)
    tri=f
    tx=rest[f,0].mean(1);lower=(tint[f[:,0]]==2)
    outer=rest[f,1].mean(1)<j[0,1]-.128
    legA=tri[lower&outer&(tx<0)]
    legB=tri[lower&outer&(tx>0)]
    bootA=tri[(tint[f[:,0]]==4)&(tx<0)]
    bootB=tri[(tint[f[:,0]]==4)&(tx>0)]
    shirt=tri[tint[f[:,0]]==1]
    sleeves=tri[(tint[f[:,0]]==1)&(np.abs(tx)>.217)]
    pants=tri[lower]
    legs=[];pairs=[('R shoe-L shoe',bootA,bootB),('L calf-R calf',legB,legA),('L calf-R shoe',legB,bootA),('R calf-L shoe',legA,bootB),('sleeves-legs',sleeves,pants),('shirt-pants',shirt,pants)]
    for label,a,b in pairs:
        points=np.vstack((intersections(p,edges(a),b),intersections(p,edges(b),a)))
        if verbose:print(index,label,len(points),np.round(np.mean(points,axis=0)*1000) if len(points) else '-')
        legs.append(len(points))
    if n is not None:
        normal=n[pants].mean(1)
        positions=p[pants]
        signed=np.sum(np.cross(positions[:,1]-positions[:,0],positions[:,2]-positions[:,0])*normal,axis=1)
        area=np.sum(np.maximum(-signed,0.))*.5
        if verbose:print('Inverted cloth',np.count_nonzero(signed<0),'area',round(area*1e4),'cm2')
    return legs

if __name__=='__main__':
    a=json.loads((CACHE/'blanket.json').read_text())
    for index,slot in [(9,0),(2,10)]:
        p=np.array(a['geometries'][slot]['p']).reshape(-1,3)
        check(index,p)
