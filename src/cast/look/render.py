"""Inspect the current dressed campus models in a small independent Blender stage."""
from pathlib import Path
import bpy,sys,json,math
from mathutils import Matrix,Quaternion,Vector
from math import radians,sin,cos,pi
DIR=Path(__file__).resolve().parent
CACHE=DIR/'cache'
sys.path.insert(0,str(DIR))
args=sys.argv[sys.argv.index('--')+1:]
version=args[0]
shots=[name for name in args[1:] if not name.startswith('-')]
test='--still' not in args and version!='before'
high='--high' in args
def keylight(s,n,xyz,aim,watts,size,tint):
    lamp=bpy.data.lights.new(n,'AREA')
    lamp.shape='DISK'
    lamp.energy=watts;lamp.size=size;lamp.color=tint
    obj=bpy.data.objects.new(n,lamp)
    obj.location=xyz;obj.rotation_euler=(Vector(aim)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
    s.collection.objects.link(obj)
def camera(s,info):
    cam=bpy.data.cameras.new('Reference')
    obj=bpy.data.objects.new('Camera',cam)
    s.collection.objects.link(obj);s.camera=obj
    cam.sensor_fit='HORIZONTAL';cam.sensor_width=36
    cam.lens=36/(2*math.tan(radians(info['fov'])/2)*info['aspect'])
    cam.clip_start=.023;cam.clip_end=1000
    x,y,z=info['position'];obj.location=(x,-z,y)
    x,y,z,w=info['rotation'];obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=Quaternion((1.,0.,0.),pi*.5)@Quaternion((w,x,y,z))
    return obj
def light(s,mid):
    s.world=w=bpy.data.worlds.new('Overcast noon')
    w.use_nodes=True
    nt=w.node_tree
    bg=nt.nodes.get('Background')
    if '--studio' in args:
        bg.inputs[0].default_value=(.82,.868,1,1)
        bg.inputs[1].default_value=.457
        aim=(0,0,mid)
        keylight(s,'Large window',(-2.7,-3.16,4.07),aim,522,3.5,(1,.881,.78))
        keylight(s,'Separation',(2.61,.911,3.24),aim,377,1.99,(1,.91,.771))
        keylight(s,'Room fill',(1.49,-2.06,1.714),aim,67,1.92,(.848,.941,1.))
    else:
        env=nt.nodes.new('ShaderNodeTexEnvironment')
        env.image=bpy.data.images.load(str(DIR.parent.parent/'lookdev/autumn_park_2k.hdr'))
        nt.links.new(env.outputs[0],bg.inputs[0])
        bg.inputs[1].default_value=.733
    emission=nt.nodes.new('ShaderNodeBackground')
    emission.inputs[0].default_value=(.46,.518,.529,1)
    emission.inputs[1].default_value=.92
    ray=nt.nodes.new('ShaderNodeLightPath')
    mix=nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(ray.outputs['Is Camera Ray'],mix.inputs[0]);nt.links.new(bg.outputs[0],mix.inputs[1])
    nt.links.new(emission.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs[0])
def render(name):
    stem=version+'-'+name;info=json.loads((CACHE/(stem+'.json')).read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    if '--memory' in args:
        import memory_stage
        memory_stage.paint(s,name)
    else:
        bpy.ops.import_scene.gltf(filepath=str(CACHE/(stem+'.glb')),import_shading='NORMALS',merge_vertices=False,import_select_created_objects=False)
    s.render.engine='CYCLES'
    s.cycles.device='CPU'
    s.render.threads_mode='FIXED';s.render.threads=4
    s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=3;s.cycles.transparent_max_bounces=12
    s.cycles.samples=28 if high else 12;s.cycles.use_denoising=True
    s.cycles.use_adaptive_sampling=False
    s.cycles.sample_clamp_indirect=4.7
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.37
    s.render.resolution_x=1216 if high else 864;s.render.resolution_y=760 if high else 540
    s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.filepath=str(CACHE/(stem+('-studio' if '--studio' in args else '-day')+'.png'))
    pic='pair' in name or 'wide' in name
    camera(s,info)
    light(s,.53 if pic else 1.43)
    bpy.ops.mesh.primitive_plane_add(size=13,location=(0,0,-.0364 if pic else -.002))
    ground=bpy.context.object
    ground.data.materials.append(bpy.data.materials.new('Light grey felt'))
    ground.data.materials[0].diffuse_color=(.132,.157,.088,1)
    bodies=[o for o in s.objects if o.type=='MESH' and ('Student' in o.name or 'Faculty' in o.name)]
    for ob in bodies:
        m=ob.data.materials[0]
        print('Body',ob.name,len(ob.data.vertices),m.name)
        if '--info' in args:
            for n in m.node_tree.nodes:
                print(n.name,n.type,'to',[(k.name,[a.to_socket.name for a in k.links]) for k in n.outputs if k.links])
    if test and '--memory' not in args:
        import character_shader
        character_shader.stage(bodies,CACHE/'people-data.js')
    if '--info' not in args:bpy.ops.render.render(write_still=True)
for name in shots:render(name)
