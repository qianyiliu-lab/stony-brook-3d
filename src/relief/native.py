"""Shared metre coordinates for native/interactive scenes, including mesh diagonals."""
from math import sin,cos,hypot,atan2
from array import array
from base64 import b64decode
import sys
class Ground:
    def __init__(self,data):
        r=data['R']
        self.tiles=[]
        for x,z,E,S,d,parent,stream in [[-r,-r,r,r,data['step'],-1,data['ground']],*data.get('relief',[])]:
            n,m=round((E-x)/d)+1,round((S-z)/d)+1
            if parent!=-1:
                vals=array('h')
                vals.frombytes(b64decode(stream))
                if sys.byteorder=='big':vals.byteswap()
                h=array('f',(i*.001 for i in vals))
            else:h=stream
            assert len(h)==n*m
            self.tiles.insert(0,(x,z,E,S,d,n,m,h,parent))
        self.info=data.get('siteSurvey',{})
    def __call__(self,x,z):
        for a,b,c,e,d,n,m,h,parent in self.tiles:
            if parent!=-1 and not(a<=x<=c and b<=z<=e):continue
            u=min(n-1.000001,max(0.,(x-a)/d))
            v=min(m-1.000001,max(0.,(z-b)/d))
            i=int(u)+n*int(v);u%=1.;v%=1.
            if u+v<=1.:return h[i]+u*(h[i+1]-h[i])+v*(h[i+n]-h[i])
            return h[i+n+1]+(1.-u)*(h[i+n]-h[i+n+1])+(1.-v)*(h[i+1]-h[i+n+1])
    @staticmethod
    def project(u,v,x=93,z=-46,a=.157):
        return x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)
    @staticmethod
    def local(x,z,ex=93,ez=-46,rot=.157):
        return (x-ex)*cos(rot)+(z-ez)*sin(rot),(z-ez)*cos(rot)-(x-ex)*sin(rot)
    def street(self,x,z):
        S=self.info
        if not S:return self(x,z)
        if 53<x<158 and -109<z<-4:
            u,v=self.local(x,z)
            for axis,k,lo,hi,d,n,h,end in S['flights']:
                a,b=(u,v) if axis=='u' else (v,u)
                t=(a-k)/d
                if lo<=b<=hi and -.015<=t<1.002:
                    return h+(end-h)*min(n,max(0,int(t*n//1)+1))/n+.006
            for e,top,low,lo,hi in S['steps']:
                if lo<=u<hi and e-.17<=v<=e+.67:return top+.036
            if any(l<=u<=r and t<=v<=b for l,r,t,b,*_ in S.get('pours',[])):
                base=self(x,z)+.0235
                for axis,a,lo,hi,d,n,top,end in S['flights'][1:]:
                    if not lo-.008<=u<=hi+.008:continue
                    near=v>=a-.0001
                    delta=v-a if near else a+d-v
                    if -.0001<=delta<=.697:
                        t=max(0.,delta/.697);t=t*t*(3.-2.*t)
                        return max(base-.008,(top if near else end)*(1.-t)+base*t)
                return base
        if 96<x<237 and -50<z<65:
            for a,b,y,r in [S['a'],S['b']]:
                if hypot(x-a,z-b)<r:return y
            p,q=S['a'],S['b']
            u,v=self.local(x,z,p[0],p[1],atan2(q[1]-p[1],q[0]-p[0]))
            if 17.8<u<121.6 and abs(v)<5.32:
                stairs=dict(S['brookStairs'])
                for j,((a,h),(b,k)) in enumerate(zip(S['brook'],S['brook'][1:])):
                    if a<=u<b:
                        t=(u-a)/(b-a)
                        if j in stairs:t=(int(t*stairs[j])+1)/stairs[j]
                        return h+(k-h)*t+.004
                return S['brook'][-1][1]+.004
        return self(x,z)
