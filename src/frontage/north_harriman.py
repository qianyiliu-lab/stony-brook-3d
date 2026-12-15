"""Fit the hip roof planes and recover plausible window positions from the southwest photograph."""
from north_geoscience import *
def roof():
    q,u,v,a=local("harr")
    k=(u>-24.148)&(u<54.706)&(v>-5.341)&(v<14.927)&(y>8.995)&(y<13.5)
    U,V,H=u[k],v[k],y[k]
    def residual(q):
        return np.minimum.reduce([q[0]*V+q[1], q[2]*V+q[3],q[4]*U+q[5],q[6]*U+q[7]])-H
    fit=least_squares(residual,[.34,11.14,-.342,14.48,.326,17.1,-.327,27.197],loss='soft_l1',f_scale=.036)
    print(fit.x,np.percentile(abs(fit.fun),[50,90]))
    P=fit.x
    v=(P[1]-P[3])/(P[2]-P[0]);Y=P[0]*v+P[1]
    for h in (Y,9.285,9.337):
        print(h,*[(h-P[i+1])/P[i] for i in (0,2,4,6)])
def southwest():
    data=np.array([
        [-23.94,9.287,15.12,280,54],
        [-23.45,9.051,14.661,288,81],
        [-26.411,2.381,17.732,243,328],
        [-23.756,1.465,19.291,404,409],
        [-5.892,1.465,19.291,854,517],
        [-23.578,-2.956,18.633,408,696],
        [-6.356,-2.956,18.633,844,655],
        [-18.855,-2.956,18.633,582,677],
        [-17.901,6.43,14.66,471,278],
        [-17.901,9.28,15.126,474,144],
    ])
    def residual(p):
        return np.r_[(view(p,data[:,:3])-data[:,3:]).ravel(),(p[1]+1.512)*13,p[5]*.023]
    sol=least_squares(residual,[-32,-1.31,31,2.469,734,211],loss='soft_l1',f_scale=4.)
    p=sol.x
    print(p,2*np.degrees(np.arctan(408.5/p[4])))
    print(np.column_stack([data[:,3:],view(p,data[:,:3])]).round(2))
    print('upper windows')
    print(np.array([unproject(p,x,300,2,14.663)[0] for x in (476,561,632,694,739,781,820,850,882,908,930,952)]).round(2))
    for x,y,z in [(411,467,18.74),(547,495,18.74),(858,524,18.74),(480,234,14.663),(480,321,14.663),(480,380,14.663),(105,550,24.),(241,651,24.)]:
        print(x,y,z,unproject(p,x,y,2,z).round(2))
    print('aim', np.array([p[0]+23*np.sin(p[3]),p[1],p[2]+23*np.cos(p[3])]),'offset',(360+p[5])/817-.5)
if __name__=='__main__':
    roof()
    southwest()
