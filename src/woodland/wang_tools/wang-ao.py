"""Read-only use of the published room solver with isolated candidate output."""
from pathlib import Path
from argparse import Namespace
import runpy,json
here=Path(__file__).resolve().parent.parent/'proof'
bake=runpy.run_path(str(here.parents[1]/'cast'/'bake-room.py'))
raw=json.loads((here/'wang-room.json').read_text(encoding='utf8'))
scene=bake['StaticScene'](raw)
opt=Namespace(id='wang',height=None,min_area=7,density=20,floor_rays=28,vertex_rays=28)
out={'version':1,'n':len(scene.mats),'mesh':scene.tint(opt),'floors':[]}
for y,tri in scene.levels(opt):
    f=scene.plane(y,tri,opt)
    if f:out['floors'].append(f)
src='window.SBU_ROOM_AO=window.SBU_ROOM_AO||{};\nwindow.SBU_ROOM_AO["wang"]='+json.dumps(out,separators=(',',':'))+';\n'
(here/'wang-ambient.js').write_text(src,encoding='utf8')
print('Candidate AO',len(src),len(out['mesh']),len(out['floors']))
