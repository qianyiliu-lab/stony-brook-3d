"""Twelve original zodiac-inspired castings for an architectural model.

Dimensional and stylistic interpretation of a sequence of fountain spouts,
modeled from primitive volumes. No external artwork or scans are embedded.
Coordinates are metres, +Z toward the basin. Run from repository root with
Python, NumPy, SciPy, PyMCubes and fast-simplification.
"""
from majunga import Cast,tidy,preserve_faces,root
import base64,json,sys
import numpy as np,mcubes,fast_simplification as qem
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from math import pi,cos,sin
animals=('Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Ram','Monkey','Rooster','Dog','Pig')
rng=np.random.default_rng(2002)

class Fountain(Cast):
    # All dimensions within the definitions below are in mm.
    def __init__(self):
        super().__init__(.00283,(-.28,-.234,-.106),(.28,.315,.414))
    def clay(self,p,a,b,c):
        self.lump(np.array(p)*.001,a*.001,b*.001,c*.001)
    def sweep(self,p,r,shape=(1,1,1),k=5):
        self.line(np.array(p)*.001,np.array(r)*.001 if not np.isscalar(r) else r*.001,shape,k*.001)
    def cut(self,o):
        np.maximum(self.a,-o.a,out=self.a)
        o.a.fill(.031)
    def pack(self,key,limit):
        i,j,k=np.ogrid[tuple(slice(0,n) for n in self.shape)]
        i=i.astype('f')*.159;j=j.astype('f')*.168;k=k.astype('f')*.216
        self.a+=.00069*np.sin(i+np.cos(2*k))*np.cos(j+np.sin(k))
        self.a+=.00032*np.sin(i*3.81+np.cos(j*2.24))*np.cos(k*2.17)
        self.a=gaussian_filter(self.a,.48)
        v,f=mcubes.marching_cubes(self.a,0.)
        v,f=qem.simplify(v,f.astype('i4'),target_count=limit,agg=6.15)
        graph=coo_matrix((np.ones(f.size),(f.ravel(),f[:,[1,2,0]].ravel())),shape=(len(v),len(v)))
        n,component=connected_components(graph,directed=False)
        lengths=np.bincount(component)
        if n>1 and sorted(lengths)[-2]>14:
            print('  Loose parts',np.sort(lengths)[::-1][:5],flush=True)
        keep=component[f[:,0]]==lengths.argmax()
        vv,rev=np.unique(f[keep].ravel(),return_inverse=True)
        v=v[vv];f=rev.reshape(-1,3)
        p=self.base+v*self.step
        assert np.isfinite(p).all() and len(v)<65535
        # Intrinsic curvature and occlusion over three physical radii.
        occ=(self.a<0).astype('f')
        tint=np.zeros(len(v))
        for radius,weight in ((.006,.31),(.019,.41),(.053,.28)):
            stride=max(1,round(radius/self.step*.39))
            x=gaussian_filter(occ[::stride,::stride,::stride],radius/self.step/stride)
            tint+=weight*map_coordinates(x,(v/stride).T,order=1)
        a,b,c=p[f].transpose(1,0,2)
        fn=np.cross(b-a,c-a)
        if np.sum(a*fn)<0:
            fn=-fn;f=f[:,::-1]
        nn=np.zeros_like(p)
        for corner in range(3):np.add.at(nn,f[:,corner],fn)
        nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1,keepdims=True))
        t=np.clip(1.85-1.87*tint+.053*nn[:,1]+rng.normal(0,.044,len(v)),.091,1.75)
        raw=np.round(np.c_[p*48000,nn*32740,t*17000]).astype('<i2')
        preserve_faces(raw,f)
        raw,f=tidy(raw,f)
        preserve_faces(raw,f)
        assert not np.any(np.linalg.norm(raw[:,3:6].astype('f'),axis=1)<8000)
        print(key,len(v),len(f),p.min(0).round(3),p.max(0).round(3),flush=True)
        enc=lambda a:base64.b64encode(a.tobytes()).decode('ascii')
        return [key,enc(raw),enc(f.astype('<u2'))]

