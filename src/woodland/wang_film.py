"""Native finishing for the Skylight Gallery. Blender 4.5 LTS, metres.

Run apply(scene) after the base water, lighting and glazing stages. Only the
Charles B. Wang Center is touched. No handlers, textures or executable driver
expressions are installed. Animation uses native keys with linear interpolation.
"""
from math import sin,cos,pi,tau
import numpy as np
import bpy,bmesh
from mathutils import Vector,Matrix

LEVEL=-9.538
SCALE=(1.007,.979,1.036,.994)
X=[-27.101+(j-1.5)*3.379 for j in range(4)]
Z=.008
WING=Matrix.Translation(Vector((277,93,0)))@Matrix.Rotation(-.157,4,'Z')
MARK='wang_skylight_edition'
EDITION=2

def find(scene,key):
    return next((o for o in scene.objects if o.name.startswith('Wang • '+key)),None)

def basis(o):
    return WING.inverted()@o.matrix_world

def local(o):
    v=np.empty((len(o.data.vertices),3),np.float32)
    o.data.vertices.foreach_get('co',v.ravel())
    w=np.asarray(basis(o),dtype=np.float64)
    return v@w[:3,:3].T+w[:3,3]

def project(o,v):
    w=np.asarray(basis(o).inverted(),dtype=np.float64)
    return np.ascontiguousarray(v@w[:3,:3].T+w[:3,3],dtype=np.float32)

def realign(scene):
    """Repair only the buried return in older exports. Current GLBs skip this."""
    report=[]
    for suffix in ('plaster','terrazzo'):
        o=find(scene,suffix)
        if not o or o.type!='MESH' or o.data.get(MARK):continue
        v=local(o)
        x,z,y=v.T;z=-z
        hit=lambda a,b:abs(a-b)<.00024
        if suffix=='plaster':
            mask=(hit(abs(x),.09)|hit(abs(x),12.33))&(hit(z,16.189)|hit(z,16.651))&(hit(y,-4.635)|hit(y,-9.605))
            if not mask.any():continue
            # A south return below the deck must not protrude through its tread.
            y[mask&hit(y,-4.635)]=-5.23
            outer=mask&hit(abs(x),12.33)
            x[outer]=np.sign(x[outer])*12.238
            x[mask&~outer]=np.sign(x[mask&~outer])*(-.002)
        else:
            mask=hit(abs(x),1.612)&(hit(z,17.43)|hit(z,9.47))&(hit(y,-4.86)|hit(y,-5.208))
            if not mask.any():continue
            v[mask&hit(z,9.47),1]=-9.555
            v[mask&hit(z,17.43),1]=-17.596
            y[mask&hit(y,-4.86)]-=.0012
        o.data.vertices.foreach_set('co',project(o,v).ravel())
        o.data.update()
        o.data[MARK]=EDITION
        report.append((suffix,int(mask.sum())))
    return report

def filter_crowns(scene):
    """Remove the old broad white planar rings from this basin only."""
    o=find(scene,'splash crowns')
    if not o or o.data.get(MARK):return 0
    x,z,y=local(o).T
    subset=(x>-34)&(x<-20.17)&(abs(z+Z)<1.45)&(abs(y-LEVEL)<.41)
    old=len(o.data.polygons)
    if not subset.any():return 0
    bm=bmesh.new()
    try:
        bm.from_mesh(o.data)
        verts=[v for v in bm.verts if subset[v.index]]
        assert not any(not subset[w.index] for v in verts for e in v.link_edges for w in e.verts)
        bmesh.ops.delete(bm,geom=verts,context='VERTS')
        bm.to_mesh(o.data)
    finally:bm.free()
    o.data.update()
    o.data[MARK]=EDITION
    return old-len(o.data.polygons)

def key(socket,rate,offset=0.):
    for frame in (1.,1441.):
        socket.default_value=offset+rate*(frame-1.)
        socket.keyframe_insert('default_value',frame=frame)
def linear(owner):
    anim=owner.animation_data
    if anim and anim.action:
        for fc in anim.action.fcurves:
            for p in fc.keyframe_points:p.interpolation='LINEAR'
            fc.extrapolation='LINEAR'

