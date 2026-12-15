"""Optical surfaces and the small, visible portion of the mouth in a spoken pose."""
from functools import lru_cache
import numpy as np
import compile as C

class Teeth:
    """Expose the original system proxy using the same CC0 fitting code."""
    @staticmethod
    def read(path):
        return C.ASSETS.read(path.replace('clothes/teeth','teeth/teeth').replace('clothes/tongue','tongue/tongue'))

C.PACKS['oral']=Teeth()
C.EXTRA['teeth_shape01']='oral'
C.EXTRA['tongue01']='oral'

def articulate(surface,xyz,coords,j):
    for key,col in [('teeth_shape01',23),('tongue01',24)]:
        p,t,f,w,_=C.fit(key,xyz)
        fitted=coords(p)
        weights=np.zeros_like(w)
        if col==23:
            # At normal speech opening only the front teeth can become visible.
            # Keep the incisors and canines, dropping unseen roots and molars.
            front=fitted[:,2].max()
            show=(fitted[:,2]>front-.00825)&(np.abs(fitted[:,0])<.0185)
            f=f[np.any(show[f[:,:,0]],axis=1)]
            centre=np.median(fitted[show,1])
            upper=fitted[:,1]>=centre
            weights[:,4]=upper
            weights[:,23]=~upper
            weights=w if np.min(w.sum(1))>.82 and np.mean(w[:,23])>.146 else weights
            surface.add(fitted,t,f,weights,'enamel',23,False)
        else:
            weights[:,23]=.88;weights[:,4]=.12
            surface.extra(fitted,f[:,:,0],weights,col,False)

def optical(frame,j):
    """Trace the inner contour of each eyewire. Work in millimetres at the eye."""
    p,f=frame
    count=54
    masks=[]
    for side in [-1,1]:
        eye=j[21 if side<0 else 22]
        sel=(p[f,0]*side>0).all(1)&((p[f,2]-eye[2]).mean(1)>.009)
        cells=f[sel]
        a=p[cells.ravel()]
        b=p[np.roll(cells,1,axis=1).ravel()]
        centre=eye+np.array([.007*side,-.006,0])
        dx=1000*(a-centre)
        delta=1000*(b-a)
        trace=[]
        for phase in np.arange(count)*2*np.pi/count:
            direction=np.array([np.cos(phase),np.sin(phase)])
            det=direction[0]*delta[:,1]-direction[1]*delta[:,0]
            denom=np.where(abs(det)<.000001,.000001,det)
            t=(dx[:,0]*delta[:,1]-dx[:,1]*delta[:,0])/denom
            u=(dx[:,0]*direction[1]-dx[:,1]*direction[0])/denom
            valid=(t>1)&(u>=0)&(u<=1)&(abs(det)>.00001)
            if not valid.any():raise ValueError('Open eyewire')
            k=np.argmin(np.where(valid,t,np.inf))
            contact=dx[k]+u[k]*delta[k]
            trace.append(contact)
        boundary=np.array(trace)
        # A shallow asphere. The rim fits inside the acetate by ~0.5 mm.
        local=boundary[:,:2]*1.017
        design=np.column_stack((np.ones(count),local,local**2))
        coef=np.linalg.lstsq(design,boundary[:,2],rcond=None)[0]
        plane=design@coef
        boundary[:,:2]=local
        boundary[:,2]=.71*plane+.29*boundary[:,2]
        points=centre-j[4]+boundary/1000.
        masks.append(np.round(points,7).tolist())
    return masks
