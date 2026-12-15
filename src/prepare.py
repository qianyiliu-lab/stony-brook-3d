"""Derive local-metre geometry, diffuse atlas and planting plan. Only public OSM tag subsets exported."""
from base import *
import shapely, random, math, json, base64, io,sys
from shapely.ops import linemerge
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter,map_coordinates,maximum_filter,distance_transform_edt
random.seed(318);rng=np.random.default_rng(19)
R=1440; P=2; N=2*R*P; dd=6
Image.MAX_IMAGE_PIXELS=None
def pt(x,z):return (round((x+R)*P),round((z+R)*P))
def xy(p):return [pt(*u) for u in p]
def pth(i):return [nodes[n]for n in ways[i][0]]
campus=Polygon(linemerge([LineString(pth(i))for r,i in rels[14321838][0]])).buffer(0)
area=box(-1290,-1280,1340,1340)
m=Image.new('RGB',(N,N),'#8b9954'); d=ImageDraw.Draw(m)
mask=Image.new('L',m.size);mm=ImageDraw.Draw(mask)
blue=Image.new('RGB',m.size,'#122738');bd=ImageDraw.Draw(blue)
for v in range(0,N,50*P):
 for pts in [[(v,0),(v,N)],[(0,v),(N,v)]]:bd.line(pts,'#193446',1)
ao=Image.new('L',m.size,255);ad=ImageDraw.Draw(ao)
bld=[];waters=[];roads=[];cars=[];lamps=[];trees=[];seen=set()
allpaths=list(paths())
for i,(parts,t) in rels.items():
 if not t.get('building'):continue
 for role,j in parts:
  if role=='outer' and j in ways:allpaths.append((j,pth(j),t));seen.add(j)
print('Paths',len(allpaths),flush=True)
for i,p,t in allpaths:
 if len(p)<4 or p[0]!=p[-1]:continue
 at=xy(p)
 if t.get('natural')=='wood' or t.get('landuse')=='forest':
  d.polygon(at,'#52663d');mm.polygon(at,2)
 if t.get('amenity')=='parking':
  d.polygon(at,'#737470',outline='#ccbeb1',width=3);mm.polygon(at,255);bd.polygon(at,'#1b3648',outline='#537584')
 if t.get('leisure') in ('pitch','track','stadium') and not t.get('building'):
  col={'tennis':'#538993','basketball':'#a97656','baseball':'#ad965e','beachvolleyball':'#cab897'}.get(t.get('sport'),'#70914c')
  d.polygon(at,col,outline='#dedace',width=2);mm.polygon(at,255);bd.polygon(at,'#244350',outline='#7db9bd')
  if t.get('sport') in ('basketball','tennis'):
   b=list(Polygon(p).minimum_rotated_rectangle.exterior.coords)
   if math.dist(b[0],b[1])>math.dist(b[1],b[2]):b=b[1:]+[b[1]]
   for f in [.15,.5,.85]:d.line(xy([(1-f)*np.array(b[j])+f*np.array(b[3-j]) for j in (0,1)]),'#ece3d1',1)
 if t.get('natural')=='water':
  d.polygon(at,'#457678');mm.polygon(at,255);bd.polygon(at,'#448696')
  if i not in [544676912,544681741,834066905,834168578] and area.contains(Polygon(p).centroid):waters.append(p)
# The predominantly paved central plaza has mapped lawn islands.
d.polygon(xy([(-134,-37),(170,-15),(223,-62),(285,-21),(247,52),(165,83),(-130,41)]),'#c29c84')
for i,p,t in allpaths:
 if len(p)<4 or p[0]!=p[-1]:continue
 if t.get('landuse')=='grass' or t.get('leisure')=='garden':
  d.polygon(xy(p),'#819547' if t.get('leisure')!='garden' else '#637d40',outline='#aeb174',width=1)
 if t.get('highway') and t.get('area')=='yes':
  d.polygon(xy(p),'#c8b49c');mm.polygon(xy(p),255)
