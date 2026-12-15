"""Thin dielectric for panes with modelled rooms. One ray passes both surfaces.
Separate shadow transmission keeps the two-sided window from casting grey noise."""
def apply(scene):
    import bpy
    def n(kind,x,y):
        node=nt.nodes.new('ShaderNode'+kind)
        node.location=(x,y)
        return node
    def link(a,b):nt.links.new(a,b)
    count=0
    for m in list(bpy.data.materials):
        if not m.use_nodes:continue
        nt=m.node_tree;name=m.name.lower()
        if not any(k in name for k in ['glazing','glass','room partitions','skylight','opal roof diffuser']):continue
        p=nt.nodes.get('Principled BSDF')
        if not p or not (p.inputs['Alpha'].is_linked or p.inputs['Alpha'].default_value<.99):continue
        out=next(x for x in nt.nodes if x.type=='OUTPUT_MATERIAL')
        out.location=(1410,168)
        high=any(k in name for k in ['skylight','oculus','opal roof'])
        warm=any(k in name for k in ['bronze','reflective glazing','glass canopy'])
        interior=any(k in name for k in ['glass display','ticket','partition','balustrade','guard','oculus'])
        pane=n('BsdfTransparent',563,278)
        pane.label='Thin pane • two surfaces'
        pane.inputs[0].default_value=(.928,.969,.958,1) if interior else ((.765,.692,.565,1) if warm else (.855,.916,.941,1))
        angle=n('Fresnel',-20,-451)
        angle.inputs['IOR'].default_value=1.511
        intensity=n('Math',188,-336)
        intensity.operation='MULTIPLY';intensity.use_clamp=True
        intensity.inputs[1].default_value=.827 if interior else 1.39 if warm else .983
        link(angle.outputs[0],intensity.inputs[0])
        # Clearcoat reflection for thin single mesh partitions. It must be
        # transparent to diffuse and shadow rays even at grazing angles.
        reflection=n('BsdfAnisotropic',556,-238)
        reflection.inputs['Roughness'].default_value=.127 if high else .067 if interior else .089
        reflection.inputs['Color'].default_value=(.932,.952,.985,1)
        path=n('LightPath',-341,-829)
        remove=n('Math',28,-707);remove.operation='MAXIMUM'
        link(path.outputs['Is Shadow Ray'],remove.inputs[0])
        link(path.outputs['Is Diffuse Ray'],remove.inputs[1])
        clip=n('Math',266,-752);clip.operation='SUBTRACT'
        clip.inputs[0].default_value=1.
        link(remove.outputs[0],clip.inputs[1])
        scale=n('Math',469,-582);scale.operation='MULTIPLY'
        link(clip.outputs[0],scale.inputs[0]);link(intensity.outputs[0],scale.inputs[1])
        blend=n('MixShader',835,65)
        link(scale.outputs[0],blend.inputs[0])
        link(pane.outputs[0],blend.inputs[1])
        link(reflection.outputs[0],blend.inputs[2])
        link(blend.outputs[0],out.inputs[0])
        if high:
            # Semi-opaque luminous glass as seen from inside.
            lit=n('Emission',854,-237)
            lit.inputs['Color'].default_value=(.724,.899,1.,1.)
            lit.inputs['Strength'].default_value=.71 if 'opal' in name else .237
            cam=n('Math',554,-797);cam.operation='MULTIPLY'
            cam.inputs[1].default_value=.637 if 'opal' in name else .24
            link(path.outputs['Is Camera Ray'],cam.inputs[0])
            mix=n('MixShader',1133,69)
            link(cam.outputs[0],mix.inputs[0])
            link(blend.outputs[0],mix.inputs[1]);link(lit.outputs[0],mix.inputs[2])
            link(mix.outputs[0],out.inputs[0])
        m.cycles.emission_sampling='NONE'
        count+=1
    scene['thin_panes']=count
