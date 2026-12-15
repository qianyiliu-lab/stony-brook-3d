"""Conform Blender glTF animation slots with a one-based scene timeline.
A glTF sampler's time zero imports as frame zero. Blender also inserts a
muted NLA strip at one. Preserve the relative time of this strip and
offset all active object AND morph-target channels of the shared Action.
"""
import numpy as np
def apply(scene):
    duck=scene.objects['Roth drake 01']
    a=duck.animation_data.action
    start,stop=a.frame_range
    slots=len(a.slots)
    if abs(start-1.)<.0001 and abs(stop-1441.)<.0001:return
    if abs(start)>.0001 or abs(stop-1440.)>.0001 or slots!=55:raise ValueError((a.name,start,stop,slots))
    plots=0
    for layer in a.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    keys=fc.keyframe_points
                    v=np.empty((len(keys),2),dtype=np.float32)
                    for prop in ('co','handle_left','handle_right'):
                        keys.foreach_get(prop,v.ravel())
                        v[:,0]+=1
                        keys.foreach_set(prop,v.ravel())
                    fc.update()
                    plots+=1
    for o in scene.objects:
        if not o.name.startswith('Roth '):continue
        for src in (o,getattr(o.data,'shape_keys',None)):
            ad=src.animation_data if src else None
            if not ad or ad.action!=a:continue
            for tr in ad.nla_tracks:
                for strip in tr.strips:
                    if strip.action!=a:continue
                    strip.action_frame_end=1441.
                    strip.action_frame_start=1.
                    strip.frame_start=1.
                    strip.frame_end=1441.
    a.update_tag()
    scene.frame_set(1)
    print('Roth synchronized',slots,plots,list(a.frame_range),flush=True)
    assert plots==11*(7+4*6) and list(a.frame_range)==[1.,1441.]
