"""Per-region skin, fibre and corneal response for the packed character material."""
from pathlib import Path
import bpy,numpy as np
import json,base64

MASK='Dressed portrait zones'
def mark_mesh(body,tint):
    """Store four independent normalized masks without splitting the skinned mesh."""
    if len(body.data.vertices)!=len(tint):
        raise ValueError('Wrong portrait point count for '+body.name)
    table=np.zeros((256,4),np.float32)
    table[0,0]=1
    table[[1,5,6,14,16,18,19,20,21,22],1]=.913
    table[2,1]=.592
    table[[3,13],2]=1.
    table[[11,12],2]=.52
    table[10,3]=1.
    table[[9,15,17],3]=.34
    attr=body.data.color_attributes.get(MASK)
    previous=body.data.color_attributes.active_color
    if not attr:attr=body.data.color_attributes.new(name=MASK,type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',table[tint].ravel())
    if previous is not None:body.data.color_attributes.active_color=previous

def studio(material):
    if material.get('dressed_portrait'):return
    nt=material.node_tree
    p=next(node for node in nt.nodes if node.type=='BSDF_PRINCIPLED')
    def make(name,title,x,y):
        n=nt.nodes.new(name);n.label=title;n.location=(x,y)
        return n
    def link(sock,slot):
        nt.links.new(sock,slot)
    def gain(sock,value,name,x,y):
        n=make('ShaderNodeMath',name,x,y);n.operation='MULTIPLY'
        link(sock,n.inputs[0]);n.inputs[1].default_value=value
        return n.outputs[0]
    def add(a,b,name,x,y):
        n=make('ShaderNodeMath',name,x,y);n.operation='ADD'
        link(a,n.inputs[0]);link(b,n.inputs[1]);return n.outputs[0]
    # Place these controls below the retained importer nodes so their wiring is
    # independently editable. Point-domain colour channels receive linear values.
    tag=make('ShaderNodeAttribute','Skin • cloth • hair • cornea',-1370,-1068)
    tag.attribute_name=MASK
    split=make('ShaderNodeSeparateColor','Portrait masks',-1140,-1068)
    link(tag.outputs[0],split.inputs[0])
    skin,cloth,hair=split.outputs[:3]
    wet=tag.outputs['Alpha']
    # Burley is robust on an open clothed character with intentionally removed
    # covered surfaces. Distances are in metres. Keep fine normals and freckles.
    p.subsurface_method='BURLEY'
    p.inputs['Subsurface Radius'].default_value=(1.0,.424,.256)
    p.inputs['Subsurface Scale'].default_value=.00142
    link(gain(skin,.398,'Dermal scatter',-728,-912),p.inputs['Subsurface Weight'])
    # The thin pigmented brow roots and lashes have no skin or satin response.
    # A single tint prevents a transparent atlas texel from blooming white.
    brow=make('ShaderNodeMath','Brow and eyelash pigment',-915,-1717)
    brow.operation='COMPARE';brow.inputs[1].default_value=.52;brow.inputs[2].default_value=.043
    link(hair,brow.inputs[0])
    if p.inputs['Base Color'].is_linked:
        base=p.inputs['Base Color'].links[0].from_socket
        tint=make('ShaderNodeMixRGB','Matte brow roots',-357,-789)
        tint.inputs[2].default_value=(.038,.021,.013,1)
        link(gain(brow.outputs[0],.847,'Brow tint',-614,-840),tint.inputs[0])
        link(base,tint.inputs[1]);link(tint.outputs[0],p.inputs['Base Color'])
    fibre=gain(hair,-.212,'Diffuse hair',-865,-1938)
    region=gain(brow.outputs[0],-.209,'Dull lash',-686,-2027)
    atten=add(fibre,region,'Specular attenuation',-506,-1973)
    spec=make('ShaderNodeMath','Region reflectance',-316,-1993)
    spec.operation='ADD';spec.inputs[0].default_value=.374
    link(atten,spec.inputs[1]);link(spec.outputs[0],p.inputs['Specular IOR Level'])
    p.inputs['IOR'].default_value=1.424
    link(gain(wet,.689,'Wet cornea',-719,-1105),p.inputs['Coat Weight'])
    p.inputs['Coat IOR'].default_value=1.378
    p.inputs['Coat Roughness'].default_value=.117
    a=gain(cloth,.097,'Cotton fibres',-919,-1285)
    b=gain(hair,.049,'Flyaway light',-919,-1468)
    link(add(a,b,'Fibre rim',-644,-1314),p.inputs['Sheen Weight'])
    p.inputs['Sheen Roughness'].default_value=.683
    p.inputs['Sheen Tint'].default_value=(.628,.561,.439,1)
    if 'Anisotropic' in p.inputs:
        link(gain(hair,.486,'Strand anisotropy',-425,-1544),p.inputs['Anisotropic'])
    if 'Tangent' in p.inputs:
        tang=make('ShaderNodeTangent','UV comb direction',-428,-1749)
        tang.direction_type='UV_MAP'
        link(tang.outputs[0],p.inputs['Tangent'])
    material['dressed_portrait']=1

def optics(material):
    # Single-sided optical shells represent thin coated lenses. Fresnel
    # reflection against a fully transparent pane avoids a veil of diffuse light.
    if material.get('coated_lens'):return
    material.use_nodes=True
    nt=material.node_tree;link=nt.links.new
    out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
    clear=nt.nodes.new('ShaderNodeBsdfTransparent');clear.location=(-230,270)
    clear.inputs['Color'].default_value=(.989,.995,.998,1.)
    glossy=nt.nodes.new('ShaderNodeBsdfAnisotropic');glossy.location=(-230,55)
    glossy.inputs['Color'].default_value=(.744,.831,.901,1.)
    glossy.inputs['Roughness'].default_value=.063
    reflect=nt.nodes.new('ShaderNodeFresnel');reflect.location=(-497,454)
    reflect.inputs['IOR'].default_value=1.439
    ar=nt.nodes.new('ShaderNodeMath');ar.operation='MULTIPLY';ar.label='Anti-reflective film'
    ar.inputs[1].default_value=.387;ar.location=(-230,476)
    mix=nt.nodes.new('ShaderNodeMixShader');mix.location=(36,309)
    link(reflect.outputs[0],ar.inputs[0]);link(ar.outputs[0],mix.inputs[0])
    link(clear.outputs[0],mix.inputs[1]);link(glossy.outputs[0],mix.inputs[2])
    link(mix.outputs[0],out.inputs['Surface'])
    material['coated_lens']=1

def stage(objects,path):
    # For isolated look development the GLB imports unchanged vertex order.
    src=json.loads(Path(path).read_bytes().split(b'window.SBU_CAST=',1)[1].rstrip()[:-1])
    for ob in objects:
        name=ob.name.split('/')[-1].strip().split('.')[0]
        row=next(c for c in src['characters'] if c['name']==name)
        raw=base64.b64decode(row['data'])
        zones=np.frombuffer(raw,dtype=np.uint8,count=row['nv'],offset=len(raw)-row['nv'])
        mark_mesh(ob,zones)
        studio(ob.data.materials[0])
