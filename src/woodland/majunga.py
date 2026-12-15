"""Original approximate skeletal reconstruction for the Administration atrium.
Axes +x tailwards, +y upwards. A gallery illustration, not a scientific scan.
Python 3.10, numpy, scipy, PyMCubes 0.1.6 and fast-simplification 0.2.0.
"""
from pathlib import Path
import sys, math, json, base64
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'deps'))
import numpy as np,mcubes,fast_simplification as qem
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
R=np.random.default_rng(12052)
A=lambda *a:np.array(a,float)
packed=[]
def preserve_faces(raw,faces):
    """Keep surface triangles after packing at 0.125 mm per coordinate.

    A few fine teeth and rib details would otherwise have identical endpoints.
    Move only a shared vertex of a submillimetre sliver by one quantum, along
    the tangent plane and without collapsing any surrounding triangle.
    """
    xyz=raw[:,:3].astype('i8')
    shifts=np.indices((3,3,3)).reshape(3,-1).T-1
    shifts=shifts[np.sum(shifts**2,axis=1)>0]
    def zeros():
        p,q,r=xyz[faces].transpose(1,0,2)
        return np.flatnonzero(np.all(np.cross(q-p,r-p)==0,axis=1))
    for _ in range(10):
        bad=zeros()
        if not len(bad):break
        for k in bad:
            if np.any(np.cross(*np.diff(xyz[faces[k]],axis=0))):continue
            choices=[]
            for pt in faces[k]:
                ix=faces[np.any(faces==pt,axis=1)]
                tri=xyz[ix][None,:,:,:]+shifts[:,None,None,:]*(ix==pt)[None,:,:,None]
                a=tri[:,:,1]-tri[:,:,0];b=tri[:,:,2]-tri[:,:,0]
                count=np.all(np.cross(a,b)==0,axis=2).sum(axis=1)
                n=raw[pt,3:6].astype(float)/32740
                score=count*100+np.sum(shifts**2,axis=1)+np.abs(shifts@n)*.8
                best=score.argmin()
                choices.append((score[best],pt,best))
            _,pt,j=min(choices)
            xyz[pt]+=shifts[j]
    assert not len(zeros())
    raw[:,:3]=xyz
    return raw
def tidy(raw,faces):
    """Remove back-to-back coincident facets and separate any fused edges."""
    _,rev,n=np.unique(np.sort(faces,axis=1),axis=0,return_counts=True,return_inverse=True)
    faces=faces[n[rev.reshape(-1)]==1].astype('i4')
    def edges():
        pairs=np.stack((faces.ravel(),faces[:,[1,2,0]].ravel()),axis=1)
        return np.unique(np.sort(pairs,axis=1),axis=0,return_counts=True)
    pairs,num=edges()
    for a,b in pairs[num>2]:
        rows=np.flatnonzero(np.isin(faces,[a,b]).sum(axis=1)==2)
        forward=[];reverse=[]
        for j in rows:
            f=np.roll(faces[j],-int(np.flatnonzero(faces[j]==a)[0]))
            (forward if f[1]==b else reverse).append((j,f[2] if f[1]==b else f[1]))
        assert len(forward)==len(reverse)==2
        # Pair opposite directed edges on the side with closest incident tips.
        a0,b0=min(((u,v)for u in forward for v in reverse),key=lambda pair:
            np.linalg.norm(raw[pair[0][1],:3].astype(float)-raw[pair[1][1],:3]))
        (i,x),(j,y)=a0,b0
        mid=(raw[a].astype(float)+raw[b])*.5
        mid[:3]+=.078*((raw[x,:3].astype(float)+raw[y,:3])*.5-mid[:3])
        mid[3:6]*=32740/np.linalg.norm(mid[3:6])
        h=len(raw)
        raw=np.vstack((raw,np.round(mid).astype('<i2')))
        faces[i]=a,h,x;faces[j]=b,h,y
        faces=np.vstack((faces,[[h,b,x],[h,a,y]]))
    assert (edges()[1]==2).all()
    keep,inv=np.unique(faces.ravel(),return_inverse=True)
    return raw[keep],inv.reshape(-1,3)
