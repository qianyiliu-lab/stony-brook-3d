"""Compute sky visibility for the East Campus exterior, in physical metres.
Welds are not assumed and diffuse light can reach the surfaces under the bridges.
The numerical visibility field is packed as a 7-bit scalar per texel or vertex.
"""
from profile import here,np,json,cs,sn,coord,uv
from scipy.ndimage import gaussian_filter
import struct,sys,base64,math,time,os,subprocess
sys.path.insert(0,str(here.parent/'cast'/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
home=here/'check'
subprocess.run(['node',str(here/'witness.cjs')],check=True)
scene=EmbreeScene()
p=np.fromfile(home/'high.bin','<f4').reshape(-1,3)
obj=TriangleMesh(scene,p,np.arange(len(p),dtype='i4').reshape(-1,3))
meta=json.loads((home/'skin.json').read_text(encoding='utf8'))
v,n=np.fromfile(home/'vertices.bin','<f4').reshape(2,-1,3)
def trace(xyz,norm=None,N=56):
    roof=norm is None
    if roof:
        norm=np.array([0,1,0],dtype='f4')
        tang=np.array([1,0,0],dtype='f4')
        bit=np.array([0,0,-1],dtype='f4')
    else:
        basis=np.zeros_like(norm);basis[:,1]=1.;basis[abs(norm[:,1])>.85]=[1,0,0]
        tang=np.cross(norm,basis)
        tang/=np.linalg.norm(tang,axis=1,keepdims=True).clip(1e-5)
        bit=np.cross(norm,tang)
    origin=np.ascontiguousarray(xyz+(.079 if roof else .058)*norm,'f4')
    vis=np.zeros(len(origin),dtype='f4')
    phi=np.random.default_rng(82024176).uniform(0,math.tau,(len(vis),1)).astype('f4')
    for j in range(N):
        y=(.5+j)/N
        a=phi+2.39996323*j
        dirs=norm*math.sqrt(1-y)+(tang*np.cos(a)+bit*np.sin(a))*math.sqrt(y)
        d=scene.run(origin,np.ascontiguousarray(dirs,'f4'),query='DISTANCE')
        d[d<1e-5]=1.e4
        vis+=.436*np.exp(-d*.673)+.357*np.exp(-d*.074)+.207*np.exp(-d*.022)
    return np.clip(vis/N,0,1)
def rle(d):
    a=np.ascontiguousarray(np.rint(np.clip(d,0,1)*127),'u1').ravel()
    ids=np.flatnonzero(np.r_[True,a[1:]!=a[:-1],True])
    data=bytearray()
    k=0
    for j in np.flatnonzero(np.diff(ids)>=3):
        i,t=map(int,ids[j:j+2])
        data.extend(a[k:i].tobytes())
        value=int(a[i])
        while t-i>129:
            data.extend((255,value));i+=129
        if t-i>=2:data.extend((126+t-i,value))
        elif t>i:data.append(value)
        k=t
    data.extend(a[k:].tobytes())
    return base64.b64encode(data).decode('ascii')
# Pack one chart per horizontal surface, with a border for trilinear filtering.
S=2.95;W=1536;edge=4
rects=[None]*len(meta['islands'])
order=[]
for j,(_,_,y,poly) in enumerate(meta['islands']):
    off=np.min(poly,axis=0)-edge/S
    w,h=np.ceil(np.ptp(poly,axis=0)*S+edge*2).astype(int)
    order.append((j,float(y),off,int(w),int(h)))
skyline=np.zeros(W,dtype='i4')
for j,y,off,w,h in sorted(order,key=lambda it:-it[-1]):
    levels=np.lib.stride_tricks.sliding_window_view(skyline,w).max(axis=1)
    x=int(np.argmin(levels));z=int(levels[x])
    skyline[x:x+w]=z+h
    rects[j]=[x,z,*off]
H=math.ceil(max(skyline)/32)*32
print('chart',W,H,'vertices',len(v),flush=True)
atlas=np.zeros((H,W),'f4')
info=[]
for j,y,off,w,h in order:
    x,z,a,b=rects[j]
    zz,xx=np.mgrid[:h,:w];xx,zz=coord(a+(xx.ravel()+.5)/S,b+(zz.ravel()+.5)/S)
    info.append(np.column_stack([xx,np.full_like(xx,y),zz]).astype('f4'))
t=time.time()
arrays=np.concatenate(info)
a=np.concatenate([trace(x,N=72) for x in np.array_split(arrays,math.ceil(len(arrays)/150000))])
k=0
for j,y,off,w,h in order:
    x,z,a0,b0=rects[j]
    shade=a[k:k+w*h].reshape(h,w)
    rt=gaussian_filter(shade,.854)
    atlas[z:z+h,x:x+w]=np.minimum(.881,.711*rt+.182*gaussian_filter(shade,2.315))
    k+=w*h
print('upper',len(a),'rays',len(a)*72,round(time.time()-t,3),flush=True)
# The profile of a large wall should not inherit an entire corner's occlusion.
# Use a lower gain on long faces and on recesses already shaded by their finish.
vis=trace(v,n,N=64)
assert len(v)==sum(x[1] for x in meta['layout'])
k=0
for j,(name,length)in enumerate(meta['layout']):
    f=(.389,.51,0.,.418,.286,.196,.426,.474,0.,0.,0.)[j]
    vis[k:k+length]*=f
    k+=length
print('mesh',len(vis),'rays',len(vis)*64,round(time.time()-t,3),flush=True)
L=dict(w=W,h=H,scale=S,rects=np.round(rects,6).tolist(),lengths=[k for _,k in meta['layout']],ao=rle(atlas),verts=rle(vis))
js='const EastExposure='+json.dumps(L,separators=(',',':'))+';\n'
(here/'ambient.js').write_text(js,encoding='ascii')
print('bytes',len(js))
