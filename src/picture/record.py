"""Assembly replay, actual mesh selections and original Geometry Nodes editors.
No pre-rendered interface overlays or reconstructed drawings.
"""
import bpy, math, bmesh, json
import numpy as np
from mathutils import Vector
from .diagram import layout
from .blocking import pt
def bind(e):
    globals().update({k:e[k] for k in ('root','tall','log','records','objects')})
def frames(n,cfg,review):
    if 'proof' in cfg:return review
    return range(n)
def hold(x,a=0.,b=1.):
    q=min(1,max(0,(x-a)/(b-a)))
    return q*q*(3.-2*q)
def shot(e):
    with e.context():
        for obj in list(e.coll.objects):
            if obj.type!='MESH' or not obj.data.materials:continue
            mat=obj.data.materials[0]
            if not mat or not mat.use_nodes:continue
            t=mat.node_tree
            imgs=[n for n in t.nodes if n.type=='TEX_IMAGE' and n.image and n.image.colorspace_settings.name=='sRGB']
            if 'corneal gloss' in mat.name or 'overlapping vanes' in mat.name or not imgs:
                # Workbench ignores vertex colours in Texture mode. Retain
                # those actual colours by indexing the active color layer.
                m=obj.data
                attr=m.color_attributes.active_color
                if attr and len(attr.data) and attr.domain=='POINT':
                    count=len(attr.data);texels=np.ones((count,4),np.float32)
                    attr.data.foreach_get('color',texels.ravel())
                    if 'corneal gloss' in mat.name:
                        texels[:,:3]*=.42
                    ix=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',ix)
                    start=np.empty(len(m.polygons),np.int32);m.polygons.foreach_get('loop_start',start)
                    lengths=np.diff(np.append(start,len(ix)))
                    texels=np.add.reduceat(texels[ix],start,axis=0)/lengths[:,None]
                    count=len(m.polygons)
                    dim=math.ceil(math.sqrt(count))
                    img=bpy.data.images.new('Workbench • '+obj.name,width=dim,height=dim,float_buffer=True)
                    img.colorspace_settings.name='Linear Rec.709'
                    a=np.zeros((dim*dim,4),np.float32);a[:count]=texels
                    img.pixels.foreach_set(a.ravel());img.update()
                    ix=np.repeat(np.arange(count),lengths)
                    uv=m.uv_layers.new(name='Workbench')
                    m.uv_layers.active=uv
                    coords=np.column_stack([ix%dim+.5,ix//dim+.5]).astype('f')/dim
                    uv.data.foreach_set('uv',coords.ravel())
                    node=t.nodes.new('ShaderNodeTexImage');node.image=img;node.interpolation='Closest'
                    node.location=(-1981,-1914);t.nodes.active=node
                else:
                    mat.diffuse_color=(.013,.008,.004,1.) if 'corneal gloss' in mat.name else (.242,.262,.271,1.)
                continue
            t.nodes.active=imgs[0]
        e.v3().shading.show_xray=False
def isolate_roof(obj):
    def in_bounds(u,v):
        x=u-93;z=-v+46
        a=x*math.cos(.157)+z*math.sin(.157)
        b=z*math.cos(.157)-x*math.sin(.157)
        return -118<a<-22.52 and -60.48<b<62.91
    bm=bmesh.new();bm.from_mesh(obj.data)
    bad=[]
    for f in bm.faces:
        p=obj.matrix_world@f.calc_center_median()
        if not in_bounds(p[0],p[1]):bad.append(f)
    bmesh.ops.delete(bm,geom=bad,context='FACES')
    if bm.verts:bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bm.to_mesh(obj.data);bm.free();obj.data.update()
def set_height_mesh(e,obj,amount,origin):
    # Editing a local .blend library copy lets us preserve the source file.
    if obj.type!='MESH':return
    obj.scale.z=amount*origin.z
    obj.location.z=-.48*(1.-amount)
def layers(e,cfg):
    e.load('Melville • Envelope',objects('melville')+['Roof planes'])
    roof=e.objects['Roof planes']
    isolate_roof(roof)
    e.vl.update()
    e.v3().overlay.grid_scale=5.
    q,r,extent=e.fit([o for o in e.objects.values() if o.name.startswith('Melville') and o.type=='MESH'])
    log('Library',tuple(q),r,len(roof.data.polygons))
    wall=e.objects['Melville • Precast panels']
    base=wall.scale.copy()
    def moment(name):
        if name==wall.name:return 0
        if name.startswith('Roof '):return 34
        terms={'shadowed':14,'dark aluminium':20,'entry glazing':25,'reading':29,'reflective':28,'blind':24,'diffuser':31,'silver':35,'roof glass':36,'skylight':37,'runoff':37,'LIBRARY':40,'Frank Melville':40}
        return next((when for key,when in terms.items() if key in name),21)
    items=[o for o in e.coll.objects if o.type=='MESH']
    # The principal concrete is editable, mullion assemblies are independent.
    shot(e)
    for i in frames(60,cfg,[0,9,19,33,39,47,59]):
        e.exit_edit()
        t=i/59.
        for o in items:o.hide_set(i<moment(o.name))
        e.scene.frame_set(i+1)
        if i<28:
            e.select(wall.name)
            set_height_mesh(e,wall,.032+.968*hold(i,0,17),base)
        else:
            e.select(None)
            set_height_mesh(e,wall,1.,base)
        h=hold(i,0,52)
        if 17<=i<28:e.edit()
        e.shading('SINGLE' if i<44 else 'TEXTURE',i<36)
        e.v3().overlay.show_floor=True
        e.v3().overlay.grid_scale=5.
        offset=Vector((0,0,-9.1*(1.-hold(i,0,18))))
        e.view_at(q+offset,18+61*h,64-53.5*h,r*((1.48 if tall else 1.13)-.324*t),lens=49+2*t)
        yield e.record('panels',i,.397 if i==0 else .073)
    e.exit_edit()
def drone(e,cfg):
    e.load('Roth • Plumage',['Roth drake 01','Roth iris 01','Roth covert 01','Roth down 01'])
    bird=e.objects['Roth drake 01']
    targets=[e.objects[a] for a in ['Roth iris 01','Roth covert 01','Roth down 01']]
    shot(e)
    e.v3().overlay.grid_scale=.1
    e.v3().clip_start=.003
    for i in frames(48,cfg,[0,12,19,29,38,47]):
        t=i/47.
        e.select(bird.name if i<=24 else None)
        e.scene.frame_set(11+round(t*35))
        for k,obj in enumerate(targets):
            obj.hide_set(i<[11,24,29][k])
        q,r,d=e.fit([bird]+targets)
        # Blender local forward is -Y after glTF y-up conversion.
        f=bird.matrix_world.to_quaternion()@Vector((0,-1,0))
        front=math.degrees(math.atan2(f.x,-f.y))
        if i==0:log('heading',front,tuple(q),tuple(d))
        e.shading('SINGLE' if i<18 else 'TEXTURE',i<20)
        e.v3().overlay.show_floor=i<32
        if i<12:e.edit()
        a=front+121.-63.*hold(t)
        e.view_at(q,a,24.-13*t,r*((1.49 if tall else 1.047)-.103*t),lens=51+4*t)
        yield e.record('plumage',i,.29 if i==0 else .081)
    e.exit_edit()
def focus_nodes(e,nodes):
    with e.context(e.node):
        sp=e.node.spaces.active
        t=sp.edit_tree
        if not t:return
        for node in t.nodes:node.select=node in nodes
        if nodes:t.nodes.active=nodes[0];bpy.ops.node.view_selected()
        else:bpy.ops.node.view_all()
def parts(t,terms):
    return [n for n in t.nodes if n.type in terms]
def facade(e,cfg):
    e.load('Staller • Brick and glass',objects('staller'))
    m='Staller • Brick bond'
    e.select(m);q,r,ext=e.fit()
    log('Foyer dims',tuple(q),r,tuple(ext))
    e.v3().overlay.grid_scale=4.;e.v3().overlay.show_floor=True
    t=e.active.active_material.node_tree;layout(t)
    shot(e)
    e.shading('SINGLE')
    yield from e.nodes()
    def look(i):
        f=i/35.
        east=pt((30.43,4.313,-51.28))
        to=Vector([east[0],-east[2],east[1]])
        e.view_at(to,-34+43*hold(f),11-17*f,(61.-35.*f)*(1.52 if tall else 1),lens=54.)
    for n in t.nodes:n.select=False
    for i in frames(36,cfg,[0,10,16,25,34]):
        e.scene.frame_set(i+61)
        look(i)
        e.shading('SINGLE' if i<10 else 'TEXTURE',i<10)
        if i==10 or i==16:
            a=next((n for n in t.nodes if n.type=='TEX_IMAGE' and n.image and 'Diffuse' in n.image.name),None)
            if a:
                focus_nodes(e,[a]+[edge.from_node for edge in a.inputs[0].links])
                t.nodes.active=a
        elif i==0:focus_nodes(e,[])
        elif i in (24,25):focus_nodes(e,parts(t,['NORMAL_MAP','BEVEL']))
        elif i==32 or i==34:focus_nodes(e,parts(t,['BSDF_PRINCIPLED','OUTPUT_MATERIAL']))
        e.v3().overlay.show_outline_selected=i<10
        yield e.record('brick',i,.215 if i in (0,10,17,24,32) else .082)
def seed_patch(obj):
    # Cropping the domain, rather than scaling the blades, keeps a fixed
    # physical density in the geometry-node close-up.
    import bpy
    mesh=obj.data;n=len(mesh.vertices)
    v=np.empty((n,3),np.float32);mesh.vertices.foreach_get('co',v.ravel())
    x,_,z=pt((20.298,0,9.441))
    dev=Vector((x,-z,0))
    center=v[np.argmin((v[:,0]-dev[0])**2+(v[:,1]-dev[1])**2)]
    inside=np.hypot(v[:,0]-center[0],v[:,1]-center[1])<2.13
    m=bpy.data.meshes.new('Fescue • local planting patch')
    m.vertices.add(int(inside.sum()))
    m.vertices.foreach_set('co',v[inside].ravel());m.update()
    for attr in ('heading','vigor','tint'):
        a=mesh.attributes[attr];s=np.empty(n*3,np.float32);a.data.foreach_get('vector',s)
        b=m.attributes.new(attr,'FLOAT_VECTOR','POINT');b.data.foreach_set('vector',s.reshape(-1,3)[inside].ravel())
    m.update();obj.data=m
    log('Rooted patch',len(m.vertices),tuple(center))
    return Vector(center)
def grass(e,cfg):
    e.load('Fescue • Staller Steps',['Staller • individual grass roots','Fescue • nursery'])
    obj=e.objects['Staller • individual grass roots']
    e.objects['Fescue • nursery'].hide_set(True)
    obj.hide_select=False;obj.display_type='TEXTURED'
    e.select(obj.name);q=seed_patch(obj)
    mod=obj.modifiers[0]
    mod.show_viewport=True
    nt=mod.node_group
    layout(nt);e.vl.update()
    e.v3().overlay.grid_scale=.25;e.v3().overlay.show_floor=False
    e.v3().overlay.show_outline_selected=False
    e.shading('VERTEX')
    e.v3().overlay.show_outline_selected=False
    e.v3().clip_start=.002
    yield from e.nodes('modifier')
    info=next(n for n in nt.nodes if n.type=='INSTANCE_ON_POINTS')
    time=next(n for n in nt.nodes if n.type=='INPUT_SCENE_TIME')
    for i in frames(42,cfg,[0,9,16,25,37,41]):
        t=i/41.
        e.scene.frame_set(6+4*i)
        e.view_at(q+Vector((0.,0.,.032)),147.+38.*t,14.8-5.1*t,(3.141-2.828*hold(t))*(1.213 if tall else 1.),lens=52.)
        if i==0:focus_nodes(e,[])
        if i in (9,16):focus_nodes(e,[info]+[a.from_node for a in nt.links if a.to_node==info and a.from_node.type!='GROUP_INPUT'])
        if i in (24,25):focus_nodes(e,[time]+[a.to_node for a in nt.links if a.from_node==time])
        if i in (34,37):focus_nodes(e,parts(nt,['TEX_NOISE','MAP_RANGE']))
        yield e.record('wind',i,.332 if i==0 else .11)
def take(e,cfg):
    def run(tag):return 'all' in cfg or tag in cfg
    if run('panels'):yield from layers(e,cfg)
    if run('plumage'):yield from drone(e,cfg)
    if run('brick') or run('wind') or 'wake' in cfg:
        yield from e.split()
        if run('brick'):yield from facade(e,cfg)
        if run('wind'):yield from grass(e,cfg)
        if 'wake' in cfg:yield from waves(e,cfg)


def waves(e,cfg):
    # Load the authored, displaced surface and the travelling drake.
    # The small edit scene keeps the real shape keys, texture and nodes.
    e.load('Roth • Contact line',['Roth • rippled meniscus','Roth drake 01',
          'Roth iris 01','Roth covert 01','Roth down 01'])
    byname=lambda n:next(o for o in e.objects.values() if o.name.startswith(n))
    pond=byname('Roth • rippled meniscus');duck=byname('Roth drake 01')
    pond.hide_select=False;pond.hide_viewport=False;pond.display_type='TEXTURED'
    e.select(pond.name)
    nodes=next(m for m in pond.modifiers if m.type=='NODES')
    nodes.show_viewport=True
    tree=nodes.node_group
    if 'Roth Pond' not in tree.name:raise RuntimeError(tree.name)
    layout(tree)
    for x in tree.nodes:
        if x.type=='OBJECT_INFO' and x.inputs['Object'].default_value and x.inputs['Object'].default_value.name.startswith('Roth drake 01'):
            x.inputs['Object'].default_value=duck
    e.vl.update();shot(e);e.v3().clip_start=.0042
    mat=pond.active_material
    mat.diffuse_color=(.071,.165,.192,1.)
    if mat.use_nodes:mat.node_tree.nodes.active=next(n for n in mat.node_tree.nodes if n.type=='OUTPUT_MATERIAL')
    pond.color=(.071,.165,.192,1.)
    e.v3().overlay.show_floor=False
    yield from e.nodes('modifier')
    moment=next(n for n in tree.nodes if n.type=='INPUT_SCENE_TIME')
    move=next(n for n in tree.nodes if n.type=='SET_POSITION')
    ducknode=next(n for n in tree.nodes if n.type=='OBJECT_INFO' and n.inputs[0].default_value==duck)
    for i in frames(42,cfg,[0,9,15,22,30,37,41]):
        a=i/41.
        e.scene.frame_set(2+i)
        e.vl.update()
        e.shading('SINGLE' if i<9 else 'TEXTURE',False)
        e.v3().overlay.show_outline_selected=False
        pond.show_wire=i<15;pond.show_all_edges=i<15
        if i==0:focus_nodes(e,[])
        if i==9:focus_nodes(e,[moment]+[link.to_node for link in tree.links if link.from_node==moment])
        if i==15:focus_nodes(e,[ducknode]+[link.to_node for link in tree.links if link.from_node==ducknode])
        if i==22:focus_nodes(e,parts(tree,['TEX_IMAGE','IMAGE_TEXTURE'])[:2])
        if i==30:focus_nodes(e,[move]+[a.from_node for a in tree.links if a.to_node==move and a.from_node.type!='GROUP_INPUT'])
        if i==37:focus_nodes(e,[move]+parts(tree,['GROUP_OUTPUT']))
        f=duck.matrix_world.to_quaternion()@Vector((0,-1,0))
        head=math.degrees(math.atan2(f.x,-f.y))
        center=duck.matrix_world.translation.copy()
        center+=Vector((0.,0.,.049))-.101*(1.-a)*f
        if i==0:log('Contact',tuple(center),head,len(pond.data.polygons))
        e.view_at(center,head+132.-52.*hold(a),64.-48.*hold(a),
            (1.49-.523*hold(a))*(1.381 if tall else 1.062),lens=48+6*a)
        yield e.record('wake',i,.362 if i==0 else .122)
