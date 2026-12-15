"""Build the redistributable, dressed campus cast. Python 3.10 or newer.
Source URLs and rights are in people.md. No MakeHuman executable or plug-in is used.
Process once at build time. Everything the player needs is in people-data.js.
"""
import base64
from functools import lru_cache
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from fitting import backpack as extras, curl, regular_shoes, sole_profile

MH = ZipFile(HERE / 'mh.zip')
ASSETS = ZipFile(HERE / 'system.zip')
P = 'makehuman-master/makehuman/data/'
SWEATER = 'toigo_fisherman_sweater'
TROUSERS = 'toigo_wool_pants'
POLO = 'namuhekam_male_polo_shirt'
GLASSES = 'spamrakuen_tbm_glasses_frames_01'
PACKS = {name:ZipFile(HERE/(name+'.zip')) for name in ['shirts01','pants01','glasses01']}
EXTRA = {SWEATER:'shirts01',TROUSERS:'pants01',POLO:'shirts01',GLASSES:'glasses01'}
WIDTH,HEIGHT=5120,4096
BUILD=HERE/'cache' if '--staging' in sys.argv else HERE
BUILD.mkdir(parents=True,exist_ok=True)
def archive(key):
    return PACKS[EXTRA[key]] if key in EXTRA else ASSETS
rig = json.loads(MH.read(P + 'rigs/default.mhskel'))
weights = json.loads(MH.read(P + 'rigs/default_weights.mhw'))['weights']
BONES = ['pelvis','middle','chest','neck','head'] + [
    b + suffix for suffix in '.R .L'.split()
    for b in ('thigh','shin','foot','upper','fore','hand')
]
FACE_BONES=['orbicularis03.R','orbicularis03.L','orbicularis04.R','orbicularis04.L','eye.R','eye.L','jaw']
BONES.extend(FACE_BONES)
DIGITS=['finger%d-1%s'%(d,side) for side in ('.R','.L') for d in range(1,6)]
BONES.extend(DIGITS)
B = {b:i for i,b in enumerate(BONES)}
def embed(data):
    return base64.b64encode(data).decode('ascii')

def read_obj(src, base=False):
    xyz, uv, faces = [], [], []
    part = ''
    for line in src.decode().splitlines():
        if line.startswith('v '):
            xyz.append(line.split()[1:4])
        elif line.startswith('vt '):
            uv.append(line.split()[1:3])
        elif line.startswith('g '):
            part = line[2:].strip()
        elif line.startswith('f ') and (not base or part == 'body'):
            indices = [p.split('/')[:2] for p in line.split()[1:]]
            for j in range(1,len(indices)-1):
                faces.append([indices[0],indices[j],indices[j+1]])
    return np.array(xyz,float),np.array(uv,float),np.array(faces,np.int32)-1

BASE, UV, FACES = read_obj(MH.read(P+'3dobjs/base.obj'),True)

from charts import SkinUV
SKIN_UV=SkinUV(UV,FACES)

def palette_bone(name):
    if name in FACE_BONES:return B[name]
    if name.startswith('finger'):return B[name.split('-')[0]+'-1'+name[-2:]]
    if name.startswith(('oris01','oris07')):return B['jaw']
    side = name[-2:]
    for prefix, key in [
        ('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','foot'),
        ('upperarm','upper'),('lowerarm','fore'),('wrist','hand'),
        ('finger','hand'),('metacarpal','hand')
    ]:
        if name.startswith(prefix):
            return B[key+side]
    if name.startswith(('pelvis','root','spine05')): return B['pelvis']
    if name.startswith(('spine04','spine03')): return B['middle']
    if name.startswith(('spine','shoulder','clavicle','breast')): return B['chest']
    if name.startswith(('neck01','neck02')): return B['neck']
    return B['head']

def unit(v):
    return v / np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)

def normalize_weights(w):
    w = np.maximum(w,0.)
    return w / np.maximum(w.sum(1,keepdims=True),1e-8)

SKIN = np.zeros((len(BASE),len(BONES)))
for bone, ww in weights.items():
    if not ww:continue
    a=np.array(ww)
    SKIN[a[:,0].astype(int),palette_bone(bone)] += a[:,1]
