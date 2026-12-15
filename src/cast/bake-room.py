"""Trace short-range ambient occlusion for one public interior.

Run from the campus root using python cast/bake-room.py ROOM where ROOM is a room.id.
Supply --height one or more times to choose floor elevations manually. The normal
workflow intersects level mesh faces with the walkable-floor query. Bake outputs
are sidecars matched to a geometry fingerprint. No photos or dependencies are
needed in the published scene. See cast/INDOOR.md for production notes.
"""
from pathlib import Path
import argparse
import base64
import json
import math
import re
import subprocess
import sys
import time

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

def decode(text,dtype):
    return np.frombuffer(base64.b64decode(text),dtype=dtype).reshape(-1,3)

def encode(values):
    """Encode flat indices in 0..127. Short changing runs are stored verbatim."""
    s=np.ascontiguousarray(values,dtype='u1').ravel()
    assert s.max()<128
    runs=np.flatnonzero(np.r_[True,s[1:]!=s[:-1],True])
    groups=np.flatnonzero(np.diff(runs)>=3)
    b=bytearray();last=0
    for k in groups:
        start,end=runs[k:k+2]
        b.extend(s[last:start].tobytes())
        value=int(s[start])
        while end-start>129:
            b.extend((255,value));start+=129
        if end-start>=2:b.extend((int(end-start)+126,value))
        elif end-start:b.append(value)
        last=end
    b.extend(s[last:].tobytes())
    return base64.b64encode(b).decode('ascii')

