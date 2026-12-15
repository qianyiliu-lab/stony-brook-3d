"""Build linked Cycles trees at the surveyed positions. This module writes no files.

    from woodland.studio import apply
    report = apply(scene, ground)

Read the matching campus.json on disk. ground(x,z) maps local east and south to
the same relative elevation in metres used by the GLB. See woodland/README.md.
"""
from pathlib import Path
import bpy,math,json,numpy as np

ROOT=Path(__file__).resolve().parent
ART=ROOT/'art'
GROUP='05D   Woodland'
RING='05W   Outlying woodland'
SEASON=json.loads((ART/'season.json').read_text('utf8'))
HUES=tuple(int(v,16) for v in SEASON['palette'])
NEEDLES=tuple(int(v,16) for v in SEASON['pine'])
ANCHORS={(round(x*100),round(z*100)):(species,int(col,16),variant)
         for x,z,species,col,variant in SEASON['anchors']}
TYPES=('broad','young','spreading','fir','firB')
LABELS=('Broad deciduous','Upright deciduous','Spreading deciduous','Conifer A','Conifer B')

def choose(row):
    """Resolve form and autumn phase. Botanical appearance is inferred."""
    x,z,h,dx,dz,a,kind=row
    st=((math.floor(x*10+.5)*78341)^(math.floor(z*10+.5)*98297)^1093841)&0xffffffff
    def rand():
        nonlocal st
        st=(1664525*st+1013904223)&0xffffffff
        return st/4294967296
    u=rand()
    hint=any((x-a)**2+(z-b)**2<1.6 for a,b in ((-90.5,365.5),(-94.8,357.9),(-109.8,349.2),(-31.3,349.3)))
    if kind=='conifer' or hint:name='fir' if u<.5 else 'firB'
    elif kind=='small':name='spreading' if u<.41 else 'young'
    elif h>8.2:name='broad' if u<.43 else 'young' if u<.722 else 'spreading'
    else:name='young' if u<.57 else 'spreading' if u<.805 else 'broad'
    # Nearby trees can flush at similar times. Forest patches retain a green
    # understory, while the main campus has a greater share of russet canopies.
    core=1-min(1.,math.hypot(x-45,z-15)/655)
    r=.327+.173*core+.181*math.sin(.028*x-.034*z)+.123*math.cos(.058*z+.023*x)
    r+=.091*math.sin(.119*z-.104*x)+.589*(rand()-.5)
    colors=NEEDLES if name.startswith('fir') else HUES
    packed=colors[int(min(.999,max(0,r))*len(colors))]
    level=.882+.31*rand()
    az=-a-(math.pi if rand()<.5 else 0)
    form=int(3*rand()) if not name.startswith('fir') else 0
    if _wang_bed(x,z):
        name='young';form=2
        packed=0x688143 if x<272 else 0x768f48
        level=1
    key=(round(x*100),round(z*100))
    if key in ANCHORS:
        name,packed,form=ANCHORS[key]
        level=1.
    rgb=tuple(level*((((packed>>s)&255)/255+.055)/1.055)**2.4 for s in (16,8,0))
    lum=rgb[0]*.252+rgb[1]*.66+rgb[2]*.088
    rgb=tuple(.876*v+.124*lum for v in rgb)
    return name,az,rgb,form


def _load(filename,data=False):
    path=ART/filename
    im=bpy.data.images.load(str(path),check_existing=True)
    if data:im.colorspace_settings.name='Non-Color'
    if not im.packed_file:im.pack()
    return im

def _material(label):
    mat=bpy.data.materials.new('Woodland • '+label)
    mat.use_nodes=True
    nt=mat.node_tree
    b=nt.nodes.get('Principled BSDF')
    b.location=(70,210)
    out=nt.nodes.get('Material Output')
    out.location=(820,260)
    def node(type,x,y):
        n=nt.nodes.new('ShaderNode'+type)
        n.location=(x,y)
        return n
    return mat,nt,b,out,node

