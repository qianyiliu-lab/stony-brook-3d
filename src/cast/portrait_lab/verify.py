"""Check portrait overlay against animated production arrays, entirely in RAM.

No GLB or project is loaded, no scene is saved. Replays ordinary native NLA and
action curves on the generated armatures. The JSON record contains numeric
checks only. Use Blender's --threads 4 command option.
"""
from pathlib import Path
import sys,json,time,math,hashlib,argparse
from collections import defaultdict,Counter
import bpy,numpy as np
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(HERE.parent/'look'))
sys.dont_write_bytecode=True
from cast import motion,portrait
import memory_stage
config=argparse.ArgumentParser(description=__doc__)
config.add_argument('--name',default='verify')
config.add_argument('--ids',default='primary')
config.add_argument('--fps',type=int,default=24)
config.add_argument('--features',default='all')
config.add_argument('--density',type=float,default=1.)
config.add_argument('--frames',default='1,17,20,39,41,55,84,109,111,120,121,513,939,1440')
config.add_argument('--samples',type=int,default=37)
config.add_argument('--contour',action='store_true')
config.add_argument('--stress',action='store_true')
args=config.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=HERE/'cache'
OUT.mkdir(exist_ok=True)
with np.load(HERE.parent/'motion.npz',allow_pickle=False) as src:
    meta=json.loads(src['header'].tobytes())
    tpl=motion._profiles(src,meta,set(range(len(meta['profiles']))))
names=meta['bones'];ids=set(portrait.PRIMARY)
if args.ids=='all_profiles':
    ids={next(a['id'] for a in meta['actors'][:meta['people']] if a['profile']==k) for k in tpl}
    ids.update([67,68,115,116,165,166])
elif args.ids!='primary':
    ids=set(map(int,args.ids.split(',')))
if args.stress:
    ids.update([i for i,a in enumerate(meta['actors'][:meta['people']]) if a['moving']][:2])
features=portrait._features(args.features)
if args.contour:features.add('contour')
frames=[int(f) for f in args.frames.split(',')]

def points(mesh):
    flat=np.empty(3*len(mesh.vertices),np.float32)
    mesh.vertices.foreach_get('co',flat)
    return flat.reshape(-1,3)
def snapshot(bodies):
    h=hashlib.sha256()
    slots=[]
    for i,obj in sorted(bodies.items()):
        h.update(points(obj.data).tobytes())
        f=np.empty(len(obj.data.loops),np.int32)
        obj.data.loops.foreach_get('vertex_index',f);h.update(f.tobytes())
        uv=np.empty(len(f)*2,np.float32)
        obj.data.uv_layers.active.data.foreach_get('uv',uv);h.update(uv.tobytes())
        colour=np.empty(len(obj.data.vertices)*4,np.float32)
        obj.data.color_attributes[motion.MASK].data.foreach_get('color',colour);h.update(colour.tobytes())
        h.update(str(len(obj.vertex_groups)).encode())
        h.update(repr(tuple(b.name for b in obj.parent.data.bones)).encode())
        slots.append((obj.material_slots[0].link,obj.material_slots[0].material))
    return h.hexdigest(),slots
def action_hash():
    h=hashlib.sha256()
    for action in sorted(bpy.data.actions,key=lambda a:a.name):
        h.update(action.name.encode())
        for curve in action.fcurves:
            h.update(curve.data_path.encode())
            h.update(str(curve.array_index).encode())
            data=np.empty(len(curve.keyframe_points)*2,np.float32)
            curve.keyframe_points.foreach_get('co',data)
            h.update(data.tobytes())
    return h.hexdigest()
def moving_targets(collection):
    out={}
    for obj in collection.objects:
        if obj.parent_type=='BONE':continue
        if obj.data in out:continue
        sample=np.unique(np.linspace(0,len(obj.data.vertices)-1,args.samples).astype(np.int32))
        co=points(obj.data)[sample]
        weights=np.zeros((len(sample),len(names)),np.float64)
        for i,v in enumerate(sample):
            for g in obj.data.vertices[int(v)].groups:
                key=obj.vertex_groups[g.group].name
                weights[i,names.index(key)]+=g.weight
        den=weights.sum(1,keepdims=True)
        if np.min(den)<.97 or np.max(den)>1.03:raise ValueError('Detached point on '+obj.name)
        out[obj.data]=(sample,np.c_[co,np.ones(len(co))],weights/den)
    return out

started=time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=args.fps;scene.frame_start=1
scene.frame_end=args.fps*60
bodies=memory_stage.assemble(scene,meta,tpl,ids)
cast=motion.activate(scene,ROOT,strict=False)
a_hash=action_hash()
before,slots=snapshot(bodies)
# Test setup at a nontrivial animation frame instead of assuming a bind pose.
scene.frame_set(39)
t=time.monotonic()
report=portrait.activate(scene,ROOT,ids,density=args.density,features=features)
elapsed=time.monotonic()-t
assert portrait.activate(scene,ROOT)==report
collection=portrait._collection(scene)
assert portrait.sync_visibility(scene)==len(ids)
moving=moving_targets(collection)
def check_modifiers(body,render=True,viewport=True):
    arm=next(q for q in body.modifiers if q.type=='ARMATURE')
    if 'contour' not in features:return
    tags=[portrait.ROUNDING]
    if 'lashes' in features:
        tags.append(portrait.FOLD)
        assert body.modifiers.find(portrait.FOLD)<body.modifiers.find(arm.name)
    assert body.modifiers.find(portrait.ROUNDING)>body.modifiers.find(arm.name)
    for key in tags:
        mod=body.modifiers[key]
        assert mod.node_group and mod.show_render==render and mod.show_viewport==viewport
