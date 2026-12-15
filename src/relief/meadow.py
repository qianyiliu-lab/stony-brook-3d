"""A rooted, instance-based Cycles lawn with time-varying wind lean. 
The scale and planting mask are generated from the web terrain by meadow.cjs.
"""
import bpy,math,random,numpy as np
from math import sin,cos,pi
from mathutils import Color

def add(scene,root):
    if (root/'relief/turf.bin').exists():
        seeds=np.fromfile(root/'relief/turf.bin',dtype='<f4').reshape((-1,9))
    else:raise FileNotFoundError('Run node relief/meadow.cjs to generate the local turf point set.')
    # Thin around blades that will be occluded. A stable index, no random camera changes.
    assert 200000<len(seeds)<550000 and np.isfinite(seeds).all()
    rng=random.Random(4531)
    sample=rng.uniform
    # The GLB uses a coarser stand. It must not protrude through the high resolution one.
    for obj in scene.objects:
        if obj.type=='MESH' and any(m and 'live fescue' in m.name for m in obj.data.materials):
            obj.hide_render=True
    coll=bpy.data.collections.new('05L   Staller Steps • meadow')
    scene.collection.children.link(coll)
    def mesh(name,xyz,tris=None):
        m=bpy.data.meshes.new(name)
        if tris:m.from_pydata(xyz,[],tris)
        else:
            m.vertices.add(len(xyz))
            m.vertices.foreach_set('co',np.ascontiguousarray(xyz,dtype='f4').ravel())
        m.update()
        o=bpy.data.objects.new(name,m);coll.objects.link(o)
        return o
    def attribute(o,label,values):
        v=o.data.attributes.new(label,'FLOAT_VECTOR','POINT')
        v.data.foreach_set('vector',np.ascontiguousarray(values,dtype='f4').ravel())
    pos=[];tris=[];tints=[]
    # Each tuft has short and longer blades. At the tip the midrib is
    # almost horizontal. The base starts a few millimetres below the roots.
    for i in range(9):
        a=i*2.39996+sample(-.93,.93);x,y=cos(a),sin(a)
        radius=sample(.006,.034);N=sample(.013,.041)
        W=sample(.00166,.00364);length=sample(.036,.081);phi=a+sample(-1.42,1.42)
        color=Color(rng.choice([(.178,.215,.052),(.137,.173,.051),(.211,.229,.073),(.116,.153,.035),(.154,.237,.039),(.153,.207,.068)]))
        first=len(pos)
        for j in range(4):
            f=j/3;g=phi+.507*f
            for k in ([-1,1] if j<3 else [0]):
                w=W*k*(1.-.64*f)
                pos.append((x*(radius+N*f*f)-sin(g)*w,y*(radius+N*f*f)+cos(g)*w,length*f*(1.-.097*f*f)-.0035))
                tints.append([c*(.31+.935*f)*sample(.945,1.05) for c in color]+[1.])
        tris.extend([[first+k for k in tri] for tri in [[0,1,3],[0,3,2],[2,3,5],[2,5,4],[4,5,6]]])
    cluster=mesh('Fescue • nursery',pos,tris)
    tint=cluster.data.color_attributes.new(name='Season',type='FLOAT_COLOR',domain='POINT')
    tint.data.foreach_set('color',np.array(tints,dtype='f4').ravel())
    for poly in cluster.data.polygons:poly.use_smooth=True
    cluster.hide_set(True);cluster.hide_render=True
    mat=bpy.data.materials.new('Fescue • thin film and transmission');mat.use_nodes=True
    nt=mat.node_tree
    col=nt.nodes.new('ShaderNodeVertexColor');col.layer_name='Season';col.location=(-728,185)
    inst=nt.nodes.new('ShaderNodeAttribute');inst.attribute_type='INSTANCER';inst.attribute_name='tint';inst.location=(-698,-59)
    mult=nt.nodes.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.location=(-432,154)
    mult.inputs[0].default_value=.74;nt.links.new(col.outputs[0],mult.inputs[1]);nt.links.new(inst.outputs['Color'],mult.inputs[2])
    p=nt.nodes.get('Principled BSDF');p.location=(-16,302)
    p.inputs['Roughness'].default_value=.783
    p.inputs['Specular IOR Level'].default_value=.151
    p.inputs['Sheen Weight'].default_value=.175
    nt.links.new(mult.outputs[0],p.inputs['Base Color'])
    back=nt.nodes.new('ShaderNodeBsdfTranslucent');back.location=(94,-422)
    nt.links.new(mult.outputs[0],back.inputs[0])
    mix=nt.nodes.new('ShaderNodeMixShader');mix.location=(406,266)
    mix.inputs[0].default_value=.264
    nt.links.new(p.outputs[0],mix.inputs[1]);nt.links.new(back.outputs[0],mix.inputs[2])
    out=nt.nodes.get('Material Output');out.location=(653,275);nt.links.new(mix.outputs[0],out.inputs[0])
    cluster.data.materials.append(mat)
    turf=mesh('Staller • individual grass roots',seeds[:,:3])
    turf.hide_select=True;turf.display_type='BOUNDS'
    attribute(turf,'heading',np.stack([np.zeros(len(seeds)),np.zeros(len(seeds)),seeds[:,3]],-1))
    attribute(turf,'vigor',seeds[:,[4,4,5]])
    attribute(turf,'tint',seeds[:,6:9])
    nt=bpy.data.node_groups.new('Lawn • fescue and wind','GeometryNodeTree')
    nt.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    nt.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    def make(t,x,y):
        n=nt.nodes.new(t);n.location=(x,y);return n
    def attr(name,x,y):
        n=make('GeometryNodeInputNamedAttribute',x,y)
        n.data_type='FLOAT_VECTOR';n.inputs['Name'].default_value=name
        return n.outputs['Attribute']
    def connect(a,b):nt.links.new(a,b)
    plant=make('GeometryNodeInstanceOnPoints',387,310)
    connect(make('NodeGroupInput',-154,414).outputs[0],plant.inputs['Points'])
    source=make('GeometryNodeObjectInfo',-192,188)
    source.inputs['Object'].default_value=cluster
    connect(source.outputs['Geometry'],plant.inputs['Instance'])
    connect(attr('vigor',62,-187),plant.inputs['Scale'])
    bearing=attr('heading',-194,-119)
    pos=make('GeometryNodeInputPosition',-1471,-311)
    noise=make('ShaderNodeTexNoise',-973,-508);noise.noise_dimensions='4D'
    noise.inputs['Scale'].default_value=.412;noise.inputs['Detail'].default_value=1.35
    connect(pos.outputs[0],noise.inputs['Vector'])
    t=make('GeometryNodeInputSceneTime',-1471,-649)
    speed=make('ShaderNodeMath',-1225,-589);speed.operation='MULTIPLY'
    speed.inputs[1].default_value=.516;connect(t.outputs['Seconds'],speed.inputs[0]);connect(speed.outputs[0],noise.inputs['W'])
    a=make('ShaderNodeMapRange',-726,-481)
    a.inputs['To Min'].default_value=-.17;a.inputs['To Max'].default_value=.268
    connect(noise.outputs[0],a.inputs[0])
    x=make('ShaderNodeCombineXYZ',-486,-413)
    connect(a.outputs[0],x.inputs[1])
    lean=make('ShaderNodeVectorMath',110,25);lean.operation='ADD'
    connect(x.outputs[0],lean.inputs[0]);connect(bearing,lean.inputs[1])
    connect(lean.outputs[0],plant.inputs['Rotation'])
    connect(plant.outputs[0],make('NodeGroupOutput',706,286).inputs[0])
    mod=turf.modifiers.new('Wind over Staller Steps','NODES');mod.node_group=nt;mod.show_viewport=False
    scene['fescue_points']=len(seeds);scene['fescue_blades']=len(seeds)*9
    print('Turf',len(seeds),'tufts',len(seeds)*9,'individual blades',flush=True)
