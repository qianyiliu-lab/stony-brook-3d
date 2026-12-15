"""Animate a 12 s extract from the original score in the 288-frame .blend.
The concert timeline begins at 40 s, bar 17. Frame 121 corresponds to bar 19.
"""
import json,math,bpy
from collections import defaultdict
def register(scene,root):
    keys={int(o.name.split()[-1]):o for o in scene.objects if o.type=='MESH' and o.name.startswith('Staller • action ')}
    if len(keys)!=88:raise RuntimeError(f'Expected 88 key pivots, found {len(keys)}')
    score=json.loads((root/'music/act2/piano_cues.json').read_text())
    fps=score['fps'];events=defaultdict(list)
    for e in score['all_keys']:
        if 40<=e['start_s']<52:
            events[e['midi']].append((e['start_s']-40,e['finger_lift_s']-40))
    for midi,seq in events.items():
        obj=keys[midi]
        obj.rotation_mode='QUATERNION'
        basis=obj.rotation_quaternion.copy()
        from mathutils import Quaternion
        amp=.009/(.80561-.4493) if midi%12 in [1,3,6,8,10] else .0098/(.8968-.4493)
        def press(t):
            w=0
            for a,b in seq:
                f=max(0.,min(1.,1.+(t-a)/.047,1.-(t-b)/.088))
                w=max(w,f*f*(3.-2.*f))
            return w
        sample={0.,12.}
        for a,b in seq:
            sample.update(max(0.,min(12.,t)) for t in [a-.067,a-.047,a-.023,a,b,b+.044,b+.088,b+.118])
        for t in sorted(sample):
            obj.rotation_quaternion=basis @ Quaternion((1,0,0),amp*press(t))
            obj.keyframe_insert(data_path='rotation_quaternion',frame=1+t*fps,group='Staller • '+str(midi))
        action=obj.animation_data.action
        action.name=f'Concert | note {midi:03d}'
        for curve in action.fcurves:
            for p in curve.keyframe_points:p.interpolation='LINEAR'
        obj.rotation_quaternion=basis
    dampers={int(o.name.split()[-1]):o for o in scene.objects if o.type=='MESH' and o.name.startswith('Staller • damper ')}
    pedal=next((o for o in scene.objects if o.name=='Staller • sustain lever'),None)
    if len(dampers)!=66 or not pedal:raise RuntimeError(f'Expected 66 dampers and a right pedal, got {len(dampers)} heads, {pedal}')
    from mathutils import Vector,Quaternion
    # Bar clearances agree with music/act2/piano.py. The half-throw pickup
    # is a simple kinematic approximation to the lift spoon and underlever.
    clears=[b*2.5 for b in range(6)]+[2.5+v*.625 for v in (1.53,2.58)]+[7.5+v*.625 for v in (2.114,3.99)]
    def sat(v):return min(1.,max(0.,v))
    def sustain(t):
        h=sat((min(abs(t-u) for u in clears)-.018)/.078)
        return h*h*(3.-2.*h)
    def keydepth(t,midi):
        v=0.
        for a,b in events.get(midi,()):
            p=sat(min(1.+(t-a)/.047,1.-(t-b)/.088))
            v=max(v,p*p*(3.-2.*p))
        return sat((v-.46)/.54)
    indices={0.,12.}
    for c in clears:
        indices.update(max(0.,min(12.,c+x)) for x in [-.099,-.078,-.053,-.032,-.018,.018,.033,.057,.081,.096])
    def linear(o,label):
        src=o.animation_data.action
        src.name=label
        for curve in src.fcurves:
            for p in curve.keyframe_points:p.interpolation='LINEAR'
    pedal.rotation_mode='QUATERNION'
    basis=pedal.rotation_quaternion.copy()
    for t in sorted(indices):
        pedal.rotation_quaternion=basis @ Quaternion((1.,0.,0.),sustain(t)*.08546)
        pedal.keyframe_insert(data_path='rotation_quaternion',frame=1+t*fps,group='Right pedal')
    linear(pedal,'Concert | damper pedal')
    for midi,obj in dampers.items():
        rest=obj.location.copy()
        world=obj.parent.matrix_world @ obj.matrix_parent_inverse if obj.parent else obj.matrix_parent_inverse
        up=world.to_3x3().inverted() @ Vector((0,0,.0052))
        times=set(indices)
        for a,b in events.get(midi,()):
            times.update(max(0.,min(12.,v)) for v in [a-.032,a-.023,a-.011,a,b,b+.024,b+.048,b+.09])
        for t in sorted(times):
            obj.location=rest+up*max(sustain(t),keydepth(t,midi))
            obj.keyframe_insert(data_path='location',frame=1+t*fps,group='Lift '+str(midi))
        linear(obj,f'Concert | damper {midi:03d}')
    scene['Keyboard damper heads']=len(dampers)
    scene['Keyboard notes']=sum(map(len,events.values()))
    scene['Keyboard time reference']='1 … 288 = 00:40 … 00:52 of music/act2/master.wav'
    print('Recital keys',len(keys),'active',len(events),'notes',scene['Keyboard notes'],flush=True)
