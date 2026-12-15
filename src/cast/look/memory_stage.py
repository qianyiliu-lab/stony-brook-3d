"""Isolated in-memory armature and look checks using the real source mesh arrays.
The fixture never opens the campus Blender file and never exports a model.
"""
from pathlib import Path
import numpy as np
import bpy,json,base64
from mathutils import Matrix
HERE=Path(__file__).resolve().parent
CACHE=HERE/'cache'

def mesh(name,points,indices):
    data=bpy.data.meshes.new(name)
    p=np.ascontiguousarray(points,dtype=np.float32).reshape(-1,3)
    f=np.ascontiguousarray(indices,dtype=np.int32).reshape(-1,3)
    data.vertices.add(len(p));data.vertices.foreach_set('co',p.ravel())
    data.loops.add(f.size);data.loops.foreach_set('vertex_index',f.ravel())
    data.polygons.add(len(f))
    data.polygons.foreach_set('loop_start',np.arange(len(f),dtype=np.int32)*3)
    data.polygons.foreach_set('use_smooth',np.ones(len(f),np.bool_))
    data.update()
    return data

def axis(a):
    return np.asarray(a)[...,[0,2,1]]*[1,-1,1]

def material(studio):
    m=bpy.data.materials.new('Campus tailored wardrobe and portrait atlas');m.use_nodes=True
    if not studio:return m
    nt=m.node_tree;link=nt.links.new
    p=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    def texture(name,raw):
        tex=nt.nodes.new('ShaderNodeTexImage')
        im=bpy.data.images.load(str(CACHE/(name+'.webp')),check_existing=True)
        if raw:im.colorspace_settings.name='Non-Color'
        tex.image=im
        return tex.outputs
    atlas=texture('atlas',False);color=nt.nodes.new('ShaderNodeAttribute');color.attribute_name='Dye'
    mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
    link(color.outputs[0],mix.inputs[1]);link(atlas[0],mix.inputs[2]);link(mix.outputs[0],p.inputs['Base Color'])
    alpha=nt.nodes.new('ShaderNodeMath');alpha.operation='GREATER_THAN';alpha.inputs[1].default_value=.34
    link(atlas[1],alpha.inputs[0]);link(alpha.outputs[0],p.inputs['Alpha'])
    normal=nt.nodes.new('ShaderNodeNormalMap');normal.inputs[0].default_value=.806
    link(texture('relief',True)[0],normal.inputs['Color']);link(normal.outputs[0],p.inputs['Normal'])
    link(texture('roughness',True)[0],p.inputs['Roughness'])
    return m

def lens_mesh(lenses):
    pts=[];tri=[]
    for lens in lenses:
        q=np.asarray(lens);n=len(q);c=np.mean(q,axis=0)
        k=len(pts)
        pts.append(c+[0,0,.0019])
        for i in range(n):tri.append([k,k+i+1,k+(i+1)%n+1])
        for ring in (1,2,3,4):
            t=ring/4
            pts.extend(c+t*(q-c)+[0,0,.0019*(1-t*t)])
            if ring==1:continue
            a=k+1+(ring-2)*n
            for i in range(n):
                b=a+i;d=a+(i+1)%n
                tri.extend([[b,b+n,d+n],[b,d+n,d]])
    return mesh('Fitted spectacle lenses',axis(pts),tri)

def clothing(data,template,row,profile,tri,swatches):
    raw=base64.b64decode(profile['data'])
    n=profile['nv']
    tx=np.frombuffer(raw,dtype='<u2',count=2*n,offset=6*n).reshape(-1,2)/65535.
    if row['unpacked'] and 'unpackedAO' in profile:ao=np.frombuffer(base64.b64decode(profile['unpackedAO']),dtype='u1')
    else:ao=np.frombuffer(raw,dtype='u1',count=n,offset=len(raw)-2*n)
    t=template['tint']
    dye=np.asarray([s or [1,1,1] for s in swatches])[t]
    l=1-(1-ao/255)*np.where(t<11,.57,1)
    uv=data.uv_layers.new(name='Wardrobe UV')
    uv.data.foreach_set('uv',np.ascontiguousarray(tx[tri.ravel()],dtype='f4').ravel())
    color=data.color_attributes.new(name='Dye',type='FLOAT_COLOR',domain='POINT')
    color.data.foreach_set('color',np.ascontiguousarray(np.column_stack((dye*l[:,None],np.ones(n))),dtype='f4').ravel())

