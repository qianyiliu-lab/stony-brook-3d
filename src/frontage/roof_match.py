"""Direct, reproducible in-sample comparison of modeled roofs and the survey."""
import json,subprocess
from pathlib import Path
from shapely.geometry import Polygon
import shapely
import numpy as np
here=Path(__file__).resolve().parent
subprocess.run(['node','frontage/roof_match.cjs'],check=True,cwd=here.parent)
campus=json.loads((here.parent/'campus.json').read_text(encoding='utf8'))['b']
grid=np.fromfile(here/'roof-check.f32',dtype='f4').reshape(2301,2451)
datasets={'quads':[60912001,55675447,55675448,60911990,54719246,835679665],'roth':[60922575,60922576,60922577,60922579,60922584,60922585],'science':[529707497,54719325]}
rows=[]
def stats(id,b,xx,yy,zz):
    poly=Polygon(b['p'],b['holes']).buffer(-1.5)
    inside=shapely.contains_xy(poly,xx,zz)
    x,y,z=xx[inside],yy[inside],zz[inside]
    r=np.rint((z-40)*5).astype(int);c=np.rint((x+190)*5).astype(int)
    levels=grid[r,c]
    d=levels-y
    row={'id':id,'name':b['n'],'count':int(x.size),'missing':int((levels==0).sum()),'median_absolute':round(float(np.median(abs(d))),3),'p90_absolute':round(float(np.percentile(abs(d),90)),3),'mean_signed':round(float(np.mean(d)),3),'within_50cm_percent':round(float(np.mean(abs(d)<.5)*100),1)}
    rows.append(row)
    print(id,b['n'],*list(row.values())[2:])
for file,ids in datasets.items():
    x,y,z,_,cl=np.load(here/(file+'.npz'))['points']
    mask=(y>3.)&(cl!=2)
    for id in ids:stats(id,next(b for b in campus if b['id']==id),x[mask],y[mask],z[mask])
(here/'roof_fit.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
