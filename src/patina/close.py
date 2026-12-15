"""Optical finish for the public rooms and metalwork at close focus.
Maps are in metres and continue over UV seams. No flat highlight decals.
"""
import bpy
from math import sin,cos
def apply(scene):
    applied=0
    for o in scene.objects:
        if o.name.startswith('Staller • piano grounding'):
            o.hide_render=True
    def n(kind,x,y):
        a=nt.nodes.new('ShaderNode'+kind);a.location=(x,y)
        return a
    def link(a,b):nt.links.new(a,b)
    def noise(size,stretch=(1,1,1),direction=0.,detail=2.5,rough=.57):
        p=n('NewGeometry',-2864,-1731)
        v=n('VectorRotate',-2626,-1728);v.rotation_type='Z_AXIS'
        v.inputs['Angle'].default_value=direction
        link(p.outputs['Position'],v.inputs['Vector'])
        a=n('VectorMath',-2425,-1727);a.operation='MULTIPLY'
        link(v.outputs[0],a.inputs[0]);a.inputs[1].default_value=stretch
        d=n('TexNoise',-2180,-1727);d.inputs['Scale'].default_value=size
        d.inputs['Detail'].default_value=detail;d.inputs['Roughness'].default_value=rough
        link(a.outputs[0],d.inputs['Vector']);return d.outputs[0]
    def relief(signal,depth,strength):
        a=n('Bump',-352,-1320)
        if b.inputs['Normal'].is_linked:link(b.inputs['Normal'].links[0].from_socket,a.inputs['Normal'])
        a.inputs['Distance'].default_value=depth;a.inputs['Strength'].default_value=strength
        link(signal,a.inputs['Height']);link(a.outputs[0],b.inputs['Normal'])
    def roughen(signal,low,high,socket='Roughness'):
        a=n('MapRange',-1507,-1659);a.clamp=True
        a.inputs['From Min'].default_value=.163;a.inputs['From Max'].default_value=.818
        a.inputs['To Min'].default_value=low;a.inputs['To Max'].default_value=high
        link(signal,a.inputs['Value']);link(a.outputs[0],b.inputs[socket])
    def coat(weight,roughness):
        b.inputs['Coat Weight'].default_value=weight
        b.inputs['Coat Roughness'].default_value=roughness
        b.inputs['Coat IOR'].default_value=1.493
    def freshen(signal,amount):
        base=b.inputs['Base Color']
        m=n('MixRGB',-686,-966);m.blend_type='MULTIPLY'
        m.inputs[0].default_value=amount
        if base.is_linked:link(base.links[0].from_socket,m.inputs[1])
        else:m.inputs[1].default_value=base.default_value
        link(signal,m.inputs[2]);link(m.outputs[0],base)
    piano=.157+1.397
    for material in bpy.data.materials:
        if not material.use_nodes:continue
        nt=material.node_tree;b=nt.nodes.get('Principled BSDF')
        if not b:continue
        tag=material.name.lower()
        if not tag.startswith(('staller •','melville •','sac interior •','wang •','administration •')):continue
        if 'piano lacquer' in tag:
            b.inputs['Metallic'].default_value=.046
            b.inputs['Specular IOR Level'].default_value=.447
            coat(.765,.057)
            s=noise(41.61,(1.6,.41,1.1),piano)
            roughen(s,.093,.186);relief(s,.000042,.106)
        elif 'satin ebony' in tag or 'porcelain keytop' in tag:
            white='porcelain' in tag
            s=noise(353,(1.,.096,.345),piano,3.69)
            roughen(s,.165 if white else .189,.285 if white else .375)
            coat(.235 if white else .162,.124 if white else .153)
            relief(s,.000017,.163);freshen(s,.069)
        elif any(v in tag for v in ('satin cast plate','tuning pins','bronze details','steel strings')):
            s=noise(212.,(1.82,.459,1.4),piano)
            roughen(s,.134,.318)
            relief(s,.000055,.112)
        elif any(v in tag for v in ('quilted hide','lounge • leather')):
            s=noise(412.,(1,1,1),piano,2.14)
            roughen(s,.311,.621)
            relief(s,.000719,.39);freshen(s,.179)
            b.inputs['Sheen Weight'].default_value=.087
        elif any(v in tag for v in ('upholstery','carpet','jacket cloth','parasols')):
            b.inputs['Sheen Weight'].default_value=.126 if 'carpet' in tag else .239
            b.inputs['Sheen Roughness'].default_value=.526
            s=noise(295.,(1.,1.,1.1),.157,1.25)
            relief(s,.00083,.327);freshen(s,.163)
        elif any(v in tag for v in ('veneer','joinery • oak','maple','timber slats')):
            coat(.224,.213)
            s=noise(46.,(.087,1.47,1.713),.157,3.264)
            roughen(s,.281,.483)
            relief(s,.000619,.168);freshen(s,.288)
        elif 'acoustic paint' in tag or 'satin plaster' in tag:
            s=noise(82.,detail=3.42)
            roughen(s,.572,.829);relief(s,.000604,.169);freshen(s,.091)
        elif any(v in tag for v in ('pavers','terrazzo','red enamel')):
            s=noise(28.4,detail=4.183)
            coat(.119,.186);roughen(s,.252,.532);relief(s,.000758,.279)
        else:continue
        applied+=1
    scene['interior_finish_layers']=applied
    print('Close focus materials',applied,flush=True)
