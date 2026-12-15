"""Inspect the existing scene without changing or resaving it."""
from pathlib import Path
from collections import Counter
import sys
import bpy
base=Path(__file__).resolve().parent.parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.wm.open_mainfile(filepath=str(base/(args[0] if args else 'StonyBrook.blend')))
s=bpy.context.scene
print('Native scene',s.frame_start,s.frame_end,s.render.fps,len(s.objects),len(bpy.data.meshes))
def dotted(seq):return tuple(round(x,4) for x in seq)
print('Campus actors',Counter((o.type,o.parent.name if o.parent else '') for o in s.objects if o.name.startswith(('Student ','Faculty '))))
cast=[o for o in s.objects if o.type=='MESH' and o.name.startswith(('Student ','Faculty ')) and ' / ' in o.name]
print('Actors',len(cast))
for o in cast[:1]+cast[32:33]+cast[-1:]:
    m=o.data
    print(o.name,len(m.vertices),len(m.polygons),o.parent.name if o.parent else '',dotted(o.location),dotted(o.rotation_quaternion),dotted(o.scale),dotted(o.matrix_world.translation))
    print([(a.name,a.data_type,a.domain) for a in m.attributes],[(a.name,a.node_tree is not None) for a in m.materials])
    print('Props',[(a.name,dotted(a.location)) for a in o.children])
for o in s.objects:
    if o.type=='MESH' and any('wardrobe' in a.name.lower() for a in o.data.materials if a):
        print('Wardrobe shader',o.name,[(a.name,a.type) for a in o.data.materials[0].node_tree.nodes if a.type=='TEX_IMAGE']);break
print('Lights',len(bpy.data.lights))
