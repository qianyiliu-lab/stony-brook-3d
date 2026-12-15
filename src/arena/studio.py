"""Cycles finishing pass for the offline LaValle geometry.

The browser's seven local banks are represented by seven parented Blender
spot lights. A single scene property controls them. Existing daylight scenes
keep this property at zero. The data and textures arrive in the source GLB.
"""
import math
import bpy
from mathutils import Vector

LEVEL='lavalle_floodlights'
LAYER='06L   LaValle stadium lighting'
MASTS=(
    (-66.629,.633,34.32,2),(-59.384,65.659,33.6,1),(-59.31,-67.873,34.19,1),
    (63.892,-65.606,35.4,1),(63.932,28.822,35.44,3),
    (64.08,65.809,35.55,1),(64.267,-28.709,35.39,3),
)


def controlled(owner,attribute,scene,scale,bias=0.):
    curve=owner.driver_add(attribute)
    driver=curve.driver
    driver.type='SCRIPTED'
    variable=driver.variables.new()
    variable.name='level'
    variable.type='SINGLE_PROP'
    target=variable.targets[0]
    target.id_type='SCENE'
    target.id=scene
    target.data_path='["'+LEVEL+'"]'
    driver.expression=f'{float(bias):.5f}+{float(scale):.5f}*level'


def position(x,y,z):
    """Local Three.js coordinates to the imported Blender group's frame."""
    return Vector((x,-z,y))


def add_banks(scene,anchor):
    group=bpy.data.collections.new(LAYER)
    scene.collection.children.link(group)
    for i,(x,z,h,n) in enumerate(MASTS):
        data=bpy.data.lights.new(f'LaValle   /   Flood bank {i+1:02d}',type='SPOT')
        data.spot_size=math.radians(78 if n==1 else 85)
        data.spot_blend=.758
        data.shadow_soft_size=1.218 if n>1 else .847
        data.color=(.891,.945,1.)
        data.energy=0.
        controlled(data,'energy',scene,(96400,142100,156000)[n-1])
        obj=bpy.data.objects.new(data.name,data)
        group.objects.link(obj)
        obj.parent=anchor
        center=position(x,h-(1.06 if n==1 else 4.17),z)
        aim=position(0,.062,z*(.447 if abs(z)>40 else .576))
        vec=aim-center
        obj.location=center+vec.normalized()*.944
        obj.rotation_euler=vec.to_track_quat('-Z','Y').to_euler()
    return group


def relief(nt,shader,depth,amount):
    """Use the actual metric aggregate or panel texture as a shallow bump."""
    image=next((n for n in nt.nodes if n.type=='TEX_IMAGE'),None)
    if image is None or shader.inputs['Normal'].is_linked:
        return
    bump=nt.nodes.new('ShaderNodeBump')
    bump.name='LaValle relief'
    bump.location=(shader.location.x-277,shader.location.y-556)
    bump.inputs['Strength'].default_value=amount
    bump.inputs['Distance'].default_value=depth
    nt.links.new(image.outputs['Color'],bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],shader.inputs['Normal'])


def roughness(nt,shader,low,high,scale):
    source=nt.nodes.new('ShaderNodeNewGeometry')
    noise=nt.nodes.new('ShaderNodeTexNoise')
    mapping=nt.nodes.new('ShaderNodeMapRange')
    for n,dx in [(source,-838),(noise,-583),(mapping,-312)]:
        n.location=(shader.location.x+dx,shader.location.y-888)
    noise.inputs['Scale'].default_value=scale
    noise.inputs['Roughness'].default_value=.684
    noise.inputs['Detail'].default_value=2.356
    mapping.inputs[1].default_value=.22
    mapping.inputs[2].default_value=.79
    mapping.inputs[3].default_value=low
    mapping.inputs[4].default_value=high
    nt.links.new(source.outputs['Position'],noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'],mapping.inputs[0])
    nt.links.new(mapping.outputs[0],shader.inputs['Roughness'])


def finish_material(scene,m):
    nt=m.node_tree
    shader=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if shader is None:return
    v=shader.inputs
    name=m.name
    if name.endswith('Cast concrete and asphalt'):
        relief(nt,shader,.0145,.323)
        roughness(nt,shader,.817,.958,1.812)
    elif name.endswith('Aluminium and powder coat'):
        v['Coat Weight'].default_value=.131
        roughness(nt,shader,.417,.584,3.742)
    elif name.endswith('Seating and cushions'):
        relief(nt,shader,.0032,.192)
        v['Coat Weight'].default_value=.166
        v['Coat Roughness'].default_value=.382
    elif name.endswith('Press box glazing'):
        v['Roughness'].default_value=.148
        v['Metallic'].default_value=.327
        v['Coat Weight'].default_value=.323
        v['Coat Roughness'].default_value=.093
    elif name.endswith('Floodlight lenses'):
        v['Emission Color'].default_value=(.915,.958,1,1)
        controlled(v['Emission Strength'],'default_value',scene,10.631,.138)
        m.cycles.emission_sampling='NONE'
    elif name.endswith('LED panels'):
        controlled(v['Emission Strength'],'default_value',scene,1.252,.29)
        m.cycles.emission_sampling='NONE'
    elif name.endswith('Fluted stair towers'):
        relief(nt,shader,.0178,.457)
        roughness(nt,shader,.69,.867,3.413)
    elif name.endswith('Weathered walks'):
        relief(nt,shader,.0142,.411)
    elif name.endswith('Blue standing-seam roof'):
        v['Coat Weight'].default_value=.132
        v['Coat Roughness'].default_value=.267
        roughness(nt,shader,.328,.527,2.257)
    elif name.endswith(('Yew and boxwood','Leaf sprays','Practice lawns')):
        if v['Base Color'].is_linked:
            nt.links.new(v['Base Color'].links[0].from_socket,v['Emission Color'])
            v['Emission Strength'].default_value=.094 if name.endswith('Leaf sprays') else .056
            v['Specular IOR Level'].default_value=.18
            m.cycles.emission_sampling='NONE'
        if not name.endswith('Leaf sprays'):relief(nt,shader,.037,.334)
    elif name.endswith('Fabric membrane'):
        relief(nt,shader,.0093,.209)
        v['Sheen Weight'].default_value=.138
        roughness(nt,shader,.725,.872,2.33)
    elif name.endswith('Polyurethane and DecoTurf'):
        relief(nt,shader,.0033,.141)
    elif name.endswith('Turf'):
        roughness(nt,shader,.786,.953,1.117)


def apply(scene):
    """Keep the rig idempotent and local to the imported stadium collection."""
    if scene.get('lavalle_bank_count',0)==len(MASTS):return len(MASTS)
    anchor=next((o for o in scene.objects if o.type=='EMPTY' and o.name.startswith('Kenneth P. LaValle Stadium')),None)
    if anchor is None:return 0
    materials={m for o in anchor.children_recursive if o.type=='MESH' for m in o.data.materials
               if m and m.name.startswith('LaValle ') and m.use_nodes}
    if not materials:return 0
    scene[LEVEL]=0.
    scene.id_properties_ui(LEVEL).update(min=0.,max=1.,soft_min=0.,soft_max=1.,
        description='LaValle Stadium floodlight power and scoreboard brightness')
    for m in materials:finish_material(scene,m)
    group=add_banks(scene,anchor)
    scene['lavalle_bank_count']=len(group.objects)
    scene['lavalle_material_count']=len(materials)
    return len(group.objects)
