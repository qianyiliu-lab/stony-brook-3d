"""Run with Blender --background --factory-startup --python frontage/check_blender.py."""
import bpy,sys,math,pathlib
from mathutils import Vector
import numpy as np
path=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(path))
bpy.ops.wm.read_factory_settings(use_empty=True)
assert bpy.ops.import_scene.gltf(filepath=str(path/'frontage-test.glb'),import_pack_images=True,
 import_shading='NORMALS',merge_vertices=False,import_select_created_objects=False)=={'FINISHED'}
scene=bpy.context.scene
def p(*args):print('STUDY',*args,flush=True)
meshes=list(bpy.data.meshes)
lights=[o for o in scene.objects if o.type=='LIGHT']
for o in lights:p(o.name,o.data.type,round(o.data.energy,4),tuple(o.matrix_world.translation))
p('mesh',len(meshes),'faces',sum(len(m.polygons) for m in meshes),'textures',len(bpy.data.images))
assert len(lights)==4 and len(meshes)>64
for m in meshes:
 co=np.empty(len(m.vertices)*3,dtype=np.float32)
 m.vertices.foreach_get('co',co)
 assert np.isfinite(co).all(),m.name
materials=[m for m in bpy.data.materials if 'reading room' in m.name or 'Theatre lobby' in m.name]
for m in materials:
 assert m.use_nodes and any(n.type=='TEX_IMAGE' for n in m.node_tree.nodes),m.name
p('glass',len(materials))
modes=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if modes:
 from blender_staller import apply,xyz
 if 'bare' not in modes:apply(scene)
 cam=bpy.data.objects.new('Staller lens',bpy.data.cameras.new('Staller lens'))
 scene.collection.objects.link(cam);scene.camera=cam
 cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=24
 scene.render.engine='CYCLES';scene.cycles.samples=12
 scene.cycles.use_denoising=True;scene.cycles.max_bounces=5
 scene.render.resolution_percentage=100
 scene.render.resolution_x=928;scene.render.resolution_y=522
 scene.render.image_settings.file_format='PNG'
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.2
 scene.world=bpy.data.worlds.new('Sky');scene.world.color=(.44,.54,.69)
 views={'concert':((30.58,.835,-76.291),(30.58,-1.01,-97.65),47),
        'piano':((27.34,-2.562,-96.69),(30.58,-3.39,-98.91),53),
        'stage':((31.59,-2.563,-95.45),(30.56,1.01,-64),62),
        'foyer':((30.49,-2.52,-53.88),(30.46,-.69,-59.9),66),
        'close':((25.29,-3.742,-93.467),(30.87,-1.67,-99.22),64)}
 for mode in modes:
  if mode not in views:continue
  eye,target,fov=views[mode]
  cam.location=xyz(*eye);cam.rotation_euler=(xyz(*target)-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.lens=12/math.tan(math.radians(fov*.5))
  scene.render.filepath=str(path/('blender-'+mode+'.png'))
  bpy.ops.render.render(write_still=True)
  p('proof',mode)
