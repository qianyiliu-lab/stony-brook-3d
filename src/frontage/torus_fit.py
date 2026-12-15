"""Fit a single-twist hypocycloid swept along a vertical ring to LAS returns.
The monument is modeled using a periodic analytic surface, not a digital scan
of bronze panel artwork. Distances below are in local Math Tower coordinates.
"""
from north_surfaces import *
from scipy.optimize import least_squares
q,u,v,a=local('math')
u=u.astype(float);v=v.astype(float);y=y.astype(float)
roi=(u>39)&(u<46)&(v>18.45)&(v<25.72)&(y>-2.716)
P=np.c_[u[roi],v[roi],y[roi]]
base=(y>=-3.437)&(y<=-3.181)&(u>=38)&(u<47)&(v>17)&(v<27)
def pedestal(e):
    return np.maximum(0,np.hypot(u[base]-e[0],v[base]-e[1])-e[2])/.026
v0=[42.424,22.088,3.464]
out=least_squares(lambda e:np.r_[pedestal(e),(e[2]-3.28)/.061],v0)
x0,z0,r0=out.x
print('base center and radius',np.round(out.x,4),np.count_nonzero(base))
P0=P[:,0]+1j*P[:,1]-(x0+1j*z0)
D=np.vstack([P0.real,P0.imag]);val,vec=np.linalg.eigh(np.cov(D))
theta=np.arctan2(vec[1,-1],vec[0,-1])
theta=(theta+np.pi)%np.pi-np.pi
print('PCA axis',round(theta,3))
q=np.linspace(0,2*np.pi,96,endpoint=False)
h=np.linspace(0,2*np.pi,82,endpoint=False)
cosQ=np.exp(1j*q);sinQ=np.exp(-2j*q)
def shape(twist,e):
    X,Z,H,axis,R,r,parameter,phase=e
    w=(2*cosQ+parameter*sinQ)*r
    twistAngle=np.exp(1j*(twist*h/3+phase))
    cross=twistAngle[:,None]*w
    px=(cross.real+R)*np.cos(h)[:,None]
    ph=H+(cross.real+R)*np.sin(h)[:,None]
    return px,ph,cross.imag
def residual(e,twist):
    X,Z,H,axis,R,r,parameter,phase=e
    obsX=(P[:,0]-X)*np.cos(axis)+(P[:,1]-Z)*np.sin(axis)
    obsD=-(P[:,0]-X)*np.sin(axis)+(P[:,1]-Z)*np.cos(axis)
    angle=np.arctan2(P[:,2]-H,obsX)
    delta=np.hypot(obsX,P[:,2]-H)-R
    projected=(delta+1j*obsD)*np.exp(-1j*(twist*angle/3+phase))
    w=(2*cosQ+parameter*sinQ)*r
    errors=np.min(abs(projected[:,None]-w),axis=1)
    _,ph,_=shape(twist,e)
    return np.r_[errors/.083,(X-x0)/.096,(Z-z0)/.096,(H-.12)/.322,(R-2.218)/.23,(r-.381)/.092,(parameter-.91)/.18,(ph.max()-3.28)/.122,(ph.min()+2.879)/.077]
if __name__=='__main__':
    fits=[]
    for s in [-1,1]:
        for phase in np.linspace(-1.1,1.04,9):
            a=[x0,z0,.119,theta,2.18,.39,.89,phase]
            lo=[x0-.59,z0-.59,-.51,theta-.719,1.91,.23,.34,-3.12]
            hi=[x0+.59,z0+.59,.64,theta+.72,2.77,.63,1.16,3.12]
            out=least_squares(residual,a,bounds=(lo,hi),loss='soft_l1',f_scale=1.52,args=(s,),max_nfev=96)
            fits.append((float(out.cost),s,out.x.copy()))
    for cost,s,e in sorted(fits)[:5]:
        px,ph,pd=shape(s,e)
        stats=np.percentile(residual(e,s)[:len(P)]*.083,[50,90])
        print(round(cost,2),s,np.round(e,5),np.round([ph.min(),ph.max(),np.ptp(px),np.ptp(pd),*stats],3))
