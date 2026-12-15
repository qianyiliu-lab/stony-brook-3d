"""Run the numerical animation verifier on real source arrays in an empty scene.
No campus file is loaded. This test never writes a model or exports geometry.
"""
from pathlib import Path
import sys,numpy as np
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
import memory_stage
src=(HERE/'verify-motion.py').read_text(encoding='utf8')
if '--' in sys.argv and set(sys.argv[sys.argv.index('--')+1:]) & {'save','campus','reopen'}:
    raise SystemExit('The isolated review only supports in-memory testing.')
a=src.index("if 'reopen' in args:")
b=src.index("scene=bpy.context.scene",a)
src=src[:a]+"""bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=FPS*meta['duration']
scene.render.fps=FPS
memory_stage.assemble(scene,meta,profiles)
"""+src[b:]
a=src.index("if 'full' in args and")
b=src.index('stats=m.activate',a)
src=src[:a]+src[b:]
a=src.index("if 'save' in args")
b=src.index('raw=np.memmap',a)
src=src[:a]+"""glasses=0
for body in objs.values():
    for child in body.children:
        if not child.name.startswith('Fitted spectacle lenses'):continue
        assert child.modifiers['Head tracking'].object==body.parent
        assert child.vertex_groups.get(meta['bones'][4]) is not None
        glasses+=1
print('Tracked optical pairs',glasses)
"""+src[b:]
src=src.replace("stem+'-motion-review.json'","stem+'-memory-review.json'")
exec(compile(src,str(HERE/'verify-motion.py'),'exec'))
