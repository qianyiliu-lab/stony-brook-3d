"""Cycles look development. Textures and source plant available from Poly Haven under CC0."""
import json,math,os,pathlib
import bpy,bmesh,numpy as np

ROOT=pathlib.Path(__file__).resolve().parent/'blender_proofs'/'assets'
def source(name,data=False):
    img=bpy.data.images.load(str(ROOT/name),check_existing=True)
    if data:img.colorspace_settings.name='Non-Color'
    if not img.packed_file:img.pack()
    return img
def node(nt,kind,x,y):
    n=nt.nodes.new('ShaderNode'+kind)
    n.location=(x,y)
    return n
def tex(nt,name,x,y,socket=None,data=False,box=False):
    n=node(nt,'TexImage',x,y)
    n.image=source(name,data)
    if box:n.projection='BOX';n.projection_blend=.16
    if socket:nt.links.new(socket,n.inputs[0])
    return n.outputs[0]
def mul(nt,a,b,x,y,power=1):
    n=node(nt,'MixRGB',x,y)
    n.blend_type='MULTIPLY'
    n.inputs[0].default_value=power
    nt.links.new(a,n.inputs[1])
    if isinstance(b,tuple):n.inputs[2].default_value=b
    else:nt.links.new(b,n.inputs[2])
    return n.outputs[0]
def norm(nt,bs,signal,strength,x,y):
    n=node(nt,'NormalMap',x,y)
    n.inputs[0].default_value=strength
    nt.links.new(signal,n.inputs[1])
    nt.links.new(n.outputs[0],bs.inputs['Normal'])
def light(s):
    # HDRI lighting, with disk energy limited before placing the controllable warm key.
    if os.environ.get('SBU_LIGHT')=='procedural':return
    world=s.world
    nt=world.node_tree
    ns=nt.nodes
    bg=ns.get('Background')
    env=node(nt,'TexEnvironment',-1380,740)
    sky_id='qwantani_late_afternoon_puresky'
    env.image=source(pathlib.Path(__file__).resolve().parent/'patina/scans'/f'{sky_id}-hdri-4k.hdr')
    env.label='Poly Haven · '+sky_id
    tc=node(nt,'TexCoord',-1920,750)
    mp=node(nt,'Mapping',-1690,770)
    mp.inputs['Rotation'].default_value[2]=math.radians(91.965+174-218)
    nt.links.new(tc.outputs['Generated'],mp.inputs[0])
    nt.links.new(mp.outputs[0],env.inputs[0])
    # Avoid double shadows with the independently adjustable area subtended by the sun.
    lower=node(nt,'VectorMath',-1050,750)
    lower.operation='MINIMUM'
    lower.inputs[1].default_value=(13,13,13)
    nt.links.new(env.outputs[0],lower.inputs[0])
    rays=node(nt,'LightPath',-1060,1130)
    clean=node(nt,'MixRGB',-450,690)
    # Camera rays only see sky above the horizon, not unrelated off-site hills or buildings.
    fade=ns.get('Mix')
    if not fade:fade=next(n for n in ns if n.type=='MIX_RGB' and n!=clean)
    amount=next(n for n in ns if n.type=='MAP_RANGE')
    amount.inputs['From Min'].default_value=.009
    amount.inputs['From Max'].default_value=.121
    fade.inputs[1].default_value=(1.58,1.70,1.89,1)
    fade.location=(-740,220)
    nt.links.new(lower.outputs[0],fade.inputs[2])
    nt.links.new(rays.outputs['Is Camera Ray'],clean.inputs[0])
    nt.links.new(lower.outputs[0],clean.inputs[1])
    nt.links.new(fade.outputs[0],clean.inputs[2])
    nt.links.new(clean.outputs[0],bg.inputs[0])
    bg.inputs[1].default_value=1.422
    sun=next(o for o in s.objects if o.type=='LIGHT' and o.data.type=='SUN')
    sun.data.color=(1,.774,.592)
    sun.data.energy=5.91
    sun.data.angle=math.radians(.635)
    s.view_settings.exposure=-.09
    s.cycles.diffuse_bounces=3
    s.cycles.max_bounces=6
    s.world.mist_settings.depth=2100
    s.world.mist_settings.start=45
    for c in s.node_tree.nodes:
        if c.label=='Atmospheric perspective':c.inputs[2].default_value=(.97,1.08,1.20,1)

