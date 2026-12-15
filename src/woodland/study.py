"""Optional CPU-only Cycles tests with a neutral backdrop and local terrain heights.

From the project root: blender --background --factory-startup --threads 6
--python-exit-code 1 --python woodland/study.py -- study --areas 5 22 24 29
All PNGs and the face report stay in woodland/proof. This does not open,
modify or save any .blend or .glb. It is a vegetation diagnostic, not the
complete campus, and other buildings and light rigs will affect the final look.
"""
from pathlib import Path
import bpy,sys,math,json,numpy as np,time
from mathutils import Vector
Q=Path(__file__).resolve().parent
P=Q/'proof'
P.mkdir(exist_ok=True)
sys.path.insert(0,str(Q.parent))
from woodland import studio as st
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
label=args.pop(0) if args and not args[0].startswith('-') else 'study'
if not label.replace('-','').replace('_','').isalnum():
    raise ValueError('Choose an output label without a directory')
from relief.native import Ground
data=json.loads(Path('campus.json').read_text('utf8'))
ground=Ground(data)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU'
s.render.threads_mode='FIXED';s.render.threads=6
s.cycles.samples=10 if '--hd' in args else 4
s.cycles.use_denoising=True;s.cycles.max_bounces=4;s.cycles.transparent_max_bounces=24
s.cycles.sample_clamp_indirect=4.2;s.cycles.sample_clamp_direct=15
s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2
s.render.resolution_x=1088 if '--hd' in args else 704
s.render.resolution_y=int(s.render.resolution_x*9/16);s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.use_persistent_data=True
s.world=bpy.data.worlds.new('Reference sky');s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.62,.778,1,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=1.09
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.24
sun=bpy.data.lights.new('Sun','SUN');sun.energy=4.84;sun.color=(1,.806,.593);sun.angle=.027
obj=bpy.data.objects.new('Sun',sun);obj.rotation_euler=Vector((.77,.61,-.83)).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(obj)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('QA'));s.collection.objects.link(cam);s.camera=cam;cam.data.clip_end=7600
views=[
 [[87,26,70],[119,1,40],39],
 [[144,1.3,42],[114,2.6,40],38],
 [[82.264,2.68,-43.762],[76.32,8,-37.89],47],
 [[116,2,32],[108,8,58],52],
 [[121.4,1.24,45.5],[123.48,2.8,48.15],43],
 [[121.65,1.57,57.80],[124.2,4.6,59],53],
 [[124.33,1.6,52.3],[124,8.2,60],54],
 [[139,1.68,45],[133.4,1,42.8],43],
 [[116,4.5,52.55],[126,6,56],29],
 [[114,15,71],[121,10,56],44],
 [[-90,27,278],[-66,5,368],41],
 [[-82,.57,343],[-70,-.46,338],48],
 [[-347,68,390],[-713,18,693],42],
 [[184,516,1118],[47,-17,-120],51],
 [[-926,11,806],[-981,7,851],49],
 [[123.73,3.25,47.78],[123.89,4.125,48.76],40],
 [[169,8,-1],[117.88,1.9,41.98],31],
 [[144,45,112],[88,0,23],44],
 [[79,5,-37],[75,7,-35],43],
 [[129,3.9,54.5],[131,4.5,49.5],38],
 [[126.14,3.373,53.15],[124.331,4.14,55.36],35],
 [[122.69,2.57,46.49],[123.334,4.22,48.17],39],
 [[162.02,10.7,4.73],[117.881,2.4,41.98],28],
 [[97,21,59],[174,4,-6],51],
 [[137,3.6,43],[133,4.3,43],36],
 [[82,2.66,-40],[75.8,5.42,-37.3],25],
 [[83,4.3,-37.3],[77.3,5.41,-37.31],33],
 [[90,20,59.3],[181,13,-12],48],
 [[194,13.2,-22],[116.61,2.69,41.42],31],
 [[112.5,4.2,50.5],[113,9.1,64],32],
 [[115.6,8.8,58.5],[112,9.6,63],27],
 [[-194.4,-1.58,-9.3],[-186,1.9,-16.5],58]
]
ids=[int(k)for k in args if k.isdigit()]or [0,1,2,4,5,6,7,8,9,16]
t=time.time()
# Preserve measured coordinates for camera-to-camera comparisons.
report=st.apply(s,ground)
if '--areas' in args:
    faces=0;bad=0;small=0;by={}
    for m in bpy.data.meshes:
        area=np.empty(len(m.polygons),dtype='f4')
        m.polygons.foreach_get('area',area)
        assert np.isfinite(area).all()
        b=int((area==0).sum())
        bad+=b
        small+=int((area<1e-14).sum())
        faces+=len(area)
        by[m.name]=[len(area),b,float(area.min())]
    test=dict(report=report,areas=by,faces=faces,bad=bad,tiny=small)
    (P/(label+'-area.json')).write_text(json.dumps(test,indent=1),encoding='utf8')
    print('AREAS',faces,bad,small,flush=True)
    assert not bad
for o in list(s.objects):
 if o.type!='MESH':continue
 x,y,z=o.location
 o.hide_render=(12 not in ids and 13 not in ids and 14 not in ids and abs(x-101)>350) or (max(ids)<10 and abs(-y-32)>160)
print('LOADED',time.time()-t,flush=True)
bpy.ops.mesh.primitive_plane_add(size=4200,location=(0,0,-1.36))
g=bpy.context.object;grass=bpy.data.materials.new('Context');grass.use_nodes=True
grass.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.122,.165,.058,1);g.data.materials.append(grass)
bpy.ops.mesh.primitive_cylinder_add(vertices=60,radius=18.54,depth=.2,location=(117.88,-41.98,-.335))
circle=bpy.context.object
deck=bpy.data.materials.new('Paving');deck.use_nodes=True
deck.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.42,.39,.35,1)
circle.data.materials.append(deck)
vec=lambda p:Vector((p[0],-p[2],p[1]))
for i in ids:
 eye,aim,f=views[i]
 cam.location=vec(eye);cam.rotation_euler=(vec(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=36*9/16/(2*math.tan(math.radians(f/2)))
 s.render.filepath=str(P/(label+'-'+str(i)+'.png'))
 bpy.ops.render.render(write_still=True)
 print('RENDERED',i,time.time()-t,flush=True)

