"""Calibrate a 3D inspection view against the University's public west-looking-back drone plate.

The source stays in contextual QA, no photographic layer in the final image.
Pixel coordinates correspond to the window x=236..1896, y=626..1386 of
the 2600x1400 JPEG, scaled by 0.75. Unknown focal length and crop. Local X=U
towards the east entrance, Y=height, Z=V to the south. Fit is not a survey.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
from math import sin,cos,radians,atan,degrees,pi
from relief.field import east,rect
root=Path(__file__).resolve().parent.parent
# Observations: upper edge of the parapet, perspective centres of the
# monitor glazing at mid-slope, and two independent HVAC rows.
rim=[(304,532),(970,345),(957,326),(990,320),(972,301),(1146,255),(885,95),(866,98),(826,74),(799,79),(807,83),(799,85),
     (758,55),(277,140),(282,147),(247,154),(253,166),(34,202),(104,445),(211,422),(215,430),(216,461),(268,449)]
monitor=[(-108.77,[-34.12,-20.47,-11.28,-2.12,6.96,16.13,25.33],[(361,459),(498,423),(583,399),(663,378),(741,358),(814,339),(885,318)]),
         (-30.85,[-11.15,-2.,11.72,20.86,29.98,48.22],[(374,132),(437,120),(527,106),(584,96),(640,86),(745,68)])]
fans=[(-34.5,-81.4,[(290,346),(276,313),(261,286),(246,259),(234,233),(222,210)]),
      (44.01,-96.7,[(957,255),(924,230),(894,206),(863,186),(834,166),(784,126)])]
def points():
    model=next(b for b in json.loads((root/'campus.json').read_text(encoding='utf8'))['b'] if b['id']==54723529)
    p=[list(rect(x,z)) for x,z in model['p']]
    p[0][0]=p[1][0]=-116.016
    p[0][1]=p[22][1]=-41.59
    p[1][1]=p[2][1]=32.33
    p[2][0]=p[3][0]=-112.94
    p[3][1]=p[4][1]=37.49
    p[18][0]=p[19][0]=-93.04
    p[19][1]=p[20][1]=p[21][1]=-46.09
    p[21][0]=p[22][0]=-100.88
    p[4][0]=p[5][0]=-74.1-4.5*7.62
    p[6][0]=p[7][0]=-74.1+3.5*7.62
    p[5][1]=p[6][1]=64.52
    p[7][1]=p[8][1]=60.90
    p[12][0]=p[13][0]=-23.93
    p[11][1]=p[12][1]=4.6+11*4.572
    p[13][1]=p[14][1]=4.6-6*4.572
    yield from [(f'rim{i:02d}',u,20.897,v,*s) for i,((u,v),s) in enumerate(zip(p,rim))]
    for k,(x,zs,screen) in enumerate(monitor):
        yield from [(f'glass{k}.{i}',x,22.917,z,*s) for i,(z,s) in enumerate(zip(zs,screen))]
    for k,(z,x,screens) in enumerate(fans):
        yield from [(f'vent{k}.{i}',x+(i+(1 if k==1 and i==5 else 0))*7.62,21.372,z,*s) for i,s in enumerate(screens)]
    for u,z,s in [(-99.96,-27.18,(406,408)),(-39.13,-27.18,(274,187)),(-39.13,37.05,(702,108)),(-99.96,37.05,(927,277))]:
        yield ('well',u,20.927,z,*s)
def axes(a):
    x,h,z,pan,tilt,roll,f,*rest=a
    w,t,r=map(radians,[pan,tilt,roll])
    aim=np.array([cos(w)*cos(t),sin(t),sin(w)*cos(t)])
    right=np.array([-sin(w),0,cos(w)])
    top=np.cross(right,aim)
    R=right*cos(r)+top*sin(r)
    return np.array([x,h,z]),aim,R,np.cross(R,aim)
def project(a,pts):
    o,d,r,u=axes(a)
    p=np.array(pts)-o
    xy=(p@np.array([r,-u]).T)/(p@d)[:,None]
    return xy*a[6]+[798.,55.5]
def solve():
    labels,*coords=zip(*points())
    q=np.array(coords).T
    def res(a):return (project(a,q[:,:3])-q[:,3:]).ravel()
    first=[-205,81,68,-22,-21,0,1200]
    p=least_squares(res,first,loss='soft_l1',f_scale=3.).x
    diff=res(p).reshape(-1,2)
    norm=np.linalg.norm(diff,axis=1)
    v=(q[:,3:]-[798.,55.5])/p[6]
    print('Drone fit',np.round(p,3),'median',round(np.median(norm),2))
    for tag in ['rim','glass','well','vent']:
        a=norm[[k.startswith(tag)for k in labels]]
        print(tag,np.percentile(a,[10,50,96]).round(2))
    outliers=[(k,list(np.round(w,1))) for k,w,e in zip(labels,diff,norm) if e>7.5]
    print('Recheck',outliers)
    o,d,r,u=axes(p)
    def w(a):
        x,z=east(a[0],a[2])
        return [x,a[1],z]
    # Store the measured crop and roll for the matching WebGL view.
    data=dict(eye=w(o),aim=w(o+152*d),roll=p[5],focalPx=p[6],vfov=2*degrees(atan(525/p[6])),
        width=1950,height=1050,trim=[177,469.5,1245,570],
        source='https://www.stonybrook.edu/mobility-and-parking/_images/_new/_hero/240502_Campus%20Drone_008_Hero.jpg',
        residual_px_median=float(np.median(norm)),residuals=[[k,*v] for k,v in zip(labels,diff)])
    (root/'relief'/'drone.json').write_text(json.dumps(data,indent=1))
    (root/'proof'/'drone.json').write_text(json.dumps([[data['eye'],data['aim'],2*degrees(atan((1950*9/16*.5)/p[6])),.36,5.08,-1,p[5]]]))
    return p
if __name__=='__main__':solve()
