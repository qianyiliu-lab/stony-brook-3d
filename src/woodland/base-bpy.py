"""Isolated root-collar check. Launch from project root in Blender 4.5."""
from pathlib import Path
import math,os,sys,json
import bpy,numpy as np
from mathutils import Vector
P=Path(__file__).resolve().parent
if P.name!='proof':P=P/'proof'
sys.path.insert(0,str(P.parents[1]))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
label=args.pop(0) if args else 'collar'
if not label.replace('-','').isalnum():raise ValueError(label)
if '--stage' in args:
    sys.path.insert(0,str(P/'tap'))
    import studio as st
else:from woodland import studio as st
from relief.native import Ground
cases=json.loads((P/'well.json').read_text('utf8'))['rows']
data=json.loads(Path('campus.json').read_text(encoding='utf8'))
ground=Ground(data)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.device='CPU'
s.cycles.samples=5 if '--hd' not in args else 10
s.cycles.use_denoising=True
s.cycles.denoiser='OPENIMAGEDENOISE'
s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2
s.cycles.sample_clamp_indirect=3.
s.render.resolution_x=736 if '--hd' not in args else 1248
s.render.resolution_y=460 if '--hd' not in args else 780
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.use_persistent_data=True
s.world=bpy.data.worlds.new('Neutral sky')
s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.62,.778,1,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=1.09
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=-.24
sun=bpy.data.lights.new('Sun','SUN');sun.energy=4.84;sun.color=(1,.806,.593);sun.angle=.028
obj=bpy.data.objects.new('Sun',sun);obj.rotation_euler=Vector((.47,.61,-.83)).to_track_quat('-Z','Y').to_euler()
s.collection.objects.link(obj)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('QA'))
s.collection.objects.link(cam);s.camera=cam
cam.data.clip_end=460;cam.data.clip_start=.039
bpy.ops.import_scene.gltf(filepath=str(P/'well.glb'))
st._contact()
mats={};parts=[]
for name in st.TYPES:
    data=np.load(st.ART/(name+'.npz'))
    for tier in ['studio','near','mid','far']:
        v=data['bole_'+tier+'_v'];f=data['bole_'+tier+'_f']
        for form in range(1 if name.startswith('fir') else 3):
            p=st._deform(v[:,:3],name,form)
            t,u,w=p[f].transpose(1,0,2)
            area=np.linalg.norm(np.cross(u-t,w-t),axis=1)
            assert np.isfinite(p).all() and np.all(area>0),(name,tier,form,np.sum(area==0))
            parts.append([name,tier,form,len(f),float(area.min())])
print('Valid',len(parts),'trunks')
bpy.ops.mesh.primitive_grid_add(x_subdivisions=181,y_subdivisions=181,size=10.)
soil=bpy.context.object
mat=bpy.data.materials.new('Neutral ground');mat.use_nodes=True
mat.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.122,.165,.058,1)
soil.data.materials.append(mat)
p=np.empty(len(soil.data.vertices)*3,'f')
soil.data.vertices.foreach_get('co',p);p=p.reshape(-1,3)
places=[[-207.674,-53.652],[-215.574,-55.424],[-191.66,-20.57],[-188.03,-13.38],[124.206,59.068],[131.81,49.702],[123.457,48.154],[75.858,-37.301],[77.353,-29.335],[-82,348],[-114,376],[108,12],[109.664,68.799],[112.846,63.011],[120.475,69.186],[131.785,67.723],[133.434,42.777],[96.6,59.649]]
target=[int(i) for i in args if i.isdigit()] or [0,3,9,12,14]
tree=None
for i in target:
    X,Z=places[i%20]
    item=min(cases,key=lambda row: math.hypot(X-row[0],Z-row[1]))
    x,z,h,w,d,a,habit,y=item
    name,angle,tone,form=st.choose(item[:7])
    arr=np.load(st.ART/(name+'.npz'))
    path=str(arr['bole_path'])
    if path not in mats:mats[path]=st._timber(name+' bole',path)
    v=arr['bole_studio_v'];f=arr['bole_studio_f']
    coord=st._deform(v[:,:3],name,form)
    if tree:bpy.data.objects.remove(tree,do_unlink=True)
    m=bpy.data.meshes.new(name)
    m.from_pydata(coord.tolist(),[],f.tolist());m.update()
    m.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    m.materials.append(mats[path])
    assert not m.validate()
    tree=bpy.data.objects.new('Near '+name,m)
    s.collection.objects.link(tree);tree.location=(x,-z,y)
    tree.rotation_euler.z=angle;tree.scale=(w,d,h)
    soil.location=(x,-z,y)
    p[:,2]=[ground(x+u,z-v)-y for u,v in p[:,:2]]
    soil.data.vertices.foreach_set('co',p.ravel());soil.data.update()
    if i>=40:pos=(x+1.58,-z-2.735,y+1.553);aim=(x,-z,y+h*.169);focal=30
    elif i>=20:pos=(x+.924,-z+1.182,y+.472);aim=(x,-z,y+.225);focal=33
    else:pos=(x-.962,-z-1.019,y+.882);aim=(x,-z,y+.187);focal=31
    cam.location=pos
    cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=focal
    s.render.filepath=str(P/(label+'-'+str(i)+'.png'))
    bpy.ops.render.render(write_still=True)
    print('COLLAR',i,name,flush=True)
print('Loaded images',len(bpy.data.images))
assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE')
(P/(label+'-mesh.json')).write_text(json.dumps(parts,indent=1))

