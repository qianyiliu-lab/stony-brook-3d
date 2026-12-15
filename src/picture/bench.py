"""Find the relevant render costs with a disposable Blender scene. No output to main file."""
from pathlib import Path
import time,os,sys
sys.path.insert(0,str(Path.cwd()))
params=sys.argv[sys.argv.index('--')+1:]
sys.argv=sys.argv[:sys.argv.index('--')+1]+['raster',params[0],'624','2']
from picture.plates import *
shot=shots['pool']
canopy(shot);isolate('plaza');light(shot)
toggles=[(c,c.exclude)for c,b in layers]
for i,case in enumerate(params[1:]):
    out('Trying',case)
    incl=tuple(case.split('+'))
    for c,was in toggles:
        c.exclude=was or not c.name.startswith(('08 ',*incl))
    take('pool',shot,2*i)
    take('pool',shot,2*i+1)
out('Bench Done')