class Cast:
    def __init__(self,dx,lower,upper):
        self.base=np.array(lower)
        self.step=dx
        self.shape=np.ceil((np.array(upper)-self.base)/dx).astype('i4')+1
        self.a=np.full(self.shape,.031,'f')
    def piece(self,p,q,ra,rb=None,shape=(1,1,1),k=.0055):
        p,q=np.asarray(p),np.asarray(q)
        shape=np.asarray(shape)
        if rb is None:rb=ra
        rad=shape*max(ra,rb)+k+.009
        b=np.maximum(0,np.floor((np.minimum(p,q)-rad-self.base)/self.step).astype('i4'))
        t=np.minimum(self.shape,np.ceil((np.maximum(p,q)+rad-self.base)/self.step).astype('i4')+1)
        if np.any(t<=b):return
        xyz=[((np.arange(b[i],t[i])*self.step+self.base[i]-p[i])/shape[i]).astype('f4').reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)]
        delta=(q-p)/shape
        f=np.clip(sum(x*d for x,d in zip(xyz,delta))/max(float(delta@delta),1e-10),0,1)
        d=np.sqrt(sum((x-f*r)**2 for x,r in zip(xyz,delta)))-ra-f*(rb-ra)
        g=self.a[tuple(slice(i,j)for i,j in zip(b,t))]
        h=np.maximum(k-np.abs(d-g),0)
        g[:]=np.minimum(g,d)-.25*h*h/max(k,1e-8)
    def lump(self,p,x,y,z):
        self.piece(p,p,x,x,(1,y/x,z/x))
    def line(self,points,width,shape=(1,1,1),k=.0055):
        if np.isscalar(width):width=[width]*len(points)
        assert len(points)==len(width)
        for p,q,x,y in zip(points,points[1:],width,width[1:]):self.piece(p,q,x,y,shape,k)
    def export(self,part,limit):
        # Non-uniform striae and small interruptions break the additive sweeps.
        x,y,z=np.ogrid[tuple(slice(0,i)for i in self.shape)]
        x=x.astype('f')*self.step;y=y.astype('f')*self.step;z=z.astype('f')*self.step
        self.a+=.0019*np.sin(x*117+np.cos(z*67))*np.cos(y*83+np.sin(z*43))
        self.a+=.00158*np.sin(x*178+np.cos(y*234))*np.cos(z*209+np.sin(x*29))
        self.a+=R.normal(0,self.step*.094,self.a.shape).astype('f')
        self.a=gaussian_filter(self.a,.469)
        v,f=mcubes.marching_cubes(self.a,0.)
        if len(f)>limit:
            v,f=qem.simplify(v,f.astype('i4'),target_count=limit,agg=5.9)
        graph=coo_matrix((np.ones(f.size),(f.ravel(),f[:,[1,2,0]].ravel())),shape=(len(v),len(v)))
        _,component=connected_components(graph,directed=False)
        keep=component[f[:,0]]==np.bincount(component).argmax()
        ix,reindex=np.unique(f[keep].ravel(),return_inverse=True)
        v=v[ix];f=reindex.reshape(-1,3)
        p=self.base+self.step*v
        # AO estimated at three scales from occupied voxels.
        occ=(self.a<0).astype('f')
        shade=np.zeros(len(p))
        for sigma,weight in [(.019,.56),(.058,.82),(.143,.71)]:
            stride=max(1,round(sigma/self.step*.43))
            a=gaussian_filter(occ[::stride,::stride,::stride],sigma/self.step/stride)
            shade+=weight*map_coordinates(a,(v/stride).T,order=1)
        tint=np.clip(1.46-shade,.19,1.21)*R.uniform(.79,1.102,len(p))
        tint*=.94+.11*np.sin(p[:,0]*13+p[:,1]*14)+.04*np.cos(p[:,0]*72+p[:,2]*48)
        a,b,c=p[f].transpose(1,0,2)
        face=np.cross(b-a,c-a)
        if np.sum(face*a)<0:
            f=f[:,::-1];face=-face
        n=np.zeros_like(p)
        for k in range(3):np.add.at(n,f[:,k],face)
        n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-14)
        if part=='Skull and dentition':
            # Rotate about the occiput. The display projects slightly downwards.
            a=.071
            c,s=math.cos(a),math.sin(a)
            pitch=np.array([[c,s,0],[-s,c,0],[0,0,1]])
            hinge=np.array([-1.987,2.151,0.])
            p=(p-hinge)@pitch+hinge
            n=n@pitch
        print(part,len(p),len(f),'bounds',p.min(0).round(3),p.max(0).round(3),flush=True)
        assert len(p)<65535 and np.isfinite(p).all()
        raw=np.round(np.c_[p*8000,n*32740,tint*17000]).astype('<i2')
        preserve_faces(raw,f)
        raw,f=tidy(raw,f)
        enc=lambda arr:base64.b64encode(arr.tobytes()).decode('ascii')
        packed.append([part,enc(raw),enc(f.astype('<u2'))])

