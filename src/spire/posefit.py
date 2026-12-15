"""Find a camera for comparing the gate with the public-facing reference.

No pixels are copied to the scene. The coordinate pairs below are hand
readings in the original 800 x 856 image. Perspective and lens shift are
unknowns; the surveyed building stays fixed. This is a silhouette check.
"""
from pathlib import Path
import os
for name in ('OMP_NUM_THREADS','MKL_NUM_THREADS','OPENBLAS_NUM_THREADS'):
    os.environ[name]='1'
import numpy as np
import json
from scipy.optimize import least_squares

output=Path(__file__).resolve().parent/'proof'/'pose.json'
key=[]
def pair(name,x,y,z,left,right,py):
    for sign,u in [(-1,left),(1,right)]:
        key.append((name,sign*x,y,z,u,py))
pair('steel tips',1.578,30.38,1.58,372,427,25)
pair('top row',1.236,22.775,3.546,376,424,145)
pair('lower row',1.236,10.686,3.546,377,424,367)
pair('podium',5.397,5.83,5.831,299,501,444)
pair('light box inner',12.961,7.444,21.823,68,732,357)
pair('light box return',12.961,7.444,16.602,96,705,365)
pair('rail high',4.847,-.45,27.952,260,551,564)
pair('rail low',7.979,-1.942,27.95,166,644,610)
pair('stanchions',1.81,-.459,27.947,358,454,564)
pair('stair',4.66,-5.655,30.289,255,554,727)
pair('window ends',11.43,2.095,17.761,132,672,508)
pair('window mid',3.81,2.095,17.761,312,494,508)
pair('eave',13.144,3.803,17.769,93,710,470)
xyz=np.array([k[1:4] for k in key])
uv=np.array([k[-2:] for k in key])

def project(raw):
    x,y,z,f,pitch,yaw,cy=raw
    direction=np.array([np.cos(pitch)*np.sin(yaw),np.sin(pitch),-np.cos(pitch)*np.cos(yaw)])
    right=np.array([np.cos(yaw),0,np.sin(yaw)])
    up=np.cross(right,direction)
    delta=xyz-[x,y,z]
    pred=(delta@np.array([right,-up]).T)*f/(delta@direction)[:,None]+[400,cy]
    return pred, direction

def error(raw):
    p,_=project(raw)
    return (p-uv).ravel()

fit=least_squares(error,[-.14,-2.72,63.4,1098.,.123,0.,428],
      bounds=([-2.,-7.,45.,590.,-.071,-.036,245.],[2.,2.,94.,2200.,.36,.036,674.]),
      loss='soft_l1',f_scale=4.,max_nfev=3000)
pred,direction=project(fit.x)
eye=fit.x[:3]
f=fit.x[3]
aim=eye+direction*62.
shift=(fit.x[-1]-428.)/428.
fov=np.degrees(2*np.arctan(428./f))
report={'assumption':'Hand-read pixel correspondences, 800 x 856 px, shifted pinhole model',
        'eye':eye.tolist(),'aim':aim.tolist(),'fov':float(fov),'shift':float(shift),
        'rms_px':float(np.sqrt(np.mean((pred-uv)**2))),
        'median_px':float(np.median(np.linalg.norm(pred-uv,axis=1))),
        'landmarks':[dict(name=k[0],xyz=list(k[1:4]),expected=list(k[-2:]),actual=np.round(p,2).tolist())
                      for k,p in zip(key,pred)]}
output.write_text(json.dumps(report,indent=2),encoding='utf8')
print('camera',np.round(fit.x,5),'vfov',round(fov,3),'rms',round(report['rms_px'],2))
for k,p in zip(key[::2],pred[::2]):
    print(k[0],k[-2:],np.round(p,2))
