"""Join welded scans with continuous fluted root collars.

The lower cut depends on the last single-trunk loop before the main fork.
Pine scans include a patch of unrelated ground, which is cut away here.
The upper trunk and fork retain the actual scan mesh. New collar rings follow
the measured cross section, with irregular tapered buttresses towards grade.
"""
import math
import numpy as np
from scipy.ndimage import gaussian_filter1d

FAMILIES={
    # y cut, section drift in normalized coordinates, side-root axes, bark
    'broad':(.01838,(.24,-.10),[-2.97,-1.86,-.88,-.168,.897,1.68,2.39],'bark_brown_02'),
    'young':(.04801,(.133,-.074),[-2.76,-1.87,-.396,.43,1.573,2.67],'tree_bark_03'),
    'spreading':(.02922,(-.122,-.364),[-2.87,-2.102,-1.324,-.26,.881,1.978],'trident_maple_bark'),
    'fir':(.03231,(.092,-.202),[-2.74,-1.32,-.211,.777,2.174],'pine_bark'),
    'firB':(.04737,(-.271,.017),[-2.46,-1.002,-.043,.896,1.73,2.822],'pine_bark')
}

def unique(p,f):
    # Independent UV charts have duplicate edges. Welding before QEM stops
    # two sides of a texture seam drifting apart on a fork or at the foot.
    _,i,j=np.unique(np.rint(p*1.e6).astype('i4'),axis=0,return_index=True,return_inverse=True)
    f=j.ravel()[f].astype('i4')
    p=np.asarray(p[i],'f8')
    f=f[(np.roll(f,-1,axis=1)!=f).all(1)]
    _,i=np.unique(np.sort(f,axis=1),axis=0,return_index=True)
    return p,f[np.sort(i)]

def section(p,f,h):
    """Trim below h and return the single ordered rim matching the scan."""
    keep=p[:,1]>h
    status=keep[f].sum(1)
    solid=f[status==3]
    edge={}
    add=[]
    pts=[]
    chain={}
    for q in f[(status>0)&(status<3)]:
        poly=[]
        for j in range(3):
            a,b=q[j],q[(j+1)%3]
            if keep[a]:poly.append(a)
            if keep[a]==keep[b]:continue
            key=tuple(sorted((a,b)))
            if key not in edge:
                pa,pb=p[a],p[b]
                coord=pa+(pb-pa)*(h-pa[1])/(pb[1]-pa[1])
                edge[key]=len(p)+len(pts)
                pts.append(coord)
            poly.append(edge[key])
        for j,a in enumerate(poly):
            b=poly[(j+1)%len(poly)]
            if a>=len(p) and b>=len(p):
                assert a not in chain
                chain[a]=b
        for j in range(len(poly)-2):add.append((poly[0],poly[j+1],poly[j+2]))
    v0=min(chain)
    ring=[v0]
    for _ in range(len(chain)-1):
        ring.append(chain[ring[-1]])
    assert len(np.unique(ring))==len(chain) and chain[ring[-1]]==v0
    return np.vstack((p,pts)),np.vstack((solid,add)),np.array(ring)

