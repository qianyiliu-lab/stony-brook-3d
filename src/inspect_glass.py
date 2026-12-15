import bpy
for o in bpy.context.scene.objects:
 if o.type=='MESH' and any('Glass and blinds' in q.name for q in o.data.materials if q):
  m=o.data;print(o.name,len(m.polygons),len(m.vertices),[q.name for q in m.materials])
  print([tuple(round(i,3)for i in u.uv)for u in m.uv_layers.active.data[:6]])
  print([(n.type,n.name,[(q.from_node.name,q.from_socket.name) for q in n.inputs[0].links] if n.inputs else [], n.image.name if n.type=='TEX_IMAGE' else '') for n in m.materials[0].node_tree.nodes][:18])
