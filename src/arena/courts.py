"""Measure athletic-surface coordinates without republishing source pixels.

Sample cross-sections of the NYS orthophoto fetched by references.py.
Only scalar survey statistics are saved. The exported surface textures are
procedural, independent of these RGB samples and of commercial team imagery.
"""
import json
import math
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
try:
    from .survey import world, local, ground, out
except ImportError:
    from survey import world, local, ground, out
root=Path(__file__).resolve().parent
src=np.asarray(Image.open(root/'reference'/'athletics.jpg').convert('RGB'))
size=src.shape[0]
assert src.shape[:2]==(3320,3320)


def preview(i,j):
    """Coordinates of initial landmarks in the 3200 px review display."""
    return local(-171+(i-1600)*.2075, -554+(j-1600)*.2075)


def rgb(u,v):
    x,z=world(np.asarray(u),np.asarray(v))
    x,z=np.broadcast_arrays(x,z)
    # Bilinear samples at logarithmically neutral orthophoto pixel centres.
    coords=[(z.ravel()+554)*5+1659.5,(x.ravel()+171)*5+1659.5]
    arr=[map_coordinates(src[:,:,i],coords,order=1,mode='nearest',output='f4') for i in range(3)]
    return np.column_stack(arr).reshape(x.shape+(3,))


def chroma(u,v):
    r,g,b=np.moveaxis(rgb(u,v),-1,0)
    return r-.5*(g+b)


def run_values(x,y):
    p=np.flatnonzero(y)
    if not p.size:return []
    return [(float(round(x[a[0]],2)),float(round(x[a[-1]],2))) for a in np.split(p,np.flatnonzero(np.diff(p)>1)+1)]


def track_fit():
    # Cross each straight and each arc radially, omitting the sprint chutes.
    # Full lane width is 8 lanes x 42 inches according to SBU Athletics.
    width=8*42*.0254
    start=np.array([-204.69,-96.42,.0,38.,39.])
    def sample(model):
        x,z,a,h,R=model
        r=np.arange(R-4,R+width+4,.045)
        rays=[]
        for s in (-1,1):
            for t in np.arange(-h,h,.39):
                rays.append([x+t*(-math.sin(a)),z+t*math.cos(a),s*math.cos(a),s*math.sin(a)])
            for ph in np.linspace(-1.49,1.49,121):
                if ph>.18 and ph<1.44:continue
                rays.append([x-s*h*math.sin(a),z+s*h*math.cos(a),s*math.sin(ph-a),s*math.cos(ph-a)])
        u,v,U,V=np.array(rays).T[:,:,None]
        x=u+U*r
        z=v+V*r
        red=chroma(x,z)>28
        first=np.argmax(red,axis=1)
        last=len(r)-1-np.argmax(red[:,::-1],axis=1)
        valid=(first>=1)&(last<len(r)-1)&(abs(r[last]-r[first]-width)<1.42)
        ii=np.flatnonzero(valid)
        return np.concatenate([np.column_stack((x[ii,idx[ii]],z[ii,idx[ii]],np.full(len(ii),k))) for idx,k in [(first,-.0225),(last,width+.0225)]])
    for _ in range(3):
        data=sample(start)
        def residual(p):
            x,z,a,h,R=p
            X,Z=(data[:,0]-x),(data[:,1]-z)
            c,s=math.cos(a),math.sin(a)
            return np.hypot(c*X+s*Z,np.maximum(np.abs(-s*X+c*Z)-h,0))-R-data[:,2]
        result=least_squares(residual,start,loss='soft_l1',f_scale=.13)
        start=result.x
    return dict(n=len(data),params=result.x.tolist(),width=width,
                fit_P50_P90_P99=np.percentile(abs(result.fun),[50,90,99]).tolist())


if __name__=='__main__':
    track=track_fit()
    print('Track',track)
    for z in [-164,-136,-120,-103,-74,-58,-43,-27]:
        x=np.arange(-268,-100,.1)
        print(z,run_values(x,chroma(x,z)>28))
    pts=[(1290,1192),(1367,1238),(1394,1287),(1328,1720),(1214,1700),(1343,1278),(1362,1328),(1286,1621),(1306,1674),
         (762,1417),(741,1559),(954,1868),(1040,1310),(956,1842),(1314,1136),(1525,1237),(1634,1296),
         (2555,1142),(2780,1177),(2728,1521),(2493,1480),(2720,683),(2966,769),(2861,1096),(2631,1011),
         (954,2417),(1153,2445),(935,2558),(1134,2587),(1232,2472),(1237,2586),(1175,2574)]
    landmarks=np.array([preview(i,j) for i,j in pts])
    print(np.round(np.column_stack([pts,landmarks]),2))
    (out/'courts.json').write_text(json.dumps(dict(track=track,landmarks=landmarks.tolist()),indent=1))
