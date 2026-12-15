"""Run the new spray, using existing plaza geometry in an unsaved render document."""
from pathlib import Path
import time,os,sys,bpy
sys.path.insert(0,str(Path.cwd()))
sys.argv=sys.argv[:sys.argv.index('--')+1]+['raster','sprayCost','896','6']
from picture.plates import *
from blender_spray import add_spray
old=bpy.data.collections['Fountain spray • droplets']
for o in old.objects:o.hide_render=True
old.hide_render=True
add_spray(scene)
shot=shots['pool']
canopy(shot);isolate('plaza');light(shot)
orig=[(c,c.exclude) for c,b in layers]
for i,case in enumerate(['04','Fountain','01+02+03+04+05+Fountain']):
    out('Trying',case)
    incl=tuple(case.split('+'))
    for c,was in orig:c.exclude=was or not c.name.startswith(('08 ',*incl))
    for c in scene.view_layers[0].layer_collection.children:
        if c.name.startswith('Fountain'):c.exclude='Fountain' not in incl or c.collection==old
    take('pool',shot,2*i)
    take('pool',shot,2*i+1)
out('Bench Done')