def _triplanar(label,path):
    """Seamless bark on the supporting scan. BOX projection uses local
    coordinates, so texture grain remains stable across camera cuts."""
    mat,nt,b,out,node=_material(label)
    mat.cycles.emission_sampling='NONE'
    def link(value,to):
        if isinstance(value,(tuple,float,int)):
            to.default_value=value
        else:nt.links.new(value,to)
    def vec(op,a,z,x,y):
        v=node('VectorMath',x,y);v.operation=op;link(a,v.inputs[0])
        if z is not None:link(z,v.inputs[3 if op=='SCALE' else 1])
        return v.outputs[0]
    def scalar(op,a,z,x,y):
        v=node('Math',x,y);v.operation=op
        link(a,v.inputs[0]);link(z,v.inputs[1])
        return v.outputs[0]
    def ramp(v,lo,high,left,right,x,y):
        n=node('ValToRGB',x,y);r=n.color_ramp
        r.elements[0].position=lo;r.elements[0].color=(*left,1)
        r.elements[1].position=high;r.elements[1].color=(*right,1)
        nt.links.new(v,n.inputs[0])
        return n.outputs[0]
    key=path.split('_diff_')[0]
    # Approximate metres per square scaled to the typical surveyed specimen.
    scale,coat,strength={
        'bark_brown_02':((9.3,8.8,11.310),(.974,.907,.891),.81),
        'tree_bark_03':((7.64,7.17,9.172),(.484,.445,.418),.77),
        'trident_maple_bark':((5.91,5.59,7.582),(1.536,1.432,1.37),1.09),
        'pine_bark':((7.962,7.97,14.118),(.77,.664,.596),.853)
    }[key]
    # Stains and growth marks vary from bole to bole. Use Object Info rather
    # than per-material copies, leaving the meshes and surfaces instancable.
    coord=node('TexCoord',-2410,700).outputs['Object']
    random=node('ObjectInfo',-2410,382).outputs['Random']
    q=vec('MULTIPLY',coord,scale,-2190,727)
    offset=vec('SCALE',(1.,2.164,5.338),random,-2190,422)
    sample=vec('ADD',q,offset,-1986,552)
    def image(filename,y,norm):
        tex=node('TexImage',-1734,y)
        tex.image=_load(filename,norm)
        tex.projection='BOX';tex.projection_blend=.574
        tex.extension='REPEAT'
        nt.links.new(sample,tex.inputs[0])
        return tex.outputs[0]
    rgb=image(path,704,False)
    gl=image(path.replace('_diff_','_nor_gl_'),296,True)
    hsv=node('HueSaturation',-1380,711)
    hsv.inputs['Saturation'].default_value=.771
    nt.links.new(rgb,hsv.inputs['Color'])
    col=vec('MULTIPLY',hsv.outputs[0],coat,-1185,709)
    grain=node('TexNoise',-1685,1160)
    grain.inputs['Scale'].default_value=1.026
    grain.inputs['Detail'].default_value=4.589
    grain.inputs['Roughness'].default_value=.672
    nt.links.new(sample,grain.inputs[0])
    st=ramp(grain.outputs[0],.319,.671,(.656,.592,.57),(1.322,1.338,1.417),-1349,1119)
    col=vec('MULTIPLY',col,st,-984,810)
    tone=ramp(random,.025,.976,(.959,.906,.826),(1.048,1.083,1.169),-1052,1452)
    col=vec('MULTIPLY',col,tone,-743,825)
    split=node('SeparateXYZ',-1690,1495)
    nt.links.new(coord,split.inputs[0])
    water=scalar('MULTIPLY',split.outputs['Z'],45.,-1435,1554)
    falloff=ramp(water,.001,.74,(.217,.189,.165),(1.,1.,1.),-787,1247)
    col=vec('MULTIPLY',col,falloff,-466,830)
    nt.links.new(col,b.inputs['Base Color'])
    # A vertical tangent frame aligns the normal maps with the trunk. No
    # reliance on old cut UVs. Only the horizontal components perturb N.
    channels=node('SeparateXYZ',-1436,245)
    nt.links.new(gl,channels.inputs[0])
    geom=node('NewGeometry',-1442,-289)
    base=geom.outputs['Normal']
    tangent=vec('CROSS_PRODUCT',(0.,0.,1.),base,-1225,-249)
    tangent=vec('NORMALIZE',tangent,None,-1027,-258)
    bi=vec('CROSS_PRODUCT',base,tangent,-798,-363)
    du=scalar('SUBTRACT',channels.outputs[0],.5,-1218,216)
    dv=scalar('SUBTRACT',channels.outputs[1],.5,-1217,54)
    du=vec('SCALE',tangent,du,-784,175)
    dv=vec('SCALE',bi,dv,-787,-36)
    variation=vec('ADD',du,dv,-578,46)
    variation=vec('SCALE',variation,strength*2.,-391,16)
    disturbed=vec('ADD',base,variation,-189,42)
    normal=vec('NORMALIZE',disturbed,None,19,42)
    nt.links.new(normal,b.inputs['Normal'])
    b.location=(327,720);out.location=(742,715)
    b.inputs['Roughness'].default_value=.843
    b.inputs['Specular IOR Level'].default_value=.286
    return mat