SKIN = normalize_weights(SKIN)

@lru_cache(None)
def target(key):
    raw = MH.read(P+'targets/'+key+'.target')
    result = np.zeros_like(BASE)
    if not re.search(rb"^\d+",raw,re.M): return result
    vals = np.atleast_2d(np.loadtxt(BytesIO(raw)))
    result[vals[:,0].astype(int)] = vals[:,1:4]
    return result

def form(sex, pigment, physique, head, seed):
    rng = np.random.default_rng(13720+seed)
    # Interpolate the universal body factors rather than modifying bone lengths in isolation.
    muscle, mass = physique
    xyz = BASE.copy()
    maturity=.626 if seed==12 else 0
    def aged(key):
        young=target(key)
        if not maturity:return young
        return (1-maturity)*young+maturity*target(key.replace('-young','-old'))
    for m, amount in (('average',1-abs(muscle)),('max' if muscle > 0 else 'min',abs(muscle))):
        for w, weight in (('average',1-abs(mass)),('max' if mass > 0 else 'min',abs(mass))):
            xyz += amount*weight*aged('macrodetails/universal-%s-young-%smuscle-%sweight'%(sex,m,w))
    for kind, fac in zip(('african','asian','caucasian'),pigment):
        xyz += fac * aged('macrodetails/%s-%s-young'%(kind,sex))
    xyz += rng.uniform(.20,.43)*target('head/head-'+head)
    xyz += rng.uniform(.10,.26)*target('mouth/mouth-angles-up')
    for variant in ['chin/chin-width','mouth/mouth-scale-horiz','head/head-fat','nose/nose-scale-horiz','nose/nose-scale-depth']:
        v=rng.uniform(-.20,.21)
        xyz += abs(v)*target(variant+('-incr' if v>0 else '-decr'))
    # A light paired pull at the lip corners and a different resting brow for each character.
    kind=['african','asian','caucasian'][int(np.argmax(pigment))]
    xyz += rng.uniform(.067,.226)*target('expression/units/'+kind+'/mouth-corner-puller')
    for side in ('left','right'):
        xyz += rng.uniform(.012,.24)*target('expression/units/'+kind+'/eyebrows-'+side+'-up')
    # Derived helpers and anatomical landmarks share the same deformation.
    return xyz

def landmark(xyz,key,end='head'):
    return xyz[rig['joints'][rig['bones'][key][end]]].mean(0)

def joints_for(xyz):
    j={'pelvis':.5*(landmark(xyz,'upperleg01.R') + landmark(xyz,'upperleg01.L'))}
    for name, key in [('middle','spine04'),('chest','spine02'),('neck','neck01'),('head','head')]:
        j[name]=landmark(xyz,key)
    for side in ['.R','.L']:
        for name,key in [('thigh','upperleg01'),('shin','lowerleg01'),('foot','foot'),
                         ('upper','upperarm01'),('fore','lowerarm01'),('hand','wrist')]:
            j[name+side] = landmark(xyz,key+side)
    for key in FACE_BONES+DIGITS:j[key]=landmark(xyz,key)
    return np.array([j[b] for b in BONES])

@lru_cache(None)
def proxy_file(name):
    group = ('hair' if name.startswith(('afro','short','long','braid','bob','ponytail'))
        else 'eyes' if name.endswith('poly') else 'eyebrows' if name.startswith('eyebrow')
        else 'eyelashes' if name.startswith('eyelashes') else 'clothes')
    folder = group+'/'+name+'/'
    source=archive(name)
    d = source.read(folder+name+'.mhclo').decode()
    if not 'CC0' in d:
        raise ValueError('Review the license of '+name)
    args={}
    rows=[]
    deleted = np.zeros(len(BASE),bool)
    for line in d.splitlines():
        if not line or line.startswith('#'): continue
        tokens = line.split()
        if not tokens: continue
        if tokens[0].isdigit():
            if 'delete_verts' in args:
                for i,t in enumerate(tokens):
                    if t=='-': deleted[int(tokens[i-1]):int(tokens[i+1])+1]=True
                    else: deleted[int(t)] = True
            elif 'verts' in args:
                if len(tokens)==1:
                    rows.append([tokens[0],0,0,1,0,0,0,0,0])
                elif len(tokens)==9: rows.append(tokens)
                else:raise ValueError((name,tokens))
        else: args[tokens[0]]=tokens[1:]
    v,t,f = read_obj(source.read(folder+args['obj_file'][0]))
    assert len(v)==len(rows),(name,len(v),len(rows))
    a=np.array(rows,float)
    m = None
    if 'vertexboneweights_file' in args:
        custom=json.loads(ASSETS.read(folder+args['vertexboneweights_file'][0]))['weights']
        m = np.zeros((len(v),len(BONES)))
        for bone,ww in custom.items():
            if not ww:continue
            ar=np.array(ww)
            m[ar[:,0].astype(int),palette_bone(bone)]+=ar[:,1]
    scales=[args[k+'_scale'] for k in 'xyz']
    return a[:,:3].astype(int),a[:,3:6],a[:,6:9],scales,deleted,t,f,m