def oscillate(keyblock,angle,period):
    keyblock.slider_min=-1.;keyblock.slider_max=1.
    for step in range(period+1):
        keyblock.value=sin(angle+tau*step/period)
        keyblock.keyframe_insert('value',frame=step+1)
    anim=keyblock.id_data.animation_data
    for c in anim.action.fcurves:
        if c.data_path==keyblock.path_from_id('value') and not c.modifiers:
            c.modifiers.new(type='CYCLES')

def create_shell(o):
    """Four open films, shaped by radial spread and gravitational acceleration.

    The radius grows rapidly at the small deflector and flattens towards the
    foot. The trajectories are art-directed, not numerically simulated flow.
    """
    n,m=184,41
    j,a,t=np.meshgrid(np.arange(4),np.arange(n)*tau/n,np.linspace(0,1,m),indexing='ij')
    h=np.take(SCALE,j)
    co,si=np.cos(a),np.sin(a)
    phase=j*1.941
    throat=.329
    rise=(.575*h-throat)*(1-np.exp(-t*8.3))
    lift=.114*np.sin(t*pi)
    drop=(.575*h+.027)*t*t
    shape=throat+rise+lift-drop
    spread=.043+(.603*h-.043)*(1-(1-t)**1.631)
    blend=t**1.49
    spread+=blend*(.0041*np.cos(21*a+phase+2*t)+.0081*np.sin(7*a-phase)+.0064*np.cos(4*a+2*t))
    shape+=.0026*np.sin(12*a+phase+t*11)*blend
    def points(r,d):
        return project(o,np.column_stack(((np.take(X,j)+co*r).ravel(),
                 (-Z-si*r).ravel(),(LEVEL+d).ravel())))
    pos=points(spread,shape)
    ids=np.arange(j.size,dtype=np.int32).reshape(j.shape)
    q=ids[:,:,:-1];u=np.roll(q,-1,1)
    quads=np.column_stack([q.ravel(),(q+1).ravel(),(u+1).ravel(),u.ravel()])
    # Local X points east, local -Y points to the south. Wind rings outwards.
    quads=quads[:,::-1].copy()
    mesh=bpy.data.meshes.new('Wang • Deflector films')
    mesh.from_pydata(pos.tolist(),[],quads.tolist());mesh.update()
    mesh.polygons.foreach_set('use_smooth',np.ones(len(quads),np.bool_))
    attr=mesh.attributes.new('Along film','FLOAT_VECTOR','POINT')
    param=np.column_stack([co.ravel(),si.ravel(),(t+2*j).ravel()]).astype('f')
    attr.data.foreach_set('vector',param.ravel())
    ring=mesh.attributes.new('Flight','FLOAT','POINT')
    ring.data.foreach_set('value',t.astype('f').ravel())
    assert not mesh.validate()
    ar=np.empty(len(quads),np.float32)
    mesh.polygons.foreach_get('area',ar)
    assert np.all(ar>0)
    old=o.data;o.data=mesh
    if old.users==0:bpy.data.meshes.remove(old)
    o.shape_key_add(name='Basis',from_mix=False)
    for pair,period in enumerate((11,7)):
        phase=(29.6*t+3.3*np.sin(9*a+j)+2.61*np.cos(23*a)+j*3.81 if pair else
               17.2*t+1.22*np.sin(18*a+phase)+.88*np.cos(43*a+j)+phase)
        scale=.0028 if pair else .0055
        for k in range(2):
            term=scale*np.sin(phase-pi*.5*k)*t**.871
            p=points(spread+term*np.sin(t*pi*.5),shape+term*np.cos(t*pi*.5))
            # The four offsets together carry a ripple continuously down the film.
            b=o.shape_key_add(name=('Small wave' if pair else 'Long wave')+' '+('sin' if k else 'cos'),from_mix=False)
            b.data.foreach_set('co',p.ravel())
            oscillate(b,0 if k else pi*.5,period)
    mesh[MARK]=EDITION
    return len(mesh.polygons)

