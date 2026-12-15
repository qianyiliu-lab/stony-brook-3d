"""A second offline contact fit for the left hand holding a phone.
Keep the thumb on the display, the other fingers on the back, away from the lenses.
"""
import json,sys
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.optimize import least_squares
from hands import decode,envelope,CACHE

def fit(index,details=False):
    basis,_,co,pieces,distal,groups=envelope(decode(index),1)
    # Intrinsic axes in millimetres. The screen faces -Z.
    def signed(q):
        x,y,z=q.T
        sx=np.abs(x)-28
        sy=np.abs(y)-66
        outside=np.hypot(np.maximum(sx,0),np.maximum(sy,0))
        frame=outside+np.minimum(np.maximum(sx,sy),0)-8.69
        body=np.maximum(frame,np.abs(z-.5)-3.29)
        screen=np.maximum(np.maximum(np.abs(x)-33.5,np.abs(y)-70),np.abs(z+4)-.5)
        for h in [47,61]:
            cam=np.maximum(np.hypot(x+24,y-h)-5.7,np.abs(z-5)-1.5)
            body=np.minimum(cam,body)
        return np.minimum(screen,body)
    # A comfortable half-supinated hold, with a low pinky supporting the case.
    def r(a):
        m=R.from_euler('ZYX',a[3:6])
        curls=np.array(a[9:13])
        spread=np.array(a[13:17])
        v=np.column_stack((spread*.7,spread*(-.714),curls))
        return m,R.from_rotvec(np.vstack((a[6:9],v)))
    def posed(a):
        wrist,delta=r(a)
        out=co.copy()
        for (ki,m),rot in zip(pieces,delta.as_matrix()-np.eye(3)):
            out[ki]+=m@rot.T
        return out@wrist.as_matrix().T+a[:3]
    ref=np.array([82.,-83.,-25.,-.379,-.286,-2.09,.019,.137,-.07,-.23,-.22,-.249,-.29,.08,0.,-.042,-.083])
    lo=np.array([36.,-135.,-70.,-1.18,-1.1,-3.62,-1.25,-1.35,-1.36,-.9,-.9,-.96,-.96,-.47,-.47,-.5,-.5])
    hi=np.array([116.,-34.,47.,.845,.87,-1.53,1.38,1.37,1.348,.61,.61,.61,.61,.48,.46,.46,.5])
    priors=np.array([22.,18.,24.,.34,.38,.49,.62,.64,.55,.34,.29,.33,.41,.165,.157,.158,.195])
    targets=np.array([[8,-9,-14],[-17,26,12],[-23,6,12],[-17,-16,12],[-4,-37,13]])
    def err(a,final):
        q=posed(a)
        tips=np.array([q[ids].mean(0) for ids in distal])
        d=signed(q)
        result=[(a-ref)/priors,((tips-targets)/[15.,14.,3.6]).ravel(),np.diff(a[9:13])/.214,
                np.diff(a[13:17])/.126,(np.diff(-tips[1:,1])-[21,20,18])/3.3]
        h=np.array([d[ii].min() for ii in distal])
        h[0]=d[groups[0]].min()
        result.append((h-[.18,.3,.18,.4,1.56])/([.23,.31,.31,.46,2.45] if final else [2.,2.,1.,3.,4.]))
        result.append(np.minimum(0,d)/(.155 if final else 6.5))
        result.append(np.array([np.maximum(0,q[distal[0],2].max()+4.4)/(1.25 if final else 3.34)]))
        return np.concatenate(result)
    starts=[ref, np.array([82,-81,-20,-.514,-.299,-2.08,.718,-.087,-.015,-.039,-.027,-.024,-.13,.11,.01,-.09,-.13])]
    best=None
    for st in starts:
        a=least_squares(err,st,args=(False,),bounds=(lo,hi),max_nfev=49,ftol=.0003,x_scale='jac').x
        res=least_squares(err,a,args=(True,),bounds=(lo,hi),max_nfev=61,ftol=.0001,x_scale='jac')
        if best is None or res.cost<best.cost:best=res
        if res.cost<37 and signed(posed(res.x)).min()>-.13:break
    a=best.x
    wrist,delta=r(a)
    q=posed(a);d=signed(q)
    contacts=np.array([d[g].min() for g in groups])
    if details:
        tips=np.array([q[g].mean(0) for g in distal])
        print('Fit',a.round(3),'tips',tips.round(1),'cost',round(best.cost,1))
    out={'w':np.round(a[:3]/1000.,7).tolist(),
         'q':[v.as_quat().round(7).tolist() for v in [wrist*basis,*[wrist*d*basis for d in delta]]]}
    return out,np.r_[d.min(),contacts]

def main():
    only=[int(x) for x in sys.argv if x.isdigit()]
    path=CACHE/'devices.json'
    out=json.loads(path.read_text()) if only and path.exists() else {}
    for i in only or range(13):
        out[str(i)],dist=fit(i,'--details' in sys.argv)
        print(i,'Worst penetration / gaps',dist.round(2),flush=True)
    path.write_text(json.dumps(out,separators=(',',':')))

if __name__=='__main__':main()
