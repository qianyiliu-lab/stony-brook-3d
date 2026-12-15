"""Find representative frames looking at a book and talking, from existing keys."""
import sys,json,math
from pathlib import Path
import bpy,numpy as np
from mathutils import Vector
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT/'cast'/'look'))
sys.path.insert(0,str(ROOT));sys.dont_write_bytecode=True
from cast import motion
import memory_stage as stage
ids=(32,67,126,128,134,164)
with np.load(ROOT/'cast'/'motion.npz',allow_pickle=False) as src:
    meta=json.loads(src['header'].tobytes())
    tpl=motion._profiles(src,meta,set(range(len(meta['profiles']))))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.fps=24
actors=stage.assemble(scene,meta,tpl,ids)
motion.activate(scene,ROOT,strict=False)
aim={i:[] for i in ids}
for f in range(1,122,3):
    scene.frame_set(f)
    for i in ids:
        body=actors[i];rig=body.parent
        book=next(c for c in body.children if c.name.startswith('Open textbook'))
        ref=book.matrix_world.translation
        d=0.;tilt=0.
        for j in (21,22):
            p=rig.pose.bones[meta['bones'][j]]
            a=rig.matrix_world@p.matrix@p.bone.matrix_local.inverted()
            eye=a@Vector(tpl[meta['actors'][i]['profile']]['rest'][j])
            forward=(a.to_3x3()@Vector((0,-1,0))).normalized()
            v=(ref-eye).normalized()
            d+=.5*forward.angle(v);tilt+=.5*forward.z
        aim[i].append((round(math.degrees(d),2),f,round(tilt,3)))
for i in ids:print(i,min(aim[i]),max(aim[i]),aim[i][13],sorted(aim[i])[:4])