class Graph:
    """A small node builder for editable Cycles materials."""
    def __init__(self,mat):
        mat.use_nodes=True
        self.nt=mat.node_tree;self.nt.nodes.clear()
        self.output=self.n('OutputMaterial',1240,210)
    def n(self,kind,x,y,label=None):
        o=self.nt.nodes.new('ShaderNode'+kind);o.location=(x,y)
        if label:o.label=label
        return o
    def plug(self,v,s):
        if isinstance(v,bpy.types.NodeSocket):self.nt.links.new(v,s)
        else:s.default_value=v
    def op(self,op,a,b,x,y,clip=False):
        n=self.n('Math',x,y);n.operation=op;n.use_clamp=clip
        self.plug(a,n.inputs[0]);self.plug(b,n.inputs[1])
        return n.outputs[0]
    def fit(self,x,y,t,a,b,c,d):
        n=self.n('MapRange',x,y)
        n.clamp=True
        for i,k in enumerate([t,a,b,c,d]):self.plug(k,n.inputs[i])
        return n.outputs[0]
    def vec(self,op,a,b,x,y):
        n=self.n('VectorMath',x,y);n.operation=op
        self.plug(a,n.inputs[0]);self.plug(b,n.inputs[1])
        return n.outputs['Value' if op=='DISTANCE' else 'Vector']
    def noise(self,p,freq,speed,x,y,title,detail=2.31):
        n=self.n('TexNoise',x,y,title);n.noise_dimensions='4D'
        n.inputs['Scale'].default_value=freq;n.inputs['Detail'].default_value=detail
        n.inputs['Roughness'].default_value=.581
        self.plug(p,n.inputs['Vector']);key(n.inputs['W'],speed,.887)
        return n.outputs['Fac']
    def bump(self,signal,amt,distance,x,y,normal=None):
        n=self.n('Bump',x,y)
        self.plug(signal,n.inputs['Height']);self.plug(amt,n.inputs['Strength'])
        n.inputs['Distance'].default_value=distance
        if normal:self.plug(normal,n.inputs['Normal'])
        return n.outputs[0]
    def finish(self,s):
        self.plug(s,self.output.inputs[0])
        linear(self.nt)


def bell_material(mat):
    b=Graph(mat)
    path=b.n('Attribute',-1860,437,'Streaks, no radial seam')
    path.attribute_name='Along film'
    progress=b.n('Attribute',-1821,-267)
    progress.attribute_name='Flight'
    t=progress.outputs['Fac']
    axis=b.vec('MULTIPLY',path.outputs['Vector'],(1.,1.,.24),-1625,526)
    scroll=b.n('CombineXYZ',-1625,797,'Flow away from nozzle')
    key(scroll.inputs[2],-.0086)
    moving=b.vec('ADD',axis,scroll.outputs[0],-1405,587)
    ripple=b.noise(moving,18.71,.113,-1178,518,'Advected ribs',2.76)
    grain=b.noise(path.outputs['Vector'],41.51,.224,-1178,134,'Fine tension',1.93)
    neck=b.fit(-1423,-276,t,.003,.266,.833,.023)
    rim=b.fit(-1423,-569,t,.793,.974,.0,.413)
    mist=b.op('MAXIMUM',neck,rim,-1182,-287)
    grains=b.fit(-939,-451,grain,.259,.696,.077,.648)
    sparkle=b.op('MULTIPLY',mist,grains,-707,-376)
    n=b.bump(ripple,.375,.0121,-773,614)
    N=b.bump(grain,.376,.0064,-562,614,n)
    incidence=b.n('Fresnel',-234,315,'Water, two interfaces')
    incidence.inputs['IOR'].default_value=1.333
    b.plug(N,incidence.inputs['Normal'])
    mirror=b.n('BsdfAnisotropic',151,366,'Reflected gallery')
    mirror.inputs['Color'].default_value=(.982,.994,1.,1.)
    mirror.inputs['Roughness'].default_value=.076
    b.plug(N,mirror.inputs['Normal'])
    sheet=b.n('BsdfTransparent',180,700,'Millimetre thin water')
    sheet.inputs[0].default_value=(.962,.989,1.,1.)
    # The attenuated second reflection accounts for the departing interface.
    factor=b.op('MULTIPLY',incidence.outputs[0],1.331,-25,149)
    factor=b.op('ADD',factor,.053,172,134,True)
    thin=b.n('MixShader',390,490)
    b.plug(factor,thin.inputs[0]);b.plug(sheet.outputs[0],thin.inputs[1]);b.plug(mirror.outputs[0],thin.inputs[2])
    fringe=b.n('BsdfDiffuse',216,-63,'Bubbles just below the nozzle')
    fringe.inputs['Color'].default_value=(.848,.912,.935,1.)
    b.plug(N,fringe.inputs['Normal'])
    mix=b.n('MixShader',682,192)
    b.plug(sparkle,mix.inputs[0]);b.plug(thin.outputs[0],mix.inputs[1]);b.plug(fringe.outputs[0],mix.inputs[2])
    b.finish(mix.outputs[0])
    mat.diffuse_color=(.713,.845,.863,.38)
    mat.cycles.emission_sampling='NONE'
    mat[MARK]=EDITION