def sculpt(n):
    m=Fountain();sub=Fountain()
    def eyes(x,y,z,r,brow=1):
        # recessed sockets, lids and brows, slightly convergent eyeballs
        for s in [-1,1]:
            sub.clay((s*x,y,z),r*1.65,r*1.18,r*1.55)
        m.cut(sub)
        for s in [-1,1]:
            m.clay((s*x,y,z-r*.52),r,r*.94,r*1.23)
            m.clay((s*(x-r*.14),y+1,z+r*.58),.48*r,.58*r,.21*r)
            top=[(s*(x-r*1.51),y-1,z+.21*r),(s*(x-r*.24),y+r*.76,z+.34*r),(s*(x+r*.89),y+r*.73,z-r*.15),(s*(x+1.73*r),y+.01*r,z-.73*r)]
            low=[top[0],(s*(x-.47*r),y-.77*r,z+.37*r),(s*(x+.71*r),y-.74*r,z+.13*r),top[-1]]
            m.sweep(top,[.36*r,.32*r,.39*r,.18*r],k=1.3)
            m.sweep(low,[.28*r,.23*r,.26*r,.17*r],k=1.2)
            if brow:m.sweep([(s*(x-1.7*r),y+.87*r,z+.32*r),(s*x,y+1.51*r,z-.08*r),(s*(x+r*1.65),y+1.17*r,z-r*1.28)],[.44*r*brow,.61*r*brow,.14*r*brow],k=4)
    def ears(p,q,base,tip):
        for s in [-1,1]:
            a=np.array(p)*[s,1,1];b=np.array(q)*[s,1,1]
            m.sweep([a,.6*a+.4*b,b],[base,.83*base,tip],(1,1,.63),k=13)
            sub.sweep([.86*a+.14*b+[0,0,.65*base],.46*a+.54*b+[0,0,.38*base],.13*a+.87*b+[0,0,.36*tip]],[.68*base,.47*base,.47*tip],(1,1,.89))
        m.cut(sub)
    def nose(y,z,x=29,w=12,sz=36):
        m.clay((0,y,z-10),sz,.72*sz,.57*sz)
        for s in [-1,1]:
            m.clay((s*x,y,z-10),w*2.53,w*1.85,w*1.89)
            sub.sweep([(s*x,y,z+16),(s*(x-w*.37),y+3,z-w*.78)],[w,w*.65],(1,.77,1))
        m.cut(sub)
    def jaw(y,z,x=57,chin=26):
        m.sweep([(0,y-5,z-115),(0,y-29,z-42),(0,y-26,z-6)],[35,chin,chin*.78],(x/chin,1,1))
        for s in [-1,1]:
            m.sweep([(s*72,y+6,z-68),(s*(x-9),y,z-29),(s*28,y,z-7)],[16,14,9])
    def stud(p,q,n,ra,rb):
        for u in np.linspace(0,1,n):
            x,y,z=(np.array(p)*(1-u)+np.array(q)*u)
            r=(1-u)*ra+rb*u
            m.clay((x,y,z),r*.79,r*.92,r)
    # A rounded neck enters the backing plate in each casting.
    m.clay((0,-3,19),107,111,63)
    if n==0: # rat
        m.clay((0,9,97),117,123,115)
        m.sweep([(0,-24,117),(0,-46,201),(0,-65,267)],[101,72,33],(1,.83,1))
        ears((93,85,104),(137,132,95),45,49)
        for s in [-1,1]:
            m.clay((s*42,-60,235),38,35,38)
            m.clay((s*16,-81,253),14,22,12)
            for h in range(3):
                m.sweep([(s*37,-54-9*h,276),(s*69,-45-14*h,242),(s*91,-32-16*h,187)],[3,4,2],k=1)
        eyes(75,20,184,17,.5);nose(-54,290,12,6,19);jaw(-96,251,42,22)
    elif n==1: # ox
        m.clay((0,16,111),134,133,103)
        m.sweep([(0,19,155),(0,-61,243)],[102,78],(.91,.97,1))
        ears((100,22,105),(202,5,115),40,19)
        for s in [-1,1]:
            m.sweep([(s*83,100,97),(s*145,128,93),(s*193,147,119),(s*218,185,158),(s*209,225,198)],[42,32,25,16,3],k=11)
            stud((s*95,105,103),(s*136,123,101),6,41,31)
            m.clay((s*56,-58,246),53,49,48)
            m.sweep([(s*98,-1,160),(s*91,-46,184),(s*66,-95,239)],[32,31,19])
        m.clay((0,-72,261),100,47,41)
        eyes(91,37,191,19,1.4);nose(-52,302,63,15,64);jaw(-102,283,86,31)
    elif n==2: # tiger
        m.clay((0,7,96),143,149,121)
        ears((105,91,95),(151,157,114),49,16)
        for s in [-1,1]:
            m.clay((s*84,-41,152),66,72,55)
            m.clay((s*46,-54,217),62,47,64)
            for h in range(3):
                m.sweep([(s*21,-53-12*h,277),(s*54,-46-13*h,279),(s*84,-47-14*h,268),(s*100,-47-16*h,242)],[3,4,3,2],k=.84)
                m.sweep([(s*113,64-29*h,171),(s*145,51-31*h,137),(s*158,31-32*h,103)],[11,13,4],k=4)
        m.sweep([(0,26,177),(0,-26,248)],[48,35],(.79,.93,1))
        for h in range(3):
            y=72+21*h;z=202-12*h
            m.sweep([(-73,y+7,z-26),(-31,y+3,z-8),(0,y,z-4),(31,y+3,z-8),(73,y+7,z-26)],[4,6,7,6,4],k=1.7)
        eyes(65,13,209,18,1.4);nose(-33,284,25,9,31);jaw(-100,256,74,32)
    elif n==3: # rabbit
        m.clay((0,6,106),121,135,115)
        ears((72,92,91),(131,262,118),48,16)
        for s in [-1,1]:
            m.clay((s*68,-32,148),65,80,66)
            m.clay((s*35,-60,220),52,48,54)
            m.clay((s*13,-81,259),11,26,12)
            m.sweep([(s*61,-48,251),(s*83,-41,208),(s*113,-21,177)],[6,6,3])
        eyes(74,23,197,17,.89);nose(-45,273,12,6,23);jaw(-102,247,55,23)

    elif n==4: # dragon
        m.clay((0,6,96),122,128,122)
        m.sweep([(0,-6,128),(0,-53,231),(0,-41,289)],[91,65,50],(1.24,1,1))
        for s in [-1,1]:
            m.sweep([(s*53,93,115),(s*95,153,96),(s*155,188,96),(s*194,202,134),(s*174,166,174)],[40,27,22,16,4],k=7)
            m.sweep([(s*102,155,105),(s*92,199,125),(s*99,228,137)],[19,10,2])
            stud((s*92,151,102),(s*152,183,104),6,29,17)
            for h in range(4):
                y=81-43*h
                m.sweep([(s*82,y,125),(s*147,y-12,118),(s*(206-8*h),y+9,112),(s*(226-11*h),y+34,87)],[43,28,19,3],(1,.83,1))
                m.sweep([(s*117,y-11,169),(s*170,y-6,148),(s*190,y+7,128)],[8,7,3],k=1.2)
            m.sweep([(s*51,-39,310),(s*96,-29,284),(s*112,-49,260),(s*136,-104,241),(s*173,-118,197),(s*189,-99,162),(s*166,-82,151)],[16,14,12,11,9,8,4],k=2.3)
            m.sweep([(s*43,-22,291),(s*47,-54,255),(s*50,-80,287)],[16,12,4])
            m.sweep([(s*24,34,197),(s*68,76,192),(s*112,84,198),(s*124,105,173)],[17,22,14,5])
        for h in range(5):
            m.clay((0,-21+21*h,268-16*h),49,16,20)
        m.sweep([(0,-80,199),(0,-151,182),(0,-188,217)],[46,28,6])
        eyes(69,24,214,22,1.42);nose(-29,324,31,12,48);jaw(-97,276,65,25)
    elif n==5: # snake
        m.clay((0,18,94),123,126,124)
        m.sweep([(0,42,103),(0,3,168),(0,-58,273)],[111,103,43],(1.12,.88,1))
        for s in [-1,1]:
            m.sweep([(s*108,-16,118),(s*94,-44,193),(s*63,-71,238),(s*20,-79,279)],[22,16,13,8],k=2)
            m.sweep([(s*91,61,164),(s*105,23,176),(s*87,-4,205)],[16,21,12])
            m.sweep([(s*27,-82,262),(s*29,-103,258),(s*25,-129,253)],[8,6,3])
            for h in range(3):
                stud((s*(22+h*19),119-h*8,158-h*6),(s*(31+h*15),42-h*4,220-h*10),6,13,11)
        m.sweep([(0,-51,122),(0,-135,208),(0,-144,271)],[66,34,19],(1.45,.77,1))
        eyes(91,12,212,14,1);nose(-53,311,21,5,19)
    elif n==6: # horse
        m.clay((0,23,91),108,135,125)
        m.sweep([(0,83,146),(0,-48,261),(0,-66,294)],[77,54,51],(1,.96,1))
        ears((66,107,86),(93,219,125),37,9)
        for s in [-1,1]:
            m.clay((s*42,-64,277),45,52,53)
            m.sweep([(s*68,65,178),(s*93,22,159),(s*69,-41,203),(s*41,-72,243)],[28,36,31,27])
            for h in range(5):
                m.sweep([(s*(19+h*8),152-h*4,66),(s*(11+h*7),166-h*6,132),(s*(8+h*8),126-h*5,191),(s*(24+h*5),68-h*4,236)],[14,11,11,3],k=2)
        eyes(80,25,186,15,1.32);nose(-58,323,52,14,42);jaw(-102,306,53,24)
    elif n==7: # ram
        m.clay((0,16,117),111,127,108)
        m.sweep([(0,31,183),(0,-58,245)],[68,56])
        ears((86,51,106),(176,43,129),36,13)
        for s in [-1,1]:
            pts=[];radii=[]
            for t in np.linspace(0,1,23):
                a=t*1.61*pi-.14;radius=104-42*t*t
                x=134-radius*cos(a);y=26+radius*sin(a)
                pts.append((s*x,y,76+t*79));radii.append(46-34*t)
                if t>.19:m.clay(pts[-1],radii[-1]+3,radii[-1]+3,radii[-1]+4)
            m.sweep(pts,radii,k=6)
            for h in range(5):m.clay((s*(h*19+5),87+15*sin(h*1.33),201-h*6),21,21,22)
            m.sweep([(s*24,-82,213),(s*30,-138,195),(s*14,-193,225)],[26,19,5])
        eyes(71,26,197,16,1);nose(-60,291,26,8,35);jaw(-96,256,45,24)
    elif n==8: # monkey
        m.clay((0,13,88),122,138,116)
        ears((104,25,89),(140,27,117),44,42)
        m.clay((0,-52,195),101,72,69)
        for s in [-1,1]:
            m.clay((s*55,24,156),67,65,52)
            m.sweep([(s*17,41,199),(s*63,61,198),(s*99,49,173)],[19,16,8])
            m.sweep([(s*23,-29,241),(s*64,-49,241),(s*75,-76,221),(s*70,-95,218)],[11,10,8,3],k=1)
            for h in range(5):
                m.sweep([(s*99,88-h*25,141),(s*130,61-h*23,137),(s*121,31-h*26,152)],[14,11,3])
        eyes(49,12,202,19,.8);nose(-35,268,17,7,28);jaw(-96,247,73,24)
    elif n==9: # rooster
        m.clay((0,11,91),125,122,105)
        m.clay((0,16,147),98,87,82)
        m.sweep([(0,-5,169),(0,-32,254),(0,-68,332)],[68,36,6],(1,.91,1))
        m.sweep([(0,-42,156),(0,-117,249),(0,-126,307)],[54,26,7],(1.12,.67,1))
        for h in range(5):
            m.sweep([(0,85,55+29*h),(0,140+41*sin(h*.77),53+32*h),(0,174+56*sin(h*.83),43+36*h)],[22,28,7],(.62,1,1.16))
        for s in [-1,1]:
            m.sweep([(s*44,-57,173),(s*45,-144,193),(s*36,-158,213)],[34,29,17])
            m.clay((s*31,-15,248),12,9,16)
            for h in range(3):m.sweep([(s*81,51-31*h,141),(s*115,24-29*h,119),(s*142,7-39*h,78)],[24,19,4])
        eyes(74,32,185,22,1.24)
    elif n==10: # dog
        m.clay((0,6,91),135,136,124)
        m.sweep([(0,-26,167),(0,-41,229)],[83,65],(1.07,.8,1))
        for s in [-1,1]:
            m.sweep([(s*79,96,79),(s*148,77,99),(s*172,24,128),(s*161,-43,151),(s*146,-84,178)],[39,38,26,18,7],(1,1,1.58))
            m.clay((s*53,-48,217),43,51,59)
            m.sweep([(s*56,-68,254),(s*82,-91,225),(s*90,-84,194)],[14,18,9])
            for h in range(3):m.sweep([(s*127,75,109-h*12),(s*156,29,153-h*9),(s*151,-64,178-h*12)],[6,7,3],k=1)
        eyes(71,24,197,17,1);nose(-28,294,27,9,40);jaw(-97,258,68,25)
    elif n==11: # pig
        m.clay((0,4,99),143,142,121)
        ears((94,85,76),(167,174,135),56,12)
        for s in [-1,1]:
            m.clay((s*74,-43,141),76,83,74)
            m.sweep([(s*108,-29,189),(s*95,-59,217),(s*63,-87,237),(s*29,-92,254)],[11,9,6,3],k=1)
        m.sweep([(0,-2,152),(0,-39,258)],[83,51],(1.18,1,1))
        m.clay((0,-44,273),75,47,23)
        for s in [-1,1]:sub.clay((s*29,-42,291),13,18,22)
        m.cut(sub);eyes(85,24,196,15,1);jaw(-101,245,64,26)
    noz=[249,276,257,247,306,283,304,267,249,291,254,247][n]
    # Shared central bore for the brass outlet of the water jet.
    m.sweep([(0,-96,noz-77),(0,-102,noz)],[31,21],k=6)
    sub.sweep([(0,-102,noz+55),(0,-99,noz-35)],13,k=1)
    m.cut(sub)
    part=m.pack(animals[n],8450 if n in (2,4,7,9) else 6996)
    return part+[noz]
if __name__=='__main__':
    which=list(map(int,sys.argv[1:])) if len(sys.argv)>1 else range(12)
    data=[sculpt(k)for k in which]
    if len(data)==12:
        text='// Original castings. See woodland/zodiac.py\nwindow.WANG_FOUNTAIN='+json.dumps(data,separators=(',',':'))+';\n'
        dest=root/'zodiac.js';dest.write_text(text,'utf8')
        print('Wrote',dest,len(text),flush=True)

