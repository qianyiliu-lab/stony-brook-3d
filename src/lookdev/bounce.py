"""Bake hemisphere visibility and single-bounce colour from a metric surface-height grid.
Coordinates and orientation are identical to world.js. Greenery is a porous occluder.
Opaque envelopes and self-lit surfaces are held separate from path lighting.
"""
import numpy as np,json,math
from pathlib import Path
from PIL import Image,ImageDraw
import numba as nb
from scipy.ndimage import map_coordinates,gaussian_filter
root=Path(__file__).resolve().parent
D=json.loads((root.parent/'campus.json').read_text(encoding='utf8'))
n=1536;dx=.625
x0=-460;z0=-535
def uv(x,z):return ((x-x0)/dx,(z-z0)/dx)
z,x=np.mgrid[:n,:n].astype('f')
terrain=map_coordinates(np.array(D['ground'],'f').reshape(481,481),[(z*dx+z0+1440)/6,(x*dx+x0+1440)/6],order=1)
def dim(poly):return [uv(x,z)for x,z in poly]
layer=Image.new('F',(n,n),-100);paint=ImageDraw.Draw(layer)
reflectance=Image.new('RGB',(n,n),(87,92,63));ink=ImageDraw.Draw(reflectance)
for b in D['b']:
 col=(183,165,141) if b['id']in(54723529,60912000,60911995,60912002,54722289,60912003) else (155,93,65)
 paint.polygon(dim(b['p']),b['y']+b['h']);ink.polygon(dim(b['p']),col)
 for p in b['holes']:paint.polygon(dim(p),-100)
 for p,h in b['extra']:paint.polygon(dim(p),b['y']+h)
roof=np.maximum(np.array(layer),terrain)
layer2=Image.new('F',(n,n));pen=ImageDraw.Draw(layer2)
for x,z,h,k in sorted(D['trees'],key=lambda t:t[2]):
 i,j=uv(x,z)
 if not 0<=i<n or not 0<=j<n or (x,z)in ((141,29),(156,20)):continue
 for q,w in [(.265,.68),(.204,.86),(.12,.969)]:
  r=h*q/dx;pen.ellipse((i-r,j-r,i+r,j+r),h*w)
forest=np.array(layer2)
@nb.njit(parallel=True,fastmath=True)
def trace(terrain,roof,forest,albedo,level,skips):
 h=terrain.shape[0]//skips
 field=np.empty((h,h,3),np.float32)
 for j in nb.prange(h):
  z=skips*j
  for i in range(h):
   x=skips*i
   base=terrain[z,x]+level
   k0=k1=k2=0.
   for a in range(32):
    angle=math.pi*2*(a+.36)/32
    sx=math.cos(angle);sz=math.sin(angle)
    u=1.3;occ=tre=0.;red=green=blue=0.
    for k in range(28):
     p=int(x+u*sx+.5);q=int(z+u*sz+.5)
     if p<0 or p>=n or q<0 or q>=n:break
     d=u*dx
     high=roof[q,p]-base
     if high>0:
      w=high*high/(d*d+high*high)
      if w>occ:
       # additional diffuse response as seen from nearby coloured walls
       incidence=max(.0,.77*sx-.61*sz)
       bright=(.23+.77*incidence)*.5/(1+d*.024)
       red+=(w-occ)*albedo[q,p,0]*bright;green+=(w-occ)*albedo[q,p,1]*bright;blue+=(w-occ)*albedo[q,p,2]*bright
       occ=w
     if forest[q,p]>0:
      up=forest[q,p]+terrain[q,p]-base
      if up>0:tre=max(tre,up*up/(d*d+up*up))
     if occ>.99:break
     u=u*1.126+1.37
    sky=(1-.886*occ)*(1-.61*tre)
    k0+=sky+red+.032*tre;k1+=sky+green+.046*tre;k2+=sky+blue+.017*tre
   field[j,i,0]=k0/32;field[j,i,1]=k1/32;field[j,i,2]=k2/32
 return field
alb=(np.asarray(reflectance).astype('f')/255)**1.68
for h,s in [(.32,1),(5.,2),(13.,2),(25.,2)]:
 buf=trace(terrain,roof,forest,alb,h,s)
 print(h,np.percentile(buf,[.1,25,50,99]),flush=True)
 buf=gaussian_filter(buf,(1.05,1.05,0));out=Image.fromarray((np.clip(buf,0,1)*255).astype('uint8'))
 if h==.32:out.save(root/'ambient.jpg',quality=94)
 else:out.save(root/('bounce%d.jpg'%h),quality=91)
