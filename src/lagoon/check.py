"""Continuous course QA for the local flock. Pairwise collision and bank tests."""
from pathlib import Path
import re,json,numpy as np
import shapely
from shapely.geometry import Polygon
from ast import literal_eval
here=Path(__file__).resolve().parent
s=(here/'wildfowl.js').read_text('utf8')
s=s[s.index(' const tracks=[')+len(' const tracks='):].split('];',1)[0]+']'
a=literal_eval(s)
# Check distances at 10 Hz. Report closest approach and speed at the barycentre.
t=np.arange(0,3600,.1)
pond=Polygon(json.loads((here.parent/'campus.json').read_text('utf8'))['water'][2])
pts=[];radii=[];answer=[]
for i,(name,cx,cz,rx,rz,period,shift,spin,size) in enumerate(a):
    b=t*np.pi*2/period+shift*np.pi*2
    A=b+.143*np.sin(2*b+spin)+.063*np.cos(3*b+cx*.58)+.015*np.sin(t*1.04+i)
    u=rx*np.sin(A)+.18*np.sin(3*A);v=rz*np.cos(A)+.24*np.cos(2*A)
    p=cx+cz*1j+(u+1j*v)*np.exp(1j*spin)
    r=(.53 if name=='goose' else .32)*size
    coast=np.all(shapely.contains_xy(pond.buffer(-r),p.real,p.imag))
    dmin=min([(np.min(np.abs(p-q))-radii[j]-r) for j,q in enumerate(pts)]+[200.])
    velocity=np.abs(np.diff(p))/.1
    info=dict(id=i+1,role=name,inBounds=bool(coast),minGapMetres=round(float(dmin),3) if i else None,peakSpeed=round(float(velocity.max()),3))
    print(info)
    pts.append(p);radii.append(r);answer.append(info)
(here/'routes.json').write_text(json.dumps(answer,indent=2))
assert all(it['inBounds'] and (it['minGapMetres'] is None or it['minGapMetres']>0) for it in answer)