def _contact():
    """A shallow, editable bump for humus exported by the web GLB path."""
    for obj in bpy.data.objects:
        if obj.type=='MESH' and obj.name.startswith('Ground contact • soil'):
            obj.visible_shadow=False
    for mat in bpy.data.materials:
        if not mat.name.startswith('Ground contact • soil') or not mat.use_nodes:continue
        tree=mat.node_tree
        tex=next((n for n in tree.nodes if n.type=='TEX_IMAGE' and n.image),None)
        bsdf=next((n for n in tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not tex or not bsdf or bsdf.inputs['Normal'].is_linked:continue
        node=tree.nodes.new('ShaderNodeBump')
        node.location=(bsdf.location.x-248,bsdf.location.y-406)
        node.inputs['Distance'].default_value=.021
        node.inputs['Strength'].default_value=.429
        tree.links.new(tex.outputs['Color'],node.inputs['Height'])
        tree.links.new(node.outputs[0],bsdf.inputs['Normal'])




def _timber(label,path):
    if label.endswith(" bole"):
        return _triplanar(label,path)
    mat,nt,b,out,node=_material(label)
    tex=node('TexImage',-1030,375)
    tex.image=_load(path)
    normal=node('TexImage',-1030,-96)
    normal.image=_load(path.replace('_diff_','_nor_gl_'),True)
    tangent=node('NormalMap',-409,-82)
    tangent.inputs[0].default_value=.84
    nt.links.new(normal.outputs[0],tangent.inputs['Color'])
    nt.links.new(tangent.outputs[0],b.inputs['Normal'])
    # Larger changes of a bark's tone overlay the measured normal maps.
    twig='_branch' in path
    noise=node('TexNoise',-985,810)
    noise.inputs['Scale'].default_value=19
    noise.inputs['Detail'].default_value=3.7
    noise.inputs['Roughness'].default_value=.673
    tone=node('ValToRGB',-639,742)
    ramp=tone.color_ramp
    ramp.elements[0].position=.314;ramp.elements[0].color=(.62,.592,.536,1)
    ramp.elements[1].position=.666;ramp.elements[1].color=(1.412,1.38,1.31,1)
    nt.links.new(noise.outputs[0],tone.inputs[0])
    mul=node('MixRGB',-253,392)
    mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1
    if twig:
        for stop in ramp.elements:
            stop.color=tuple(c*s for c,s in zip(stop.color,(.734,.626,.554,1.)))
    nt.links.new(tex.outputs[0],mul.inputs[1]);nt.links.new(tone.outputs[0],mul.inputs[2])
    lift=node('MixRGB',-39,730)
    lift.blend_type='ADD';lift.inputs[0].default_value=1.
    lift.inputs[2].default_value=(.016,.013,.01,1.) if twig else (.021,.019,.016,1.)
    nt.links.new(mul.outputs[0],lift.inputs[1])
    nt.links.new(lift.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.817
    b.inputs['Specular IOR Level'].default_value=.27
    return mat

def _leaves(needle=False,leaf_type='broad'):
    """Use opaque folded blades with modeled edges and a scanned vein normal."""
    mat,nt,b,out,node=_material('evergreen tips' if needle else leaf_type+' autumn leaf blades')
    mat.cycles.emission_sampling='NONE'
    obj=node('ObjectInfo',-1440,370)
    attr=node('VertexColor',-1440,110)
    attr.layer_name='Autumn flush'
    def combine(a,c,x,y):
        m=node('MixRGB',x,y)
        m.blend_type='MULTIPLY';m.inputs[0].default_value=1
        nt.links.new(a,m.inputs[1]);nt.links.new(c,m.inputs[2])
        return m.outputs[0]
    var=combine(obj.outputs['Color'],attr.outputs['Color'],-1114,220)
    if not needle:
        # Yellow carotenoid highlights appear through fading chlorophyll.
        # Mix in linear colour space, with the alpha channel holding each
        # shoot's local fraction of new or weathered pigment.
        accent=node('MixRGB',-984,11)
        accent.blend_type='MIX'
        accent.inputs[2].default_value=(.534,.286,.026,1.)
        nt.links.new(attr.outputs['Alpha'],accent.inputs[0])
        nt.links.new(var,accent.inputs[1]);var=accent.outputs[0]
    if needle:albedo=var
    else:
        img=node('TexImage',-1452,841)
        img.image=_load('sprays.png');img.extension='CLIP'
        # A leaf silhouette is now a folded solid-colour mesh. At the tips
        # just outside the scan interpolate toward the average edge pigment.
        mask=node('MixRGB',-1111,720)
        mask.inputs[1].default_value=(.734,.689,.612,1)
        nt.links.new(img.outputs[1],mask.inputs[0])
        nt.links.new(img.outputs[0],mask.inputs[2])
        albedo=combine(var,mask.outputs[0],-771,490)
        # The first column of the atlas is an orthographic projection of
        # each scan. Reverse the tile placement to sample the 1K normal map.
        row=dict(broad=0,spreading=1,young=2)[leaf_type]
        normal=node('TexImage',-937,-346)
        filename='MapleLeaf01_1K_Normal.png' if not row else f'OakLeaf0{row}_1K_front_Normal.png'
        normal.image=_load(filename,True);normal.extension='EXTEND'
        tc=node('TexCoord',-1497,-355)
        uv=node('VectorMath',-1227,-353);uv.operation='MULTIPLY_ADD'
        scale=.928*(1.24 if row==0 else 1.)
        uv.inputs[1].default_value=(4/(.928*.97),4/scale,0)
        uv.inputs[2].default_value=((.447 if row==0 else .5)-.49/(.928*.97),
                                    (.16 if row==0 else 0.)-(3-row+.038)/scale,0)
        nt.links.new(tc.outputs['UV'],uv.inputs[0]);nt.links.new(uv.outputs[0],normal.inputs[0])
        tangent=node('NormalMap',-536,-352)
        tangent.inputs['Strength'].default_value=.719
        nt.links.new(normal.outputs[0],tangent.inputs['Color'])
        nt.links.new(tangent.outputs[0],b.inputs['Normal'])
    nt.links.new(albedo,b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.705 if needle else .423
    b.inputs['Specular IOR Level'].default_value=.194 if needle else .263
    b.inputs['Emission Strength'].default_value=.093 if needle else .146
    nt.links.new(albedo,b.inputs['Emission Color'])
    thin=node('BsdfTranslucent',22,-346)
    boost=node('MixRGB',-343,503);boost.blend_type='MULTIPLY';boost.inputs[0].default_value=1
    boost.inputs[2].default_value=(1.551,1.44,.873,1) if not needle else (.87,1.,.875,1)
    nt.links.new(albedo,boost.inputs[1]);nt.links.new(boost.outputs[0],thin.inputs[0])
    scattering=node('MixShader',483,82)
    if needle:scattering.inputs[0].default_value=.213
    else:
        shape=node('NewGeometry',-244,-602)
        sense=node('Math',231,-551);sense.operation='MULTIPLY_ADD'
        sense.inputs[1].default_value=.167;sense.inputs[2].default_value=.357
        nt.links.new(shape.outputs['Backfacing'],sense.inputs[0]);nt.links.new(sense.outputs[0],scattering.inputs[0])
    nt.links.new(b.outputs[0],scattering.inputs[1]);nt.links.new(thin.outputs[0],scattering.inputs[2])
    nt.links.new(scattering.outputs[0],out.inputs['Surface'])
    return mat


def _unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)

def _needles(name,rng,shoot):
    """Two ranks of lateral sprays and a leader on each evergreen shoot.

    A short lateral stem supports each opposite pair of phyllotactic needle
    groups. Vary inclination and rotation independently to break up rosettes.
    """
    _,p,end,r=shoot
    n=len(p)
    axis=_unit(end-p)
    side=_unit(np.cross(axis,rng.normal(size=axis.shape)))
    local=np.array([1.,.54,1.])
    joints=[];finish=[]
    for sign in (-1.,1.):
        t=rng.uniform(.264,.544,(n,1))
        start=p+(end-p)*t
        out=axis*.56+side*sign*.9+rng.normal(0,.149,axis.shape)
        tip=start+_unit(out)*rng.uniform(.014,.026,(n,1))*local
        joints.append(start);finish.append(tip)
    base=np.vstack(joints)
    tip=np.vstack(finish)
    stems=_limbs(base,tip,np.full(2*n,.000482),np.full(2*n,.000111))
    first=np.vstack((p,base));last=np.vstack((end,tip))
    ax=_unit(last-first)
    left=_unit(np.cross(ax,rng.normal(size=ax.shape)))
    up=_unit(np.cross(ax,left))
    count=23
    shape=(3*n,count)
    step=np.arange(count)[None,:]
    angle=(rng.random((3*n,1))*math.tau+step*2.399963+rng.normal(0,.183,shape))[:,:,None]
    spoke=left[:,None,:]*np.cos(angle)+up[:,None,:]*np.sin(angle)
    tangent=_unit(np.cross(ax[:,None,:],spoke))
    t=(step+rng.uniform(.01,.99,shape))[:,:,None]/count
    wood=first[:,None,:]+(last-first)[:,None,:]*t
    size=rng.uniform(.0051,.0116,(*shape,1))*(1.337-.417*t)
    angle=rng.uniform(.264,.9,(*shape,1))+.225*t
    tip=wood+(spoke+angle*ax[:,None,:])*local*size
    width=tangent*local*rng.uniform(.000463,.001074,(*shape,1))
    vertices=np.stack([wood-width,wood+width,tip],axis=2).reshape(-1,3).astype('f')
    tint=rng.uniform(.717,1.307,(*shape,1))*np.array([1.19,1.176,.882])
    tint*=.837+first[:,None,1:2]*.553+t*.416
    rgb=np.repeat(tint.reshape(-1,3),3,axis=0)
    rgb[2::3]*=1.389
    faces=np.arange(len(vertices),dtype='i4').reshape(-1,3)
    uv=np.tile(np.float32([[0,0],[1,0],[.5,1]]),(len(faces),1))
    return (vertices,faces,uv,np.c_[rgb,np.ones(len(vertices))].astype('f')),stems


# Local blade outlines traced against the three source scans in sprays.png.
# First vertex at the petiole, final vertex at the centre of the lamina.
_OUTLINE=np.float32([
 [(.48,.04),(.29,.043),(.11,.228),(.19,.336),(.104,.617),(.17,.82),(.333,.689),(.408,.528),(.464,.846),(.536,.94),(.652,.79),(.60,.544),(.946,.714),(.877,.422),(.796,.34),(.824,.152),(.675,.043),(.465,.331)],
 [(.51,.103),(.343,.251),(.376,.341),(.271,.405),(.316,.5),(.112,.568),(.226,.639),(.082,.761),(.257,.832),(.461,.958),(.675,.878),(.89,.736),(.783,.633),(.926,.55),(.67,.432),(.776,.372),(.665,.218),(.498,.492)],
 [(.514,.078),(.316,.201),(.368,.297),(.238,.402),(.314,.457),(.098,.512),(.221,.606),(.124,.74),(.305,.749),(.428,.956),(.633,.832),(.86,.761),(.804,.671),(.924,.594),(.693,.414),(.822,.33),(.63,.165),(.49,.509)]
])

def _limbs(base,end,radius,tip):
    """Taper thin woody shoots. The rings overlap where two shoots meet."""
    d=end-base
    keep=(d*d).sum(1)>1.e-11
    d=d[keep];base=base[keep];end=end[keep]
    axis=_unit(d)
    ref=np.where((abs(axis[:,1])>.925)[:,None],np.array([1,0,0]),np.array([0,1,0]))
    side=_unit(np.cross(axis,ref));other=np.cross(axis,side)
    ring=np.float32([0,2.0943951,4.1887902])[None,:,None]
    n=np.cos(ring)*side[:,None,:]+np.sin(ring)*other[:,None,:]
    bottom=base-.039*d;top=end+.012*d
    co=np.concatenate([bottom[:,None,:]+n*radius[keep,None,None],
                       top[:,None,:]+n*tip[keep,None,None]],axis=1)
    faces=np.int32([[0,1,3],[1,4,3],[1,2,4],[2,5,4],[2,0,5],[0,3,5]])
    f=(faces+np.arange(len(d))[:,None,None]*6).reshape(-1,3)
    uv=np.tile(np.float32([[.231,.140],[.284,.141],[.309,.14],[.231,.386],[.284,.386],[.309,.386]]),(len(d),1))
    return co.reshape(-1,3).astype('f'),f.astype('i4'),uv

def _twigs(data,name,form,tier,source):
    """Route distal branches through sockets computed from the source bark."""
    rng=np.random.default_rng(14111+TYPES.index(name)*329+form*389)
    cloud=data['near' if tier!='mid' else 'mid']
    p=cloud[:,:3];r=cloud[:,3];n=len(r)
    start=source[:,:3]
    d=p-start;length=np.linalg.norm(d,axis=1)
    lean=p.copy()
    lean[:,1]=(lean[:,1]-.5)*.417
    axis=_unit(_unit(d)*.79+_unit(lean)*.413+rng.normal(0,.23,p.shape))
    # New shoots emerge obliquely, curl in the direction of the light, and
    # taper in proportion to the number of terminal twigs supported.
    support=np.sqrt(source[:,3])
    r0=(.000454 if tier=='studio' else .000661 if tier=='near' else .00119)*(
        1+np.minimum(.66,length*5.37))*support
    mid=(start+p)*.5+(rng.normal(0,.066,p.shape)+[0,.05,0])*length[:,None]
    bent=length>(.024 if tier=='studio' else .047)
    a=np.vstack((start,mid[bent]));b=np.vstack((np.where(bent[:,None],mid,p),p[bent]))
    rad=np.r_[r0,.683*r0[bent]];tip=np.r_[np.where(bent,.713,.396)*r0,.336*r0[bent]]
    end=p+axis*rng.uniform(1.05,1.931,(n,1))*r[:,None]
    if tier=='studio':
        a=np.vstack((a,p));b=np.vstack((b,end))
        rad=np.r_[rad,np.full(n,.000341)];tip=np.r_[tip,np.full(n,.000103)]
    return _limbs(a,b,rad,tip),p,end,r

def _blades(data,name,form,shoot):
    """Opposite or alternate blades, pleated around each scanned midrib."""
    rng=np.random.default_rng(10119+TYPES.index(name)*179+form*149)
    _,p,end,r=shoot
    n=len(r)
    # The more open crowns drop entire peripheral sprays. Other clusters
    # retain a continuous run of leaves rather than isolated loose leaves.
    noise=np.sin(21*p[:,0]+15*p[:,1]+.88)+np.sin(29*p[:,2]-11*p[:,1])
    freq=(.783 if form==1 else .922 if form==2 else .987)
    lengths=np.clip(np.round(7.93*(r/r.mean())**.49+rng.normal(0,1.45,n)),4,12).astype(int)
    lengths[rng.random(n)>freq+.089*noise]=0
    ids=np.repeat(np.arange(n),lengths)
    num=len(ids)
    k=np.arange(num)-np.repeat(np.cumsum(lengths)-lengths,lengths)
    last=k+1==lengths[ids]
    # Blend each shoot tangent with its local radial growth direction.
    axis=_unit(end-p)
    tang=_unit(np.cross(axis,rng.normal(size=axis.shape)))
    cross=np.cross(axis,tang)
    # Maple pairs are opposite and mutually perpendicular. Alternate oak
    # leaves pursue a helical path around the year's growing stem.
    if name=='broad':
        angle=k*np.pi+np.floor(k*.5)*1.57+rng.normal(0,.17,num)
        t=np.where(last,1.,.081+np.floor(k*.5)*1.77/lengths[ids])
    else:
        angle=k*2.399963+rng.normal(0,.19,num)
        t=np.where(last,1.,.067+k*.911/lengths[ids])
    lateral=np.cos(angle[:,None])*tang[ids]+np.sin(angle[:,None])*cross[ids]
    forward=_unit(lateral*np.where(last,.22,.91)[:,None]+
           axis[ids]*rng.uniform(.381,.97,(num,1))+np.array([0.,-.146,0.]))
    # Blades tend to turn skywards with a smaller random roll about the vein.
    up=np.array([0.,1.,0.])+rng.normal(0,.536,forward.shape)
    transverse=_unit(np.cross(forward,up))
    normal=_unit(np.cross(transverse,forward))
    scale=np.array([1.,.655,1.139])
    length=rng.uniform(.00881,.01551,(num,1))*(1.141 if name!='broad' else 1.)
    width=length*rng.uniform(.687,.982,(num,1))
    bend=rng.uniform(-.143,.106,(num,1,1))
    curl=rng.uniform(.026,.169,(num,1,1))
    origin=p[ids]+(end-p)[ids]*t[:,None]
    row=np.full(num,0 if name=='broad' else 1 if name=='spreading' else 2)
    outline=_OUTLINE[row]
    u=outline[:,:,0:1]-.50;v=outline[:,:,1:2]
    v=v-outline[:,0:1,1:2]
    u[:,0,:]=0.
    displacement=(u*transverse[:,None,:]*width[:,None,:]+v*forward[:,None,:]*length[:,None,:]+
                (bend*v*v+np.abs(u)*curl)*length[:,None,:]*normal[:,None,:])
    co=origin[:,None,:]+displacement*scale
    # Seasonal changes are coherent over whole branches, then vary slightly
    # within one terminal shoot. Vertical exposure gives brighter tips.
    x,y,z=p.T
    heat=(.497*np.sin(10*x+8.3*y+17*z)+.49*np.sin(29*x-15*y+11*z)+.247*np.cos(55*z-12*y)
          +rng.uniform(-.35,.35,n))[ids]+rng.uniform(-.287,.287,num)
    age=np.stack((1+.382*heat,1-.198*heat,1-.296*heat),axis=1)
    light=rng.uniform(.8,1.381,num)*(.86+.416*y[ids]+.147*t)
    tint=age*light[:,None]
    edge=np.float32([.765,1.12,1.094,1,1.146,1.078,1.005,.972,1.076,1.117,1.048,.959,
                     1.125,1.05,.936,1.12,1,.938])
    rgba=np.ones((num,18,4),'f')
    changes=np.clip((heat+.425)*.091+.117*(t-.5),.0,.264)
    changes+=np.maximum(0,np.sin(29*x[ids]+14*z[ids]-37*y[ids])-.71)*.336
    rgba[:,:,:3]=tint[:,None,:]*edge[None,:,None]
    rgba[:,:,3]=changes[:,None]
    uv=np.empty_like(outline)
    uv[:,:,0]=outline[:,:,0]*.25;uv[:,:,1]=(row[:,None]+1-outline[:,:,1])*.25
    center=np.full(17,17)
    face=np.stack((center,np.arange(1,18)%17,np.arange(17)),axis=1)
    f=(18*np.arange(num)[:,None,None]+face).reshape(-1,3).astype('i4')
    return co.reshape(-1,3).astype('f'),f,uv.reshape(-1,2),rgba.reshape(-1,4)


def _deform(p,name,form):
    """Continuous 3D warp of bark, wood and blades. The root never moves."""
    young=name=='young';pine=name.startswith('fir')
    x=p[:,0];y=p[:,1];z=p[:,2]
    h=np.clip(y,0.,1.)
    q=TYPES.index(name)*1.571+form*2.74+.72
    a=.28*np.sin(q+3.52*h)*h
    co=np.cos(a);si=np.sin(a)
    dx=x*co-z*si;dz=z*co+x*si
    # Side-specific vigour with independent bent leaders. Maintain the
    # measured diameter envelope through opposing offsets of each shoulder.
    t=np.clip((h-.122)/.424,0.,1.)
    t=t*t*(3-2*t)
    if not pine:
        weight=(1.009,1.106,1.034)[form]
        xw=.127*np.sin(q+6*dx+3*h-2*dz)+.048*np.sin(10*dz+17*dx)
        zw=.124*np.cos(1.46*q+7*dz-6*dx)+.054*np.sin(11*dx-11*h)
        trunk=(.936,.725,.84)[form] if not young else (.975,.89,.881)[form]
        w=trunk+(weight-trunk)*t
        dx=dx*(w+t*xw)
        dz=dz*(w+t*zw)
        open_top=.192 if form==1 else .046 if form==2 else -.071
        y=y+t*(1.-h)*(.114*np.sin(4*x+3.18*z+q)+.078*np.sin(11*z-5*x-q)+open_top)
        # Remove low hanging branchlets from the walking zone.
        if name=='broad':y+=.042*np.sin(np.pi*h)
        if name=='spreading':y+=.013*np.sin(np.pi*h)
    else:
        # Firs retain a longer skirt than a deciduous tree.
        branch=1.29-.612*h+.051*np.sin(29*h+q)
        dx=dx*branch
        dz=dz*branch*(1+.052*np.sin(3*q+7*dx+3*h))
        y=y-.136*np.sin(np.pi*h**1.281)
    amount=.013 if pine else .036
    # Irregular buttress flare at the first half metre above ground.
    base=1.-np.clip((h+.002)/.068,0.,1.)
    phi=np.arctan2(x,z+.00001)
    flare=1.+base*base*(.057*np.sin(3.*phi+q)+.061*np.cos(5.*phi-.683*q))
    dx*=flare;dz*=flare
    axial=.108*base*base*np.sin(q+2.*phi)
    dx,dz=dx-axial*dz,dz+axial*dx
    dx+=amount*np.sin(q+3.1*h)*h
    dz+=amount*np.cos(q-2.7*h)*h
    return np.column_stack([dx,-dz,y]).astype('f')


def _sprays(data,name,tier,tips):
    """Oriented leaves and terminal sprays following the source twig locations."""
    seed=20151+TYPES.index(name)*53
    rng=np.random.default_rng(seed)
    a=tips[name+'_far'] if tier=='far' else data[tier]
    near=tier=='near';far=tier=='far';pine=name.startswith('fir')
    count=1 if far or pine else 2
    p=np.repeat(a[:,:3],count,axis=0)
    side=np.repeat(a[:,3:4],count,axis=0)
    x,y,z=p.T;n=len(x)
    length=side*rng.uniform(.849,1.187,(n,1))
    if pine:length*=2.328 if near else 2.12
    else:length*=1.935 if near else 1.688 if far else 1.184
    axis=_unit(np.stack([x,rng.uniform(-.29,.32,n),z],axis=1)+rng.normal(0,.312,p.shape))
    tangent=_unit(np.cross(axis,rng.normal(size=p.shape)))
    tangent*=length*rng.uniform(.415,.547,(n,1))
    base=p-axis*length*(.273 if far else .12)
    tip=base+axis*length
    vs=np.stack([base-tangent,base+tangent,tip-tangent,tip+tangent],axis=1).reshape(-1,3)
    f=(np.arange(n)[:,None,None]*4+np.array([[0,1,2],[1,3,2]]))[...].reshape(-1,3)
    row=np.full(n,3 if pine else 0 if name=='broad' else 1 if name=='spreading' else 2)
    col=1 if near else 3 if far else 2
    uv=np.empty((n,4,2),'f')
    uv[:,:,0]=(col+np.array([.004,.996,.004,.996]))*.25
    uv[:,:,1]=(row[:,None]+np.array([.996,.996,.004,.004]))*.25
    heat=np.sin(18*x+16*y+9*z)*.62+np.sin(31*z-19*y)*.294+rng.uniform(-.31,.31,n)
    tone=np.column_stack([1+.38*heat,1-.166*heat,1-.217*heat])
    tone*=(.716+.53*y[:,None])*rng.uniform(.754,1.3,(n,1))
    tone=np.repeat(tone,4,axis=0)
    tone*=np.tile([.756,.756,1.106,1.106],n)[:,None]
    color=np.column_stack([tone,np.ones(len(tone))])
    return vs.astype('f'),f.astype('i4'),uv.reshape(-1,2),color.astype('f')

def _stand_shader():
    """Cheap binary opacity for the deep forest, no hashed transmission."""
    mat,nt,b,out,node=_material('outlying autumn canopies')
    mat.cycles.emission_sampling='NONE'
    img=node('TexImage',-956,155)
    img.image=_load('sprays.png');img.extension='CLIP'
    obj=node('ObjectInfo',-1311,589)
    attr=node('VertexColor',-1296,260);attr.layer_name='Autumn flush'
    def mul(a,c,x,y):
        mix=node('MixRGB',x,y)
        mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
        nt.links.new(a,mix.inputs[1]);nt.links.new(c,mix.inputs[2])
        return mix.outputs[0]
    var=mul(obj.outputs['Color'],attr.outputs['Color'],-879,537)
    color=mul(var,img.outputs[0],-477,307)
    nt.links.new(color,b.inputs['Base Color'])
    nt.links.new(color,b.inputs['Emission Color'])
    b.inputs['Roughness'].default_value=.742
    b.inputs['Specular IOR Level'].default_value=.147
    b.inputs['Emission Strength'].default_value=.118
    cutoff=node('Math',-348,665);cutoff.operation='GREATER_THAN'
    cutoff.inputs[1].default_value=.248
    nt.links.new(img.outputs['Alpha'],cutoff.inputs[0])
    clear=node('BsdfTransparent',125,529)
    mix=node('MixShader',492,261)
    nt.links.new(cutoff.outputs[0],mix.inputs[0])
    nt.links.new(clear.outputs[0],mix.inputs[1])
    thin=node('BsdfTranslucent',-27,-288)
    nt.links.new(color,thin.inputs[0])
    scatter=node('MixShader',312,-14)
    scatter.inputs[0].default_value=.24
    nt.links.new(b.outputs[0],scatter.inputs[1])
    nt.links.new(thin.outputs[0],scatter.inputs[2])
    nt.links.new(scatter.outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],out.inputs['Surface'])
    return mat

def _build(name,leaf,woods,tips,tier='studio',form=0):
    label=LABELS[TYPES.index(name)]+' / '+str(form+1)+' / '+tier
    data=np.load(ART/(name+'.npz'))
    shoot=None;laterals=None
    if tier=='studio' and name.startswith('fir'):
        shoot=_twigs(data,name,form,tier,tips[name+'_'+tier])
        (crown,f,uv,color),laterals=_needles(name,np.random.default_rng(1187+TYPES.index(name)),shoot)
    elif tier=='studio':
        shoot=_twigs(data,name,form,tier,tips[name+'_'+tier])
        crown,f,uv,color=_blades(data,name,form,shoot)
    else:
        if tier!='far':
            shoot=_twigs(data,name,form,tier,tips[name+'_'+tier])
        crown,f,uv,color=_sprays(data,name,tier,tips)
    mats=[]
    vs=[];ts=[];ix=[]
    offset=0
    for part in ('bole','limb'):
        path=str(data[part+'_path'])
        if path not in woods:woods[path]=_timber(label+' '+part,path)
        mats.append(woods[path])
        stem=data[part+'_'+tier+'_v']
        vs.append(stem[:,:3]);ts.append(stem[:,6:])
        # Remove coincident QEM faces before handing arrays to Blender.
        faces=data[part+'_'+tier+'_f']
        a,b,c=np.sort(faces,axis=1).astype(np.int64).T
        keep=np.unique((a*len(stem)+b)*len(stem)+c,return_index=True)[1]
        faces=faces[np.sort(keep)]
        q,r,t=stem[faces,:3].transpose(1,0,2)
        area=np.linalg.norm(np.cross(r-q,t-q),axis=1)
        ix.append(faces[area>1.e-14]+offset)
        offset+=len(stem)
    if shoot is not None:
        extras=[shoot[0]]
        bridge=tips[name+'_'+tier+'_bridge']
        if len(bridge):extras.append(_limbs(bridge[:,:3],bridge[:,3:6],bridge[:,6],bridge[:,7]))
        if laterals is not None:extras.append(laterals)
        for tw,tf,tuv in extras:
            vs.append(tw);ts.append(tuv)
            ix[-1]=np.vstack((ix[-1],tf+offset));offset+=len(tw)
    vs.append(crown)
    ts.append(uv)
    ix.append(f+offset)
    mats.append(leaf)
    p=np.vstack(vs)
    # Local X,Y,Z in data means east, up, south. Convert to east, north, up.
    points=_deform(p,name,form)
    faces=np.vstack(ix).astype('i4')
    uv=np.vstack(ts).copy()
    uv[:,1]=1-uv[:,1]
    assert np.isfinite(points).all() and np.isfinite(uv).all()
    assert 0<=faces.min()<=faces.max()<len(points)
    mesh=bpy.data.meshes.new('Woodland • '+label)
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set('co',points.ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set('vertex_index',faces.ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set('loop_start',np.arange(len(faces),dtype='i4')*3)
    mesh.update(calc_edges=True)
    for m in mats:mesh.materials.append(m)
    uv_layer=mesh.uv_layers.new()
    uv_layer.data.foreach_set('uv',uv[faces.ravel()].ravel())
    mesh.polygons.foreach_set('material_index',np.repeat(np.arange(3,dtype='i4'),[len(t)for t in ix]))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
    sh=mesh.color_attributes.new(name='Autumn flush',type='FLOAT_COLOR',domain='POINT')
    sh.data.foreach_set('color',np.vstack([np.ones((offset,4),'f'),color]).ravel())
    mesh.update()
    if mesh.validate():raise ValueError('Invalid tree '+label)
    mesh['leaf_surfaces']=len(color)//((3 if name.startswith('fir') else 18) if tier=='studio' else 4)
    return mesh

def _in_grove(x,z):
    return (((x>=-135)&(x<=320)&(z>=-145)&(z<=158))|
            ((x>=-165)&(x<=10)&(z>=260)&(z<=430)))

def _wang_bed(x,z):
    return math.hypot(x-281.255,z+67.945)<.08 or math.hypot(x-267.127,z+68.876)<.08

def _near(x,z):
    return ((x-121)**2+z**2<210**2)|((x+70)**2+(z-340)**2<74**2)|_court(x,z)

def _court(x,z):
    return (x+44)**2+(z-231)**2<105**2

def _retire(s):
    """Suppress the previous GLB proxies and retire overlapping batched trunks."""
    for name in (GROUP,RING):
        previous=bpy.data.collections.get(name)
        if previous:
            bpy.data.batch_remove(list(previous.objects))
            bpy.data.collections.remove(previous)
    counts=dict(proxies=0,old_instances=0,cylinders=0)
    for o in list(s.objects):
        if o.name.startswith(('Tree • deciduous','Tree Small 02 • seasonal')):
            counts['old_instances']+=1
        elif o.name.startswith(('Survey trees','Autumn foliage','Trunks')):
            if o.name.startswith('Trunks')and o.type=='MESH':counts['cylinders']+=len(o.data.vertices)//40
            counts['proxies']+=1
        else:continue
        o.hide_render=o.hide_viewport=True
    return counts

def _expand(scene,data,ground,measured,woods,tips):
    group=bpy.data.collections.new(RING)
    scene.collection.children.link(group)
    leaf=_stand_shader();bank={}
    count=0;stats=dict(near=0,mid=0,far=0)
    # Keep row order when moving three floodlight returns to adjacent crowns.
    moves={tuple(row[:3]):tuple(row[3:]) for row in SEASON.get('treeMoves',())}
    for x,z,h,k in data['trees']:
        x,z,h=moves.get((x,z,h),(x,z,h))
        if _near(x,z)or(measured and _in_grove(x,z)):continue
        if abs(x+329.8)<.05 and abs(z+79.5)<.05:continue
        if -504<z<-350 and -171<x<-32:continue
        if (x,z)in ((156,20),(141,29)):continue
        a=x*5.632+z*1.117
        pine=math.sin(a*2.3821)>.961 and h>8
        w=.467+.053*math.sin(a)if pine else .699+.084*math.sin(a)
        dx=h*w;dz=dx*(.852+.12*math.cos(5.211*a))
        kind='conifer' if pine else 'deciduous'
        name,angle,col,form=choose((x,z,h,dx,dz,a,kind))
        dist=math.hypot(x,z)
        tier='near' if (dist<619 or k==0) else 'mid' if (dist<1275 or k==2) else 'far'
        key=(name,tier,form)
        if key not in bank:bank[key]=_build(name,leaf,woods,tips,tier,form)
        mesh=bank[key]
        lum=.252*col[0]+.66*col[1]+.088*col[2]
        light=.868+.097*math.cos(.039*x+.064*z)
        rgb=tuple((.937*t+.063*lum)*light for t in col)
        obj=bpy.data.objects.new(f'Outlying {count+1:05d} • '+LABELS[TYPES.index(name)],mesh)
        obj.location=(x,-z,ground(x,z));obj.rotation_euler.z=angle%math.tau
        obj.scale=(dx,dz,h);obj.color=(*rgb,1.)
        group.objects.link(obj)
        count+=1;stats[tier]+=1
    scene['woodland_outlying']=count
    return dict(outlying=count,outer_levels=stats,outer_meshes=len(bank),
                outer_unique_faces=sum(len(t.polygons)for t in bank.values()))


def apply(scene,ground,*,survey=None):
    data=json.loads((ROOT.parent/'campus.json').read_text(encoding='utf8'))
    measured=list(data.get('measuredGrove',[]) if survey is None else survey)
    areas={tuple(row[:2]):label for row,label in zip(SEASON.get('surveyPatches',()),
                                                    SEASON.get('surveyPatchAreas',()))}
    patches=[p for p in SEASON.get('surveyPatches',())
             if not any(math.hypot(r[0]-p[0],r[1]-p[1])<1.35 for r in measured)]
    legacy=[]
    for x,z,h,k in data['trees']:
        if not _near(x,z) or (measured and _in_grove(x,z)):continue
        if (x,z)in ((156,20),(141,29)):continue
        a=(x*5.632+z*1.117)%math.tau
        legacy.append([x,z,h,h*.743,h*.712,a,'deciduous'])
    stats=_retire(scene)
    _contact()
    group=bpy.data.collections.new(GROUP)
    scene.collection.children.link(group)
    leaf={k:_leaves(leaf_type=k) for k in TYPES[:3]};needle=_leaves(True)
    with np.load(ART/'woodtips.npz')as f:tips={k:f[k] for k in f.files}
    catalog={};woods={};totals={}
    for i,row in enumerate(measured+legacy+patches):
        x,z,h,dx,dz,angle,habit=row
        if not min(h,dx,dz)>.2:raise ValueError('Invalid crown: '+str(row))
        name,rotation,rgb,form=choose(row)
        key=(name,form)
        if key not in catalog:catalog[key]=_build(name,needle if name.startswith('fir') else leaf[name],woods,tips,form=form)
        totals[name]=totals.get(name,0)+1
        obj=bpy.data.objects.new(f'Grove {i+1:04d} • '+LABELS[TYPES.index(name)],catalog[key])
        group.objects.link(obj)
        obj.location=(x,-z,-5.361 if _wang_bed(x,z) else ground(x,z))
        obj.rotation_euler.z=rotation
        obj.scale=(dx,dz,h)
        obj.color=(*rgb,1.)
        obj['crown_source']='NYS LiDAR 2024' if i<len(measured) else 'Existing scene'
        if i>=len(measured)+len(legacy):
            obj['crown_source']='Supplemental '+areas.get((x,z),'ESS')+' - NYS LiDAR 2024'
        obj['habit']='conifer' if name.startswith('fir') else habit
    stats.update(total=len(group.objects),measured=len(measured),legacy=len(legacy),supplemental=len(patches),
                 variants=len(catalog),counts=totals,unique_faces=sum(len(t.polygons)for t in catalog.values()))
    for label in ('total','measured','legacy','supplemental','variants','unique_faces'):
        scene['woodland_'+label]=stats[label]
    stats.update(_expand(scene,data,ground,bool(measured),woods,tips))
    print('Woodland',stats,flush=True)
    return stats


def lod(scene,focus=(117.88,41.98),near=56.,far=260.,*,reset=False):
    """Rebind tree meshes for the specified focus in metres. No file is saved."""
    from woodland.lod import lod as bind
    return bind(scene,focus,near,far,reset=reset)
