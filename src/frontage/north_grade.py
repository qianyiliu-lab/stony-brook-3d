"""Constrained clearance for the Simons stairs on the 6 m terrain grid.
The stepped, hard-scape walk plane replaces the original smoothed grade.
"""
from pathlib import Path
import numpy as np, json
from scipy.optimize import minimize,linprog
root=Path(__file__).resolve().parents[1]
D=json.loads((root/'campus.json').read_text(encoding='utf8'))
h=np.asarray(D['ground']).reshape(481,481)
slots=[(i,j) for i in np.arange(-324,-305,6) for j in np.arange(-84,-71,6)]+[(-324,-66),(-318,-66),(-312,-66)]
base=np.asarray([h[int((j+1440)/6),int((i+1440)/6)]for i,j in slots])
a=-.194;c=np.cos(a);s=np.sin(a)
def point(u,v):
    x=-338+u*c-v*s;z=-90.1+u*s+v*c
    U=int(np.floor(x/6))*6;V=int(np.floor(z/6))*6
    i=(U+1440)//6;j=(V+1440)//6
    f=(x-U)/6;g=(z-V)/6
    w=np.zeros(len(slots));b=0
    for dx,dz,t in ((0,0,1-f-g),(6,0,f),(0,6,g)) if f+g<1 else ((6,6,f+g-1),(6,0,1-g),(0,6,1-f)):
        b+=h[j+dz//6,i+dx//6]*t
        if (U+dx,V+dz) in slots:w[slots.index((U+dx,V+dz))]=t
    return w,b
rows=[];RHS=[]
def sample(l,r,t,b,fn):
    for u in np.arange(l,r,.289):
        for v in np.arange(t,b,.292):
            P,y=point(u,v);cap=fn(u,v)
            if cap<y:rows.append(P);RHS.append(cap-y)
sample(20.52,26.89,14.35,17.921,lambda u,v:-2.428-(v-14.612)*.334)
sample(20.52,26.89,17.921,19.503,lambda u,v:-3.513)
sample(20.52,26.89,19.503,23.731,lambda u,v:-3.513-(v-19.461)*.347)
sample(9.45,19.39,14.21,21.241,lambda u,v:-5.239)
sample(9.45,20.34,21.291,23.8,lambda u,v:-5.289+.34*max(0,(u-13.95)/6.37))
sample(21.1,26.95,23.711,24.951,lambda u,v:-4.913)
A=np.vstack(rows)
b=np.asarray(RHS)
ans=minimize(lambda x: np.dot(x,x)+np.dot(x,-.5*np.ones_like(x)),np.full(len(base),-1.3),constraints={'type':'ineq','fun':lambda x:b-A@x},method='SLSQP',bounds=[(-2.5,0)]*len(base))
print(ans.success, np.max(A@ans.x-b))
print([(int(X),int(Z),round(h,3),round(d,3)) for (X,Z),h,d in zip(slots,base+ans.x,ans.x) if -d>.001])