def fit(name,xyz):
    idx,alpha,offsets,data,delmask,uv,f,m = proxy_file(name)
    scales = [abs(xyz[int(a),c]-xyz[int(b),c])/float(d) for c,(a,b,d) in enumerate(data)]
    p = (xyz[idx]*alpha[:,:,None]).sum(1) + offsets*np.array(scales)
    w = (SKIN[idx]*alpha[:,:,None]).sum(1) if m is None else m.copy()
    if name.startswith('eyebrow') or name==GLASSES:
        w.fill(0);w[:,B['head']] = 1
    elif name.endswith('poly'):
        w.fill(0)
        w[p[:,0]<0,B['eye.R']]=1
        w[p[:,0]>=0,B['eye.L']]=1
    if name.startswith(('short','bob','afro','ponytail','braid','long')):
        w.fill(0);w[:,B['head']] = 1
        if name.startswith(('ponytail','braid','long')):
            falloff=np.clip((landmark(xyz,'head')[1]-.2-p[:,1])/1.4,0,1)
            w[:,B['neck']]=falloff*.73
            w[:,B['chest']]=falloff*.27
            w[:,B['head']]=1-falloff
    w = normalize_weights(w)
    bad = w.sum(1)<.01
    if bad.any():
        nearest=cKDTree(xyz[:13380]).query(p[bad])[1]
        w[bad]=SKIN[nearest]
    return p,uv,f,w,delmask

def skin_texture(sex,pigment):
    return 'young_'+['african','asian','caucasian'][int(np.argmax(pigment))]+'_'+sex

def surface_file(key):
    if key=='short02_grey':key='short02'
    if key in EXTRA:
        folder="clothes/"+key+"/"
        source=archive(key)
        metadata=source.read(folder+key+".mhclo").decode()
        text=source.read(folder+re.search(r"material\s+(\S+)",metadata)[1]).decode()
        return folder+re.search(r"diffuseTexture\s+(\S+)",text)[1]
    if key.startswith(('young_','old_')): path='skins'
    elif key.startswith(('male_','female_','shoes')):path='clothes'
    elif key.startswith('eyebrow'):path='eyebrows'
    elif key.startswith('eyelash'):path='eyelashes'
    elif key in ('brown','green','blue','grey','brownlight','bluegreen'):path='eyes'
    else:path='hair'
    folder=path+'/'+('materials' if path=='eyes' else key)+'/'
    text=ASSETS.read(folder+key+'.mhmat').decode()
    assert 'CC0' in text
    file=re.search('diffuseTexture\\s+(\\S+)',text)[1]
    return folder+file

def normals(p,f):
    tri=p[f]
    cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    out=np.zeros_like(p)
    for column in f.T:
        np.add.at(out,column,cross)
    return unit(out)