def basin_material(mat):
    b=Graph(mat)
    pos=b.n('NewGeometry',-2480,372).outputs['Position']
    dist=[b.vec('DISTANCE',pos,tuple(WING@Vector((x,-Z,LEVEL))),-2205,712-i*192) for i,x in enumerate(X)]
    m1=b.op('MINIMUM',dist[0],dist[1],-1996,673)
    m2=b.op('MINIMUM',dist[2],dist[3],-1996,271)
    d=b.op('MINIMUM',m1,m2,-1805,573)
    # Two roughness scales preserve the dark floor while breaking up reflections.
    rise=b.noise(pos,5.47,.038,-1884,-308,'Long swell',2.14)
    capillary=b.noise(pos,31.77,.191,-1663,-513,'Crossing wavelets',2.09)
    foam=b.noise(pos,71.359,.217,-1424,-686,'Surface foam',1.526)
    stretch=b.fit(-1543,94,rise,.243,.731,-.087,.087)
    tang=b.op('ADD',stretch,d,-1326,546)
    phase=b.op('MULTIPLY',tang,53.,-1112,566)
    time=b.n('Value',-1112,758,'Ring propagation')
    key(time.outputs[0],-.814)
    waves=b.op('ADD',phase,time.outputs[0],-907,561)
    signal=b.op('SINE',waves,0,-699,548)
    decay=b.fit(-692,298,d,.392,2.178,.176,.038)
    pulse=b.op('MULTIPLY',signal,decay,-486,497)
    height=b.op('ADD',pulse,rise,-283,498)
    normal=b.bump(height,.413,.028,-76,507)
    n=b.bump(capillary,.379,.011,154,516,normal)
    # Only aerate the impact strip and the very small upwelling at the stem.
    width=b.op('SUBTRACT',tang,.601,-1034,39)
    dist=b.op('ABSOLUTE',width,0,-826,39)
    fr=b.fit(-603,2,dist,.005,.149,.99,0.)
    center=b.fit(-808,-253,d,.046,.266,.77,0.)
    active=b.op('MAXIMUM',fr,center,-369,-132)
    amp=b.fit(-886,-584,foam,.392,.663,.049,.976)
    fog=b.op('MULTIPLY',amp,active,-152,-134)
    N=b.bump(foam,active,.012,389,516,n)
    color=b.n('MixRGB',115,-137,'Black stone through shallows')
    color.inputs[1].default_value=(.027,.029,.026,1.)
    color.inputs[2].default_value=(.853,.901,.843,1.)
    b.plug(fog,color.inputs[0])
    shine=b.fit(317,-276,fog,.007,.696,.068,.254)
    water=b.n('BsdfPrincipled',747,253,'Moving reflection')
    b.plug(color.outputs[0],water.inputs['Base Color'])
    b.plug(N,water.inputs['Normal']);b.plug(N,water.inputs['Coat Normal'])
    b.plug(shine,water.inputs['Roughness'])
    for name,value in [('IOR',1.333),('Specular IOR Level',.843),('Coat Weight',.317),
                       ('Coat Roughness',.087),('Transmission Weight',.047)]:
        water.inputs[name].default_value=value
    b.finish(water.outputs[0]);mat[MARK]=EDITION