def skull():
    b=Cast(.003,[-2.94,1.652,-.286],[-1.81,2.368,.286])
    carve=Cast(b.step,b.base,[-1.81,2.368,.286])
    for s in [-1,1]:
        def bone(sequence,width,shape=(1,1,1)):
            lower=sequence[0][1]<=2.033
            b.line([(x,y+min(0,x+2.031)*.086*lower,s*z)for x,y,z in sequence],width,shape)
        bone([(-2.801,2.064,.029),(-2.782,2.098,.077),(-2.698,2.133,.097),(-2.565,2.144,.095),
              (-2.413,2.211,.107),(-2.291,2.233,.133),(-2.204,2.211,.147),(-2.059,2.209,.129),(-1.987,2.164,.064)],
             [.026,.037,.031,.037,.046,.056,.052,.043,.043])
        bone([(-2.801,2.066,.025),(-2.72,2.061,.089),(-2.545,2.083,.115),(-2.398,2.105,.143),(-2.243,2.067,.168),(-2.09,2.059,.136),(-1.995,2.054,.099)],
             [.035,.042,.043,.032,.027,.029,.045],(1,.81,.62))
        bone([(-2.565,2.15,.101),(-2.589,2.09,.109)],[.018,.021])
        bone([(-2.366,2.214,.126),(-2.351,2.152,.143),(-2.334,2.083,.161)],[.045,.023,.027])
        bone([(-2.184,2.197,.151),(-2.156,2.117,.144),(-2.133,2.051,.143)],[.041,.031,.026])
        bone([(-2.035,2.2,.118),(-2.016,2.14,.142),(-2.027,2.02,.123)],[.039,.029,.041])
        bone([(-2.013,2.094,.097),(-1.989,2.02,.1),(-2.057,1.969,.122)],[.034,.046,.035])
        bone([(-2.033,2.012,.136),(-2.189,1.987,.138),(-2.422,1.912,.139),(-2.639,1.839,.081),(-2.756,1.844,.022)],
             [.03,.036,.035,.042,.041],(1,1,.78))
        bone([(-2.759,1.858,.019),(-2.624,1.872,.087),(-2.434,1.949,.128),(-2.269,1.979,.128)],[.033,.035,.021,.034])
        bone([(-2.389,2.209,.125),(-2.297,2.231,.036),(-2.192,2.225,.052)],[.045,.053,.042])
        # Reconstruct thin plates of the maxilla, paired nasal and jugal.
        bone([(-2.771,2.084,.075),(-2.59,2.117,.106),(-2.438,2.154,.14),(-2.384,2.194,.125)],
             [.038,.049,.049,.06],(1.41,1.163,.517))
        bone([(-2.687,2.136,.092),(-2.53,2.172,.121),(-2.424,2.232,.115),(-2.271,2.24,.105)],
             [.024,.039,.036,.043],(1.25,1.04,.79))
        bone([(-2.802,2.051,.039),(-2.748,2.053,.082),(-2.61,2.069,.121),(-2.522,2.081,.129)],
             [.03,.043,.042,.034],(1.21,.86,.54))
        # Add a scalloped lower margin and medial bone around the lateral fenestra.
        bone([(-2.21,2.071,.175),(-2.289,2.082,.174),(-2.391,2.114,.168),(-2.541,2.095,.143)],
             [.024,.026,.017,.022],(1,.7,.515))
        bone([(-2.404,2.232,.139),(-2.291,2.229,.153),(-2.186,2.194,.159),(-2.081,2.211,.144)],
             [.049,.045,.034,.047],(1,.79,.557))
        bone([(-2.117,2.207,.137),(-2.039,2.204,.143),(-2.011,2.153,.133),(-2.006,2.065,.119)],
             [.03,.037,.043,.049],(1.036,1.376,.828))
        bone([(-2.404,2.094,.067),(-2.25,2.102,.051),(-2.143,2.139,.032),(-2.016,2.106,.078)],
             [.02,.019,.024,.036])
        bone([(-2.386,2.102,.168),(-2.362,2.17,.158),(-2.358,2.232,.143)],
             [.024,.02,.023],(1,.81,.49))
        # Bony arch at the lacrimal. Keep the orbit almost round, with a
        # posterior shelf rather than a uniform ring.
        bone([(-2.361,2.225,.142),(-2.349,2.167,.157),(-2.35,2.121,.16),(-2.31,2.083,.167)],
             [.038,.03,.022,.017],(1.274,1,.82))
        bone([(-2.212,2.223,.141),(-2.177,2.156,.167),(-2.196,2.101,.17),(-2.224,2.073,.159)],
             [.038,.022,.017,.022],(1.374,1,.81))
        # A long paired dentary crease terminates in the recurved chin.
        bone([(-2.771,1.844,.044),(-2.676,1.833,.087),(-2.55,1.865,.117),(-2.375,1.928,.139),(-2.151,1.982,.142)],
             [.038,.049,.051,.029,.028],(1,.857,.716))
        bone([(-2.759,1.832,.048),(-2.702,1.804,.091),(-2.571,1.834,.125),(-2.471,1.871,.131),(-2.279,1.939,.143)],
             [.03,.014,.019,.014,.017],(1,1,.65))
        bone([(-2.282,1.972,.131),(-2.169,1.975,.152),(-2.051,1.98,.137),(-2.011,2.026,.133)],
             [.024,.057,.043,.037],(1,.637,.614))
        # Paired pneumatic openings recessed in the broad bone sheets.
        carve.line([[-2.735,2.119,.117*s],[-2.703,2.12,.104*s],[-2.649,2.126,.118*s]],
                   [.012,.024,.012],(1,.697,3.22))
        carve.line([[-2.532,2.132,.12*s],[-2.427,2.146,.142*s],[-2.409,2.19,.136*s]],
                   [.012,.032,.013],(1.111,.895,2.22))
        carve.line([[-2.631,2.113,.147*s],[-2.513,2.144,.164*s],[-2.418,2.189,.179*s]],
                   [.018,.029,.03],(1,.947,1.10))
        carve.line([[-2.535,1.865,.161*s],[-2.47,1.881,.147*s],[-2.334,1.918,.141*s],[-2.275,1.948,.143*s]],
                   [.004,.011,.014,.005],(1,.637,2.36))
        for j in range(13):
            t=j/12
            x=-2.767+.369*t;z=.071+.093*t**.761
            y=2.045+.034*t
            b.lump((x,y+.004,s*(z-.012)),.021,.023,.02)
            if j<11:
                carve.lump((x,y+.036+.009*math.sin(4.4*j),s*(z+.012)),.004,.005,.016)
            # Very fine, nonparallel channels break the smooth highlight.
            if j%2==0:
                carve.line([[x,2.094+.035*t,s*z],[x+.024,2.102+.043*t,s*(z+.005)]],[.0028,.0037],(1,1,1.3),.001)
        # Recurved teeth taper separately at the roots, mid crown and tips.
        for j in range(15):
            t=j/14;u=-2.768+.423*t
            y=2.052+.031*t;z=.068+.078*t**.706
            length=.064+.038*math.sin(t*3.135)+.009*math.sin(j*5.197)
            b.line([(u,y,s*z),(u-.002,y-.478*length,s*(z-.004)),(u+.003,y-length*.763,s*(z-.007)),
                    (u+.019,y-length,s*(z-.01))],[.0149,.0121,.008,.0018],(1,1,.84),.0007)
            if j==14:continue
            x=-2.715+.397*t;y=1.869+.134*t-.015*math.sin(t*3.17)+min(0,x+2.031)*.086
            z=.056+.072*t**.66
            length=.052+.018*math.sin(3*t)+.006*math.sin(4.49*j)
            b.line([(x,y,s*z),(x-.003,y+length*.423,s*(z-.005)),(x+.009,y+length,s*(z-.011))],
                   [.013,.01,.0016],(1,1,.86),.0007)
        for j in range(31):
            t=j/31;x=-2.711+.63*t
            y=2.141+.084*math.sin(min(1.,t*1.27)*math.pi*.66)+.044*math.sin(math.pi*(t-.15)*1.71)
            z=.074+.07*math.sin(t*2.56)
            b.lump([x,y,s*z],.013+.006*math.sin(4.331*j),.01+.004*math.sin(3.28*j),.015)
            if j<18:
                z=.081+.065*math.sin(t*2.97)
                carve.lump((x,1.848+.15*t+min(0,x+2.031)*.086+.009*math.cos(2.13*j),s*(z+.02)),.0046,.0035,.023)
    np.maximum(b.a,-carve.a,out=b.a)
    b.lump([-2.311,2.251,.004],.062,.059,.054)
    b.lump([-1.987,2.155,0],.076,.083,.103)
    b.line([[-2.392,2.235,0],[-2.502,2.191,0],[-2.717,2.128,0],[-2.786,2.106,0]],[.049,.032,.034,.028],(1,.889,1.51))
    for i in range(-3,4):
        b.lump([-2.321+i*.009,2.29+.008*math.cos(i),-.015],.017,.011,.026)
    b.export('Skull and dentition',46800)

