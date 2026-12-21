"""Build a self-contained studio scene with Blender 4.5 in background mode."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
base = Path(__file__).resolve().parents[1] / "model"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'S1450.glb'), import_pack_images=True)
s = bpy.context.scene
s.name = 'S-1450 | International Student Center'
s.unit_settings.system='METRIC'
s.render.engine='CYCLES'
s.cycles.samples=64
s.cycles.use_denoising=True
s.world=bpy.data.worlds.new('Overcast sky')
s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.49,.59,.72,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.36
s.render.resolution_x,s.render.resolution_y=1920,1080
s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
count=0
for m in list(s.objects):
    if m.type!='MESH':continue
    count+=1
    mat=m.active_material
    if mat:
        m.name=mat.name
        if mat.name.startswith('Contact shadows'):
            m.hide_render=True
    if len(m.data.polygons)==12 and min(m.dimensions)>.008:
        b=m.modifiers.new("Edge highlights","BEVEL")
        b.width=min(.003,min(m.dimensions)*.1)
        b.segments=3
        b.harden_normals=True
for mat in bpy.data.materials:
    if mat.name.startswith('Opal glass') and mat.use_nodes:
        nodes=mat.node_tree.nodes
        emit=nodes.new('ShaderNodeEmission')
        emit.inputs['Color'].default_value=(1,.89,.69,1)
        emit.inputs['Strength'].default_value=3.4
        mat.node_tree.links.new(emit.outputs[0],next(n for n in nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
def point(x,y,z):
    return Vector((x,-z,y))
def fixture(name,p,t,size,watts=None,color=None):
    if watts:
        d=bpy.data.lights.new(name,'AREA')
        d.energy=watts
        d.shape='DISK'
        d.size=size
        d.color=color
    else:
        d=bpy.data.cameras.new(name)
        d.lens=size
        d.clip_start=.025
    ob=bpy.data.objects.new(name,d)
    s.collection.objects.link(ob)
    ob.location=point(*p)
    ob.rotation_euler=(point(*t)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for i,z in enumerate([-4.1,-.2,3.8]):
    fixture('Ceiling softbox '+str(i+1),(0,3.09,z),(0,0,z),2.65,115,(1,.89,.77))
fixture('Light from courtyard',(0,2,-6.36),(1,.84,0),3.42,410,(.85,.92,1))
fixture('Gallery fill',(-3.5,1.9,-2.71),(2,1,-2),2.4,134,(.94,.98,1))
fixture('Opal accent',(3.33,2.29,-4.05),(3.75,2.2,-4.05),.8,8,(1,.68,.41))
fixture('02 | Study counter',(-1.8,1.53,-3.15),(1.18,1.13,-5.96),19)
fixture('03 | Hometown wall',(-.28,1.64,3.35),(3.6,1.64,3.35),34)
s.camera=fixture('01 | Lounge',(-2.6,1.44,-1.23),(1.65,1.28,-3.83),18)
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        a.spaces.active.region_3d.view_perspective='CAMERA'
        a.spaces.active.overlay.show_overlays=False
        a.spaces.active.shading.color_type='TEXTURE'
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'S1450.blend'),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(base/'S1450.blend'))
s=bpy.context.scene
assert count==sum(o.type=='MESH' for o in s.objects) and s.camera and count>300
print('Verified meshes',count,'packed images',sum(bool(i.packed_file) for i in bpy.data.images))
if '--proof' in sys.argv:
    s.render.resolution_percentage=100
    s.cycles.samples=28
    s.render.filepath=str(Path(sys.argv[-1]).resolve())
    bpy.ops.render.render(write_still=True)
