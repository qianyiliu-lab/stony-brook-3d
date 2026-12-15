"""Read an isolated Wang GLB, audit its actual Blender data, optionally render."""
from pathlib import Path
import sys,json,math,bpy
import numpy as np
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
here=root/'spire'/'proof'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
tag=args.pop(0) if args else 'module1'
assert all(c.isalnum() or c in ('-','_') for c in tag)
bpy.ops.wm.read_factory_settings(use_empty=True)
assert bpy.ops.import_scene.gltf(filepath=str(here/(tag+'.glb')),
    import_pack_images=True,import_shading='NORMALS',merge_vertices=False,
    import_select_created_objects=False)=={'FINISHED'}
scene=bpy.context.scene
if 'film' in args:
    sys.path.insert(0,str(root))
    from spire.finish import apply
    print('Thin film',apply())
    tag+='-film'
report={'triangles':0,'meshes':0,'images':0,'bad':[],'pack':[],'surface':{},
        'envelope':{},'pools':[],'normals':{}}
for obj in scene.objects:
    if obj.type!='MESH':
        continue
    g=obj.data
    q=np.empty(len(g.vertices)*3,np.float32)
    g.vertices.foreach_get('co',q)
    sizes=np.empty(len(g.polygons),np.float32)
    g.polygons.foreach_get('area',sizes)
    report['meshes']+=1
    report['triangles']+=len(sizes)
    if not np.isfinite(q).all() or not np.all(sizes>0.0):
        report['bad'].append(obj.name)
    if obj.name.startswith('Wang • reflecting pool'):
        report['pools'].append([obj.name,round((obj.matrix_world@g.vertices[0].co).z,3)])
    if obj.parent is not None and 'outer envelope' in obj.parent.name:
        xyz=q.reshape(-1,3)
        report['envelope'][obj.name]=[len(sizes),xyz.min(axis=0).tolist(),xyz.max(axis=0).tolist()]
        for slot in obj.material_slots:
            m=slot.material
            if not m or not m.use_nodes:
                continue
            shader=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
            if not shader:
                continue
            report['surface'][m.name]={k.name:round(k.default_value,3) for k in shader.inputs
                if k.type=='VALUE' and k.name in ('Metallic','Roughness','Coat Weight','Thin Film Thickness','Thin Film IOR','Alpha')}
            report['normals'][m.name]=shader.inputs['Normal'].is_linked
for im in bpy.data.images:
    if im.type=='IMAGE':
        report['images']+=1
        if not im.packed_file:report['pack'].append(im.name)
(here/(tag+'-native.json')).write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
assert not report['bad'] and not report['pack']
assert len(report['pools'])==4
print('BLENDER',report['meshes'],report['triangles'],report['images'],'envelope',len(report['envelope']))
if not any(s.isdigit() for s in args):
    raise SystemExit(0)

s=scene
s.render.engine='CYCLES'
s.cycles.device='CPU'
s.render.threads_mode='FIXED'
s.render.threads=3
s.cycles.use_denoising=True
s.cycles.samples=15 if 'hd' in args else 7
s.cycles.max_bounces=4
s.cycles.transparent_max_bounces=7
s.render.resolution_x=1280 if 'hd' in args else 800
s.render.resolution_y=round(s.render.resolution_x*9/16)
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
def add(data):
    obj=bpy.data.objects.new(data.name,data)
    s.collection.objects.link(obj)
    return obj
sun=add(bpy.data.lights.new('Daylight','SUN'))
sun.rotation_euler=Vector((.77,.61,-.902)).normalized().to_track_quat('-Z','Y').to_euler()
sun.data.energy=4.786
sun.data.angle=.015
sun.data.color=(1,.853,.727)
w=s.world=bpy.data.worlds.new('Afternoon')
w.use_nodes=True
n=w.node_tree.nodes
hdri=n.new('ShaderNodeTexEnvironment')
hdri.image=bpy.data.images.load(str(root/'patina/scans/qwantani_afternoon_puresky-hdri-2k.hdr'))
w.node_tree.links.new(hdri.outputs[0],n['Background'].inputs[0])
n['Background'].inputs[1].default_value=.646
cam=s.camera=add(bpy.data.cameras.new('Gate'))
cam.data.sensor_fit='HORIZONTAL'
def xyz(u,y,v):
    c=math.cos(.157)
    s=math.sin(.157)
    return Vector((277+u*c-v*s,93-u*s-v*c,y))
views=[
    ((24,27.8,12.6),(.16,21,.1),39),
    ((-9.572,24.169,9.113),(.014,22.82,.017),35),
    ((-7.337,9.941,9.348),(.442,7.221,.279),47),
    ((16.94,-2.92,37.159),(5.973,.62,18.38),49),
    ((-49.46,35.931,61.373),(-3.788,3,-3.662),54),
    ((.36,-3.03,50.34),(.03,1.753,14.033),33)
]
for choice in args:
    if not choice.isdigit():
        continue
    eye,focus,fov=views[int(choice)]
    cam.location=xyz(*eye)
    cam.rotation_euler=(xyz(*focus)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=cam.data.sensor_width/(2*math.tan(math.radians(fov*.5))*16/9)
    s.render.filepath=str(here/(tag+'-native-'+choice+'.png'))
    bpy.ops.render.render(write_still=True)