def torso():
    b=Cast(.0061,[-2.22,.718,-.51],[.422,2.357,.51])
    heights=PchipInterpolator([-2.11,-1.891,-1.577,-1.31,-.93,-.29,.01,.29],[2.13,2.122,1.986,1.782,1.829,1.817,1.742,1.73])
    for j,x in enumerate(np.linspace(-2.046,.19,24)):
        y=float(heights(x));slope=float(heights(x+.01)-heights(x-.01))/.02
        b.piece([x-.04,y-slope*.04,0],[x+.04,y+slope*.04,0],.043,.038)
        b.lump([x-.032,y-slope*.032,0],.018,.053,.055)
        b.lump([x+.036,y+slope*.036,0],.019,.052,.057)
        b.piece([x,y+.021,0],[x+.014,y+.17-.06*(x< -1.4),0],.039,.018,(1,.87,.614))
        for s in [-1,1]:
            b.piece([x,y+.042,0],[x+.038,y+.077,s*.115],.023,.016)
            if x< -1.33:b.piece([x,y-.025,.012*s],[x+.046,y-.09,s*.061],.027,.01)
    for s in [-1,1]:
        for j in range(13):
            t=j/12;x=-1.34+1.119*t;y=float(heights(x))
            w=.048+.317*math.sin(math.pi*(.121+.866*t))**.61
            d=.596+.11*math.sin(t*4.1)-.34*t*t
            pts=[]
            for u in np.linspace(0,1,10):
                pts.append([x+.103*u+.037*math.sin(u*3.4),y+.052-d*u**1.66,
                    s*(.061+w*math.sin(math.pi*(u*.833+.053))**.72-.12*u**3)])
            pts[0]=[x,y+.028,.038*s]
            b.line(pts,np.linspace(.0241,.0098,len(pts)),(1,1,.82))
        b.line([(-.353,1.78,s*.069),(-.213,1.731,s*.126),(.021,1.718,s*.167),(.241,1.683,s*.152)],
               [.042,.092,.105,.057],(1.12,1,.46))
        b.line([(-.127,1.692,s*.148),(-.094,1.477,s*.162),(-.207,1.212,s*.087)], [.063,.036,.067],(.762,1,.82))
        b.line([(.133,1.701,s*.149),(.206,1.527,s*.145),(.331,1.342,s*.071)], [.074,.046,.038])
        b.line([(-.97,1.88,s*.281),(-1.191,1.561,s*.337),(-1.311,1.369,s*.334),(-1.394,1.244,s*.168)],
               [.05,.059,.098,.084],(1.14,1,.69))
        b.piece([-1.394,1.236,.181*s],[-1.379,1.243,.037*s],.071,.043)
        b.line([(-1.316,1.379,.343*s),(-1.26,1.357,.372*s),(-1.073,1.208,.417*s)], [.043,.028,.029])
        for h in [-1,1]:
            b.piece([-1.083,1.236+h*.016,.41*s],[-1.153,1.112+h*.009,.405*s],.015,.012)
        for h in range(4):
            b.piece([-1.15,1.123,s*.407],[-1.2+.019*h,1.081,s*(.368+.017*h)],.012,.006)
    b.export('Vertebrae, shoulder and rib cage',43700)
