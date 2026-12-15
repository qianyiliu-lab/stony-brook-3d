"""Read the delivered Blender concert mechanism and travelling water at actual times.
No configuration, modifiers, materials or files in the source scene are modified.
"""
import bpy,json,math,time,sys
import numpy as np
from pathlib import Path
from mathutils import Vector
home=Path.cwd()
bpy.ops.wm.open_mainfile(filepath=str(home/'StonyBrook.blend'))
scene=bpy.context.scene
if "--patch" in sys.argv:
    sys.path.insert(0,str(home))
    from lagoon.align import apply
    apply(scene)
bodies=sorted([o for o in scene.objects if o.name.startswith(('Roth drake','Roth hen','Roth goose'))], key=lambda o:o.name[-2:])
assert len(bodies)==11
pool=scene.objects.get('Roth • rippled meniscus')
assert pool is not None and len([m for m in pool.modifiers if m.type=='NODES'])==1
probes=sorted([o for o in scene.objects if o.name.startswith('Staller • damper ')],key=lambda o:o.name)
keys=sorted([o for o in scene.objects if o.name.startswith('Staller • action ')],key=lambda o:o.name)
assert len(keys)==88 and len(probes)==66
live=scene.objects['Staller • sustain lever']
times=[1,2,24,60,72,121,123,155,166,171,177,181,182,185,191,203,212,213,247,262,282]
def xyz(o):return list(o.matrix_world.translation)
def mesh(o,graph):
    e=o.evaluated_get(graph)
    p=np.empty(len(e.data.vertices)*3,'f')
    e.data.vertices.foreach_get('co',p)
    assert np.isfinite(p).all()
    return p.reshape((-1,3))
def output(name,data):
    p=home/'proof'/name
    p.write_text(json.dumps(data,indent=1,ensure_ascii=False),encoding='utf8')
samples=[];profile=[];rest={};maxD=0.;maxY=0.;maxXY=0.
flock=json.loads((home/'lagoon/pose.json').read_text())['birds']
rest0=None
for frame in times:
    t=time.perf_counter()
    scene.frame_set(frame)
    dg=bpy.context.evaluated_depsgraph_get()
    for o in probes:
        if frame==1:rest[o.name]=o.matrix_world.translation.copy()
    deltas=np.asarray([o.matrix_world.translation-rest[o.name] for o in probes])
    maxY=max(maxY,float(deltas[:,2].max()))
    maxXY=max(maxXY,float(abs(deltas[:,:2]).max()))
    note=next(o for o in keys if o.name.endswith(' 064'))
    active=[int(o.name[-3:]) for o in keys if abs(o.rotation_quaternion.x)>.00004 or abs(o.rotation_quaternion.y)>.00004]
    lifted=[int(o.name[-3:]) for i,o in enumerate(probes) if deltas[i,2]>.0021]
    profile.append({'frame':frame,'pedal':[round(v,6) for v in live.rotation_quaternion],'dampers':lifted,'keys':active})
    if len(samples)<5 or frame in (247,262,282):
        p=mesh(pool,dg);y=p[:,2]
        if rest0 is None:rest0=y.copy()
        stats={'frame':frame,'min':float(y.min()),'max':float(y.max()),'sd':float(y.std()),
           'delta':float(np.std(y-rest0)),'mesh':int(len(y))}
        assert y.min()>-.823 and y.max()<-.65 and y.std()>.0026
        for each,o in enumerate(bodies):
            anim=flock[each]['values']
            q=(frame-1)/3
            i=int(q);tar=(1-q+i)*np.array(anim[i][:3])+(q-i)*np.array(anim[i+1][:3])
            maxD=max(maxD,float(np.linalg.norm(tar-xyz(o))))
        bird=bodies[0];inv=np.array(bird.matrix_world.inverted())
        offset=p[:,:2]-np.array(xyz(bird)[:2])
        pos=p[np.sum(offset**2,1)<1.12]@inv[:3,:3].T+inv[:3,3]
        r=np.hypot(pos[:,0]*1.753,pos[:,1]+.018)
        annulus=(r>.196)&(r<.26)&(pos[:,1]<-.09)
        body=mesh(bird,dg)
        pBill=body[np.argmin(body[:,1])]
        skinZ=(np.array(bird.matrix_world)@np.r_[pBill,1.])[2]
        stats['bow']=float(np.median(pos[annulus,2])) if np.any(annulus) else None
        stats['bill_from_datum']=float(skinZ+.735)
        samples.append(stats)
    print('Frame',frame,len(active),len(lifted),round(time.perf_counter()-t,3),'s',flush=True)
data={'moving_keys':len(keys),'dampers':len(probes),'max_x_y_mm':1000*maxXY,'lift_mm':maxY*1000,
      'coast_error_mm':maxD*1000,'water':samples,'action':profile}
output('live-timing.json',data)
print(data['lift_mm'],data['coast_error_mm'],[s['bow'] for s in samples],flush=True)
assert maxXY<.00002 and .0051<maxY<.00531
assert maxD<.007 and samples[1]['delta']>.00038
assert any(len(t['dampers'])==66 for t in profile)
assert any(0<len(t['dampers'])<30 for t in profile)
assert any(0<len(t['keys'])<15 for t in profile)
print('Motion and contact validated',flush=True)
