"""Inspect Geometry Node sockets available in this Blender build."""
import bpy
tree=bpy.data.node_groups.new('Node inspection','GeometryNodeTree')
for q in ('InputNamedAttribute','SeparateGeometry','MergeByDistance','SetShadeSmooth','SubdivideMesh',
          'BlurAttribute','InputPosition','SetPosition','JoinGeometry','SubdivisionSurface','StoreNamedAttribute','Switch',
          'InputMeshIsland','AccumulateField','DeleteGeometry'):
    g=tree.nodes.new('GeometryNode'+q)
    if q=='InputNamedAttribute':g.data_type='FLOAT_COLOR'
    if q=='BlurAttribute':g.data_type='FLOAT_VECTOR'
    if q=='Switch':g.input_type='FLOAT'
    if q=='AccumulateField':g.data_type='INT'
    print(q,','.join(u.name+':'+u.type for u in g.inputs),'=>',','.join(u.name+':'+u.type for u in g.outputs))
