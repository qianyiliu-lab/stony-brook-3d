"""Import and inspect the isolated stadium GLB in Blender 4.5 headless.

Run with --factory-startup -t 2 --python arena/verify.py -- <label> [views].
Outputs are always written beside arena/proof/<label>/venue.glb.
"""
from pathlib import Path
import sys
import base64
import json
import math
import re
import bpy
from mathutils import Vector
import numpy as np

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import studio

args=sys.argv[sys.argv.index('--')+1:]
if not re.fullmatch(r'[-a-zA-Z0-9_]+',args[0]):raise ValueError('proof label')
dest=here/'proof'/args[0]
src=dest/'venue.glb'
assert src.exists()


def add_base(scene):
    """Restore the same single inset under the isolated GLB for lighting tests.

    The campus master already supplies this mesh via D.terrainGeometry().
    """
    raw=here/'analysis'/'relief.json'
    if raw.exists():
        block=json.loads(raw.read_text())
    else:
        js=(here.parent/'stadium.js').read_text(encoding='utf8')
        block=json.loads(js.split('/* ATHLETIC-GROUND */',1)[1].split('/* END-GROUND */',1)[0])
    x0,z0,x1,z1,d,_,data=block
    H=np.frombuffer(base64.b64decode(data),dtype='<i2').astype(float)/1000
    master=here.parent/'campus.json'
    if master.exists():
        # Use the low-resolution terrain outside the inset as context for
        # the running track, training hall, and tennis courts. Match the
        # same south-west to north-east triangle diagonal as the browser.
        campus=json.loads(master.read_text(encoding='utf8'))
        step,span=campus['step'],campus['R']
        raw=np.array(campus['ground']).reshape((2*span//step+1,-1))
        X,Z=np.meshgrid(np.arange(-456,192+d,d),np.arange(-810,-126+d,d))
        p,q=(X+span)/step,(Z+span)/step
        i,j=p.astype(int),q.astype(int)
        u,v=p-i,q-j
        h=np.where(u+v<=1,raw[j,i]*(1-u-v)+u*raw[j,i+1]+v*raw[j+1,i],
                      raw[j+1,i+1]*(u+v-1)+(1-u)*raw[j+1,i]+(1-v)*raw[j,i+1])
        h[(X>=x0)&(X<=x1)&(Z>=z0)&(Z<=z1)]=H
        H=h.ravel()
    else:
        X,Z=np.meshgrid(np.arange(x0,x1+d,d),np.arange(z0,z1+d,d))
    m,n=X.shape
    pts=np.column_stack([X.ravel(),-Z.ravel(),H])
    jj,ii=np.indices((m-1,n-1))
    k=(jj*n+ii).ravel()
    faces=np.concatenate([np.column_stack([k,k+n,k+1]),np.column_stack([k+1,k+n,k+n+1])])
    mesh=bpy.data.meshes.new('Survey crop for isolated lighting test')
    mesh.from_pydata(pts.tolist(),[],faces.tolist())
    mesh.update()
    mat=bpy.data.materials.new('Test ground')
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(.153,.195,.062,1.)
    bsdf.inputs['Roughness'].default_value=.954
    mat.diffuse_color=(.152,.196,.063,1)
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(mesh.name,mesh)
    scene.collection.objects.link(obj)


def test_drivers(scene):
    records=[]
    for value in [0.,.5,1.,0.]:
        scene[studio.LEVEL]=value
        scene.update_tag()
        scene.frame_set(scene.frame_current)
        bpy.context.view_layer.update()
        lights=bpy.data.collections[studio.LAYER].objects
        records.append([round(l.data.energy,2) for l in lights])
    print('Power records',records)
    assert records[0]==records[-1]==[0.]*7
    assert min(records[1])>10000 and min(records[2])>20000
    return records


def configure(scene):
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=7
    scene.cycles.max_bounces=4
    scene.cycles.transparent_max_bounces=20
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.use_denoising=True
    if hasattr(scene.cycles,'denoising_use_gpu'):scene.cycles.denoising_use_gpu=False
    scene.cycles.seed=7531
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.render.resolution_x=896
    scene.render.resolution_y=504
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.render.film_transparent=False
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.37
    env=bpy.data.worlds.new('Studio sky')
    scene.world=env
    env.use_nodes=True
    bg=env.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value=(.722,.821,1.,1)
    light=bpy.data.lights.new('Inspection sun','SUN')
    light.angle=math.radians(1.49)
    light.color=(1.,.911,.797)
    sun=bpy.data.objects.new(light.name,light)
    scene.collection.objects.link(sun)
    sun.rotation_euler=Vector((-.49,.57,-.689)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('Stadium verification')
    camera=bpy.data.objects.new(cam.name,cam)
    scene.collection.objects.link(camera)
    scene.camera=camera
    cam.clip_start=.08
    cam.clip_end=1200
    cam.sensor_fit='VERTICAL'
    return camera,bg,light


views={
    'oblique':((89.1,95.7,167.5),(5.8,2.3,23.1),34),
    'field':((-18,1.72,-45),(33,7,-1.5),58),
    'press':((-55,27,-54),(59,11,0),29),
    'seat':((38.056,2.58,5.726),(41.77,3.105,7.88),45),
    'night':((-52,39,89),(0,5,5),51),
    'portal':((41,13,108),(4,7,83),40),
    'steps':((93.7,6.67,-1.234),(77,7.209,-1.4),53),
    'wire':((44.941,5.89,-7.71),(42.817,3.784,-5.149),43),
    'shadow':((-43.116,6.035,-24.805),(-44.66,4.511,-25.45),43),
    'aisle':((39.4,3.016,-14.814),(41.19,3.18,-15.446),52),
    'portalbase':((56.7,6.03,-15.24),(48.38,8.53,-15.24),57),
    'lamp':((52.85,29.25,17.15),(63.884,31.43,28.82),35),
    'finish':((-160.2,6.7,-17.6),(-161.1,4.19,-30),50),
    'return':((52.89,12.05,-17.318),(52.97,11.73,-12.4),58),
    'high':((59.43,16.18,-15.671),(0,2,.01),57)
}


def inspect():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.import_scene.gltf(filepath=str(src),import_pack_images=True,
        import_shading='NORMALS',merge_vertices=False,import_select_created_objects=False)=={'FINISHED'}
    scene=bpy.context.scene
    anchor=scene.objects.get('Kenneth P. LaValle Stadium')
    assert anchor
    assert studio.apply(scene)==7
    assert studio.apply(scene)==7
    bpy.context.view_layer.update()
    meshes=[o for o in scene.objects if o.type=='MESH']
    imgs=[i for i in bpy.data.images if i.type=='IMAGE']
    assert imgs and all(i.packed_file for i in imgs)
    stats={'meshes':len(meshes),'images':len(imgs),'materials':scene['lavalle_material_count'],
           'faces':sum(len(o.data.polygons) for o in meshes),
           'driver_watts':test_drivers(scene),
           'mast_locations':[list(o.matrix_world.translation) for o in bpy.data.collections[studio.LAYER].objects]}
    add_base(scene)
    camera,bg,sun=configure(scene)
    def setup(name):
        eye,look,fov=views[name]
        night=name=='night'
        scene[studio.LEVEL]=float(night)
        scene.update_tag()
        scene.frame_set(1)
        bg.inputs['Strength'].default_value=.088 if night else .793
        sun.energy=.092 if night else 7.2
        point=lambda a:anchor.matrix_world@studio.position(*a)
        camera.location=point(eye)
        camera.rotation_euler=(point(look)-point(eye)).to_track_quat('-Z','Y').to_euler()
        camera.data.lens=camera.data.sensor_height/(2.*math.tan(math.radians(fov)*.5))
        bpy.context.view_layer.update()
    setup('oblique')
    scene.render.filepath='//inspection.png'
    saved=dest/'inspection.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(saved),compress=True)
    stats['blend_bytes']=saved.stat().st_size
    (dest/'blender.json').write_text(json.dumps(stats,indent=1),encoding='utf8')
    print('STADIUM PROOF',stats,flush=True)
    for view in args[1:]:
        setup(view)
        scene.render.filepath=str(dest/('cycles-'+view+'.png'))
        bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    inspect()