def assemble(scene,meta,profiles,ids=None):
    painted=ids is not None
    mat=material(painted)
    glasses=bpy.data.materials.new('Optical coating');glasses.use_nodes=True
    glass=next(n for n in glasses.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    glass.inputs['Base Color'].default_value=(.377,.49,.585,1)
    glass.inputs['Alpha'].default_value=.103
    glass.inputs['Coat Weight'].default_value=.92
    glass.inputs['Roughness'].default_value=.079
    glass.inputs['Coat Roughness'].default_value=.052
    glass.inputs['IOR'].default_value=1.496
    colours=json.loads((CACHE/'colours.json').read_text()) if painted else None
    cache={};models={};lenses={};result={}
    def obj(name,data,parent=None):
        ob=bpy.data.objects.new(name,data)
        scene.collection.objects.link(ob)
        if parent:ob.parent=parent
        return ob
    for a in meta['actors'][:meta['people']]:
        i=a['id'];k=a['profile']
        if painted and i not in ids:continue
        if k not in models:models[k]=json.loads((CACHE/('body-%02d.json'%k)).read_text())
        name=('Student ' if k!=12 else 'Faculty ')+str(i+1).zfill(2)+'  /  '+a['name']
        template=profiles[k];key=(k,a['unpacked'])
        if key not in cache or painted:
            tri=template['tri']
            if a['unpacked']:tri=tri[~template['bag']]
            data=mesh(a['name'],template['points'],tri)
            if painted:clothing(data,template,a,models[k],tri,colours[i])
            data.materials.append(mat);cache[key]=data
        data=cache[key]
        ob=obj(name,data)
        if a['prop']:obj(a['prop'],None,ob)
        if 'lenses' in models[k]:
            if k not in lenses:
                lenses[k]=lens_mesh(models[k]['lenses']);lenses[k].materials.append(glasses)
            obj('Fitted spectacle lenses',lenses[k],ob)
        result[i]=ob
    return result

def paint(scene,name):
    import motion,re
    from mathutils import Vector
    pic='pair' in name or 'wide' in name
    ids=(67,68) if pic else (int(re.search(r'\d+',name)[0]),)
    sec=float(name.split('@')[-1]) if '@' in name else 2.1 if pic else 1.68
    with np.load(HERE/'motion.npz',allow_pickle=False) as data:
        meta=json.loads(data['header'].tobytes())
        profiles=motion._profiles(data,meta,set(range(len(meta['profiles']))))
    bodies=assemble(scene,meta,profiles,ids)
    scene.render.fps=meta['fps'];scene.frame_end=meta['duration']*meta['fps']
    motion.activate(scene,HERE.parents[1],strict=False,archive=HERE/'motion.npz')
    shift=0 if meta['actors'][ids[0]]['moving'] else meta['overlap']
    f=round(sec*meta['fps'])-shift
    if f<0:f+=meta['fps']*meta['clip']
    scene.frame_set(f+1)
    centre=Vector(axis(json.loads((CACHE/'centre.json').read_text()))) if pic else bodies[ids[0]].parent.matrix_world.translation.copy()
    anchor=bpy.data.objects.new('Local QA origin',None);scene.collection.objects.link(anchor)
    for ob in bodies.values():ob.parent.parent=anchor
    anchor.location=-centre
    if pic:
        # The collision samples retain the drape and the solid parts in their
        # 2.1 s pose. Only the exact 2.1 s contact frame uses these test props.
        props=json.loads((CACHE/'blanket.json').read_text())
        def thing(label,p,tri,color,flat=True):
            data=mesh(label,axis(np.asarray(p).reshape(-1,3)),tri)
            if flat:data.polygons.foreach_set('use_smooth',np.zeros(len(data.polygons),np.bool_))
            obj=bpy.data.objects.new(label,data);scene.collection.objects.link(obj);obj.parent=anchor
            m=bpy.data.materials.new(label)
            m.diffuse_color=(*color,1)
            data.materials.append(m)
            return m,data
        k=np.arange(161*117).reshape(117,161)[:-1,:-1].ravel()
        tri=np.vstack((np.stack((k,k+161,k+1),axis=1),np.stack((k+1,k+161,k+162),axis=1)))
        mat,data=thing('Drape',props['p'],tri,(.62,.47,.345),False)
        mat.use_nodes=True
        nt=mat.node_tree;link=nt.links.new
        bsdf=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
        bsdf.inputs['Roughness'].default_value=.89
        bsdf.inputs['Sheen Weight'].default_value=.197
        tex=nt.nodes.new('ShaderNodeTexCoord')
        out=[]
        for axisName,count in [('X',6.2),('Y',4.52)]:
            w=nt.nodes.new('ShaderNodeTexWave')
            w.bands_direction=axisName;w.inputs['Scale'].default_value=count
            link(tex.outputs['Generated'],w.inputs[0])
            ramp=nt.nodes.new('ShaderNodeValToRGB')
            ramp.color_ramp.elements[0].color=(.434,.24,.138,1)
            ramp.color_ramp.elements[0].position=.089
            ramp.color_ramp.elements[1].color=(.863,.781,.673,1)
            ramp.color_ramp.elements[1].position=.107
            link(w.outputs['Fac'],ramp.inputs[0]);out.append(ramp.outputs[0])
        mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        link(out[0],mix.inputs[1]);link(out[1],mix.inputs[2]);link(mix.outputs[0],bsdf.inputs[0])
        if abs(sec-2.1)<.001:
            for k in range(1,10):
                g=props['geometries'][k]
                c=(.762,.701,.552) if k in (3,5,7,9) else (.229,.105,.052)
                thing('Reader prop',g['p'],g['i'],c)
        for k,g in enumerate(props['geometries'][11:]):
            c=(.041,.123,.136) if k>=5 else (.185,.079,.045) if k!=1 else (.653,.591,.5)
            thing('Picnic prop',g['p'],g['i'],c)
    bpy.context.view_layer.update()
