"""Survey elevation, wall locations and service deck profiles from the existing LAS."""
from north_surfaces import *
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
from shapely import affinity
def facades(k,angle=None,side=1,pad=2.6):
    b=building(k);q,u,v,a=local(k,angle)
    fig,axes=plt.subplots(2,2,figsize=(19,10))
    for (X,Z,ring,name),g in zip([(u,v,q,'south'),(-u,-v,-q,'north'),(-v,u,np.c_[-q[:,1],q[:,0]],'east'),(v,-u,np.c_[q[:,1],-q[:,0]],'west')],axes.flat):
        W=ring[:,0];U=ring[:,1];ymin=b['y']-2.5;ymax=b['y']+b['h']+8
        inner=(X>=W.min()-pad)&(X<=W.max()+pad)&(Z>-pad)&(Z<U.max()+pad)&(y<ymax)&(y>=ymin)
        points=g.scatter(X[inner],y[inner],c=Z[inner],s=4,cmap='turbo',vmin=0,vmax=U.max(),lw=0)
        fig.colorbar(points,ax=g,shrink=.78,aspect=28)
        g.set(xlim=(W.min()-pad,W.max()+pad),ylim=(ymin,ymax),title=k+' '+name)
        g.grid(alpha=.27);g.set_aspect(1)
        for w in np.unique(np.round(W)):g.axvline(w,lw=.373,c='grey',alpha=.32)
    fig.tight_layout()
    fig.savefig(here/('north/'+k+'_elev.jpg'),dpi=112)
    plt.close()
def plan(k,ymin,ymax,angle=None,suffix='high',size=12,pad=5.7):
    b=building(k);q,u,v,a=local(k,angle)
    fig,g=plt.subplots(figsize=(15,9.6))
    l,r=q[:,0].min()-pad,q[:,0].max()+pad
    z,e=q[:,1].min()-pad,q[:,1].max()+pad
    inner=(u>=l)&(u<=r)&(v>=z)&(v<e)&(y<=ymax)&(y>=ymin)
    points=g.scatter(u[inner],v[inner],c=y[inner],s=size,cmap='turbo',vmin=ymin,vmax=ymax,lw=0)
    fig.colorbar(points,ax=g,shrink=.78,aspect=28)
    g.set(xlim=(l,r),ylim=(e,z))
    g.set_xticks(np.arange(math.ceil(l/5)*5,r,5))
    g.set_yticks(np.arange(math.ceil(z/5)*5,e,5))
    g.grid(alpha=.31);g.set_aspect(1)
    g.plot(*np.vstack([q,q[0]]).T,lw=.549,c='#d00031')
    fig.tight_layout()
    fig.savefig(here/('north/'+k+'_'+suffix+'.jpg'),dpi=105)
    plt.close()
def edges(k,zones,angle=None):
    q,u,v,a=local(k,angle)
    for i,(l,r,t,b,y0,y1,dim) in enumerate(zones):
        good=(u>=l)&(u<r)&(v>=t)&(v<b)&(y>y0)&(y<y1)
        pts=(u,v,y)[dim][good]
        if not len(pts):print('empty');continue
        hist,x=np.histogram(pts,np.arange(pts.min()-.5,pts.max()+.6,.05))
        peak=gaussian_filter1d(hist.astype(float),1.8)
        peaks=find_peaks(peak,height=max(1.215,.035*peak.max()),distance=8)[0]
        print(i,'n=',len(pts),'peaks',' '.join('%.2f:%d'%(x[j]+.025,round(peak[j])) for j in peaks),'span',np.round(np.percentile(pts,[2,98]),2))
if __name__=='__main__':
    for k in (sys.argv[1:] or list(names)):
        facades(k)
        h=building(k)['h']+building(k)['y']
        plan(k,h-3,h+6,size=16)
        plan(k,h-11,h-.3,suffix='body',size=11)
        plan(k,building(k)['y']-2,building(k)['y']+6.7,suffix='low',size=9,pad=22)