def install(scene):
    o=find(scene,'water bells')
    if not o or o.data.get(MARK):return {}
    pool=next((m for m in scene.objects if m.type=='MESH' and m.name.startswith('Wang • reflecting pool') and abs((m.matrix_world@m.data.vertices[0].co).z-LEVEL)<.004),None)
    if not pool:raise ValueError('Missing Skylight Gallery pool at -9.538 m')
    count=filter_crowns(scene)
    mat=o.data.materials[0]
    faces=create_shell(o)
    o.data.materials.append(mat)
    bell_material(mat)
    if pool.data.materials[0].users>1:pool.data.materials[0]=pool.data.materials[0].copy()
    basin_material(pool.data.materials[0])
    return dict(crowns_removed=count,shells=faces)

def beads(scene):
    """Fine ballistic droplets. The 24-frame transport cycle shares one mesh."""
    stream=find(scene,'water bells')
    if not stream or find(scene,'Impact beads'):return 0
    rng=np.random.default_rng(810937)
    j=np.repeat(np.arange(4),208)
    size=len(j)
    a=rng.uniform(0,tau,size)
    ca,sa=np.cos(a),np.sin(a)
    radius=.603*np.take(SCALE,j)+.007*np.sin(17*a)+rng.uniform(-.026,.026,size)
    start=rng.random(size)
    period=rng.choice([3,4,6,8],size=size,p=[.148,.427,.334,.091])
    horizontal=rng.uniform(-.297,.584,size)
    speed=horizontal*period/24.
    extent=.00124+.00236*rng.random(size)**1.87
    # Camera distance is several metres. A slender smooth octahedron gives
    # each glint a changing profile without adding one object per bead.
    outline=np.array([[-1,0,0],[0,1,0],[1,0,0],[0,-1,0],[0,0,1],[0,0,-1]])
    base=np.array([[0,4,1],[1,4,2],[2,4,3],[3,4,0],[1,5,0],[2,5,1],[3,5,2],[0,5,3]])
    faces=(np.arange(size)[:,None,None]*6+base[None,:,:]).reshape(-1,3)
    def sample(frame):
        t=(start+frame/period)%1.
        r=radius+speed*t
        rise=4.905*t*(1.-t)*(period/24.)**2
        height=LEVEL-.012+rise
        p=np.column_stack((np.take(X,j)+ca*r,-Z-sa*r,height))
        tilt=extent*(1.07+.846*abs(2*t-1))
        v=p[:,None,:]+np.column_stack((extent,extent,tilt))[:,None,:]*outline[None,:,:]
        slant=(1.-2*t)*horizontal*1.347
        shift=slant[:,None]*tilt[:,None]*outline[None,:,2]
        v[:,:,0]+=ca[:,None]*shift
        v[:,:,1]-=sa[:,None]*shift
        return project(stream,v.reshape(-1,3))
    mesh=bpy.data.meshes.new('Wang • Impact beads')
    mesh.from_pydata(sample(0).tolist(),[],faces.tolist())
    mesh.update()
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),np.bool_))
    assert not mesh.validate()
    o=bpy.data.objects.new(mesh.name,mesh)
    stream.users_collection[0].objects.link(o)
    o.parent=stream;o.visible_shadow=False
    o.shape_key_add(name='Basis',from_mix=False)
    for i in range(1,24):
        k=o.shape_key_add(name='Impact %02d'%i,from_mix=False)
        k.data.foreach_set('co',sample(i).ravel())
        ticks={1:0.,i:0.,i+1:1.,i+2:0.,25:0.}
        for f,v in sorted(ticks.items()):
            k.value=v;k.keyframe_insert('value',frame=f)
    anim=mesh.shape_keys.animation_data
    for fc in anim.action.fcurves:
        fc.modifiers.new(type='CYCLES')
        for p in fc.keyframe_points:p.interpolation='LINEAR'
    m=bpy.data.materials.new('Wang • Entrained water')
    b=Graph(m)
    film=b.n('BsdfPrincipled',652,134)
    for slot,v in [('Base Color',(.787,.894,.948,1.)),('Roughness',.085),('Specular IOR Level',.73),
                   ('IOR',1.333),('Transmission Weight',.488),('Alpha',.884)]:
        film.inputs[slot].default_value=v
    b.finish(film.outputs[0])
    mesh.materials.append(m)
    o[MARK]=EDITION
    return size

