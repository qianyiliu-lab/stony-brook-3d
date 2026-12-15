"""Metric pond surface with editable travelling crests aligned to the eleven birds.
Geometry Nodes is intentionally plain. There are no external handlers or drivers.
"""
from pathlib import Path
import bpy,math,numpy as np
from mathutils import Matrix

def apply(scene,root,stamp,flock):
    obj=next(o for o in scene.objects if o.name.startswith('Roth • rippled meniscus'))
    mat=obj.data.materials[0]
    with np.load(root/'lagoon'/'wavegrid.npz',allow_pickle=False) as z:
        p,t=z['points'],z['faces']
    assert 0<t.min()+1<=len(p) and t.max()<len(p)
    mesh=bpy.data.meshes.new('Roth Pond • non-uniform surface')
    mesh.vertices.add(len(p))
    mesh.vertices.foreach_set('co',np.ascontiguousarray(p,'f').ravel())
    mesh.loops.add(t.size)
    mesh.loops.foreach_set('vertex_index',np.ascontiguousarray(t,'i').ravel())
    mesh.polygons.add(len(t))
    mesh.polygons.foreach_set('loop_start',np.arange(0,t.size,3,dtype='i'))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(t),dtype=bool))
    mesh.update(calc_edges=True)
    mesh.materials.append(mat)
    obj.data=mesh
    obj.matrix_world=Matrix.Identity(4)
    obj['smallest_pitch_mm']=18.
    obj['waterline']=round(float(p[0,2]),3)
    obj['clearance_m']=.109
    obj['ripple_centres']=len(flock)
    tree=bpy.data.node_groups.new('Roth Pond • chop and moving bow waves','GeometryNodeTree')
    tree.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    tree.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    mod=obj.modifiers.new('Roth Pond • displacement','NODES')
    mod.node_group=tree
    def n(kind,x,y,name=None):
        o=tree.nodes.new(kind);o.location=(x,y)
        if name:o.label=name
        return o
    def link(a,b):tree.links.new(a,b)
    def math2(op,a,b,x,y,label=''):
        m=n('ShaderNodeMath',x,y,label);m.operation=op
        for s,v in zip(m.inputs,[a,b]):
            if isinstance(v,(float,int)):s.default_value=v
            else:link(v,s)
        return m.outputs[0]
    g=n('NodeGroupInput',260,666)
    position=n('GeometryNodeInputPosition',-2530,523)
    tnode=n('GeometryNodeInputSceneTime',-2510,347)
    pos=position.outputs['Position']
    heights=[]
    # The first wave is used by the body-bob curve as well. Coordinates are
    # (easting, northing) after Blender's Y-up to Z-up conversion.
    for i,(kx,ky,speed,amp) in enumerate([(3.72,-1.49,3.65,.0067),(1.63,.812,-3.31,.0028),
                (-4.13,3.142,-4.36,.00223),(7.52,1.77,-6.936,.00143),(11.56,-6.25,8.78,.00097)]):
        y=1200+278*i
        dot=n('ShaderNodeVectorMath',-2053,y);dot.operation='DOT_PRODUCT'
        link(pos,dot.inputs[0]);dot.inputs[1].default_value=(kx,ky,0.)
        phase=math2('MULTIPLY',tnode.outputs['Seconds'],speed,-2053,y-111)
        alpha=math2('ADD',dot.outputs['Value'],phase,-1791,y)
        sine=math2('SINE',alpha,0.,-1546,y)
        heights.append(math2('MULTIPLY',sine,amp,-1322,y,'Wind component '+str(i+1)))
    for i,target in enumerate(flock):
        y=482-i*471
        reference=n('GeometryNodeObjectInfo',-2353,y,target.name)
        reference.inputs['Object'].default_value=target;reference.transform_space='RELATIVE'
        off=n('ShaderNodeVectorMath',-2119,y+153);off.operation='SUBTRACT'
        link(pos,off.inputs[0]);link(reference.outputs['Location'],off.inputs[1])
        r=n('ShaderNodeVectorRotate',-1895,y+141)
        r.rotation_type='EULER_XYZ';r.invert=True
        link(off.outputs[0],r.inputs['Vector']);link(reference.outputs['Rotation'],r.inputs['Rotation'])
        scale=(1.42 if 'goose' in target.name else 1.)*abs(target.scale[0])
        uv=n('ShaderNodeVectorMath',-1654,y+91);uv.operation='MULTIPLY_ADD'
        link(r.outputs[0],uv.inputs[0])
        uv.inputs[1].default_value=(1./(2.924*scale),1./(5.85*scale),0.)
        uv.inputs[2].default_value=(.5,.754/5.85,0.)
        tex=n('GeometryNodeImageTexture',-1429,y+29)
        tex.inputs['Image'].default_value=stamp;tex.extension='EXTEND';tex.interpolation='Linear'
        link(uv.outputs[0],tex.inputs['Vector'])
        value=math2('SUBTRACT',tex.outputs[0],128./255.,-1224,y+21)
        heights.append(math2('MULTIPLY',value,scale*.0253,-1029,y+11,target.name.split(' ')[-1]))
    # Balanced reduction. The final displacement is a height, not a normal map.
    points=list(zip(heights,[1200+278*i for i in range(5)]+[482-i*471 for i in range(11)]))
    points.sort(key=lambda p:p[1]);col=0
    while len(points)>1:
        pair=[]
        for i in range(0,len(points),2):
            left,ly=points[i];right,ry=points[i+1];cy=(ly+ry)*.5
            pair.append((math2('ADD',left,right,-774+col*217,cy),cy))
        points=pair;col+=1
    combined=n('ShaderNodeCombineXYZ',222,271,'Elevation in metres')
    link(points[0][0],combined.inputs[2])
    move=n('GeometryNodeSetPosition',486,564)
    link(g.outputs[0],move.inputs[0]);link(combined.outputs[0],move.inputs['Offset'])
    out=n('NodeGroupOutput',717,541)
    link(move.outputs[0],out.inputs[0])
    assert all(l.is_valid for l in tree.links)
    print('Meniscus',len(mesh.vertices),len(mesh.polygons),len(tree.nodes),'nodes',flush=True)
    return obj
