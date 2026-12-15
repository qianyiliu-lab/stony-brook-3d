"""In-sample checks for the stepped lawn and west library bank. No absolute survey claims.
Exports centre-line heights and true classified returns for the production film."""
import json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from relief.field import *
from relief.survey import points
from relief.native import Ground
from scipy.ndimage import map_coordinates
here=Path(__file__).resolve().parent
G=Ground(meta)
def earlier(x,z):
    # The original project had four rectangular slabs at absolute elevations.
    # Intersect their former plane geometries and the first 6-m mesh.
    old=json.loads((root/'history/first-edition/campus.json').read_text('utf8'))
    theta=math.atan2(.16,.987)
    c,s=math.cos(theta),math.sin(theta)
    u=(x-93)*c+(z+46)*s;v=(z+46)*c-(x-93)*s
    R=old['R'];step=old['step'];n=R*2//step+1
    ground=map_coordinates(np.array(old['ground'],float).reshape(n,n),[(z+R)/step,(x+R)/step],order=1)
    plane=np.where((u>10)&(u<40)&(v<0)&(v>-28),.098+.417*np.ceil(-v/7),-1e4)
    slab=np.where((u>10)&(u<40)&(v>-.19-21)&(v<.19)&(abs(v-7*np.round(v/7))<.19),.127+.417*(1.-np.round(v/7)),-1e4)
    return np.maximum(np.maximum(plane,ground),slab)
def stat(obs,ref):
    d=obs-ref
    return {key:round(float(value),4) for key,value in zip(['mean signed','mean absolute','median absolute','p95 absolute','maximum absolute'],[np.mean(d),np.mean(abs(d)),*np.quantile(abs(d),[.5,.95,1])])}
def grade(x,z):
    return np.fromiter((G.street(float(X),float(Z)) for X,Z in zip(x,z)),float)
x,y,z,i,c,n,r=points();u,v=rect(x,z)
report={'region':'Melville Library and Staller Steps','data':'NY public LAS, class 2, in-sample','units':'metre','vertical_datum':'NAVD88','origin_m':offset,'sites':{}}
for label,u0,u1,v0,v1 in [('central',14,32,-46,26),('old_lawn_footprint',14,32,-28,0),('west_bank',-10,10,-26,26),('east_walk',37,45,-38,27),('library_stairs',-22,-14,-43,-25),('lower_bank',-13.6,9.47,-45.6,-26.7),('whole',-23,45,-44,28)]:
    j=(u>u0)&(u<u1)&(v>v0)&(v<v1)&(c==2)
    model=grade(x[j],z[j])
    report['sites'][label]=dict(uv_bounds=[u0,u1,v0,v1],n=int(j.sum()),revised=stat(model,y[j]),first=stat(earlier(x[j],z[j]),y[j]))
    print(label, j.sum(),report['sites'][label]['revised']['median absolute'],report['sites'][label]['first']['median absolute'])
V=np.arange(25,-46.11,-.1)
X,Z=east(23.,V)
j=(u>20)&(u<26)&(v>-46)&(v<25)&(c==2)
P=np.array([V,grade(X,Z),earlier(X,Z)]).T.round(4)
R=np.array([v[j],y[j],i[j]]).T.astype(float).round(3)
assert len(P)>705 and len(R)>1000
assert report['sites']['central']['revised']['p95 absolute']<.16
assert P[0,1]>P[-1,1]+3.5
path=here/'profile.json'
path.write_text(json.dumps({'section':P.tolist(),'returns':R.tolist(),'control':report},separators=(',',':')),'utf8')
(here/'validation.json').write_text(json.dumps(report,indent=2),'utf8')
print(P[0],P[-1])