def sculpt(name,p,f,n=116):
    cut,slope,axes,_=FAMILIES[name]
    rng=np.random.default_rng(7211+list(FAMILIES).index(name)*73)
    fir=name.startswith('fir')
    p,f=unique(p,f)
    p,f,ring=section(p,f,cut)
    row=p[ring][:,[0,2]]
    # Follow distance along the actual rim, not equal-angle samples. The
    # primary fork of the broad tree has already begun to form at this level.
    lengths=np.linalg.norm(np.roll(row,-1,axis=0)-row,axis=1)
    s=np.r_[0,lengths.cumsum()]
    s/=s[-1]
    t=np.arange(n)/n
    curve=np.stack([np.interp(t,s,np.r_[x,x[0]]) for x in row.T],axis=1)
    center=curve.mean(0)
    pivot=center-cut*np.array(slope)
    pivot=np.clip(pivot,-.0055,.0055)
    theta=np.unwrap(np.arctan2(curve[:,1]-center[1],curve[:,0]-center[0]))
    angle0=theta[0]
    assert theta[-1]<angle0-4.51
    theta=gaussian_filter1d(theta-angle0+t*math.tau,4.36,mode='wrap')+angle0-t*math.tau
    # Keep the outer dimensions tied to the two crown axes. In particular,
    # don't make a diameter estimate directly from total tree height.
    diameter=np.percentile(curve,98,axis=0)-np.percentile(curve,2,axis=0)
    diameter=np.clip(.5*diameter,.014,.035)
    body=curve-center
    ellipse=np.c_[np.cos(theta),np.sin(theta)]*diameter
    amplitude=(.634 if name=='spreading' else .899 if name=='broad' else .795 if fir else .936)
    axes=np.asarray(axes)
    # Broad scans have a small number of strong roots. Keeping all flutes
    # the same size would produce the outline of a star at the soil line.
    strength=np.array({
        'broad':[1.11,.563,.801,.44,1.10,.281,.759],
        'young':[.481,1.027,.631,.79,1.107,.368],
        'spreading':[.655,1.19,.373,.62,.963,.696],
        'fir':[.397,.87,.442,.932,.749],
        'firB':[.656,.983,.418,.833,.954,.46]
    }[name])*amplitude
    strong=np.clip((strength/amplitude-.746)*3.17,0.,1.)
    spread=rng.uniform(.171,.352,len(axes))
    warp=rng.uniform(-.173,.204,len(axes))
    levels=[.938,.83,.68,.527,.417,.32,.23,.159,.087,.021,-.068,-.189,-.337]
    coords=[]
    for a in levels:
        y=cut*a
        power=np.clip((.94-a)/.94,0,1)**1.41
        root=np.clip(1-max(0,y)/.026,0,1)
        root=root**2*(.39+.61*root)
        alpha=theta[:,None]-axes[None,:]+warp*power
        dtheta=np.arctan2(np.sin(alpha),np.cos(alpha))
        width=spread*(1.413-.453*root)
        # The lateral ridges thicken at different heights. Minor chords
        # branching from the primary rib make the silhouette asymmetric.
        lobe=strength*np.exp(-.5*(dtheta/width)**2)
        child=np.exp(-.5*((dtheta-.183-.071*root)/(.112*root+.022))**2)
        rib=(lobe+.173*strength*child*root).sum(1)
        chill=.018*np.sin(17*theta+2.3*a)+.014*np.cos(25*theta-5.4*a)
        toe=np.clip(1-max(0,y)/.0116,0,1)**2
        side=(strong*np.exp(-.5*((dtheta+.084*toe)/(.071+.053*(1-toe)))**2)).sum(1)
        swell=1+(.128+chill)*power+(.204*power+.511*root)*rib+.331*side*toe
        # The outer surface widens little below grade. Ease each rib into
        # the soil. The closed lower skirt covers ordinary slope changes.
        swell*=1.-.138*np.clip(-a/.337,0,1)
        offset=center+(pivot-center)*(1-max(0,a))
        blend=.67*power
        local=(1.-blend)*body+blend*ellipse
        xz=offset+local*swell[:,None]
        coords.append(np.column_stack((xz[:,0],np.full(n,y),xz[:,1])))
    # Zipper between an irregular source contour and the new first row.
    tri=[]
    a=b=0;top=len(p)
    while a<len(ring) or b<n:
        i,j=int(ring[a%len(ring)]),top+b%n
        if b>=n or (a<len(ring) and s[a+1]<(b+1)/n):
            tri.append((i,j,int(ring[(a+1)%len(ring)])))
            a+=1
        else:
            tri.append((i,j,top+(b+1)%n))
            b+=1
    skirt=coords[-1].copy()
    skirt[:,1]=-.058
    skirt[:,[0,2]]=(skirt[:,[0,2]]-pivot)*.47+pivot
    coords.append(skirt)
    for j in range(len(coords)-1):
        for i in range(n):
            a,b=top+n*j+i,top+n*j+(i+1)%n
            tri.extend([(a,a+n,b),(b,a+n,b+n)])
    base=top+len(coords)*n
    for i in range(n):
        tri.append((base-n+i,base,base-n+(i+1)%n))
    p=np.vstack([p]+coords+[[pivot[0],-.065,pivot[1]]])
    f=np.vstack((f,tri)).astype('i4')
    live,ix=np.unique(f.ravel(),return_inverse=True)
    return p[live],ix.reshape(-1,3).astype('i4')

def simplify(p,f,target,qem):
    if len(f)<=target:return p.copy(),f.copy()
    # Spend the limited triangle budget on the flare without ever separating
    # it from the source trunk. This pre-warp is inverted after QEM.
    q=p.copy()
    factor=5.7 if target>1500 else .267
    limit=.074
    q[:,1]+=np.minimum(q[:,1]-limit,0)*factor
    r,g=qem.simplify(q.astype('f8'),f.astype('i4'),target_count=target,agg=6.4)
    r[:,1]-=np.minimum(r[:,1]-limit,0)*(factor/(1.+factor))
    r=np.clip(r,p.min(0),p.max(0))
    return r,g.astype('i4')

def attribute(p,f):
    # Corner-angle weighted normals suppress QEM faceting on shallow forks.
    v=p[f]
    d=np.roll(v,-1,axis=1)-v
    b=np.roll(v,1,axis=1)-v
    cross=np.cross(d,b)
    m=np.linalg.norm(cross,axis=2)
    w=np.arctan2(m,(d*b).sum(2))
    normal=np.zeros_like(p)
    np.add.at(normal,f,cross*(w/np.maximum(m,1.e-15))[:,:,None])
    normal/=np.maximum(1.e-10,np.linalg.norm(normal,axis=1))[:,None]
    uv=np.c_[p[:,0]*8.66,p[:,1]*-10.25]
    return np.hstack((p,normal,uv)).astype('f4')

def replace(dst,name,p,f,qem):
    dst['bole_path']=np.array(FAMILIES[name][-1]+'_diff_1k.jpg')
    for tier,target in [('studio',72000),('near',6940),('mid',1248),('far',279)]:
        size={'studio':128,'near':89,'mid':19,'far':8}[tier]
        x,t=sculpt(name,p,f,n=size)
        v,faces=simplify(x,t,target,qem)
        if len(faces)>target*1.12:
            v,faces=simplify(v,faces,target,qem)
        assert v[:,1].max()>.38, (name,tier,v[:,1].max())
        dst['bole_'+tier+'_v']=attribute(v,faces)
        dst['bole_'+tier+'_f']=faces
        print(name,tier,len(v),len(faces),np.sum(v[:,1]<.038),flush=True)

