"""Validate multi-material linking using the campus Blender version."""
import bpy
from pathlib import Path
from collections import Counter
import json
import numpy as np
from mathutils import Vector
folder=Path(__file__).resolve().parent/'parking'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'fleet.glb'),import_pack_images=True,merge_vertices=False)
objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
cars=[o for o in objects if len(o.material_slots)>=4]
materials={m.name for o in objects for m in o.data.materials if m}
meshes={o.data for o in objects}
count=len(cars)
result={'cars':count,'mesh_instances':len(objects),'objects':len(bpy.context.scene.objects),
 'reused_meshes':len(meshes),'unique_faces':sum(len(m.polygons)for m in meshes),
 'effective_faces':sum(len(o.data.polygons) for o in objects),'materials':len(materials),
 'slots':dict(Counter(len(o.data.materials) for o in cars)),'max_reuse':max(o.data.users for o in objects),
 'packed_images':sum(i.packed_file is not None for i in bpy.data.images)}
print('PARKING',json.dumps(result,ensure_ascii=False))
if count<2400 or count>3100 or len(objects)>count+12:raise RuntimeError('Unexpected object splitting')
if len(meshes)>410 or result['max_reuse']<25:raise RuntimeError('Mesh linking lost')
if not any('glass' in m for m in materials):raise RuntimeError('Missing glass')
if result['packed_images']<3:raise RuntimeError('Missing asphalt and paint')
bad=0
for mesh in meshes:
    P=np.empty(len(mesh.vertices)*3,dtype=np.float32)
    mesh.vertices.foreach_get('co',P)
    if not np.isfinite(P).all():raise RuntimeError('Non-finite coordinates '+mesh.name)
    area=np.empty(len(mesh.polygons),dtype=np.float32)
    mesh.polygons.foreach_get('area',area)
    if not np.isfinite(area).all():raise RuntimeError('Non-finite areas '+mesh.name)
    bad+=int((area<=1e-13).sum())
result['zero_triangles']=bad
def alpha_factor(m):
    for n in m.node_tree.nodes:
        if n.type!='BSDF_PRINCIPLED':continue
        pin=n.inputs['Alpha']
        if not pin.is_linked:return float(pin.default_value)
        start=pin.links[0].from_node
        if start.type=='MATH' and start.operation=='MULTIPLY':
            for s in start.inputs[:2]:
                if not s.is_linked:return float(s.default_value)
        print('UNEXPECTED ALPHA',start.type,[s.name for s in start.inputs])
        return 1.
    return 1.
result['alpha_glass']=[alpha_factor(m) for m in bpy.data.materials if m.use_nodes and 'vehicle glass' in m.name.lower()]
result['clearcoats']=sum('metallic clearcoat' in m.name.lower() and any(n.type=='BSDF_PRINCIPLED' and n.inputs['Coat Weight'].default_value>.09 for n in m.node_tree.nodes) for m in bpy.data.materials if m.use_nodes)
print('MATERIALS',json.dumps(result,ensure_ascii=False))
if bad:raise RuntimeError('Zero-area faces observed')
if not result['alpha_glass'] or not all(.7<a<.8 for a in result['alpha_glass']):raise RuntimeError('Lost cabin transparency')
if not result['clearcoats']:raise RuntimeError('Lost body paint clearcoat')
(folder/'blender_report.json').write_text(json.dumps(result,indent=2),encoding='utf8')
