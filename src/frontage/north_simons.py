"""Two related cylindrical sunshades, and the bridge to Mathematics.
Run after north_surfaces.py. All elevations use the campus datum.
"""
from north_surfaces import *
from scipy.optimize import least_squares
q,u,v,a=local('sim',.156)
keep=(y>=5)&(y<16.525)&(v>1.59)&(v<8.5)&(u>-17.73)&(u<23.1)&(np.abs(u-6.5)>.493)
U,V=u[keep].astype(float),v[keep].astype(float)
def residual(par):
    return np.hypot(U-par[0],V-par[1])-np.where(U<6,par[2],par[3])
x=least_squares(residual,[-5,-58,64,66],loss='cauchy',f_scale=.19)
print('Arc centre, west and east radii',np.around(x.x,4))
print('Screen and inset façade / absolute difference percentiles',np.round(np.percentile(abs(x.fun),[25,50,75,90]),3))
for r in x.x[2:]:
    print('Arc r',round(r,3),'heights inferred at edges')
    for i in ([-17.751,-4.189,5.391] if r==x.x[2] else [7.192,13.37,23.659]):
        w=np.arcsin((i-x.x[0])/r)
        print(i,round(x.x[1]+r*np.cos(w),3),'theta',round(w,5))
B=(u>28.67)&(u<37.95)&(v>-12.5)&(v<-1)&(y>16.02)&(y<17.82)
G=np.column_stack([u[B],v[B]]).astype(float)
def width(a):
    w=G[:,0]*np.sin(a)+G[:,1]*np.cos(a)
    return np.percentile(w,[.5,50,99.5])
angles=np.arange(.17,.493,.001)
best=angles[np.argmin([np.ptp(width(a)) for a in angles])]
l,r,h=width(best)
print('Bridge axis',round(-best,4),'width',round(h-l,3),'height',np.round(np.percentile(y[B],[10,50,90]),3))
for i in [22,28,38.55]:
    print(i,*np.round((width(best)-i*np.sin(best))/np.cos(best),3))
