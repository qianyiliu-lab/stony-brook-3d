"""Blender background verifier. All generated scenes stay in cast/cache."""
from pathlib import Path
import bpy
from mathutils import Vector
import importlib.util
import json
import sys
import time
import math
import numpy as np
HERE=Path(__file__).resolve().parent
CACHE=HERE/'cache'
ROOT=HERE.parents[1]
args=set(sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else set()
f=HERE/('motion.py' if 'release' in args else 'motion-dev.py')
spec=importlib.util.spec_from_file_location('motion',f)
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
with np.load(HERE/'motion.npz') as data:
    meta=json.loads(data['header'].tobytes())
    profiles=m._profiles(data,meta,set(range(len(meta['profiles']))))
rows=meta['actors']
FPS=meta['fps']
start=time.perf_counter()
partial=not ('full' in args or 'campus' in args)
stem='partial' if partial else 'full'
if 'reopen' in args:
    bpy.ops.wm.open_mainfile(filepath=str(CACHE/(stem+'-moving.blend')))
elif 'campus' in args:
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/'StonyBrook.blend'))
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(CACHE/'native-actors.glb'),import_shading='NORMALS',merge_vertices=False,import_select_created_objects=False)
    bpy.context.scene.frame_start=1;bpy.context.scene.frame_end=FPS*meta['duration'];bpy.context.scene.render.fps=FPS
scene=bpy.context.scene
def bodies():
    result={}
    for o in scene.objects:
        match=m.ACTOR.match(o.name)
        if match and o.type=='MESH':result[int(match[1])-1]=o
    return result
objs=bodies()
print('Base actors',len(objs),flush=True)
if 'full' in args and not 'reopen' in args:
    donor={(rows[idx]['profile'],rows[idx]['unpacked']):ob for idx,ob in objs.items()}
    for row in rows[:meta['people']]:
        i=row['id']
        if i in objs:continue
        src=donor[row['profile'],row['unpacked']]
        ob=src.copy();ob.data=src.data.copy();ob.name='Student '+str(i+1).zfill(2)+'  /  '+row['name'];scene.collection.objects.link(ob)
        if row['prop']:
            prop=bpy.data.objects.new(row['prop'],None);prop.parent=ob;scene.collection.objects.link(prop)
        objs[i]=ob
if 'save' in args and 'reopen' not in args:
    bpy.ops.wm.save_as_mainfile(filepath=str(CACHE/(stem+'-static.blend')),compress=True,copy=True)
stats=m.activate(scene,ROOT,strict=not partial,archive=HERE/'motion.npz')
if 'save' in args and 'reopen' not in args:
    bpy.ops.wm.save_as_mainfile(filepath=str(CACHE/(stem+'-moving.blend')),compress=True,copy=True)
    print('Compressed file delta (bytes)',(CACHE/(stem+'-moving.blend')).stat().st_size-(CACHE/(stem+'-static.blend')).stat().st_size,flush=True)
raw=np.memmap(CACHE/'joints.bin',dtype='<f4',mode='r').reshape(-1,meta['stride'])
offset=np.cumsum([0]+[a['frames'] for a in rows])
def axis(v):
    return v[...,[0,2,1]]*np.array([1,-1,1],v.dtype)
def rotate(q,v):
    a=q[...,:3]
    t=2*np.cross(a,v)
    return v+q[...,3:]*t+np.cross(a,t)
all_errors=[];all_props=[];surface_errors=[]
clips={};max_loop=0
for frame in ([1,17,49,79,101,121,146,259,437,619,781,1001,1187,1329,1440] if 'quick' not in args else [1,17,121,437]):
    scene.frame_set(frame)
    dg=bpy.context.evaluated_depsgraph_get()
    errors=[]
    for i,ob in objs.items():
        row=rows[i];rig=ob.parent
        f=frame-1
        if not row['moving']:
            if f%120>106:continue
            f=f%120+meta['overlap']
        src=raw[offset[i]+f]
        pose=src[11:].reshape(-1,7)
        a=src[3];c=math.cos(a);s=math.sin(a)
        mat=np.asarray([[c,-s,0],[s,c,0],[0,0,1]],np.float32)
        expected=axis(pose[:,:3])@mat.T*row['scale']+axis(src[:3])
        actual=np.asarray([rig.matrix_world@rig.pose.bones[n].head for n in meta['bones']])
        err=np.linalg.norm(expected-actual,axis=1)
        errors.append((err.max()*1000,i,meta['bones'][int(err.argmax())]))
        if row['prop']:
            prop=next(o for o in ob.children if o.name.startswith(row['prop']))
            all_props.append((1000*np.linalg.norm(axis(src[4:7])-np.asarray(prop.location)),i))
        if frame==1 and not row['moving']:clips[i]=actual
        if frame==121 and i in clips:max_loop=max(max_loop,np.linalg.norm(actual-clips[i],axis=1).max()*1000)
        if frame in (1,17,437) and i%3==0:
            tpl=profiles[row['profile']]
            srcmap=m._matching(ob.data,tpl,row['unpacked'])[0]
            selection=np.arange(0,len(srcmap),53);indices=srcmap[selection]
            x=tpl['points'][indices]
            bones,weights=tpl['weights'][:,indices]
            v=x[:,None,:]-tpl['rest'][bones]
            q=pose[bones,3:].copy();q[:,:,:3]=axis(q[:,:,:3])
            expected_mesh=((rotate(q,v)+axis(pose[bones,:3]))*weights[:,:,None]).sum(1)/255
            final=ob.evaluated_get(dg).data
            co=np.empty(len(final.vertices)*3,np.float32);final.vertices.foreach_get('co',co)
            skinerr=np.linalg.norm(expected_mesh-co.reshape(-1,3)[selection],axis=1)
            surface_errors.append((1000*skinerr.max(),i))
    all_errors+=errors
    print('Frame',frame,'peak error mm',max(errors),flush=True)
print('Worst skeletal error mm',max(all_errors),'prop',max(all_props),'skinned points',max(surface_errors),'loop seam',max_loop)
print('Timing',round(time.perf_counter()-start,2),stats)
report=dict(peak_bone_mm=max(all_errors),peak_prop_mm=max(all_props),peak_vertex_mm=max(surface_errors),loop_mm=max_loop,stats=stats)
(CACHE/(stem+'-motion-review.json')).write_text(json.dumps(report,indent=2,default=float))
if max(all_errors)[0]>7 or max(surface_errors)[0]>8 or max_loop>.15:raise ValueError('Pose validation failed')
