"""Recreation Center exposed wall regression and perspective checks."""
from north_geoscience import *
def panels():
    q,u,v,a=local('rec')
    rays=[]
    for i,p in enumerate(q):
        d=q[(i+1)%len(q)]-p;w=np.linalg.norm(d);c,s=d/w
        bx,bz=p;A=(u-bx)*c+(v-bz)*s;B=(v-bz)*c-(u-bx)*s
        h0=5.826 if i not in [3,4,5,6] else 4.23
        k=(A>=.47)&(A<w-.47)&(B>-2.13)&(B<2.2)&(y>=h0)&(y<h0+.661)
        if i==3:k=(A>=1.26)&(A<w-1.47)&(B>-1.577)&(B<1.807)&(y>10.48)&(y<10.99)
        if i==7:k=(A>=.61)&(A<w-.62)&(B>-1.477)&(B<1.577)&(y>=h0)&(y<h0+.661)
        found=np.polyfit(A[k],B[k],1)
        D=d/np.linalg.norm(d)+found[0]*np.array([-s,c])
        xr=p+found[1]*np.array([-s,c])
        rays.append((xr,D))
    joints=[]
    for i,p in enumerate(q):
        left,d=rays[i-1];right,r=rays[i]
        l=np.linalg.solve(np.column_stack([d,-r]),right-left)
        joint=left+d*l[0]
        joints.append(joint)
        print(i,joint.round(3),np.round(joint-p,2))
    return np.asarray(joints)
def front(q):
    w=1264;h=665
    A,B,C=q[[0,1,11]]
    def world(elev):
        P=np.asarray([[*A,6.061],[*A,elev],[*B,6.068],[*B,elev],[*C,6.05],[*C,elev],[-12.381,37.289,10.702]])
        P[-1]=[21.321,37.289,10.702]
        return P[:,[0,2,1]]
    ref=np.array([[616,116],[616,421],[1217,311],[1217,415],[160,221],[160,410],[1038,248]])
    def residual(p):
        return np.r_[(view(p[:6],world(p[6]))-ref-[480-w*.5,0]).ravel(),(p[1]+2.16)*4.833]
    result=least_squares(residual,[-45.,-2.14,65.,2.251,870,115,-.651],loss='soft_l1',f_scale=3.)
    p=result.x[:6]
    print('photo',result.x.round(3),'fov',np.degrees(2*np.arctan(h*.5/p[4])))
    print('pred', (view(p,world(result.x[6]))-[480-w*.5,0]).round(1))
    az=p[3]
    print('aim', (p[:3]+21*np.array([np.sin(az),0,np.cos(az)])).round(2),'rise',(360+p[5])/h-.5)
    for X,Y,j in [(515,544,-3.684),(730,526,-3.713),(911,510,-3.764),(1042,499,-3.799),(297,526,-3.766),(126,478,-3.759)]:
        u=unproject(p,X+480-w*.5,Y,1,j)
        print(X,Y,u.round(3))
    def wall(Q,P,xys):
        dx,dz=P-Q
        step=np.hypot(dx,dz)
        print('wall',step)
        for X,Y in xys:
            point=unproject(p,X+480-w*.5,Y,1,-3.71)
            a=np.array([p[0],p[2]])
            d=point[[0,2]]-a
            k=(dx*(Q[1]-a[1])-dz*(Q[0]-a[0]))/(dx*d[1]-dz*d[0])
            ray=p[:3]+k*(point-p[:3])
            along=(ray[[0,2]]-Q)@np.array([dx,dz])/step
            print(X,Y,round(float(along),3),round(float(ray[1]),3))
    wall(A,B,[(x,296) for x in (616,706,781,843,896,940,978,1012,1043,1070,1093,1114,1132,1150,1166,1180,1194,1206,1217)])
    wall(C,A,[(x,296) for x in (160,205,254,307,370,440,522,616)])
if __name__=='__main__':front(panels())
