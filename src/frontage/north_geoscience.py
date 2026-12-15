"""Reconstruct the ESS entrance geometry from local LAS, check against a geometric camera fit.
Source coordinates refer to the 960 × 720 view in north/ess1.url.
"""
from north_surfaces import *
from scipy.optimize import least_squares
def dome():
    q,u,v,a=local("ess")
    pick=(u>-10)&(u<-4)&(v>17)&(v<23)&(y>16)
    U,V,H=u[pick],v[pick],y[pick]
    sol=least_squares(lambda q:np.sqrt((U-q[0])**2+(V-q[1])**2+(H-q[2])**2)-q[3],[-7.1,20.23,16.84,2.2],loss='soft_l1',f_scale=.06)
    print(len(H),'dome points',sol.x, np.quantile(abs(sol.fun),[.5,.95]))
def view(pose,xyz):
    X,Y,Z,yaw,f,dy=pose
    a,b,c=(xyz-[X,Y,Z]).T
    s,t=np.sin(yaw),np.cos(yaw)
    d=a*s+c*t
    return np.column_stack([(s*c-t*a)/d*f+480,360+dy-b/d*f])
def unproject(p,X,Y,axis,val):
    x,h,z,yaw,f,dy=p
    s,t=np.sin(yaw),np.cos(yaw)
    r=(X-480)/f
    v=np.array([s-r*t,(360+dy-Y)/f,t+r*s])
    origin=np.array([x,h,z])
    return origin+v*(val-origin[axis])/v[axis]
def solve():
    data=np.asarray([
        [-2.23,13.84,12.14,441,253],
        [-2.23,12.51,12.14,441,276],
        [-2.23,1.994,12.14,441,425],
        [-2.23,-.813,12.14,441,463],
        [-2.23,13.82,-11.38,800,211],
        [-2.23,16.34,-11.38,800,165],
        [-2.23,16.34,-15.72,874,155],
        [-2.23,10.47,-11.38,800,283],
        [-2.23,1.96,-11.38,800,423],
        [15.196,13.83,12.14,278,171],
        [15.196,10.46,12.14,278,236],
        [15.196,3.47,12.14,278,367],
        [15.196,-.831,12.14,278,454],
        [15.22,16.497,14.47,238,124],
        [22.68,16.497,14.47,122,58],
        [-7.193,18.986,20.271,382,216],
        [15.34,-.734,-2.689,583,471],
        [17.838,-1.859,-5.075,611,504]
    ])
    def residual(p):
        return np.r_[(view(p,data[:,:3])-data[:,3:]).ravel(),(p[1]+.327)*9,p[5]*.086]
    sol=least_squares(residual,[33,-.33,-15,-1.086,660,73.68],loss='soft_l1',f_scale=3.)
    p=sol.x
    print(p,2*np.degrees(np.arctan(360/p[4])))
    print(np.column_stack([data[:,3:],view(p,data[:,:3])]).round(2))
    print('piers in east wall')
    print(np.array([unproject(p,u,253,0,-2.23) for u in (441,495,562,629,708,800)]).round(2))
    print('piers in north wall')
    print(np.array([unproject(p,u,253,2,12.14) for u in (441,384,337,278)]).round(2))
    print('stairs')
    print(np.array([unproject(p,u,v,1,y) for u,v,y in [(393,470,-.739),(360,499,-1.895),(577,472,-.739),(611,504,-1.895),(656,472,-1.895),(138,455,.19),(391,455,.19)]]).round(2))
    print('sign')
    print(np.array([unproject(p,u,v,0,-2.23) for u,v in ((476,407),(603,413))]))
    print('aim', np.array([p[0]+26*np.sin(p[3]),p[1]+26*p[5]/p[4],p[2]+26*np.cos(p[3])]))
def clearance():
    from scipy.optimize import minimize
    D=json.loads((root/'campus.json').read_text(encoding='utf8'))
    H=np.asarray(D['ground']).reshape(481,481)
    slots=[(i,j) for i in range(-222,-179,6) for j in range(0,31,6)]
    base=np.asarray([H[(j+1440)//6,(i+1440)//6]for i,j in slots])
    q,u,v,a=local('ess')
    c,s=math.cos(a),math.sin(a)
    rows=[];rhs=[]
    for u in np.arange(-2.4,31,.305):
        for v in np.arange(-7.6,7.38,.303):
            d=max(-2.574-v,u-15.055,0)
            if u<1.863 and v<-1.589:d=4
            if v>6.162 and u>14.735:continue
            x=-215.2+u*c-v*s;z=14+u*s+v*c
            U=math.floor(x/6)*6;V=math.floor(z/6)*6
            i=(U+1440)//6;j=(V+1440)//6
            f=(x-U)/6;g=(z-V)/6
            w=np.zeros(len(slots));b=0
            for dx,dz,t in ((0,0,1-f-g),(6,0,f),(0,6,g)) if f+g<1 else ((6,6,f+g-1),(6,0,1-g),(0,6,1-f)):
                b+=H[j+dz//6,i+dx//6]*t
                if (U+dx,V+dz) in slots:w[slots.index((U+dx,V+dz))]=t
            target=-.84-1.171*min(1,d/2.673)
            if u>22:target+=.019*(u-22)
            if b>target:
                rows.append(w);rhs.append(target-b)
    A=np.vstack(rows)
    b=np.asarray(rhs)
    ans=minimize(lambda x: np.dot(x,x)+np.dot(x,-.31*np.ones_like(x)),np.full(len(base),-.6),constraints={'type':'ineq','fun':lambda x:b-A@x},method='SLSQP',bounds=[(-.98,0)]*len(base))
    print(ans.success, np.max(A@ans.x-b))
    print([(int(X),int(Z),round(h,3),round(d,3)) for (X,Z),h,d in zip(slots,base+ans.x,ans.x) if -d>.001])
if __name__=='__main__':
    dome()
    solve()
    clearance()
