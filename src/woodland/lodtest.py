"""Headless validation of the woodland helper against the isolated test scene."""
from pathlib import Path
import bpy,sys,time
p=Path(__file__).resolve().parent
sys.path.insert(0,str(p.parent))
from woodland.studio import lod
from woodland.lod import _trees
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.wm.open_mainfile(filepath=str(p/'proof'/'belt-v3.blend'))
s=bpy.context.scene
count=s['woodland_total']+s['woodland_outlying']
def capture():return [(o.session_uid,o.data.session_uid,tuple(o.location),tuple(o.scale),tuple(o.color)) for o in _trees(s)]
t=time.perf_counter()
base=capture()
assert len(base)==count,(len(base),count)
for focus,near,far in [((117.88,41.98),56,260),((-71,358),41,146),([(118,42),(220,13)],43,146),((0,0),0,1)]:
    start=time.perf_counter()
    report=lod(s,focus,near,far)
    print('LOD',focus,report,round(time.perf_counter()-start,3),flush=True)
    assert report['trees']==count and not report['missing']
    assert report['linked_faces']<report['full_faces']
    assert lod(s,focus,near,far)['changed']==0
    if near==0:
        assert report['levels']['studio']==0
        if '--save-proof' in args:
            dest=p/'proof'/'smallest-v3.blend'
            bpy.context.preferences.filepaths.save_version=0
            bpy.ops.wm.save_as_mainfile(filepath=str(dest),copy=True,compress=True)
            print('Minimal copy',dest.stat().st_size,'bytes')
reset=lod(s,reset=True)
assert capture()==base
print('Reset',reset,round(time.perf_counter()-t,3),flush=True)
if '--save-proof' in args:
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    report=lod(bpy.context.scene)
    assert report['trees']==count and report['levels']['studio']==0
    print('Cold lightweight',report,flush=True)