def leg(s):
    b=Cast(.0047,[-.722,-.044,-.495],[.592,1.806,.495])
    lead=-.199 if s==1 else .22
    hip=A(0,1.671,.189*s)
    knee=A(-.259+lead*.42,1.023,.276*s)
    heel=A(.027+lead,.312,.287*s)
    ankle=A(-.021+lead,.088,.304*s)
    def shaft(p,q,r):
        mid=p*.54+q*.46
        mid[0]-=.029
        b.line([p,mid,q],[r*1.132,.671*r,r])
        for origin in [p,q]:
            for d in [-1,1]:
                b.lump(origin+A(d*.034,0,s*.01),r*.923,r*.926,r*1.126)
    shaft(hip,knee,.067)
    shaft(knee,heel,.052)
    b.piece(knee+A(.038,.019,s*.07),heel+A(.038,.011,s*.049),.021,.013)
    for j in [-1,0,1]:
        delta=A(.008,.011,j*.031*s)
        b.line([heel+delta,ankle+delta],[.022,.019])
        toe=ankle+delta
        for k in range(4):
            end=toe+A(-.077*(1-.312*abs(j))-.009*(k==3),-.029 if k==0 else -.006,j*.033*s)
            b.piece(toe,end,.027-.0035*k,.022-.002*k)
            b.lump(toe,.028,.026,.03)
            toe=end
        b.line([toe,toe+A(-.039,.008,.002),toe+A(-.074,-.028,.01)],[.0145,.011,.002])
    b.export('Hind limb '+str(s),11600)