for body in bodies.values():check_modifiers(body)
after,newslots=snapshot(bodies)
assert before==after and a_hash==action_hash()
if 'complexion' in features:
    assert all(a[0]=='OBJECT' and a[1]!=b[1] for a,b in zip(newslots,slots))
assert portrait.set_enabled(scene,False)
bpy.context.view_layer.update()
assert collection.hide_render and collection.hide_viewport
assert snapshot(bodies)==(before,slots)
for body in bodies.values():check_modifiers(body,False,False)
assert portrait.set_enabled(scene,True)
bpy.context.view_layer.update()
assert not collection.hide_render and not collection.hide_viewport
assert snapshot(bodies)==(after,newslots)
assert portrait.sync_visibility(scene,[])==0
for body in bodies.values():check_modifiers(body,False)
assert snapshot(bodies)==(before,slots)
assert portrait.sync_visibility(scene,[min(ids)])==1
for i,body in bodies.items():check_modifiers(body,i==min(ids))
for name in json.loads(collection['shaders']):
    obj=bpy.data.objects[name]
    assert (obj.material_slots[0].material==obj['portrait_material'])==(obj['portrait_owner']==min(ids)+1)
assert {int(ob['portrait_actor']) for ob in collection.objects if not ob.hide_render}=={min(ids)+1}
bodies[min(ids)].hide_render=True
assert portrait.sync_visibility(scene)==len(ids)-1
assert all(ob.hide_render for ob in collection.objects if ob['portrait_actor']==min(ids)+1)
bodies[min(ids)].hide_render=False
assert portrait.sync_visibility(scene)==len(ids)
print('Base preserved',before,'Actions',a_hash,flush=True)
worst=defaultdict(float)
checks=Counter()
geometry_counts={}
obs=list(collection.objects)
for obj in obs:
    if obj.parent_type=='BONE':continue
    if [g.name for g in obj.vertex_groups]!=names:
        raise ValueError('Unexpected shared group order '+obj.name)
    if obj.modifiers[0].object!=obj.parent:raise ValueError('Invalid rig '+obj.name)
for f in frames:
    scene.frame_set(f)
    graph=bpy.context.evaluated_depsgraph_get()
    factors={}
    for i,obj in bodies.items():
        rig=obj.parent.evaluated_get(graph)
        root=np.asarray(rig.matrix_world,dtype=float)
        mats=np.array([np.asarray(rig.pose.bones[n].matrix@rig.data.bones[n].matrix_local.inverted()) for n in names])
        factors[i]=root,mats
        if f==frames[0]:
            current=obj.evaluated_get(graph)
            assert current.data.uv_layers.active and current.data.color_attributes.get(motion.MASK)
            geometry_counts[str(i)]=[len(obj.data.vertices),len(current.data.vertices)]
        if args.stress:
            assert np.isfinite(points(obj.evaluated_get(graph).data)).all()
    for obj in obs:
        i=int(obj['portrait_actor'])-1;label=str(obj['portrait_region'])
        root,mats=factors[i]
        graph_obj=obj.evaluated_get(graph)
        world=np.asarray(graph_obj.matrix_world,dtype=float)
        if obj.parent_type=='BONE':
            reference=root@mats[names.index(obj.parent_bone)]
            err=float(np.max(np.abs(reference-world)))
            checks[label]+=1
        else:
            ix,co,weights=moving[obj.data]
            posed=points(graph_obj.data)[ix]
            ours=np.c_[posed,np.ones(len(posed))]@world.T
            local=np.einsum('nb,bxy,ny->nx',weights,mats,co)
            reference=local@root.T
            err=float(np.linalg.norm((ours-reference)[:,:3],axis=1).max())
            checks[label]+=len(ix)
        if not math.isfinite(err) or err>.000092:
            raise RuntimeError(f'Frame {f} {obj.name} error {1000*err:.5f} mm')
        worst[label]=max(worst[label],round(err*1000,6))
    print(f'Passed frame {f}, maximum matrix / point error {max(worst.values()):.6f} mm',flush=True)
assert snapshot(bodies)==(before,newslots)
assert a_hash==action_hash()
# A genus-four closed shell has Euler characteristic -6. Confirm that every
# thread hole is open and every boundary oriented consistently.
bp,bf=portrait._button_blank()
edges=np.stack([bf.ravel(),np.roll(bf,1,axis=1).ravel()],axis=1)
e,c=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
assert len(bp)+len(bf)-len(e)==-6 and np.all(c==2) and len(np.unique(edges,axis=0))==len(edges)
stats=dict(report=report,cast=cast,frames=frames,blender=bpy.app.version_string,rate=args.fps,
           originalMeshUVAndRigSHA256=before,originalActionCoordinatesSHA256=a_hash,
           tests=dict(originalTopology=True,originalAnimation=True,materialToggle=True,
                      hideAndIsolate=True,modifierOrderAndToggle=True,sharedSkinning=True,buttonHoles=4),
           checks=checks,maximumMillimetres=worst,allocationSeconds=round(elapsed,3),
           bodyVertexCounts=geometry_counts,totalSeconds=round(time.monotonic()-started,3))
(OUT/(args.name+'.json')).write_text(json.dumps(stats,ensure_ascii=False,indent=2),encoding='utf8')
print('Verified',len(ids),'subjects in',stats['totalSeconds'],'seconds',sum(checks.values()),'checks.',flush=True)
