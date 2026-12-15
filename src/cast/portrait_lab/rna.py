import bpy
c=bpy.data.hair_curves.new('Groom')
print('CURVES',list(x for x in dir(c) if not x.startswith('__')))
print('Hair attrs',[(a.name,a.data_type,a.domain) for a in c.attributes])
c.add_curves([3,4])
print('Curve samples',[(a.name,a.data_type,a.domain) for a in c.attributes],[(p.position[:],p.radius) for p in c.points][:1])
for setting in ('curve_shape','curve_subdivisions'):
 print('Cycles',setting,getattr(bpy.context.scene.cycles,setting,'?'))
m=bpy.data.materials.new('Groom');m.use_nodes=True
for n in ['ShaderNodeBsdfHairPrincipled','ShaderNodeNewGeometry','ShaderNodeTexNoise','ShaderNodeBsdfPrincipled','ShaderNodeVertexColor','ShaderNodeVectorRotate','ShaderNodeTexCoord','ShaderNodeHairInfo']:
 node=m.node_tree.nodes.new(n)
 print(n,list(k.name for k in node.inputs),list(o.name for o in node.outputs))
 if n=='ShaderNodeBsdfHairPrincipled':
  print('Model',node.model,node.parametrization)
  print('Roughness',[(v.name,v.default_value if isinstance(v.default_value,float) else 'Color')for v in node.inputs])
print('Curves domain',[(k.name,k.type) for k in c.bl_rna.properties if 'curve' in k.name.lower()])