def tail():
    b=Cast(.006,[.052,.815,-.444],[3.763,1.974,.316])
    cy=PchipInterpolator([.121,.547,1.25,2.1,2.995,3.58],[1.733,1.638,1.48,1.281,1.089,1.167])
    pos=lambda x:A(x,float(cy(x)),.11*math.sin(x*2.01)-.174*max(0,x-2.015))
    dx=np.linspace(.113,.035,46);xc=np.r_[.125,.125+np.cumsum(dx)]
    for i,(x,X) in enumerate(zip(xc,xc[1:])):
        t=i/46
        a=pos(x);c=pos(X)
        p=(a+c)*.5
        z=(1.-t)**1.42
        b.piece(a,c,.012+.037*z,.012+.034*z,k=.0013)
        b.lump(a,.014,.014+.04*z,.013+.039*z)
        b.piece(p,p+A(.021,.04+.11*z,0),.012+.022*z,.006+.009*z,(1,.97,.53))
        if i<34:b.piece(a,a+A(.093*z+.019,-.19*z-.056,0),.011+.011*z,.006+.008*z)
        if i<23:
            for s in [-1,1]:b.piece(p,p+A(.033,.043,s*.105*z),.026*z+.006,.005+.006*z)
    b.export('Tail',19800)
if __name__=='__main__':
    skull();torso();leg(-1);leg(1);tail()
    text='// Original geometry produced by woodland/majunga.py\nwindow.MAJUNGA_FRAME='+json.dumps(packed,separators=(',',':'))+';\n'
    dest=root/'skeleton.js'
    dest.write_text(text,encoding='utf8')
    print('Packed',dest.stat().st_size,flush=True)