class StaticScene:
    def __init__(self,scene):
        self.mats=[]
        points=[]
        normals=[]
        triangles=[]
        occluders=[]
        self.support=[]
        start=0
        for row in scene['records']:
            p=decode(row['points'],'<f4')
            n=decode(row['normals'],'<f4')
            tri=decode(row['triangles'],'<i4')
            assert np.isfinite(p).all() and tri.max()<len(p) and len(n)==len(p)
            if row.get('instances'):
                raw=base64.b64decode(row['instances'])
                matrices=np.frombuffer(raw,dtype='<f4').reshape(-1,4,4).transpose(0,2,1)
                # All chairs scatter light. The colour tint itself is shared via instancing,
                # so shade one typical chair and retain all other copies as occluders.
                representative=len(matrices)//2
                copies=np.delete(matrices,representative,axis=0)
                for k in range(0,len(copies),512):
                    mat=copies[k:k+512]
                    xyz=np.einsum('nij,vj->nvi',mat[:,:3,:3],p)+mat[:,None,:3,3]
                    indices=tri[None,:,:]+np.arange(len(mat),dtype='i4')[:,None,None]*len(p)
                    occluders.append((xyz.reshape(-1,3),indices.reshape(-1,3)))
                basis=matrices[representative]
                p=p@basis[:3,:3].T+basis[:3,3]
                n=n@np.linalg.inv(basis[:3,:3])
                n/=np.linalg.norm(n,axis=1,keepdims=True).clip(.0001)
            self.mats.append((row,start,start+len(p)))
            if row['floor']:
                self.support.extend((h,tri[i]+start) for i,h in row['floor'])
            points.append(p);normals.append(n);triangles.append(tri+start);start+=len(p)
        self.p=np.concatenate(points).astype('f4',copy=False)
        self.n=np.concatenate(normals).astype('f4',copy=False)
        self.tri=np.concatenate(triangles).astype('i4',copy=False)
        self.scene=EmbreeScene()
        self.geom=TriangleMesh(self.scene,self.p,self.tri)
        self.instances=[]
        for vs,fs in occluders:
            self.instances.append(TriangleMesh(self.scene,np.ascontiguousarray(vs),np.ascontiguousarray(fs)))
        if occluders:
            print(f'Instance occluders {sum(len(f) for v,f in occluders):,} triangles',flush=True)
        print(f'Geometry {len(self.p):,} vertices and {len(self.tri):,} triangles',flush=True)

    def rays(self,p,n,rays,floor=False):
        """Stratified cosine hemisphere. Exponential falloff keeps remote ceilings bright."""
        origin=np.ascontiguousarray(p+n*(.004 if floor else .00181),dtype='f4')
        if floor:
            dx,dy=np.array([[1,0,0],[0,0,1]],dtype='f4')
        else:
            axis=np.zeros_like(n);axis[:,1]=1
            axis[np.abs(n[:,1])>.93]=[1,0,0]
            dx=np.cross(axis,n);dx/=np.linalg.norm(dx,axis=1,keepdims=True).clip(.0001)
            dy=np.cross(n,dx)
        phi=np.random.default_rng(928).uniform(0,math.tau,(len(p),1)).astype('f4')
        vis=np.zeros(len(p),dtype='f4')
        for i in range(rays):
            a=phi+i*2.39996323
            s=(i+.5)/rays
            dirs=(dx*np.cos(a)+dy*np.sin(a))*math.sqrt(s)+n*math.sqrt(1-s)
            dist=self.scene.run(origin,np.ascontiguousarray(dirs,dtype='f4'),query='DISTANCE')
            dist[dist<.00008]=100
            if floor:
                vis+=np.exp(-dist*3.64)*.73+np.exp(-dist*.985)*.62
            else:
                vis+=np.exp(-dist*10.7)*.61+np.exp(-dist*1.627)*.51
        return vis/rays

    def tint(self,opts):
        # Wide architectural panels have sparse corners. Suppress the false broad
        # dimming that would result from interpolating only their corner contacts.
        a=np.zeros(len(self.p),dtype='f4')
        v=self.p[self.tri]
        span=np.max(np.ptp(v,axis=1),axis=1)
        for col in self.tri.T:np.maximum.at(a,col,span)
        weight=.192+.817*np.exp(-a*.857)
        vis=self.rays(self.p,self.n,opts.vertex_rays)
        shade=(weight*vis*.803).clip(0,.73)
        out={}
        for row,start,end in self.mats:
            tint=np.rint(shade[start:end]*100)
            out[row['id']]=encode(tint) if row['vertexTint'] and max(tint)>1 else ''
        print(f'Vertex contact {opts.vertex_rays} rays, mean {shade.mean():.3f}',flush=True)
        return out

    def levels(self,opts):
        if opts.height:
            v=self.p[self.tri]
            normal=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
            for h in opts.height:
                mask=(np.ptp(v[:,:,1],axis=1)<.001)&(np.abs(v[:,:,1].mean(1)-h)<.012)&(normal[:,1]>.009)
                if not mask.any():raise ValueError(f'No upward faces at {h} m')
                yield h,v[mask]
        elif self.support:
            h=np.array([round(y,3) for y,_ in self.support])
            v=self.p[np.array([t for _,t in self.support])]
            area=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])[:,1]*.5
            taken=np.zeros(len(h),dtype=bool)
            for y in sorted(np.unique(h),key=lambda y:-area[h==y].sum()):
                mask=(np.abs(h-y)<.026)&~taken
                if not mask.any():continue
                taken|=mask
                if area[mask].sum()>opts.min_area:yield float(y),v[mask]

    def plane(self,h,t,opts):
        """Trace only pixels covered by level support faces, preserving atrium voids."""
        x0,_,z0=t.min(axis=(0,1))
        x1,_,z1=t.max(axis=(0,1))
        if min(x1-x0,z1-z0)<.04:return
        res=min(opts.density,4082/max(x1-x0,z1-z0))
        x0=math.floor(x0*res-3)/res;z0=math.floor(z0*res-3)/res
        w,hgt=math.ceil((x1-x0)*res+3),math.ceil((z1-z0)*res+3)
        x1=x0+w/res;z1=z0+hgt/res
        mask=Image.new('L',(w,hgt))
        draw=ImageDraw.Draw(mask)
        pixels=np.rint((t[:,:,[0,2]]-[x0,z0])*res-.5).astype('i4')
        for poly in pixels:draw.polygon([tuple(p) for p in poly],fill=1)
        mask=np.asarray(mask,dtype=bool)
        rows,cols=np.where(mask)
        y=max(h+.0109,min(h+.018,float(np.max(t[:,:,1]))+.0021))
        n=np.array([[0,1,0]],dtype='f4')
        values=np.zeros(mask.shape,dtype='f4')
        for k in range(0,len(rows),110000):
            r=rows[k:k+110000];c=cols[k:k+110000]
            p=np.stack([x0+(c+.5)/res,np.full(len(c),y+.002),z0+(r+.5)/res],axis=1).astype('f4')
            contact=self.rays(p,n,opts.floor_rays,True)
            values[r,c]=contact
        # Combine a narrow edge profile and a smoother outer shadow to avoid dither bands.
        outer=gaussian_filter(values,1.63,mode='constant')
        inner=gaussian_filter(values,.5,mode='constant')
        alpha=np.clip((inner*.595+outer*.405-.018)*.935,0,.871)*mask
        levels=np.rint(alpha*42.5).astype('u1')
        raster=encode(levels)
        print(f'Floor {h:8.3f}m {w:4} x {hgt:4}, {len(rows)/res**2:6.1f} m2, mean {alpha[mask].mean():.3f}, {len(raster)/1024:.1f} KiB',flush=True)
        return dict(box=[round(float(x),5) for x in (x0,z0,x1,z1,y)],w=w,h=hgt,raster=raster)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('id',help='id used by D.rooms.add')
    ap.add_argument('--dev',action='store_true',help='stage SAC changes before integration')
    ap.add_argument('--site',action='store_true',help='read exact current site instead of the isolated SAC stage')
    ap.add_argument('--reuse',action='store_true',help='read last geometry snapshot')
    ap.add_argument('--height',type=float,action='append',help='ground level in room coordinates, repeatable')
    ap.add_argument('--min-area',type=float,default=7,help='automatic projection threshold in square metres')
    ap.add_argument('--density',type=float,default=20,help='projection pixels per metre')
    ap.add_argument('--floor-rays',type=int,default=28)
    ap.add_argument('--vertex-rays',type=int,default=28)
    ap.add_argument('--suffix',default='',help='output name suffix for test builds')
    o=ap.parse_args()
    if not re.fullmatch(r'[\w-]+',o.id) or not re.fullmatch(r'[\w-]*',o.suffix):ap.error('bad room ID or suffix')
    t=time.perf_counter()
    if not o.reuse:
        cmd=['node',str(HERE/'room-snapshot.cjs'),o.id]
        if o.dev:cmd.append('--dev')
        if o.site:cmd.append('--site')
        subprocess.run(cmd,check=True,cwd=HERE.parent)
    raw=json.loads((HERE/'cache'/(o.id+'.json')).read_text(encoding='utf8'))
    scene=StaticScene(raw)
    data={'version':1,'n':len(scene.mats),'mesh':scene.tint(o),'floors':[]}
    for y,tri in scene.levels(o):
        result=scene.plane(y,tri,o)
        if result:data['floors'].append(result)
    src='/* Generated by cast/bake-room.py. Regenerate after editing static geometry. */\n'
    src+='window.SBU_ROOM_AO=window.SBU_ROOM_AO||{};\n'
    src+='window.SBU_ROOM_AO['+json.dumps(o.id)+']='+json.dumps(data,separators=(',',':'))+';\n'
    out=HERE/'cache'/(o.id+'-ambient'+o.suffix+'.js')
    out.write_text(src,encoding='utf8')
    print(f'{out.name} {len(src):,} bytes in {time.perf_counter()-t:.1f}s')
    if not o.suffix:
        dst=HERE/'sac-ambient.js'
        # Rebuild just one room safely after checking out the published sidecar
        # without any of the bulky authoring caches. Read generated data only.
        head=src[:src.index('window.SBU_ROOM_AO[')]
        sections={}
        def import_generated(path):
            for line in path.read_text(encoding='utf8').splitlines():
                if not line.startswith('window.SBU_ROOM_AO['):continue
                key,val=line[len('window.SBU_ROOM_AO['):].split(']=',1)
                room=json.loads(key)
                if not re.fullmatch(r'[\w-]+',room):raise ValueError('Malformed ambient id')
                if not val.endswith(';') or json.loads(val[:-1])['version']!=1:
                    raise ValueError('Missing or unsupported room data in '+str(path))
                sections[room]=head+line+'\n'
        if dst.is_file():import_generated(dst)
        else:
            for path in (HERE/'cache').glob('*-ambient.js'):import_generated(path)
        sections[o.id]=src
        bundle='\n'.join(sections[k] for k in sorted(sections))
        staging=dst.with_suffix('.building')
        staging.write_text(bundle,encoding='utf8')
        staging.replace(dst)
        print(f'Merged {dst.name} {len(bundle):,} bytes')

if __name__=='__main__':main()
