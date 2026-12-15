"""Recess only the ESS paved flight/landing footprints relative to the 6 m terrain.
The three nested forecourts are derived from the on-site laser strip.
"""
from north_surfaces import *
from scipy.optimize import minimize
def limit(U,V):
    # Lower urban court, stairs to the west and south. Omit green interior
    # entirely: its base remains the original field with the measured slope.
    if U<-1.476 or U>46.218 or V<-52.274 or V>-12.526:return None
    if U<24.337 and V<-13.232:
        d=max(-49.255-V,min(U-5.831,-15.194-V),U-20.993,0.)
        if U<14.861 or V>-23.157 or V<-43.831:
            return -2.058-min(1.,d/2.996)*1.027
    if (24.05<U<35.77 and -23.114<V<-13.263) or (13.395<U<35.72 and -51.3<V<-43.854):
        return -3.11
    if U>35.51 and -34.04<V<-13.239:
        d=max(38.648-U,-29.411-V,0.)
        return -2.168-min(1.,d/3.043)*1.003
    if 35.35<U<43.412 and -43.443<V<-34.332:
        return -3.846
    return None
def solve():
    D=json.loads((root/'campus.json').read_text(encoding='utf8'))
    H=np.asarray(D['ground']).reshape(481,481)
    slots=[(i,j) for i in range(-222,-149,6) for j in range(-42,19,6)]
    base=np.asarray([H[(j+1440)//6,(i+1440)//6]for i,j in slots])
    q,u,v,a=local('ess')
    c,s=math.cos(a),math.sin(a)
    rows=[];rhs=[]
    for u in np.arange(-1.44,46.23,.33):
        for v in np.arange(-52.226,-12.725,.321):
            y=limit(u,v)
            if y is None:continue
            x=-215.2+u*c-v*s;z=14+u*s+v*c
            U=math.floor(x/6)*6;V=math.floor(z/6)*6
            i=(U+1440)//6;j=(V+1440)//6
            f=(x-U)/6;g=(z-V)/6
            w=np.zeros(len(slots));b=0
            for dx,dz,t in ((0,0,1-f-g),(6,0,f),(0,6,g)) if f+g<1 else ((6,6,f+g-1),(6,0,1-g),(0,6,1-f)):
                b+=H[j+dz//6,i+dx//6]*t
                if (U+dx,V+dz) in slots:w[slots.index((U+dx,V+dz))]=t
            if b>y:
                rows.append(w);rhs.append(y-b)
    A=np.vstack(rows)
    b=np.asarray(rhs)
    pick=A.max(axis=0)>0;A=A[:,pick]
    size=A.shape[1]
    ans=minimize(lambda x: np.dot(x,x)+np.dot(x,-.34*np.ones_like(x)),np.full(size,-.74),constraints={'type':'ineq','fun':lambda x:b-A@x,'jac':lambda x:-A},jac=lambda x:2*x-.34,method='SLSQP',bounds=[(-1.72,0)]*size)
    assert ans.success or np.max(A@ans.x-b)<1e-6
    samples=[[int(X),int(Z),round(float(h),3)] for (X,Z),h,d in zip(np.asarray(slots)[pick],base[pick]+ans.x,ans.x) if -d>.001]
    print('geoscience slabs',len(samples),'lowering',round(float(ans.x.min()),3))
    print(samples)
    (here/'ess_cut.json').write_text(json.dumps(samples,separators=(',',':')),encoding='utf8')
if __name__=='__main__':solve()