def occlusion(p,n,f,rays=48):
    """Cosine-weighted ray AO. An open hemisphere, in particular around hair, keeps sky fill."""
    scene=EmbreeScene()
    geom=TriangleMesh(scene,np.ascontiguousarray(p,dtype=np.float32),np.ascontiguousarray(f,dtype=np.int32))
    axis=np.zeros_like(n);axis[:,1]=1
    axis[np.abs(n[:,1])>.93]=[1,0,0]
    tangent=unit(np.cross(axis,n));bitangent=np.cross(tangent,n)
    origins=np.ascontiguousarray(p+n*.0012,dtype=np.float32)
    phi=np.random.default_rng(823).uniform(0,2*np.pi,len(p))
    ao=np.zeros(len(p),np.float32)
    for i in range(rays):
        angle=phi+i*2.3999632
        rad=(i+.5)/rays
        dirs=(tangent*np.cos(angle[:,None])+bitangent*np.sin(angle[:,None]))*np.sqrt(rad)+n*np.sqrt(1-rad)
        dist=scene.run(origins,np.ascontiguousarray(dirs,dtype=np.float32),query='DISTANCE')
        ao += np.exp(-np.minimum(dist,.8)*12)
    return 1-.67*ao/rays

if __name__=='__main__' and '--check' in sys.argv:
    xyz=form('male',(.12,.32,.56),(.1,.15),'square',0)
    print('base',len(xyz),len(FACES),xyz[:13380].min(0),xyz[:13380].max(0))
    for k,j in zip(BONES,joints_for(xyz)):
        print(k,j.round(3))
    for name in ['male_casualsuit01','male_casualsuit03','male_casualsuit05','male_casualsuit06','female_casualsuit01','female_casualsuit02','shoes05','short04','ponytail01','eyebrow001','eyelashes02','low-poly','high-poly']:
        p,t,f,w,d=fit(name,xyz)
        print(name,len(p),len(f),np.round([t.min(),t.max()],3),np.round([p.min(0),p.max(0)],3).tolist(),np.sum(w.sum(1)<.1),np.sum(d[:13380]),surface_file('brown' if name.endswith('poly') else name))


# Each entry defines a separate fitted character, a wardrobe and a silhouette.
# Set 01 is a zip jacket, 03 a button-down, 05 a quilted jacket and 06 a short sleeve.
CAST = [
    # name  sex  appearance, body factors, shape, wardrobe, shoe, hair, iris, brow, bag, glasses
    ('Ari','female',(.05,.84,.11),(.10,-.09),'oval','M06','05','ponytail01','brown','004',1,0),
    ('Theo','male',(.13,.09,.78),(.32,.12),'rectangular','M01','02','short02','brownlight','006',1,0),
    ('Noa','female',(.79,.07,.14),(.14,.07),'round','M05','05','afro01','brown','003',0,1),
    ('Ilan','male',(.09,.77,.14),(.05,-.16),'diamond','M03','01','short01','brown','008',0,1),
    ('Remy','female',(.04,.15,.81),(.18,.02),'invertedtriangular','F01','02','bob02','grey','004',1,0),
    ('Lance','male',(.82,.08,.10),(.46,.06),'square','M06','05','afro01','brown','001',1,0),
    ('Kit','female',(.09,.60,.31),(-.14,.18),'round','M01','05','bob01','brown','003',0,1),
    ('Jay','male',(.25,.24,.51),(.27,.32),'rectangular','M05','06','short04','bluegreen','008',1,0),
    ('Eden','female',(.55,.20,.25),(.23,-.15),'diamond','M06','06','braid01','brown','003',1,0),
    ('Ian','male',(.01,.15,.84),(.11,-.04),'square','M01','01','short03','grey','006',0,0),
    ('Jess','female',(.14,.08,.78),(.10,.17),'oval','M05','05','long01','green','001',0,0),
    ('Ezra','male',(.19,.63,.18),(.36,.05),'rectangular','M06','05','short04','brownlight','012',1,1),
    ('Morgan','male',(.10,.25,.65),(.11,.29),'square','M05','02','short02','brownlight','006',0,1)
]
def clothing(key):
    return ('male' if key[0]=='M' else 'female')+'_casualsuit'+key[1:]

