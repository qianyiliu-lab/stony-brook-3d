"""Pose-independent tailoring, adaptive garment folds, draped hoods and hardware."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from scipy.interpolate import make_interp_spline
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
import compile as C
from fitting import tube,loops
from math import pi

def sign(v):return np.where(v<0,-1.,1.)
def smooth(x):
    k=np.clip(x,0,1)
    return k*k*(3-2*k)
def crest(x):
    return np.exp(-x*x)-.58*np.exp(-((x-1.37)/1.22)**2)

def coordinates(v,j):
    """Arc length along arm and leg axes, valid across sleeves of different cuts."""
    p=v.copy();p[:,0]=np.abs(p[:,0])
    ua,el,wr=j[14:17]
    hip,kn,ank=j[11:14]
    def nearest(a,b):
        u=b-a;l=np.linalg.norm(u);n=u/l
        arc=(p-a)@n
        delta=p-(a+arc.clip(0,l)[:,None]*n)
        return arc,delta,np.linalg.norm(delta,axis=1),l
    arm0,d0,r0,lu=nearest(ua,el)
    arm1,d1,r1,ll=nearest(el,wr)
    arm=np.where(r0<r1,arm0-lu,arm1)
    sleeve=np.arctan2(np.where(r0<r1,d0[:,2],d1[:,2]),np.where(r0<r1,d0[:,0],d1[:,0]))
    hip0,e0,b0,lt=nearest(hip,kn)
    hip1,e1,b1,lb=nearest(kn,ank)
    knee=np.where(b0<b1,hip0-lt,hip1)
    leg=np.arctan2(np.where(b0<b1,e0[:,2],e1[:,2]),np.where(b0<b1,e0[:,0],e1[:,0]))
    return arm,sleeve,knee,leg,ll,lb

def refine(p,t,f,w,ch,j,amount):
    """Red-green triangle subdivision. Each position can carry multiple UV seams."""
    a=f[:,:,0];b=np.roll(a,-1,axis=1)
    ordered=np.stack((np.minimum(a,b),np.maximum(a,b)),axis=2)
    edges,labels=np.unique(ordered.reshape(-1,2),axis=0,return_inverse=True)
    labels=labels.reshape(len(f),3)
    x,y=edges.T
    mid=.5*(p[x]+p[y])
    arm,_,knee,_,ll,lb=coordinates(mid,j)
    length=np.linalg.norm(p[x]-p[y],axis=1)
    z=mid[:,1]-j[0,1]
    armzone=smooth((np.abs(mid[:,0])-.142)/.105)
    cuff=np.exp(-((arm-ll+.057)/.088)**2)
    elbow=np.exp(-((arm-.017)/.153)**2)
    waist=np.exp(-((z-.123)/.135)**2)
    joint=np.exp(-((knee+.005)/.139)**2)
    hem=np.exp(-((knee-lb+.106)/.097)**2)
    attention=np.where(ch[x]==1,.84*waist*(1-armzone)+(1.15*elbow+.81*cuff)*armzone,
                       joint+1.16*hem+.54*np.exp(-((knee+.291)/.103)**2))
    score=length*(.78+attention)*(length>.013)
    count=min((score>0).sum(),amount)
    if not count:return p,t,f,w,ch
    sel=np.argsort(-score,kind='stable')[:count]
    ids=np.full(len(edges),-1,int);ids[sel]=np.arange(count)+len(p)
    m=ids[labels]
    x,y=edges[sel].T
    p=np.concatenate((p,.5*(p[x]+p[y])))
    w=np.concatenate((w,.5*(w[x]+w[y])))
    ch=np.r_[ch,ch[x]]
    a=f[:,:,1];b=np.roll(a,-1,axis=1)
    ordered=np.stack((np.minimum(a,b),np.maximum(a,b)),axis=2)
    uv,labels=np.unique(ordered.reshape(-1,2),axis=0,return_inverse=True)
    corners=np.zeros((len(f),6,2),'i4')
    corners[:,:3]=f
    corners[:,3:,0]=m
    corners[:,3:,1]=labels.reshape(-1,3)+len(t)
    t=np.concatenate((t,t[uv].mean(1)))
    active=(m>=0)@np.array([1,2,4])
    table=(((0,1,2),),((0,3,2),(3,1,2)),((1,4,0),(4,2,0)),((3,1,4),(3,4,2),(3,2,0)),
           ((2,5,1),(5,0,1)),((5,0,3),(5,3,1),(5,1,2)),((4,2,5),(4,5,0),(4,0,1)),
           ((0,3,5),(3,1,4),(5,4,2),(3,4,5)))
    out=np.concatenate([corners[active==key][:,np.asarray(parts)].reshape(-1,3,2) for key,parts in enumerate(table)])
    assert out.min()>=0
    return p,t,out,w,ch

def adapt(p,t,f,w,ch,j,index,k):
    # Spend the vertex budget where short-wavelength ridges affect the silhouette.
    high=k=='male_casualsuit02'
    base=2050 if high else 1250 if k.endswith('01') else 1620
    if k in (C.TROUSERS,C.SWEATER,C.POLO):base=1140
    if k==C.POLO:base=1580
    if k.endswith('06') and len(f)<3000:base=800
    p,t,f,w,ch=refine(p,t,f,w,ch,j,base)
    if high:p,t,f,w,ch=refine(p,t,f,w,ch,j,977)
    n=C.normals(p,f[:,:,0])
    x,y,z=p.T;sg=sign(x);a=np.abs(x)
    arm,sleeve,knee,leg,ll,lb=coordinates(p,j)
    zone=smooth((a-.157)/.112)
    waist=y-j[0,1]
    rng=np.random.default_rng(index*17+647)
    # Underarm tension, bunching at the inside of the elbow and wrist break.
    upper=.0036*crest((arm+.173-.031*np.sin(sleeve+.6))/.017)
    upper-=.0028*crest((arm+.129-.021*np.cos(sleeve+.82))/.013)
    crease=np.zeros(len(p))
    for n0,v in enumerate([-.082,-.041,.009,.054,.102,.149,ll-.043,ll-.017]):
        bend=.021*np.cos(sleeve*1.44+n0*1.96)+.008*np.sin(sleeve*2.37+.443*n0)
        wave=arm-v+bend+.0057*np.sin(28*arm+n0+sg*.59)
        crease+=(.0038+.00268*max(0,1-abs(v)/.15))*crest(wave/(.012+.004*(n0%2)))
    bunched=(upper+crease)*(.747+.237*np.sin(sleeve*.92+1.2))
    cuff=((arm>ll-.068)&(arm<ll-.014))
    bunched+=cuff*.0018*np.sin(arm*890)
    # Torso compression ridges are asymmetric and run out at the side seams.
    tension=np.zeros(len(p))
    for q,v in enumerate([.045,.089,.138,.194,.263,.347]):
        freq=17+q*1.71
        slope=(-1)**q*(.041+.119*rng.random())
        centre=v+x*slope+.018*np.sin(freq*x+index*.76+q*1.33)+.013*np.sin(z*27+q*.73)
        side=.62+.42*np.cos(18*x+q*2.05)
        tension+=(.00673 if q<4 else .00395)*side*crest((waist-centre)/(.014+.003*(q%3)))
    torsion=tension*smooth((waist+.015)/.048)
    gain=.91 if k==C.POLO else 1.124 if high else .772 if k=='male_casualsuit05' else .834
    shirt=zone*bunched+(1-zone)*torsion
    shirt*=gain
    if k==C.POLO:shirt*=.214+.786*smooth((waist+.043)/.127)
    if high:
        bulk=smooth((y-j[11,1]+.156)/.102)
        sleeveEase=smooth((ll-.014-arm)/.044)
        fall=smooth((j[14,1]+.082-y)/.143)
        shirt+=zone*(.004+.009*sleeveEase)+(1-zone)*(.004+(.017+.0038*np.cos(28*x))*fall)
        shirt+=(1-zone)*.012*np.exp(-((waist-.036)/.063)**2)
    # Diagonal pull at the kneecap, softer compression at the ankle and cuffs.
    pants=.0039*crest((knee+.278-.029*np.sin(leg+.67))/.022)
    for q,u in enumerate([-.105,-.052,.018,.087,lb-.172,lb-.133,lb-.091,lb-.054]):
        skew=.026*np.cos(leg+q*1.6)+.016*np.sin(leg*1.91+q*.98)
        v=knee-u+skew+.0067*sg*np.sin(leg*2.76+q)
        amp=(.0048 if q<4 else .0059)*(.61+.42*np.cos(leg+q*1.457))
        pants+=amp*crest(v/(.0147+.0031*(q%2)))
    pants*=smooth((j[0,1]-y-.105)/.19)
    change=np.where(ch==1,shirt,pants)
    p=p+n*change[:,None]
    # Raise the seam between the inner thighs, avoiding a low isolated point
    # that can hold the seated figure above the actual trouser surface.
    cavity=(ch==2)*smooth((.073-a)/.065)*smooth((-.049-waist)/.074)*smooth((.221+waist)/.093)
    front=smooth((z+.026)/.107)
    p[:,1]+=cavity*(.026+.023*front)
    padding=(ch==2)*smooth((-z-.02)/.063)*np.exp(-((waist+.091)/.076)**2)*np.exp(-((a-.061)/.076)**2)
    p[:,1]-=.004*padding;p[:,2]-=.007*padding
    if high:
        # Avoid an overlong sweatshirt pinning the thighs through its lower hem.
        hem=(ch==1)*(1.-zone)*smooth((j[0,1]+.041-p[:,1])/.13)
        p[:,1]+=.043*hem
        x,y,z=p.T
        drape=(ch==1)*smooth((.289-np.abs(x))/.105)*smooth((.186+j[0,1]-y)/.181)
        d=smooth((z+.092)/.153)
        p[:,1]+=drape*(.038+.032*d+.003*np.sin(23*x+.74))
        p[:,0]*=1.-drape*.076
        p[:,2]-=drape*.021*(d-.36)
        # A divided thigh weight field splits a sweatshirt down its centre
        # when the wearer sits. Let this garment fall from the waist in one piece.
        locked=(ch==1)&(np.abs(x)<.228)&(p[:,1]<j[0,1]+.182)
        v=smooth((p[:,1]-j[0,1]-.013)/.162)
        w[locked]=0
        w[locked,0]=1-v[locked]
        w[locked,1]=v[locked]
    if k==C.POLO:
        # Avoid a split shirt tail between seated thighs. Slightly gather
        # the ribbed hem and give its knitted waistband a single weight field.
        old=p[:,1]-j[0,1]
        edge=smooth((.214-old)/.279)*smooth((.264-np.abs(p[:,0]))/.053)
        drape=smooth((p[:,2]+.083)/.147)
        p[:,1]+=edge*(.022+.045*drape+.0021*np.sin(23*p[:,0]))
        p[:,2]-=edge*.016*(drape-.38)
        p[:,0]*=1-edge*.036
        locked=(np.abs(p[:,0])<.204)&(old<.182)
        v=smooth((p[:,1]-j[0,1]-.016)/.159)
        w[locked]=0;w[locked,0]=1-v[locked];w[locked,1]=v[locked]
    # A jeans hem mostly follows the shin; copying the full ankle swing from
    # a shoe would fold one side into a spike on a crossed-leg pose.
    for side,ankle in [(-1,7),(1,13)]:
        near=(sg==side)&(ch==2)&(y<j[ankle,1]+.209)
        delta=p[near]-j[ankle]
        axis=j[ankle-1]-j[ankle]
        axis/=np.linalg.norm(axis)
        height=delta@axis
        fall=smooth((.166-height)/.163)
        old=w[near,ankle]
        to=.289*fall**1.9
        change=(old-to)*smooth((.213-height)/.092)
        w[near,ankle]-=change
        w[near,ankle-1]+=change
    return p,t,f,w,ch

def grid(surface,points,w,key,col,repeat=(1,1),flip=False):
    rows,cols,_=points.shape;v=points.reshape(-1,3)
    idx=np.arange(len(v)).reshape(rows,cols)
    a=idx[:-1,:-1].ravel();b=a+1
    tri=np.vstack((np.stack((a,b,b+cols),axis=1),np.stack((a,b+cols,a+cols),axis=1)))
    if flip:tri=tri[:,::-1]
    uv=np.stack(np.meshgrid(np.linspace(0,repeat[0],cols),np.linspace(0,repeat[1],rows)),axis=-1).reshape(-1,2)
    f=np.stack((tri,tri),axis=2)
    if isinstance(w,str):
        weights=np.zeros((len(v),len(C.BONES)))
        weights[:,C.B[w]]=1.
    else:weights=w.reshape(len(v),len(C.BONES))
    surface.add(v,uv,f,weights,key,col)

def boundaries(f):
    """Walk the open neck, sleeves, pockets and lower edges in mesh order."""
    ordered=np.sort(np.stack((f.ravel(),np.roll(f,1,axis=1).ravel()),axis=1),axis=1)
    edges,count=np.unique(ordered,axis=0,return_counts=True)
    edges=edges[count==1]
    links={}
    for a,b in edges:
        links.setdefault(a,[]).append(b);links.setdefault(b,[]).append(a)
    walked=set()
    for first in sorted(links):
        if first in walked or len(links[first])!=2:continue
        chain=[first]
        while len(chain)<=len(edges):
            here=chain[-1];walked.add(here)
            nb=links[here]
            if len(nb)!=2:break
            to=nb[1] if len(chain)>1 and nb[0]==chain[-2] else nb[0]
            chain.append(to)
            if to==first:
                yield np.array(chain);break
            if to in walked:break

def needlework(surface,p,f,w,ch,j,index,key):
    for ids in boundaries(f):
        if len(ids)<12 or len(ids)>142:continue
        v=p[ids]
        mid=v[:-1].mean(0)
        low=mid[1]-j[0,1]
        s=1 if mid[0]>0 else -1
        lower=np.max(v[:,1])<j[0,1]-.42 and (ch[ids]==2).all()
        torso=np.abs(mid[0])<.06 and -.12<low<.091 and (ch[ids]==1).all()
        sleeve=abs(mid[0])>.30 and (ch[ids]==1).all()
        if not lower and not sleeve and not torso:continue
        if lower:
            ankle=7 if s<0 else 13
            axis=j[ankle-1]-j[ankle]
            scale=.0148
        elif sleeve:
            wrist=10 if s<0 else 16
            axis=j[wrist-1]-j[wrist]
            scale=.027 if key=='male_casualsuit02' else .014
        else:
            axis=np.array([0.,1.,0.])
            scale=.021 if key=='male_casualsuit02' else .010
        axis/=np.linalg.norm(axis)
        offset=v-mid
        unit=C.unit(offset-np.outer(offset@axis,axis))
        if torso and key==C.POLO:
            from scipy.ndimage import gaussian_filter1d
            contour=gaussian_filter1d(v[:-1],.693,axis=0,mode='wrap')
            contour=np.vstack((contour,contour[:1]))
            # A shallow ribbed welt, continuously sewn to the original hem.
            sections=[(.002,-.0021),(0.,.00033),(-.0023,.0021),(-.005,.00167),
                      (-.013,.00078),(-.021,.00023),(-.027,.00019),(-.0293,-.0026),(-.0263,-.00691)]
            points=[]
            for h,offset in sections:
                blend=min(1.,max(0.,-h)/.021)
                q=v*(1-blend)+contour*blend+unit*offset+axis*h
                q[:,1]+=.00103*np.sin(q[:,0]*87+index)*blend
                points.append(q)
            points=np.stack(points)
            weights=np.broadcast_to(w[ids][None],(len(points),len(ids),w.shape[1]))
            test=np.cross(points[0,1]-points[0,0],points[2,0]-points[0,0])
            grid(surface,points,weights,'jersey',1,(.988,.045),np.dot(test,unit[0])<0)
            seam=points[-4]+unit*.00047
            tube(surface,seam,.000544,.000536,w[ids],18,segments=4,basis=axis)
            continue
        ring=(v+unit*.0034+np.outer(np.full(len(ids),scale),axis))
        # Turn-under and a narrow, raised top-stitch on the folded edge.
        bottom=v-unit*.0047+axis*.002
        lip=v+unit*.0012-axis*.0024
        top=ring+unit*.0012
        back=top-unit*.0072
        points=np.stack((bottom,lip,v+unit*.0038,top,back))
        reps=(.781,.165)
        weights=np.broadcast_to(w[ids][None],(len(points),len(ids),w.shape[1]))
        grid(surface,points,weights,'jersey',21 if lower else 14,reps)
        if len(ids)<=87:
            tube(surface,ring+unit*.00196-axis*.00266,.00076,.00087,w[ids],22 if lower else 18,segments=4,basis=axis)
            if lower:
                tube(surface,v+unit*.00416+axis*.0036,.00056,.00072,w[ids],22,segments=3,basis=axis)

class ClothShell:
    def __init__(self,p,f,w):
        self.scene=EmbreeScene()
        self.points=p;self.f=f;self.weights=w
        self.mesh=TriangleMesh(self.scene,np.ascontiguousarray(p,'f4'),np.ascontiguousarray(f,'i4'))
    def project(self,x,y,offset=.0025):
        x,y=np.broadcast_arrays(x,y)
        o=np.column_stack((x.ravel(),y.ravel(),np.full(x.size,.573))).astype('f4')
        d=np.zeros_like(o);d[:,2]=-1
        hit=self.scene.run(o,d,output=1)
        if (hit['primID']<0).any():return None,None
        v=o+d*hit['tfar'][:,None]
        v[:,2]+=np.broadcast_to(offset,x.shape).ravel()
        face=self.f[hit['primID']]
        a,b=hit['u'],hit['v']
        ww=self.weights[face]
        weights=(ww[:,0]*(1-a-b)[:,None]+ww[:,1]*a[:,None]+ww[:,2]*b[:,None])
        return v.reshape(*x.shape,3),weights.reshape(*x.shape,-1)

def hood(surface,j,index,shell):
    shoulder=(j[8]+j[14])*.5
    radius=abs(j[14,0])
    sc=np.clip(radius/.171,.939,1.066)
    base=shoulder[1];zc=shoulder[2]
    theta=np.linspace(-np.pi,np.pi,65)
    co=np.cos(theta);si=np.sin(theta)
    # Inside opening, rolled edge, padded folds, outside and the dropped seam.
    sections=[
      (.064,.042,-.009,.048,.091,.088),(.069,.083,.041,.067,.092,.095),
      (.072,.092,.054,.084,.097,.103),(.081,.099,.061,.098,.100,.106),
      (.089,.096,.054,.104,.109,.111),(.103,.083,.041,.126,.117,.121),
      (.115,.099,.058,.128,.119,.145),(.119,.101,.055,.126,.117,.162),
      (.129,.086,.037,.104,.118,.172),(.144,.081,.016,.063,.114,.186),
      (.152,.071,.011,.021,.112,.195),(.144,.061,.012,-.034,.103,.202),
      (.131,.05,.004,-.071,.102,.192),(.095,.041,-.008,-.116,.091,.164),
      (.086,.023,-.017,-.118,.076,.109)]
    rows=[]
    for n,(side,sideY,frontY,backY,frontR,backR) in enumerate(sections):
        v=n/(len(sections)-1)
        forward=np.maximum(0,co)**2.3
        rear=np.maximum(0,-co)**2.98
        u=np.sin(theta*6.01-1.5*v+.47*index)
        fold=np.cos(theta*13.0-2.1*v+1.03*index)
        rise=.66+.24*np.sin(theta*2.01+1.1*v)
        height=sideY+(frontY-sideY)*forward+(backY-sideY)*rear
        height+=.0073*u+.009*np.sin(theta*2+v*.849)+.0025*fold
        # A hood under loaded shoulder straps settles closer to the nape.
        sideScale=1-.216*np.maximum(0,si**2-.22) if index==1 else 1.
        rearScale=.759 if index==1 else .907
        if index==1:height-=.027*rear+.013*(1-forward)
        height-=.0046*(n>7)*rise+.0036*np.sin(10*v+theta)
        zz=co*np.where(co>0,frontR,backR*rearScale)+.0034*u+.0024*fold
        sideWidth=side*sideScale*(1-.065*forward)+.0049*u+.00163*fold
        rows.append(np.stack([si*sideWidth*sc,base+height*sc,zc+zz*sc],axis=1))
    cloth=make_interp_spline(np.arange(len(rows)),np.asarray(rows),k=2)(np.arange(0,len(rows)-.5,.5))
    cloth[:,-1]=cloth[:,0]
    grid(surface,cloth[:9],'chest','jersey',19,repeat=(1,.32))
    grid(surface,cloth[8:],'chest','jersey',1,repeat=(1,.476))
    tube(surface,cloth[6],.00193,.00208,channel=18,basis=(0,1,0),segments=5)
    tube(surface,cloth[12],.00092,.00103,channel=18,basis=(0,1,0),segments=4)
    for s in [-1,1]:
        root=cloth[12,32+3*s].copy();root[2]+=.00365
        z=np.linspace(0.,2*pi,13)
        eyelet=root+np.column_stack([.0052*np.cos(z),.0052*np.sin(z),np.zeros_like(z)])
        tube(surface,eyelet,.0012,.0012,channel=15,basis=(0,0,1),segments=5)
        amount=.142 if s>0 else .171
        t=np.linspace(0,1,14)
        x=root[0]+s*(.007*np.sin(t*4.25)+.004*t)+.0026*np.sin(t*8.512+s)
        y=root[1]-amount*t
        pos,weights=shell.project(x,y,.008)
        if pos is None:continue
        pos[:,2]=np.maximum(pos[:,2],root[2]+.012*t+.0042*np.sin(t*4.23))
        pos[0]=root
        tube(surface,pos,.00284,.00219,weights,16,segments=7,power=.874)
        end=pos[-1]
        tube(surface,[end,end+[.0002,-.016,.0009]],.00298,.00299,'chest',15,6)
    # Hemmed pouch, projected to the fitted cotton, with wide open hand entries.
    y0=j[0,1]+.135
    t=np.linspace(0.,1.,13)[:,None]
    x=np.linspace(-.112,.112,23)[None,:]
    u=x*(1-.319*t**1.673)
    h=y0+(.099-.0024*np.sin(x*55))*t+.00109*np.sin(39*x+8*t)
    wrinkle=.00171*np.cos(72*u+22*t)*np.sin(pi*t)+.00196*np.cos(31*u+7*t)
    pocket,weights=shell.project(u,h,.0049+.0068*np.sin(pi*t)+wrinkle)
    if pocket is not None:
        grid(surface,pocket,weights,'jersey',1,repeat=(.602,.256))
        for i in (0,-1):
            tube(surface,pocket[:,i],.00316,.00219,weights[:,i],14,segments=6,power=.57)
            k=i+1 if not i else i-1
            seam=pocket[:,i]*.473+pocket[:,k]*.527+[0,0,.00068]
            tube(surface,seam,.00073,.0007,weights[:,i],18,segments=4)
        tube(surface,pocket[-1],.0012,.0016,weights[-1],18,segments=5,basis=(0,1,0))

def fasteners(surface,p,t,f,w,j):
    # Replace the two untextured square placeholders on the polo placket.
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    a=f[:,:,0]
    _,labels=connected_components(coo_matrix((np.ones(a.size),(a.ravel(),np.roll(a,-1,axis=1).ravel())),shape=(len(p),len(p))))
    size=np.bincount(labels)
    hits=size[labels[a[:,0]]]<32
    for group in np.unique(labels[a[hits,0]]):
        mask=labels==group
        q=p[mask];centre=q.mean(0)
        base=w[mask].mean(0)
        z=np.array([.021,.472,.88]);z/=np.linalg.norm(z)
        x=np.array([1.,0.,-.024]);x/=np.linalg.norm(x)
        y=np.cross(z,x)
        centre+=z*.00089
        radii=np.array([.0041,.00541,.00572,.00531,.00413,.0036,.00198])
        depths=np.array([-.00339,-.00123,-.00038,.00057,.00068,.00019,.00024])
        a0=np.linspace(0.,2*pi,14,endpoint=False)
        r=np.cos(a0)[:,None]*x+np.sin(a0)[:,None]*y
        ring=centre+radii[:,None,None]*r[None]+depths[:,None,None]*z
        surface.extra(ring.reshape(-1,3),loops(len(radii),len(r),True),base,20)
        for sign in (-1,1):
            pts=np.array([centre+z*.00055+x*(.00124*sign)+y*k for k in [-.00164,0,.00164]])
            tube(surface,pts,.000504,.000541,np.repeat(base[None],3,axis=0),18,segments=5)
    return f[~hits]

def finish(surface,j,index,p,f,w):
    if index in (1,2):
        hood(surface,j,index,ClothShell(p,f,w))