def leaves(m,material='tree_small_02_leaves',tinted=True):
    nt=m.node_tree
    b=nt.nodes.get('Principled BSDF')
    b.location=(0,120)
    out=nt.nodes.get('Material Output')
    out.location=(800,120)
    b.inputs['Specular IOR Level'].default_value=.22
    b.inputs['Roughness'].default_value=.59
    shade=tex(nt,material+'_diff_1k.jpg',-1300,480)
    if tinted:
        gamma=node(nt,'RGBToBW',-940,480)
        nt.links.new(shade,gamma.inputs[0])
        factor=node(nt,'Math',-700,480)
        factor.operation='MULTIPLY'
        factor.inputs[1].default_value=9.4
        nt.links.new(gamma.outputs[0],factor.inputs[0])
        col=node(nt,'ObjectInfo',-760,155)
        shade=mul(nt,col.outputs['Color'],factor.outputs[0],-420,380)
    nt.links.new(shade,b.inputs['Base Color'])
    nt.links.new(shade,b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value=.17
    m.cycles.emission_sampling='NONE'
    raw=tex(nt,material+'_nor_gl_1k.jpg',-1280,-100,data=True)
    norm(nt,b,raw,.32,-725,-140)
    trans=node(nt,'BsdfTranslucent',80,-455)
    nt.links.new(shade,trans.inputs[0])
    mix=node(nt,'MixShader',300,150)
    mix.inputs[0].default_value=.28
    nt.links.new(b.outputs[0],mix.inputs[1])
    nt.links.new(trans.outputs[0],mix.inputs[2])
    if tinted:
        nt.links.new(mix.outputs[0],out.inputs['Surface'])
        return
    alpha=tex(nt,material+'_alpha_1k.jpg',-1260,-490,data=True)
    clear=node(nt,'BsdfTransparent',340,400)
    output=node(nt,'MixShader',550,120)
    gate=node(nt,'Math',-500,-770)
    gate.operation='GREATER_THAN'
    gate.inputs[1].default_value=.45
    nt.links.new(alpha,gate.inputs[0])
    nt.links.new(gate.outputs[0],output.inputs[0])
    nt.links.new(clear.outputs[0],output.inputs[1])
    nt.links.new(mix.outputs[0],output.inputs[2])
    nt.links.new(output.outputs[0],out.inputs['Surface'])

def pbr_wood(name):
    m=bpy.data.materials.new('Poly Haven • '+name)
    m.use_nodes=True
    nt=m.node_tree
    bs=nt.nodes.get('Principled BSDF')
    nt.links.new(tex(nt,name+'_diff_1k.jpg',-950,300),bs.inputs['Base Color'])
    norm(nt,bs,tex(nt,name+'_nor_gl_1k.jpg',-950,-50,data=True),.63,-455,-100)
    packed=tex(nt,name+'_arm_1k.jpg',-950,-490,data=True)
    channel=node(nt,'SeparateRGB',-570,-450)
    nt.links.new(packed,channel.inputs[0])
    nt.links.new(channel.outputs[1],bs.inputs['Roughness'])
    return m

def tree_geometry():
    # Preserve the original 123,107 woody triangles and UVs. Reduce the ~1.94M
    # leaf triangles to sampled textured leaves anchored in the same 3D canopy.
    spec=json.loads((ROOT/'tree_small_02_1k.gltf').read_text())
    binary=ROOT/'tree_small_02.bin'
    assert binary.stat().st_size==spec['buffers'][0]['byteLength']
    def read(k):
        a=spec['accessors'][k]
        v=spec['bufferViews'][a['bufferView']]
        dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
        ar=np.fromfile(binary,dtype=dt,count=v['byteLength']//np.dtype(dt).itemsize,offset=v.get('byteOffset',0))
        return ar.reshape(a['count'],-1)
    pos=[read(0),read(10)]
    uv=[read(3)*np.array([3,.6])+np.array([0,.4]),read(12)]
    ind=[read(4).astype('i4').reshape(-1,3),read(14).astype('i4').reshape(-1,3)+len(pos[0])]
    rng=np.random.default_rng(929)
    size=16800
    centers=read(5)
    sel=rng.choice(len(centers),size,replace=False)
    p=centers[sel]
    n=read(6)[sel]
    def unit(x):return x/np.maximum(1e-9,np.linalg.norm(x,axis=1,keepdims=True))
    along=unit(np.cross(n,rng.normal(size=n.shape)))
    across=unit(np.cross(n,along))
    a=along*rng.uniform(.046,.078,(size,1))
    b=across*rng.uniform(.023,.044,(size,1))
    # Six-vertex silhouette. Keep coordinates inside a photographed blade.
    pos.append(np.stack((p-a,p-.48*a-.91*b,p+.45*a-b,p+a,p+.44*a+.93*b,p-.51*a+.8*b),axis=1).reshape(-1,3))
    uv.append(np.tile(np.array([[.712,.27],[.73,.266],[.782,.236],[.817,.172],[.77,.196],[.73,.224]]),(size,1)))
    ind.append((np.arange(size)[:,None]*6+np.array([0,1,3,1,2,3,0,3,5,3,4,5])).reshape(-1,3)+len(pos[0])+len(pos[1]))
    pos=np.concatenate(pos).astype('f4')
    pos[:,2]-=np.clip(pos[:,1]/3,0,1)*.54
    geo=pos[:,[0,2,1]].copy()
    geo[:,1]*=-1
    uv=np.concatenate(uv).astype('f4')
    uv[:,1]=1-uv[:,1]
    ix=np.concatenate(ind).astype('i4')
    mesh=bpy.data.meshes.new('Tree Small 02 • campus LOD')
    mesh.vertices.add(len(geo))
    mesh.vertices.foreach_set('co',geo.ravel())
    mesh.loops.add(ix.size)
    mesh.loops.foreach_set('vertex_index',ix.ravel())
    mesh.polygons.add(len(ix))
    mesh.polygons.foreach_set('loop_start',np.arange(len(ix),dtype='i4')*3)
    mesh.update(calc_edges=True)
    uv_layer=mesh.uv_layers.new()
    uv_layer.data.foreach_set('uv',uv[ix.ravel()].ravel())
    for name in ('tree_small_02_branch','tree_small_02'):
        mesh.materials.append(pbr_wood(name))
    leaf=bpy.data.materials.new('Broadleaf • translucent')
    leaf.use_nodes=True
    leaves(leaf)
    mesh.materials.append(leaf)
    mesh.polygons.foreach_set('material_index',np.repeat(np.arange(3,dtype='i4'),[len(i) for i in ind]))
    mesh.polygons.foreach_set('use_smooth',np.arange(len(ix))<len(ind[0])+len(ind[1]))
    mesh.update()
    assert not mesh.validate()
    return mesh

def planting(s,height):
    # Preserve the original inclinations of the four imported shrubs.
    doc=json.loads((ROOT/'shrub_02_1k.gltf').read_text())
    for im in doc['images']:
        im['uri']=pathlib.Path(im['uri']).name
    src=ROOT/'shrub_02_local.gltf'
    src.write_text(json.dumps(doc))
    before=set(s.objects)
    bpy.ops.import_scene.gltf(filepath=str(src),import_pack_images=True,import_select_created_objects=False)
    originals=sorted([o for o in s.objects if o not in before and o.type=='MESH'],key=lambda x:x.name)
    assert len(originals)==4
    material=bpy.data.materials.new('Shrub 02 • leaves')
    material.use_nodes=True
    leaves(material,'shrub_02',False)
    group=bpy.data.collections.new('05C   Underplanting')
    s.collection.children.link(group)
    for ob in originals:
        ob.data.materials.clear()
        ob.data.materials.append(material)
        ob.rotation_mode='XYZ'
    rng=np.random.default_rng(374)
    def place(x,z,h,base=None):
        model=originals[rng.integers(4)]
        child=model.copy()
        group.objects.link(child)
        child.location=(x,-z,height(x,z)-.045 if base is None else base)
        child.rotation_euler.z+=rng.uniform(0,math.tau)
        k=h/model.dimensions.z
        child.scale=(k,k,k)
    # The graded stream is now its own structure. Keep all new shrubs
    # outside the coping and clear of access stairs.
    from relief.native import Ground
    for side in (-1,1):
        for start in (37.51,51.84,59.52,67.83,75.68):
            for j in range(6):
                u=start+j*.555
                v=side*rng.uniform(6.21,6.647)
                x,z=Ground.project(u,v,117.88,41.98,math.atan2(-76.64,105.52))
                place(x,z,rng.uniform(.625,1.299))
    for j in range(16):
        x,z=Ground.project(7.31+.073*j,-19.522-j*.698)
        place(x,z,rng.uniform(.461,.85))
    for ob in originals:bpy.data.objects.remove(ob,do_unlink=True)

def paving(s):
    m=bpy.data.materials['Campus ground']
    nt=m.node_tree
    bs=nt.nodes.get('Principled BSDF')
    original=bs.inputs['Base Color'].links[0].from_socket
    color=node(nt,'SeparateRGB',-380,-1360)
    nt.links.new(original,color.inputs[0])
    difference=node(nt,'Math',-160,-1360)
    difference.operation='SUBTRACT'
    nt.links.new(color.outputs[1],difference.inputs[0])
    nt.links.new(color.outputs[0],difference.inputs[1])
    grass=node(nt,'MapRange',100,-1460)
    grass.inputs['From Min'].default_value=.013
    grass.inputs['From Max'].default_value=.034
    nt.links.new(difference.outputs[0],grass.inputs[0])
    pos=node(nt,'NewGeometry',-2060,-1410)
    uv=node(nt,'VectorMath',-1810,-1410)
    uv.operation='SCALE'
    uv.inputs['Scale'].default_value=.36
    nt.links.new(pos.outputs[0],uv.inputs[0])
    def layers(tag,row):
        choice=node(nt,'MixRGB',-590,row)
        nt.links.new(grass.outputs[0],choice.inputs[0])
        for i,name in enumerate(('concrete_pavement_02','leafy_grass')):
            c=tex(nt,name+'_'+tag+'_1k.jpg',-1490+i*330,row,uv.outputs[0],data=tag!='diff')
            nt.links.new(c,choice.inputs[i+1])
        return choice.outputs[0]
    diffuse=layers('diff',-1470)
    normals=layers('nor_gl',-1830)
    rough=layers('rough',-2180)
    bright=mul(nt,diffuse,(2.25,2.18,1.91,1),-380,-2040)
    grain=mul(nt,original,bright,110,-1930,.53)
    ao=node(nt,'AmbientOcclusion',-260,-2320)
    ao.inputs['Distance'].default_value=1.35
    ao.samples=3
    shaded=mul(nt,grain,ao.outputs['AO'],310,-1940,.39)
    nt.links.new(shaded,bs.inputs['Base Color'])
    # Diffuse blades break the grazing specular response of mown ground.
    # Bare roughness scans alone make the entire embankment look varnished.
    rough_mix=node(nt,'MixRGB',370,-2150)
    nt.links.new(grass.outputs[0],rough_mix.inputs[0])
    nt.links.new(rough,rough_mix.inputs[1])
    rough_mix.inputs[2].default_value=(.937,.937,.937,1.)
    nt.links.new(rough_mix.outputs[0],bs.inputs['Roughness'])
    spec=node(nt,'MapRange',432,-2440)
    nt.links.new(grass.outputs[0],spec.inputs[0])
    spec.inputs['To Min'].default_value=.292
    spec.inputs['To Max'].default_value=.133
    nt.links.new(spec.outputs[0],bs.inputs['Specular IOR Level'])
    norm(nt,bs,normals,.64,310,-2320)
    for m in bpy.data.materials:
        if not m.name.startswith('Trunks'):continue
        nt=m.node_tree
        bs=nt.nodes.get('Principled BSDF')
        uv=node(nt,'TexCoord',-1310,0)
        mulv=node(nt,'VectorMath',-1080,0)
        mulv.operation='MULTIPLY'
        mulv.inputs[1].default_value=(1,4.15,1)
        nt.links.new(uv.outputs['UV'],mulv.inputs[0])
        def bark(tag,y):
            return tex(nt,'jolcham_oak_bark_01_'+tag+'_1k.jpg',-810,y,mulv.outputs[0],tag!='diff')
        nt.links.new(bark('diff',180),bs.inputs['Base Color'])
        nt.links.new(bark('rough',-520),bs.inputs['Roughness'])
        norm(nt,bs,bark('nor_gl',-170),.61,-390,-620)

def mineral(s):
    # Bake a repeatable mottled mask in texture space, projected in metres.
    rng=np.random.default_rng(1816)
    n=768
    total=np.zeros((n,n))
    for grid,strength in [(4,.105),(11,.093),(29,.048),(92,.052),(313,.038),(768,.037)]:
        z=rng.normal(0,1,(grid,grid))
        t=np.arange(n)*grid/n
        i=t.astype(int)
        f=t-i
        f=f*f*(3-2*f)
        row=z[:,i]*(1-f)+z[:,(i+1)%grid]*f
        value=row[i,:]*(1-f[:,None])+row[(i+1)%grid,:]*f[:,None]
        total+=value*strength
    pixels=np.repeat(np.clip(total+.72,.08,1)[...,None],4,axis=-1).astype('f4')
    pixels[:,:,3]=1
    mask=bpy.data.images.new('Mineral fleck • 9 m',n,n,alpha=False)
    mask.colorspace_settings.name='Non-Color'
    mask.pixels.foreach_set(pixels.ravel())
    mask.pack()
    for mat in bpy.data.materials:
        if not mat.name.startswith(('Brick bond','Precast panels','Roof membrane','Stone and concrete')):continue
        nt=mat.node_tree
        bs=nt.nodes.get('Principled BSDF')
        if not bs or not bs.inputs['Base Color'].is_linked:continue
        pos=node(nt,'NewGeometry',-1540,-960)
        uv=node(nt,'VectorMath',-1280,-960)
        uv.operation='SCALE'
        uv.inputs['Scale'].default_value=.11
        nt.links.new(pos.outputs[0],uv.inputs[0])
        texnode=node(nt,'TexImage',-1030,-960)
        texnode.image=mask
        texnode.projection='BOX'
        texnode.projection_blend=.15
        nt.links.new(uv.outputs[0],texnode.inputs[0])
        col=bs.inputs['Base Color'].links[0].from_socket
        nt.links.new(mul(nt,col,texnode.outputs[0],-600,-930,.51),bs.inputs['Base Color'])
        if not bs.inputs['Roughness'].is_linked:
            nt.links.new(texnode.outputs[0],bs.inputs['Roughness'])
        bs.inputs['Specular IOR Level'].default_value=.4
        bs.inputs['Coat Weight'].default_value=.067
        bs.inputs['Coat Roughness'].default_value=.34

def flight(s):
    from mathutils import Vector
    cam=s.camera.copy()
    cam.data=s.camera.data.copy()
    cam.name='19   Autumn flight • 12 s'
    cam.data.name=cam.name
    s.camera.users_collection[0].objects.link(cam)
    s.render.fps=24
    s.frame_start=1
    s.frame_end=288
    # A smooth quadratic camera rail, independent of the static hero camera.
    for frame in range(1,289):
        u=(frame-1)/287.
        t=u*u*(3-2*u)
        location=Vector((250,-131,93))*(1-t)**2+Vector((153,-166,57))*2*t*(1-t)+Vector((145,-80,24))*t*t
        aim=Vector((66,19,3)).lerp(Vector((105,-35,2)),t)
        cam.location=location
        cam.rotation_euler=(aim-location).to_track_quat('-Z','Y').to_euler()
        cam.keyframe_insert('location',frame=frame)
        cam.keyframe_insert('rotation_euler',frame=frame)
    cam.animation_data.action.name='Academic Mall • descending arc'
    close=s.camera.copy()
    close.data=s.camera.data.copy()
    close.name='20   Fountain • 2.5 s opening'
    close.data.name=close.name
    close.data.dof.use_dof=True
    close.data.dof.aperture_fstop=1.12
    close.data.dof.aperture_blades=9
    close.data.lens=38
    close.data.dof.focus_distance=8.7
    s.camera.users_collection[0].objects.link(close)
    for i in range(1,61):
        u=(i-1)/59
        z=1.09+.53*u
        a=math.radians(-113+23*u)
        reach=8.82-.64*u
        loc=Vector((117.88+reach*math.cos(a),-41.98-reach*math.sin(a),z))
        aim=Vector((117.88,-41.98,1.879-.17*u))
        close.location=loc
        close.rotation_euler=(aim-loc).to_track_quat('-Z','Y').to_euler()
        close.keyframe_insert('location',frame=i)
        close.keyframe_insert('rotation_euler',frame=i)
    close.animation_data.action.name='Fountain • approach'
    s.frame_set(1)

def apply(s,work,campus,height):
    s.cycles.sample_clamp_direct=8
    s.cycles.sample_clamp_indirect=3
    light(s)
    paving(s)
    planting(s,height)
    mineral(s)
    flight(s)