def daylight(scene):
    rig=find(scene,'Skylight scatter') or find(scene,'Bridge')
    if not rig:return 0
    c=rig.users_collection[0]
    created=0
    def emit(label,point,aim,w,h,power,tint,gloss=1.):
        nonlocal created
        name='Wang • '+label
        if scene.objects.get(name):return
        data=bpy.data.lights.new(name,'AREA')
        o=bpy.data.objects.new(name,data)
        c.objects.link(o)
        data.shape='RECTANGLE';data.size=w;data.size_y=h
        data.color=tint;data.energy=power
        data.spread=2.752
        data.specular_factor=gloss
        if gloss<.5:o.visible_glossy=False
        p,a=(WING@Vector((x,-z,y)) for x,y,z in (point,aim))
        o.location=p;o.rotation_euler=(a-p).to_track_quat('-Z','Y').to_euler()
        o[MARK]=EDITION
        created+=1
    ivory=(1.,.937,.861)
    sky=(.884,.948,1.)
    glow=(1.,.786,.483)
    # Broad skylight and the secondary reflection off the gallery floor.
    emit('Daylight well',(-28.365,1.77,.121),(-28.363,-9.319,.012),13.245,6.432,1632.,sky,.378)
    for side in (-1,1):
        emit('Basin bounce '+str(side),(-27.103,-8.783,2.26*side),(-27.076,1.541,2.57*side),11.575,1.446,192.,ivory,.25)
    emit('West landing',(-39.619,-5.428,.273),(-46.253,-7.589,.231),7.967,2.27,367.,ivory)
    emit('Bronze canopy',(-20.216,-4.953,-.166),(-27.812,-8.471,.106),5.56,2.486,263.,sky)
    for side in (-1,1):
        emit('Wall return '+str(side),(-27.535,-6.011,7.528*side),(-27.491,-8.357,.094),12.211,1.76,217.,ivory)
        emit('Warm reveal '+str(side),(-27.016,-5.887,7.527*side),(-27.991,-8.773,8.671*side),9.41,.17,89.36,glow)
    emit('Lantern reflection',(.061,.885,-.342),(-.166,-4.512,.036),4.21,4.108,169.1,ivory,.314)
    emit('Oak pendant',(-5.793,.996,-5.476),(-4.037,-4.732,.195),3.22,2.11,92.,glow)
    emit('Early sun',(-4.72,.388,-8.8),(-1.225,-3.611,-1.22),9.25,4.23,207.,sky,.273)
    return created

def glass(scene):
    changed=0
    for name in ['laminated balustrades','blue skylight','clear insulated glazing','borrowed light screens']:
        o=find(scene,name)
        if not o or not o.data.materials:continue
        m=o.data.materials[0]
        if not m or not m.use_nodes or m.get(MARK):continue
        nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
        if name=='borrowed light screens' and b:
            b.inputs['Emission Strength'].default_value=.078
            b.inputs['Metallic'].default_value=.014
            b.inputs['Roughness'].default_value=.537
        for n in nt.nodes:
            if n.type=='BSDF_TRANSPARENT':
                n.inputs[0].default_value=(.941,.969,.981,1.) if name=='blue skylight' else (.963,.982,.973,1.)
            if n.type=='BSDF_ANISOTROPIC':
                n.inputs['Roughness'].default_value=.046 if name!='blue skylight' else .092
        m[MARK]=EDITION;changed+=1
    return changed


def apply(scene):
    """Native-only, idempotent Wang Center detail pass."""
    old=realign(scene)
    a=install(scene)
    return {'bridge':old,'beads':beads(scene),'water':a,'light':daylight(scene),'glass':glass(scene)}