def tiles():
    full = sorted({skin_texture(c[1],c[2]) for c in CAST} | {clothing(c[5]) for c in CAST} | {SWEATER,POLO,TROUSERS,'old_caucasian_male'})
    half = sorted({'short02_grey'} | {c[7] for c in CAST} | {'shoes'+c[6] for c in CAST})
    quarter = sorted({c[8] for c in CAST} | {'eyebrow'+c[9] for c in CAST} | {'eyelashes02',GLASSES})
    for i,key in enumerate(full):
        yield key,(i%5)*1024,(i//5)*1024,1024
    # Use the area immediately after the 1024 tiles, preserving square alignment.
    starts=[(x+512*i,y+512*j) for n in range(len(full),20) for x,y in [((n%5)*1024,(n//5)*1024)] for i in [0,1] for j in [0,1]]
    for i,key in enumerate(half):
        yield key,*starts[i],512
    assert len(quarter)+1 <= (len(starts)-len(half))*4
    for i,key in enumerate(quarter+['plain']):
        x,y=starts[len(half)+i//4]
        yield key,x+256*(i%2),y+256*((i%4)//2),256
TILES = {key:(x,y,w) for key,x,y,w in tiles()}
def surface_response(tile,key):
    """Calibrate hair and eye materials against the linear daylight setup."""
    iris=key in ('green','bluegreen','grey','brown','brownlight','blue')
    hair=key.startswith(('afro','bob','short','long','braid','ponytail'))
    lash=key.startswith('eyelash')
    brow=key.startswith('eyebrow')
    if not (iris or hair or lash or brow):return tile
    pixels=np.array(tile,dtype=np.float32)
    color=pixels[:,:,:3]
    if iris:
        # The bundle has very saturated blue-green irises. Preserve the limbal ring
        # and the sclera, and reduce chroma in the middle tones in linear daylight.
        luma=color@np.array([.24,.59,.17],np.float32)
        sat=.32 if key in ('green','bluegreen') else .54 if key=='brown' else .64
        chroma=(1.-sat)*np.clip((158-luma)/42.,0.,1.)
        color[:]=color*(1.-chroma[:,:,None])+luma[:,:,None]*chroma[:,:,None]
        color[:]+=np.array([7.5,7,5.5])[None,None,:]*np.clip(luma/92.,0.,1.)[:,:,None]
    elif lash or brow:
        # Near-black face cards have excessive contrast under an outdoor sky.
        if lash:
            color[:]=color*.8+[57,41,33]
            pixels[:,:,3]*=.84
        else:
            color[:]=color*.81+[63,47,40]
            pixels[:,:,3]*=.91
    elif key=='short02_grey':
        luma=color@np.array([.24,.59,.17],np.float32)
        color[:]=np.clip(1.2*luma[:,:,None]+[66,68,72],0,229)
    elif key.startswith(('afro','short01')):
        color[:]=color*.935+[19,16,14]
    else:
        color[:]=color*.92+[9,7,5]
    return Image.fromarray(np.clip(pixels,0,255).astype('u1'))

def pack_atlas():
    # Build a single PBR albedo atlas. The alpha channel is used by strand cards and eyelashes.
    img=Image.new('RGBA',(WIDTH,HEIGHT),'white')
    for key,(x,y,w) in TILES.items():
        if key=='plain': continue
        tile=Image.open(BytesIO(archive(key).read(surface_file(key)))).convert('RGBA')
        if key.startswith(('young_','old_')):
            tile=SKIN_UV.texture(key,tile,w-4).convert('RGBA')
        else:tile=tile.resize((w-4,w-4),Image.Resampling.LANCZOS)
        img.paste(surface_response(tile,key),(x+2,y+2))
    io=BytesIO()
    img.save(io,format='WEBP',quality=90,method=5)
    (BUILD/'atlas.webp').write_bytes(io.getvalue())

def atlas_uv(uv,key):
    x,y,w=TILES[key]
    t=np.clip(uv,0,1)
    return (t*np.array([w-4,w-4])+[x+2,HEIGHT-y-w+2])/[WIDTH,HEIGHT]

def sparse_colors(w):
    # Keep four meaningful influences, correcting the quantization remainder.
    ids = np.argsort(-w,axis=1)[:,:4]
    q = np.take_along_axis(w,ids,axis=1)
    assert q.sum(1).min()>.001
    q = np.rint(normalize_weights(q)*255).astype(int)
    q[:,0]+=255-q.sum(1)
    assert q.min()>=0 and q.max()<=255
    return ids,q

def cloth_parts(p,f):
    from scipy.sparse.csgraph import connected_components
    from scipy.sparse import coo_matrix
    a=f[:,:,0]
    graph=coo_matrix((np.ones(a.size),(a.ravel(),np.roll(a,-1,axis=1).ravel())),shape=(len(p),len(p)))
    n,label=connected_components(graph,directed=False)
    part=np.full(len(p),1)
    if n==1:part[p[:,1]<.68]=2
    else:
        for i in range(n):
            component=label==i
            if p[component,1].min()<-3.0:part[component]=2
    return part

class Surface:
    """An indexed smooth surface. UV splits retain their original smooth normal."""
    def __init__(self):
        self.parts=[]
    def add(self,p,t,f,w,key,channel=0,ao=True):
        ids,inv=np.unique(f.reshape((-1,2)),axis=0,return_inverse=True)
        i=ids[:,0]
        color=np.full(len(i),channel,dtype=int) if np.isscalar(channel) else channel[i]
        self.parts.append((p[i],normals(p,f[:,:,0])[i],atlas_uv(t[ids[:,1]],key),w[i],color,inv.reshape((-1,3)),ao))
    def extra(self,xyz,triangles,influence,col,ao=True):
        xyz=np.array(xyz,float)
        w=np.zeros((len(xyz),len(BONES)))
        if isinstance(influence,str): w[:,B[influence]]=1
        else:w[:]=influence
        f=np.zeros((len(triangles),3,2),int);f[:,:,0]=np.array(triangles,int)
        self.add(xyz,np.array([[.5,.5]]),f,w,'plain',col,ao)
    def bake(self,rays):
        pos,n,uv,w,c=[np.concatenate([part[i] for part in self.parts]) for i in range(5)]
        tri=[]; blocks=[]
        k=0
        for part in self.parts:
            tri.append(part[5]+k)
            if part[6]:blocks.append(part[5]+k)
            k+=len(part[0])
        vis=np.ones(len(pos))
        if rays:
            vis=occlusion(pos,n,np.concatenate(blocks),rays)
        # Hair planes are alpha tested, and eyeballs retain wet catchlights.
        vis[c==3]=.84+.16*vis[c==3]
        vis[c==10]=.57+.43*vis[c==10]
        tri=np.concatenate(tri)
        ids,q=sparse_colors(w)
        assert len(pos)<65536 and np.abs(pos).max()<2.33
        chunks = [
            np.rint(pos*14000).astype('<i2'),np.rint(uv*65535).astype('<u2'),
            tri.astype('<u2'), np.rint(n*127).astype('i1'),ids.astype('u1'),q.astype('u1'),
            np.rint(255*vis).astype('u1'),c.astype('u1')
        ]
        return dict(nv=len(pos),nt=len(tri),data=embed(b''.join(v.tobytes() for v in chunks)))

def build(index,rays=40):
    name,sex,pigment,physique,head,outfit,shoe,hair,iris,brow,pack,specs=CAST[index]
    xyz=form(sex,pigment,physique,head,index)
    joints=joints_for(xyz)
    apparel=clothing(outfit)
    clothes=fit(apparel,xyz)
    sneakers=regular_shoes(fit('shoes'+shoe,xyz),joints)
    alt_top={0:SWEATER,4:POLO,5:POLO,8:SWEATER,11:POLO}.get(index)
    alt_legs=index in (3,4,8,11,12)
    if alt_top:clothes=fit('male_casualsuit06',xyz)
    deleted=(fit('male_casualsuit03',xyz)[4] if alt_top==SWEATER else clothes[4])|sneakers[4]
    # Cut all wholly covered triangles. Uncovered skin and helpers never include a hidden torso.
    visible=~np.all(deleted[FACES[:,:,0]],axis=1)
    body=FACES[visible]
    base_y=sneakers[0][:,1].min()
    pelvis=joints[B['pelvis']]
    # Coordinates in metres, soles at y=0 and pelvis centred in X,Z.
    def coords(p): return .1*(p-[0,base_y,pelvis[2]])
    surface=Surface()
    relaxed,bases=curl(xyz,landmark,weights)
    skin='old_caucasian_male' if index==12 else skin_texture(sex,pigment)
    surface.add(coords(relaxed),SKIN_UV.material(skin,body),body,SKIN,skin)
    if alt_top:
        p,t,f,w,d=fit(alt_top,xyz)
        # Leave ease at the waistband and enough depth for the seated pose.
        u=np.clip((joints[0,1]+2.2-p[:,1])/1.8,0,1)
        arm=np.clip((2.15-np.abs(p[:,0]))/.45,0,1)
        ease=(.032+.073*u)*arm
        p=p.copy();p[:,0]*=1+ease;p[:,2]+=ease*(p[:,2]-joints[0,2])
        surface.add(coords(p),t,f,w,alt_top,1)
        coat_p,coat_f,coat_w=p,f,w
    else:
        coat_p,coat_f,coat_w=clothes[0],clothes[2],clothes[3]
    if alt_legs:
        p,t,f,w,d=fit(TROUSERS,xyz)
        u=np.clip((p[:,1]-joints[0,1]+.35)/.65,0,1)
        p=p.copy();p[:,0]*=1-.05*u;p[:,2]-=.06*u*(p[:,2]-joints[0,2])
        surface.add(coords(p),t,f,w,TROUSERS,2)
    if specs:
        p,t,f,w,d=fit(GLASSES,xyz)
        surface.add(coords(p),t,f,w,GLASSES,9)
    for record,key,channel in [
        (clothes,'male_casualsuit06' if alt_top else apparel,cloth_parts(clothes[0],clothes[2])),
        (sneakers,'shoes'+shoe,4)
    ]:
        p,t,f,w,d=record
        if record is clothes:
            if alt_top:f=f[channel[f[:,0,0]]!=1]
            if alt_legs:f=f[channel[f[:,0,0]]!=2]
        if len(f):surface.add(coords(p),t,f,w,key,channel)
    for mesh,key,col in [(hair,'short02_grey' if index==12 else hair,3),('high-poly',iris,10),('eyebrow'+brow,'eyebrow'+brow,3),('eyelashes02','eyelashes02',3)]:
        p,t,f,w,d=fit(mesh,xyz)
        surface.add(coords(p),t,f,w,key,col,False)
    j=coords(joints)
    lower=coords(sneakers[0])
    lower=lower[(lower[:,0]>0)&(lower[:,1]<.012)]
    sole=lower[:,2]-j[B['foot.L'],2]
    if 'extras' in globals():
        extras(surface,j,coords(xyz),coords(coat_p),coat_f[:,:,0],coat_w,pack,specs,index)
    mesh=surface.bake(rays)
    mesh.update(name=name,sex=sex,outfit=outfit,bag=pack,glasses=specs,
                handBases=bases,sole=sole_profile(coords(sneakers[0]),j[B['foot.L']]),
                height=round(float(coords(fit(hair,xyz)[0])[:,1].max()),5),
                bounds=np.array([sole.min(),sole.max()]).round(5).tolist(),joints=j.round(6).tolist())
    return mesh

def main():
    if '--check' in sys.argv:return
    records=[]
    rays=0 if '--fast' in sys.argv else 48
    for i,_ in enumerate(CAST):
        m=build(i,rays)
        print(m['name'],m['nv'],m['nt'],m['height'],m['bounds'],flush=True)
        records.append(m)
    if '--atlas' in sys.argv or not (BUILD/'atlas.webp').exists():
        pack_atlas()
    if '--atlas' in sys.argv or not (BUILD/'roughness.webp').exists():
        from cloth import finish
        finish(TILES,archive,surface_file,BUILD,WIDTH,HEIGHT)
    texture=lambda key:'data:image/webp;base64,'+embed((BUILD/(key+'.webp')).read_bytes())
    raw={'bones':BONES,'atlas':texture('atlas'),'relief':texture('relief'),'roughness':texture('roughness'),'characters':records}
    dst=BUILD/'people-data.js'
    copyright='// Campus cast. Adapted from MakeHuman CC0 assets. See people.md and cast/LICENSE.ASSETS.md.\n'
    dst.write_text(copyright+'window.SBU_CAST='+json.dumps(raw,separators=(',',':'))+';\n',encoding='utf8')
    (HERE/'LICENSE.ASSETS.md').write_bytes(MH.read('makehuman-master/LICENSE.ASSETS.md'))
    print('Payload',dst.stat().st_size)
if __name__=='__main__':main()
