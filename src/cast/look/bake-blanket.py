"""Bake vertex ambient occlusion from the clothed lawn readers and their belongings."""
from pathlib import Path
import base64,json,math,re,subprocess,sys
from scipy.ndimage import gaussian_filter
import numpy as np
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
subprocess.run(['node',str(HERE/'lawn-check.cjs'),'dump'],cwd=HERE.parent.parent,check=True)
raw=json.loads((HERE/'cache'/'blanket.json').read_text())
scene=EmbreeScene()
geometry=[]
for ob in raw['geometries']:
    p=np.asarray(ob['p'],dtype=np.float32).reshape(-1,3)
    f=np.asarray(ob['i'],dtype=np.int32).reshape(-1,3)
    geometry.append(TriangleMesh(scene,p,f))
p=np.asarray(raw['p'],dtype=np.float32).reshape(-1,3)
n=np.asarray(raw['n'],dtype=np.float32).reshape(-1,3)
assert len(p)==161*117
a=np.arange(161*117).reshape(117,161)[:-1,:-1].ravel()
cloth=np.vstack((np.stack((a,a+161,a+1),axis=1),np.stack((a+1,a+161,a+162),axis=1)))
geometry.append(TriangleMesh(scene,p,np.ascontiguousarray(cloth,'i4')))
origin=np.ascontiguousarray(p+n*.0013,'f4')
dx=np.cross(n,[0,0,1])
dx/=np.linalg.norm(dx,axis=1,keepdims=True).clip(.00001)
dz=np.cross(dx,n)
rng=np.random.default_rng(4503)
phi=rng.uniform(0,math.tau,(len(p),1))
rays=192
values=np.zeros(len(p))
for i in range(rays):
    t=(i+.5)/rays;a=phi+i*2.39996323
    d=(dx*np.cos(a)+dz*np.sin(a))*math.sqrt(t)+n*math.sqrt(1.-t)
    dist=scene.run(origin,np.ascontiguousarray(d,'f4'),query='DISTANCE')
    dist[dist<.00001]=100.
    values+=np.exp(-dist*7.18)*.583+np.exp(-dist*1.268)*.541
values=values.reshape(117,161)/rays
shadow=(.688*gaussian_filter(values,.536)+.344*gaussian_filter(values,1.67)).clip(0,.902)
encoded=base64.b64encode(np.rint(shadow*255).astype('u1').tobytes()).decode('ascii')
src=HERE/'people.js'
text=src.read_text(encoding='utf8')
text,changed=re.subn('const bakedBlanket="[^"]*";','const bakedBlanket="'+encoded+'";',text)
assert changed==1
src.write_text(text,encoding='utf8')
print('Rays',len(p)*rays,'mean',shadow.mean().round(3),'peak',shadow.max().round(3))