for i,p,t in allpaths:
 h=t.get('highway')
 if not h or t.get('area')=='yes' or t.get('tunnel')=='yes':continue
 walk=h in ['path','footway','cycleway','steps','pedestrian']
 w=2.6 if walk else 6.4 if h=='service' else 9.5 if h in ['trunk','primary','tertiary'] else 7.8
 if t.get('service')=='parking_aisle':w=5
 if t.get('footway')=='sidewalk':w=1.7
 try:w=max(1,min(float(t['width']),20))
 except:pass
 roads.append([w,walk,p,t])
for w,walk,p,t in sorted(roads,key=lambda a:a[1]):
 at=xy(p); W=int(P*w)
 d.line(at,'#b19e88' if walk else '#c2b5a4',W+2,joint='curve')
 mm.line(at,255,W+4,joint='curve')
 bd.line(at,'#44687b' if walk else '#85afbd',max(1,W//2),joint='curve')
for w,walk,p,t in sorted(roads,key=lambda a:not a[1]):
 at=xy(p);W=int(P*w)
 d.line(at,('#cda58e' if t.get('surface') in ('paving_stones','brick') else '#d4c6b1') if walk else '#636465',W,joint='curve')
 l=LineString(p)
 if not area.intersects(l):continue
 if t.get('highway') in ['trunk','primary','tertiary','secondary']:
  d.line(at,'#e5c280',1,joint='curve')
 if t.get('service')=='parking_aisle':
  for side in [-1,1]:
   for u in np.arange(2.5,l.length-2,3.1):
    x,z=l.interpolate(u).coords[0];X,Z=l.interpolate(u+1).coords[0]
    a=math.atan2(Z-z,X-x)+side*math.pi/2
    def offset(m):return (x+m*math.cos(a),z+m*math.sin(a))
    if not (abs(x)<1200 and abs(z)<1270):continue
    if m.getpixel(pt(*offset(6))) !=(115,116,112):continue
    d.line(xy([offset(3),offset(8)]),'#cfcaba',1)
    if random.random()<.40:cars.append([*np.round(offset(5.6),1),round(a,3)])
 if l.length>24 and (not walk or abs(l.centroid.x)<430 and abs(l.centroid.y)<480) and t.get('service')!='parking_aisle':
  for u in np.arange(12,l.length-6,34 if walk else 48):
   x,z=l.interpolate(u).coords[0];X,Z=l.interpolate(u+1).coords[0]
   if abs(x)<1170 and abs(z)<1200 and not (0<x<260 and -100<z<83):lamps.append([round(x+(Z-z)*(w/2+.65),1),round(z-(X-x)*(w/2+.65),1)])
print('roads',len(roads),'cars',len(cars),flush=True)
have=os.path.exists('lidar/grid.npz')
if have:
 f=np.load('lidar/grid.npz')
 ground=f['ground'];dsm=f['dsm']
 def pix(x,z):return ((.018+z/111055)*3700/.033-.5,(.017+x/84230)*3200/.037-.5)
 def smp(a,x,z):return map_coordinates(a,pix(x,z),order=1,mode='nearest')
 def clean(a):
  bad=~np.isfinite(a)|(a<-15)|(a>200)
  if bad.any():a[bad]=a[tuple(distance_transform_edt(bad,return_distances=False,return_indices=True)[:,bad])]
 clean(ground); clean(dsm)
else:
 ground=dsm=np.zeros((1,1))
 def smp(a,x,z):return x*0
Z,X=np.mgrid[-R:R+1:dd,-R:R+1:dd]
offset=float(smp(ground,np.array([118]),np.array([40]))[0])
grid=gaussian_filter(smp(ground,X,Z).astype(float)-offset,1.2)
def level(sh,y,pad=16):
 global grid
 xmin,zmin,xmax,zmax=sh.bounds
 jj=(X>xmin-pad-10)&(X<xmax+pad+10)&(Z>zmin-pad-10)&(Z<zmax+pad+10)
 u=np.clip((shapely.distance(sh,shapely.points(X[jj],Z[jj]))-7)/pad,0,1)
 grid[jj]=y+(grid[jj]-y)*(u*u*(3-2*u))
st=Polygon(pth(544683486));plz=LineString([(118,40),(223,-36)]).buffer(21).union(st).union(box(66,-13,253,61))
level(plz,0,32)
level(box(256,-107,317,-53),-6.45,16)
for a in [Polygon(pth(54482683)),Polygon(pth(835693485))]:
 level(a,float(smp(ground,np.array([a.centroid.x]),np.array([a.centroid.y]))[0]-offset),12)
def g(x,z):return float(map_coordinates(grid,[[(z+R)/dd],[(x+R)/dd]],order=1,mode='nearest')[0])
def outline(a):return np.round(np.array(a.simplify(.3).exterior.coords)[:-1],2).tolist()
def elems(sh):
 if sh.geom_type=='Polygon':yield sh
 elif hasattr(sh,'geoms'):
  for q in sh.geoms:yield from elems(q)
defaults={54721788:15,54723529:23,60911998:11,60912002:39,60911995:28,60911996:13,60922552:65,55446707:12,60912000:15,54509111:12,60911990:28,289263333:22,60911991:25}
for i,p,t in allpaths:
 if not t.get('building') or len(p)<4 or p[0]!=p[-1]:continue
 a=Polygon(p).buffer(0)
 if a.is_empty or not area.contains(a.centroid) or a.area<42 or t.get('building') in ['house','shed','garage','bridge','roof']:continue
 if not campus.buffer(20).covers(a.centroid) and not(-1250<a.centroid.x<-795 and a.centroid.y>115) and not (440<a.centroid.x<1000 and 320<a.centroid.y<1000):continue
 for sh in elems(a):
  if sh.area<42:continue
  label=t.get('name','')
  if i==835693485:label='Kenneth P. LaValle Stadium'
  x,z=sh.centroid.coords[0];xm,zm,xM,zM=sh.bounds
  zz,xx=np.mgrid[zm:zM:1,xm:xM:1];inside=shapely.contains_xy(sh.buffer(-1.3),xx,zz)
  if inside.sum()<8:inside=shapely.contains_xy(sh,xx,zz)
  if inside.sum()<2:continue
  base=round(g(x,z),2)
  roof=smp(dsm,xx,zz);hg=roof-np.median(smp(ground,xx[inside],zz[inside]))
  q=np.percentile(hg[inside],[20,50,68,86,99]);h=q[2];source='DSM'
  levels=int(float(t.get('building:levels','0').split(';')[0] or '0'))
  if not 3.3<h<96 or t['building']=='construction':
   source='estimate';h=defaults.get(i,levels*3.65 if levels else 12.4 if sh.area>900 else 8 if sh.area>250 else 4)
  if i in [54721788,60911998,54723529,55446707,60922552] and source=='DSM':h=q[1]
  if i==835693485:h=8;source='custom'
  if i in [54721788,60912000,60911998,54723529] and abs(base)<4:base=0
  h=round(float(h),1)
  hi=[]
  if h>6 and sh.area>1200 and q[3]-h>3 and i!=835693485 and source=='DSM':
   # Isolate higher volumes with marching row runs in the lidar raster
   high=(hg>h+2.8)&inside
   xx0=xm;zz0=zm;rects=[]
   for n,row in enumerate(high):
    edges=np.flatnonzero(np.diff(np.r_[0,row.astype(int),0]))
    for j,k in edges.reshape(-1,2):
     if k-j>3:rects.append(box(xm+j,zm+n,xm+k,zm+n+1))
   for ext in elems(shapely.union_all(rects).buffer(-2).buffer(2,join_style=2).simplify(2)):
    if ext.area>75:
     h2=np.median(hg[shapely.contains_xy(ext,xx,zz)])
     if h2-h>2.5:hi.append([outline(ext),round(float(h2),1)])
  holes={55446707:[55446708],55675448:[635495320],835693485:[365689139]}.get(i,[])
  bld.append(dict(id=i,n=label,p=outline(sh),holes=[pth(k) for k in holes],x=round(x,1),z=round(z,1),y=base,h=h,extra=hi,src=source,kind=t['building'],levels=levels))
  if i in defaults:print(i,label,base,h,q.round(1),[(len(v),h) for v,h in hi])
  at=xy(p)
  for draw,color in [(mm,255),(ad,105),(bd,'#417588')]:draw.polygon(at,color)
  bd.line(at,'#c9f1ea',2)
  mm.line(at,255,5*P)
  for k in holes:bd.polygon(xy(pth(k)),'#132a3d')
  if i==835693485:ad.polygon(xy(pth(365689139)),255)
  if i==60911998: np.save('wang.npy',hg)
for sh in [plz,Polygon(pth(835693485)),Polygon(pth(54482683)).buffer(.75)]:
 for el in elems(sh):mm.polygon(xy(el.exterior.coords),255)
# Retain individual mapped trees, then measured canopy maxima then scattered forest fill.
used=set()
def addtree(x,z,h,kind):
 if abs(x)>1380 or abs(z)>1380 or mask.getpixel(pt(x,z))>10:return
 key=round(x/6.3),round(z/6.3)
 if key in used:return
 if abs(x)<350 and abs(z)<150 and kind==2 and mask.getpixel(pt(x,z))!=2:return
 used.add(key);h=min(26,max(4,h))
 trees.append([round(float(x),1),round(float(z),1),round(float(h),1),kind])
 u,v=pt(x,z);r=int(h*.28*P)
 ad.ellipse((u-r,v-r,u+r,v+r),150)
 if kind<2:bd.ellipse((u-4,v-4,u+4,v+4),outline='#629198')
for i,t in points.items():
 x,z=nodes[i]
 if t.get('natural')=='tree':addtree(x,z,random.uniform(6,13),0)
if have:
 can=gaussian_filter(np.clip(dsm-ground,0,35),1.1)
 jj,ii=np.where((can==maximum_filter(can,size=9))&(can>4)&(can<30))
 multi=maximum_filter(f['multi'],size=5)
 for j,k in zip(jj,ii):
  if multi[j,k]<2 or can[j,k]<5:continue
  addtree(((k+.5)*.037/3200-.017)*84230,((j+.5)*.033/3700-.018)*111055,can[j,k],1)
for x,z in rng.uniform(-1360,1360,(41000,2)):
 if mask.getpixel(pt(x,z))==2 and (not have or random.random()<.24) or not have and random.random()<.12:addtree(x,z,random.uniform(8,21),2)
# plaza alignments from orthophoto and on-map tree row
trees=[v for v in trees if not(253<v[0]<295 and -82<v[1]<-49)]
for v in [[114,57,10],[127,55,8.5],[105,49,10],[101,42,12],[105,27,8],[99,26,8.5],[92,25,8],[86,24,8],[80,23,7.5],[156,20,10],[139,5,13],[129,9,11],[93,-8,14],[82,0,11],[162,12,9],[141,29,7.5],[152,-1,9],[188,-3,9],[77,47,12],[97,57,13],[133,64,13],[74,-20,14],[92,5,12],[254,-60,8],[291,-54,8],[295,-58,9]]:
 trees.append([*v,3])
print('buildings',len(bld),Counter(b['src']for b in bld),'trees',Counter(a[3]for a in trees),flush=True)
# Fine grass variation and contact shading independent of light direction
amb=np.array(ao.filter(ImageFilter.GaussianBlur(radius=7.5))).astype('float32')/255
a=np.array(m).astype('float32')
for n,factor in [(160,.06),(810,.035),(N,.011)]:
 im=Image.fromarray(rng.normal(0,factor,(n,n)).astype('float32')).resize(m.size,Image.Resampling.BILINEAR)
 amb+=np.asarray(im)
a*=amb[:,:,None];m=Image.fromarray(np.clip(a,0,255).astype('uint8'))
m.save('terrain.jpg',quality=88)
blue=blue.resize((3072,3072),Image.Resampling.LANCZOS);blue.save('survey.png')
D=dict(R=R,step=dd,offset=round(offset,2),ground=np.round(grid,2).ravel().tolist(),b=bld,water=waters,trees=trees,cars=cars,lamps=lamps,measured=have)
def safe(o):return o.item() if isinstance(o,np.generic) else o
open('campus.json','w',encoding='utf8').write(json.dumps(D,separators=(',',':'),ensure_ascii=False,default=safe,allow_nan=False))
with open('data.js','w',encoding='utf8')as f:
 f.write("const D="+open('campus.json',encoding='utf8').read()+";\n")
 for img,name in [('terrain.jpg','atlas'),('survey.png','survey')]:f.write("D."+name+"='data:image/"+('jpeg' if img.endswith('jpg') else 'png')+";base64,"+base64.b64encode(open(img,'rb').read()).decode()+"';\n")
