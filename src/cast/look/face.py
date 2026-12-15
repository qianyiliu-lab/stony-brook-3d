"""Fit licensed face units, hand shapes, brows, lashes, hair and eye anatomy."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from functools import lru_cache
import json,re
import numpy as np
from scipy.spatial import cKDTree
import compile as C

INPUT=Path(__file__).parent/'input'
PACKS={}
for k in ['eyebrows01','eyelashes01','hands01','cheek01','nose01','faceunits01']:
    asset=ZipFile(INPUT/(k+'.zip'))
    items=json.loads(asset.read('packs/'+k+'.json'))
    assert {a['license'] for a in items.values()}=={'CC0'}
    PACKS[k]=asset

@lru_cache(None)
def unit_target(category,k):
    archive=PACKS[category+'01']
    src=archive.read('targets/'+category+'/'+k+'.target')
    vals=np.atleast_2d(np.loadtxt(BytesIO(src)))
    delta=np.zeros_like(C.BASE)
    delta[vals[:,0].astype(int)]=vals[:,1:]
    return delta

# Offsets from the base cast. Each set is independently authored to avoid
# manufacturing different hairstyles over the same skull and expression.
# Nose depth, facial roundness, chin height, lip depth, resting smile, brow arc.
PORTRAITS=[
 (.07,.14,-.06,-.04,.15,.07),(.05,-.19,.11,.16,.12,-.08),
 (-.11,.16,-.02,.04,.29,.15),(.07,-.23,.14,-.03,.17,.08),
 (-.06,.12,-.21,.12,.23,.05),(.14,-.14,.03,-.02,.09,-.03),
 (-.18,.27,.06,.09,.12,.08),(.21,-.06,-.05,-.07,.07,-.05),
 (.10,-.07,-.06,-.02,.21,.06),(.11,-.15,.08,.08,.18,-.06),
 (-.14,.12,-.04,.14,.16,.04),(-.04,-.15,.11,-.08,.14,-.11),
 (.23,-.18,.07,-.06,.09,-.17),
]
def shape(index):
    _,sex,skin,body,base,*_=C.CAST[index]
    xyz=C.form(sex,skin,body,base,index)
    depth,roundness,chin,lip,smile,angle=PORTRAITS[index]
    def ordinary(name,t):
        return C.target(name+('-incr' if t>=0 else '-decr'))*abs(t)
    xyz+=ordinary('chin/chin-height',chin)
    xyz+=ordinary('nose/nose-scale-depth',depth)
    xyz+=ordinary('mouth/mouth-lowerlip-volume',lip)
    xyz+=ordinary('mouth/mouth-upperlip-volume',.78*lip)
    xyz+=ordinary('mouth/mouth-cupidsbow',.057+chin)
    xyz+=ordinary('chin/chin-bones',-.38*roundness)
    xyz+=C.target('eyebrows/eyebrows-angle-'+('up' if angle>=0 else 'down'))*abs(angle)
    xyz+=abs(roundness)*unit_target('cheek','elvs_high_chubby_cheekbones_1' if roundness>=0 else 'elvs_sunken_cheeks_1')
    xyz+=.26*unit_target('nose','mindfront_nose_alar_crease')
    xyz+=.29*unit_target('nose','jujube_nostril_deepen')
    xyz+=.13*unit_target('nose','habanero_nostril_alar_rounding')
    xyz+=.083*unit_target('nose','jujube_nasolabial_angle_crease')
    xyz+=.23*unit_target('hands','mindfront_hand_thenar_eminence')
    xyz+=.36*unit_target('hands','mindfront_hand_hypothenar')
    xyz+=.32*unit_target('hands','mindfront_hand_fingers_correction')
    xyz+=(.18 if sex=='female' else .26)*unit_target('hands','jujube_knobby_knuckles')
    # Low-amplitude left/right variation coordinated between cheek, lid and lip.
    for d,side in [(-1,'Left'),(1,'Right')]:
        t=np.sin(7.89*index+.38)*d
        amt=smile*(1+.23*t)
        xyz+=amt*unit_target('faceunits','mouthSmile'+side)
        xyz+=amt*.37*unit_target('faceunits','mouthDimple'+side)
        xyz+=(amt*.63+.016)*unit_target('faceunits','cheekSquint'+side)
        xyz+=(.044+.042*t)*unit_target('faceunits','browOuterUp'+side)
        xyz+=(.037+.023*t)*unit_target('faceunits','eyeSquint'+side)
    return xyz

@lru_cache(None)
def source_guides(group,n):
    """Turn a three-sided strand tube into its original variable-length guide."""
    key='mindfront_'+group+'_'+str(n).zfill(2)
    path=group+'/'+key+'/'
    pack=PACKS[group+'01']
    spec=pack.read(path+key+'.mhclo').decode()
    assert '# license CC0' in spec
    rows=[s.split() for s in spec.splitlines() if re.match(r'^\s*\d+',s)]
    rows=np.asarray([v if len(v)==9 else [v[0],0,0,1,0,0,0,0,0] for v in rows],float)
    scale=np.asarray([re.search(r'^'+k+r'_scale\s+(\d+)\s+(\d+)\s+([.\d]+)',spec,re.M).groups() for k in 'xyz'],float)
    obj=pack.read(path+re.search(r'obj_file\s+(\S+)',spec)[1]).decode()
    vertex_count=sum(s.startswith('v ') for s in obj.splitlines())
    assert vertex_count==len(rows) and vertex_count%3==0
    # Three sided guide tubes are not always ordered by vertex number. Find
    # triangles in their *edge graph*, then follow adjacency between rings.
    graph=[set() for _ in rows]
    for s in obj.splitlines():
        if not s.startswith('f '):continue
        q=[int(k.split('/')[0])-1 for k in s.split()[1:]]
        for a,b in zip(q,q[1:]+q[:1]):
            graph[a].add(b);graph[b].add(a)
    rings=[];mapped=np.full(len(rows),-1,int)
    for i,nb in enumerate(graph):
        if mapped[i]>=0:continue
        tri=next(([i,j,k] for j in nb for k in nb&graph[j]),None)
        if not tri:continue
        mapped[tri]=len(rings)
        rings.append(tri)
    leads=[{mapped[y] for x in tri for y in graph[x]}-{n,-1} for n,tri in enumerate(rings)]
    guides=[];visited=set()
    for k,adj in enumerate(leads):
        if k in visited or len(adj)!=1:continue
        path=[]
        while k is not None:
            visited.add(k);path.append(k)
            k=next(iter(leads[k]-visited),None)
        if len(path)<3:continue
        guides.append((path[0],path[(len(path)-1)//2],path[-1]))
    if len(guides)<200:raise ValueError('Sparse strand guides on '+key)
    return rows,scale,np.asarray(rings)[np.asarray(guides)]

def strips(surface,centres,radius,weights,col,front,shading=None):
    # Vertex-oriented, tapered ribbons. Stable normals on both sides of the strand.
    count,n,_=centres.shape
    tangent=np.gradient(centres,axis=1)
    x=C.unit(np.cross(front,tangent))
    side=np.array([-1,1])[None,None,:,None]
    points=centres[:,:,None,:]+x[:,:,None,:]*radius[:,:,None,None]*side
    indices=np.arange(count*n*2).reshape(count,n,2)
    a,b=indices[:,:-1,0].ravel(),indices[:,:-1,1].ravel()
    tri=np.vstack((np.stack([a,b,b+2],axis=1),np.stack([a,b+2,a+2],axis=1)))
    ww=np.repeat(weights[:,:,None,:],2,axis=2).reshape(-1,len(C.BONES))
    surface.extra(points.reshape(-1,3),tri,ww,col,False)
    # Fold strand-to-strand tint variation into the AO byte.
    if shading is not None:surface.variate(np.repeat(np.asarray(shading),n*2))

def lashes(surface,xyz,coords,index,rng,eyebrow=True):
    group='eyebrows' if eyebrow else 'eyelashes'
    kind=([2,5,12,8,2,14,4,8,1,5,4,10,8] if eyebrow else [1,3,4,3,4,3,1,3,1,3,4,3,3])[index]
    rows,scale,guides=source_guides(group,kind)
    factor=np.abs(xyz[scale[:,0].astype(int),np.arange(3)]-xyz[scale[:,1].astype(int),np.arange(3)])/scale[:,2]
    n=(407 if eyebrow else 153)
    selected=guides[np.sort(rng.choice(len(guides),size=min(n,len(guides)),replace=False))]
    raw=rows[selected]
    indices=raw[:,:,:,:3].astype(int);blend=raw[:,:,:,3:6,None]
    p=coords(((xyz[indices]*blend).sum(3)+raw[...,6:9]*factor).mean(2))
    # Spread out duplicate roots, then gently lift the outer guide surface.
    if not eyebrow:
        # Shorter wisps follow the lid. Long detached tips look like mascara
        # after the original ultra-fine strands are widened for real time.
        centre=coords(.5*(C.landmark(xyz,'eye.L')+C.landmark(xyz,'eye.R')))
        lower=p[:,0,1]<centre[1]-.00028
        factor=np.where(lower,.627,.841)
        p[:,1:]=p[:,:1]+(p[:,1:]-p[:,:1])*factor[:,None,None]
        p[lower,:,1]+=.00126
        p[lower,:,2]+=.00046
    p[:,:,2]+=.000084 if eyebrow else .00011
    weights=np.zeros((*p.shape[:2],len(C.BONES)))
    if eyebrow:weights[:,:,4]=1
    else:
        weights=C.normalize_weights((C.SKIN[indices]*blend).sum(3).mean(2).reshape(-1,len(C.BONES))).reshape(weights.shape)
    front=np.array([0.,0.,1.])
    if not eyebrow:front=np.array([.09,.75,.77])
    radius=rng.uniform(.88,1.14,len(p))[:,None]*np.array([.000075,.000087,.000018] if eyebrow else [.000078,.000069,.000013])[None,:]
    if not eyebrow:radius[lower]*=.679
    strips(surface,p,radius,weights,11 if eyebrow else 12,front,rng.uniform(.68,1,len(p)))

def eye(surface,xyz,coords,k):
    p,t,f,w,d=C.fit('high-poly',xyz)
    # The exported transparent corneal shell has a glass-only UV island. Transfer
    # its optical curvature to the inner, textured globe to keep a single draw.
    u=t[f[:,:,1]]
    shell=np.all((u[:,:,0]>.831)&(u[:,:,1]<.168),axis=1)
    assert shell.any() and (~shell).any()
    for s,name in [(-1,'eye.R'),(1,'eye.L')]:
        mask=s*p[:,0]>0
        centre=C.landmark(xyz,name)
        # Fit each sclera independently. The original eye includes a hollow
        # behind a second corneal surface. Fitting a single wet dome prevents
        # stacked highlights and circular reflections in small dark irises.
        g=p[mask]-centre
        sample=g[(np.linalg.norm(g[:,:2],axis=1)>.077)&(g[:,2]>.014)]
        mat=np.column_stack([2*sample,np.ones(len(sample))])
        sphere=np.linalg.lstsq(mat,(sample**2).sum(1),rcond=None)[0]
        radius=np.clip(np.sqrt(max(0,sphere[3]+np.dot(sphere[:3],sphere[:3]))),.125,.162)
        centre2=np.clip(sphere[:3],-.008,.008)
        r2=((g[:,:2]-centre2[:2])**2).sum(1)
        outer=np.clip((.118-np.sqrt(r2))/.047,0,1)*np.clip((g[:,2]-.056)/.046,0,1)
        outer=outer**2*(3.-2.*outer)
        cornea=centre2[2]+np.sqrt(np.maximum(radius**2-r2,.000025))+.0098*np.exp(-r2/.00264)
        cornea=np.clip(cornea,g[:,2]-.006,g[:,2]+.041)
        p[mask,2]+=(cornea-g[:,2])*.994*outer
    surface.add(coords(p),t,f[~shell],w,k,10,False)

def hair(surface,xyz,coords,name,index,rng):
    p,t,f,w,d=C.fit(name,xyz)
    p=coords(p)
    eye_centre=coords(.5*(C.landmark(xyz,'eye.L')+C.landmark(xyz,'eye.R')))
    origin=eye_centre-[0.,-.008,.073]
    radial=C.unit(p-origin)
    base=p-origin
    textured=name=='afro01'
    female=C.CAST[index][1]=='female'
    if textured:
        import groom
        return groom.curly(surface,xyz,coords,index,rng)
    # Separate the two short cuts and lift the side-swept fringes away from eyes.
    x,y,z=base.T
    top=np.clip((y-.007)/.056,0,1)
    front=np.clip((z+.006)/.062,0,1)
    if textured:
        gain=.008+.004*np.sin(75*x+38*y)*np.cos(43*z)
        if female:gain+=.017*top+.01
        p+=radial*gain[:,None]
        if female:
            p[:,1]+=.011*top
            p[:,2]-=.012*top
    elif name.startswith('short'):
        lift=.009 if index in (1,3,11) else .005 if index!=9 else .023
        if index==9:p[:,0]*=-1;f=f[:,::-1].copy()
        p[:,1]+=front*np.clip((y+.036)/.036,0,1)*(lift+.003*np.cos(42*x))
        p[:,0]+=(.011 if index==9 else -.005)*top
        p[:,2]-=(.012 if index==9 else .004)*top*front
    elif name.startswith('bob'):
        fade=np.clip((y+.065)/.06,0,1)*np.clip((.09-np.abs(x))/.042,0,1)
        amp=front*fade
        p[:,0]+=np.tanh(72*x)*amp*.024
        p[:,1]+=amp*.018
    key='short02_grey' if index==12 else name
    surface.add(p,t,f,w,key,3,False)
    # Walk the hair surface in the comb direction. The wisps sit above the
    # parent curl cards and follow the same skinning transforms at the collar.
    centre=p-origin
    direct=C.unit(centre)
    n=C.normals(p,f[:,:,0]);n*=np.where((n*direct).sum(1,keepdims=True)<0,-1,1)
    n=C.unit(.44*n+.56*direct)
    mesh=p[f[:,:,0]]
    area=np.linalg.norm(np.cross(mesh[:,1]-mesh[:,0],mesh[:,2]-mesh[:,0]),axis=1)
    level=mesh.mean(1)[:,1]-eye_centre[1]
    area*=np.clip((level+.076)/.077,.01,1)
    area*=np.clip((level+.008)/.04,.024,1.)
    area*=np.clip((.092-(mesh.mean(1)[:,2]-origin[2]))/.021,.073,1.)
    count=94 if name.startswith('short') else 92
    steps=7 if textured else 6
    selected=rng.choice(len(f),size=count,p=area/area.sum())
    v=f[selected,:,0];r=rng.exponential(1.,(count,3,1));r/=r.sum(axis=1,keepdims=True)
    centre=(p[v]*r).sum(1);out=C.unit((n[v]*r).sum(1))
    on_top=np.clip((centre[:,1]-origin[1]+.009)/.065,0,1)
    if textured:
        a=rng.normal(0,1,(count,3))
    else:
        a=np.zeros((count,3))
        a[:,1]=-1+1.16*on_top
        a[:,0]=(.74 if index in (4,7,9) else -.81)*on_top
        a[:,2]=-(.34+.48*on_top)
        a+=rng.normal(0,.17,(count,3))
    tu=C.unit(np.cross(a,out));tv=np.cross(out,tu)
    u=np.linspace(0.,1.,steps)[None,:];bump=np.sin(u*np.pi)
    phi=rng.uniform(0,np.pi*2,(count,1))
    if textured:
        theta=phi+u*rng.uniform(3.6,7.46,(count,1))
        radius=rng.uniform(.0022,.0055,(count,1))*(.66+.34*bump)
        dw=radius*np.cos(theta);dv=radius*np.sin(theta)
        h=-.0015+bump*rng.uniform(.004,.009,(count,1))
    else:
        dw=.0028*np.sin(phi+u*3.68)*bump
        dv=(u-.36)*rng.uniform(.017,.046,(count,1))
        h=-.002+bump*rng.uniform(.0032,.0087,(count,1))-dv**2/.225
    strands=centre[:,None]+out[:,None]*h[:,:,None]+tu[:,None]*dw[:,:,None]+tv[:,None]*dv[:,:,None]
    ww=(w[v]*r).sum(1)
    weight=np.repeat(ww[:,None,:],steps,axis=1)
    width=(.00049 if textured else .000194)*rng.uniform(.61,1.5,(count,1))*(1-.964*u**2)
    strips(surface,strands,width,weight,13,out[:,None],rng.uniform(.51,.993,count))
    if name.startswith('short'):
        import groom
        groom.waveband(surface,eye_centre,index,rng)
    return p

def features(surface,xyz,coords,index):
    rng=np.random.default_rng(714352+index)
    name=C.CAST[index][7]
    if index==9:name='short02'
    if index in (1,3,7,9,11,12):
        import groom
        shape=groom.crop(surface,xyz,coords,index,rng)
    elif index in (4,6,8,10):
        import sweep
        shape=sweep.bob(surface,xyz,coords,index,rng)
    else:shape=hair(surface,xyz,coords,name,index,rng)
    eye(surface,xyz,coords,C.CAST[index][8])
    lashes(surface,xyz,coords,index,rng,True)
    lashes(surface,xyz,coords,index,rng,False)
    # A low-opacity root layer preserves shape when the subpixel hairs fade.
    eyebrow='eyebrow'+(['004','001','003','008','004','001','003','008','003','001','001','012','006'][index])
    for k,col in [(eyebrow,11)]:
        p,t,f,w,d=C.fit(k,xyz)
        surface.add(coords(p),t,f,w,k,col,False)
    return shape
