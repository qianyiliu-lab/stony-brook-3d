"""Procedural high-density local walk and lawn map for the Cycles hero camera."""
from base import paths
from PIL import Image,ImageDraw
import numpy as np
import pathlib
path=pathlib.Path(__file__).resolve().parent/'blender_proofs'
path.mkdir(exist_ok=True)
N=4096
def uv(x,z):return (round((x+132)*8),round((z+242)*8))
canvas=Image.new('RGB',(N,N),'#869549')
d=ImageDraw.Draw(canvas)
ways=[]
for i,p,t in paths():
    uvp=[uv(*q) for q in p]
    if max(q[0] for q in uvp)<0 or min(q[0] for q in uvp)>N or max(q[1] for q in uvp)<0 or min(q[1] for q in uvp)>N:continue
    ways.append((uvp,t))
    if len(p)<4 or p[0]!=p[-1]:continue
    if t.get('natural')=='wood' or t.get('landuse')=='forest':d.polygon(uvp,'#52663d')
    if t.get('amenity')=='parking':d.polygon(uvp,'#737470',outline='#ccbeb1',width=4)
    if t.get('natural')=='water':d.polygon(uvp,'#457678')
d.polygon([uv(*q)for q in [(-134,-37),(170,-15),(223,-62),(285,-21),(247,52),(165,83),(-130,41)]],'#c29c84')
roads=[]
for p,t in ways:
    if len(p)>3 and p[0]==p[-1]:
        if t.get('landuse')=='grass' or t.get('leisure')=='garden':d.polygon(p,'#89954b' if t.get('leisure')!='garden' else '#637d40',outline='#aeb174',width=1)
        if t.get('highway') and t.get('area')=='yes':d.polygon(p,'#c8b49c')
    h=t.get('highway')
    if not h or t.get('area')=='yes' or t.get('tunnel')=='yes':continue
    walk=h in ['path','footway','cycleway','steps','pedestrian']
    w=2.6 if walk else 6.4 if h=='service' else 9.5 if h in ['trunk','primary','tertiary'] else 7.8
    if t.get('service')=='parking_aisle':w=5
    if t.get('footway')=='sidewalk':w=1.7
    try:w=max(1,min(float(t['width']),20))
    except (ValueError,KeyError):pass
    roads.append((int(w*8),walk,p,t))
for iswalk in (False,True):
    for w,walk,p,t in roads:
        if iswalk==walk:d.line(p,'#966f56' if walk else '#d5c5aa',w+3,joint='curve')
    for w,walk,p,t in roads:
        if iswalk==walk:d.line(p,('#cda58e' if t.get('surface') in ('paving_stones','brick') else '#d4c6b1') if walk else '#636465',w,joint='curve')
img=np.array(canvas,dtype='float32')
from relief.grounds_cover import staller
staller(img)
rng=np.random.default_rng(62)
for cells,sd in [(61,.038),(317,.035),(1240,.031),(4096,.028)]:
    noise=Image.fromarray(rng.normal(1,sd,(cells,cells)).astype('float32')).resize((N,N),Image.Resampling.BILINEAR)
    img*=np.asarray(noise)[:,:,None]
hires=Image.fromarray(np.clip(img,0,255).astype('uint8')).convert('RGBA')
u=np.clip(np.minimum(np.arange(N),N-np.arange(N))/450,0,1)
hires.putalpha(Image.fromarray((255*u[:,None]*u[None,:]).astype('uint8')))
hires.save(path/'walks.png',compress_level=1)
