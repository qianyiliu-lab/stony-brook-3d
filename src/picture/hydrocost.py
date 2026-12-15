import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path.cwd()))
sys.argv=sys.argv[:sys.argv.index('--')+1]+['raster','runCost','520','2']
from picture.plates import *
shot=shots['pool']
isolate('plaza');light(shot)
for c,b in layers:
    if not c.name.startswith(('08 ','04 ')):c.exclude=True
collection=next(c for c in bpy.data.collections if c.name.startswith('04 '))
items=[(o,o.parent.name if o.parent else '-')for o in collection.objects if o.type=='MESH' and not o.hide_render]
for o,p in items:
    if len(o.modifiers):out(o.name,[(m.name,m.type,getattr(m,'render_levels',-1)) for m in o.modifiers])
for i,key in enumerate(('Academic Fountain','The Brook','Wang Center','Staller Steps','Kenneth P.','Roth','Academic Mall')):
    keep=[]
    for o,p in items:
        o.hide_render=not p.startswith(key)
        if not o.hide_render:keep.append(o)
    if not keep:continue
    out('Trying',key,len(keep))
    take('pool',shot,2*i)
    take('pool',shot,2*i+1)
out('Bench Done')
