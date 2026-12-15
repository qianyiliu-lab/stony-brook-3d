"""Synthesize a hen's albedo in 3D on the verified CC0 mallard geometry.
Uses only the mesh coordinates and UV parametric surface, no photo input.
"""
from measure import *
from scipy.ndimage import distance_transform_edt
from PIL import Image
import math
b,p,n,u,t,_=load(*assets[0])
N=1536
P=np.zeros((N,N,3),np.float32)
UV=u*N-.5
# Barycentric texel centres. Work in variable-size blocks for narrow feathers.
for i,j,k in t:
 a,d,f=UV[i],UV[j],UV[k]
 w,l=np.maximum(0,np.ceil(np.minimum(np.minimum(a,d),f)).astype(int))
 e,h=np.minimum(N-1,np.floor(np.maximum(np.maximum(a,d),f)).astype(int))
 if w>e or l>h:continue
 L=d-a;R=f-a;det=L[0]*R[1]-L[1]*R[0]
 if abs(det)<1e-4:continue
 v,x=np.mgrid[l:h+1,w:e+1]
 px=x-a[0];py=v-a[1]
 r=(px*R[1]-py*R[0])/det;s=(py*L[0]-px*L[1])/det
 valid=(r>=0)&(s>=0)&(r+s<=1)
 P[v[valid],x[valid]]=p[i]+r[valid,None]*(p[j]-p[i])+s[valid,None]*(p[k]-p[i])
bad=~np.any(P,axis=2)
ix=distance_transform_edt(bad,return_indices=True,return_distances=False)
P=P[ix[0],ix[1]]
x,y,z=np.moveaxis(P,-1,0)
def smooth(a,b,u):
 r=np.clip((u-a)/(b-a),0,1);return r*r*(3-2*r)
def mix(a,b,k):return np.array(a)+(np.array(b)-np.array(a))*k[...,None]
def noise(x,y):return np.mod(np.sin(x*127.1+y*311.7)*4375.7,1.)
def feather(U,V):
 row=np.floor(V)
 u=np.mod(U+.5*row,1.)-.5
 v=np.mod(V,1.)-.5
 axis=.24*np.sin(2.8*u)+.06*np.sin(4.1*V)
 rim=np.abs(u)**1.45+.36*(v-.13)**2+v*.067
 tone=.22*noise(np.floor(U+.5*row),row)
 dark=smooth(.105+tone*.22,.24+tone*.44,rim)
 shaft=1.-smooth(.002,.026,np.abs(u+.03*np.sin(V*2)))
 return np.clip(tone+.65*dark+shaft*.19+.09*np.sin(48.*(v-.65*np.abs(u)+.14*axis)),0,1)
ang=np.arctan2(y+.24,np.maximum(.001,abs(x)))
v=ang*6.1+.47*np.sin(z*4.)+.37*np.sin(ang*2.)
f=feather(v,z*9.76+np.sin(ang*2.7)*.39)
f2=feather(v*2.33,z*23.1)
f=f*.77+f2*.23
body=mix([63,44,31],[222,187,131],f)
body=mix(body,[198,164,113],smooth(-.162,-.58,y)*.56)
head=smooth(.17,.37,y)*smooth(.16,.33,z)
face=mix([96,64,40],[227,187,123],feather(x*29+y*29,z*36)*.31+.62)
face=mix(face,[73,47,26],smooth(.765,.838,y-.08*np.sin(z*11))*.83)
# Warm eye-stripe, buff brow, fleshy orange/olive bill and charcoal saddle.
stripe=np.abs(y-(.721+(z-.55)*.093))
face=mix(face,[60,38,23],smooth(.049,.014,stripe)*.96)
face=mix(face,[230,192,133],smooth(.009,.038,stripe)*smooth(.104,.045,stripe)*.62)
eye=np.hypot((z-.541)*.9,y-.727)
face=mix(face,[18,16,11],smooth(.029,.018,eye))
face=mix(face,[246,237,208],smooth(.006,.002,np.hypot(z-.549,y-.735)))
albedo=mix(body,face,head)
chin=(z-.648)+.34*(.581-y)
bill=smooth(.003,.02,chin)*smooth(.398,.471,y)
saddle=smooth(.55,.586,y+(z-.7)*.42)*smooth(.879,.731,z)
bcolor=mix([196,106,50],[55,47,30],saddle)
albedo=mix(albedo,bcolor,bill)
albedo=mix(albedo,[48,32,24],smooth(.897,.935,z))
albedo=mix(albedo,[204,108,36],smooth(-.52,-.65,y))
# Violet speculum with narrow black and cream borders.
window=smooth(-.59,-.47,z)*smooth(-.125,-.266,z)*smooth(.219,.305,abs(x))
w=np.abs(y+.118-.31*(z+.43))
albedo=mix(albedo,[207,190,163],window*smooth(.10,.081,w))
albedo=mix(albedo,[30,24,19],window*smooth(.078,.051,w))
albedo=mix(albedo,[44,52,101],window*smooth(.057,.036,w))
fibres=np.sin(610.*(x+.9*y+np.sin(z*10.)*.019))*.079+(noise(x*431.+z*347.,y*220.)-.5)*.175
albedo*=1.+fibres[...,None]
im=Image.fromarray(np.clip(albedo,0,255).astype('uint8'))
buf=io.BytesIO();im.save(buf,'JPEG',quality=94,subsampling=0)
with open(here/'birds-data.js','a',encoding='ascii') as f:f.write("const HEN_PLUMAGE='data:image/jpeg;base64,"+base64.b64encode(buf.getvalue()).decode()+"';\n")
print('Hen geometry-driven albedo',len(buf.getvalue()))
