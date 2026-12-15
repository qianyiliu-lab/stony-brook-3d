from pathlib import Path
import bpy,json,time
from collections import Counter
root=Path.cwd()
bpy.ops.wm.open_mainfile(filepath=str(root/'StonyBrook.blend'))
s=bpy.context.scene
res={}
for c in bpy.data.collections:
    res[c.name]={'n':len(c.objects),'tri':sum(len(o.data.polygons)for o in c.objects if o.type=='MESH'),'items':[]}
    for o in c.objects:
        if o.type=='MESH':
            m=list(o.matrix_world)
            res[c.name]['items'].append([o.name,len(o.data.polygons),[round(v,2) for v in o.matrix_world.translation],o.hide_render,o.parent.name if o.parent else '-', [mat.name for mat in o.data.materials if mat][:12]])
        else:
            res[c.name]['items'].append([o.name,o.type,[round(v,2) for v in o.matrix_world.translation],o.hide_render,o.parent.name if o.parent else '-'])
    print(c.name,len(c.objects),res[c.name]['tri'])
(root/'proof/inventory.json').write_text(json.dumps(res,ensure_ascii=False),encoding='utf8')
mats={}
for m in bpy.data.materials:
    if not m.use_nodes:continue
    b=m.node_tree.nodes.get('Principled BSDF')
    if not b:continue
    mats[m.name]=[[(n.image.name,n.image.size[0]) for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image],
                  {k:(b.inputs[k].links[0].from_node.name if b.inputs[k].is_linked else list(b.inputs[k].default_value) if k in ('Base Color','Emission Color') else b.inputs[k].default_value) for k in ('Base Color','Roughness','Transmission Weight','Alpha','Emission Strength','Emission Color')}]
(root/'proof/mats.json').write_text(json.dumps(mats,ensure_ascii=False),encoding='utf8')
