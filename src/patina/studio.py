"""Restore full resolution mapped materials and add Cycles-specific AO and relief."""
import bpy

def restore(scene,root):
    cache={};assigned=0;weathered=0;glass=0
    def node(kind,x,y):
        n=nt.nodes.new('ShaderNode'+kind);n.location=(x,y);return n
    def link(a,b):nt.links.new(a,b)
    def packed(name):
        if name not in cache:
            p=root/'patina/scans'/name
            im=bpy.data.images.load(str(p),check_existing=True)
            if 'Diffuse' not in name:im.colorspace_settings.name='Non-Color'
            im.name='Poly Haven • '+name
            if not im.packed_file:im.pack()
            cache[name]=im
        return cache[name]
    def bump(signal,strength,depth,y=-934):
        h=node('Bump',-315,y);h.inputs['Distance'].default_value=depth;h.inputs['Strength'].default_value=strength
        link(signal,h.inputs['Height'])
        if b.inputs['Normal'].is_linked:link(b.inputs['Normal'].links[0].from_socket,h.inputs['Normal'])
        link(h.outputs[0],b.inputs['Normal'])
    def attenuate(source,gain,x,y):
        a=node('MixRGB',x,y)
        a.blend_type='MULTIPLY';a.inputs[0].default_value=gain
        if b.inputs['Base Color'].is_linked:link(b.inputs['Base Color'].links[0].from_socket,a.inputs[1])
        else:a.inputs[1].default_value=b.inputs['Base Color'].default_value
        link(source,a.inputs[2]);link(a.outputs[0],b.inputs['Base Color'])
    for m in list(bpy.data.materials):
        if not m.use_nodes:continue
        nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
        if not b:continue
        name=m.name.lower()
        if any(k in name for k in ('glazing','glass','curtain wall','room partitions')) and not any(k in name for k in ('illustration','light','blind','gallery glass','sign')):
            b.inputs['IOR'].default_value=1.496
            b.inputs['Coat Weight'].default_value=.358
            b.inputs['Coat Roughness'].default_value=.093
            if b.inputs['Alpha'].is_linked or b.inputs['Alpha'].default_value<.95:
                b.inputs['Transmission Weight'].default_value=.36
                b.inputs['Specular IOR Level'].default_value=.72
            else:
                b.inputs['Roughness'].default_value=.126
                b.inputs['Metallic'].default_value=.342
            glass+=1
        if 'bituminous membranes' in name:
            # The imported UV fields already carry separate dielectric roughness
            # and tangent-space normals. Keep them when tuning the scene.
            b.inputs['Specular IOR Level'].default_value=.337
            b.inputs['Coat Weight'].default_value=.019
            b.inputs['Coat Roughness'].default_value=.393
            weathered+=1
        brick=name.startswith('brick bond')
        slab=name.startswith('precast panels')
        core=brick or slab
        small=any(k in name for k in ('fired clay','fluted concrete','umber masonry','buff limestone','running bond','cast concrete formwork','limestone and parapet','gray brick','dressed curb','fired masonry','quarry','stone and timber','inside brickwork','coping and precast'))
        if not small and not core:continue
        if core:
            tag='red_brick_03' if brick else 'concrete_wall_004'
            base=nt.nodes.get('Image Texture')
            if base and base.type=='TEX_IMAGE':
                # Keep the baked vertex tint compensation when it changes a
                # colour channel. Normal and displacement are independent.
                if base.image and base.image.size[0]==2048:
                    base.image=packed(tag+'-Diffuse-4k.jpg')
                for n in list(nt.nodes):
                    if n.type=='NORMAL_MAP' and n.inputs['Color'].is_linked:
                        tex=n.inputs['Color'].links[0].from_node
                        if tex.type=='TEX_IMAGE':tex.image=packed(tag+'-nor_gl-4k.jpg')
                        n.inputs['Strength'].default_value=.647 if brick else .451
                height=node('TexImage',-1228,-1552);height.image=packed(tag+'-Displacement-2k.png')
                ao=node('TexImage',-922,-1237);ao.image=packed(tag+'-AO-1k.jpg')
                if base.inputs[0].is_linked:
                    uv=base.inputs[0].links[0].from_socket
                    link(uv,height.inputs[0]);link(uv,ao.inputs[0])
                bump(height.outputs[0],.45 if brick else .341,.018 if brick else .013,-1479)
                attenuate(ao.outputs[0],.28,-510,-1274)
                assigned+=1
        else:
            tex=nt.nodes.get('Image Texture')
            if tex and tex.type=='TEX_IMAGE' and not b.inputs['Normal'].is_linked:
                bump(tex.outputs[0],.288,.012)
        # Mottling accumulated by the window ledges. World-space vertical noise
        # produces drainage streaks without changing UV repeat or joint scale.
        pos=node('NewGeometry',-1928,-2137)
        v=node('VectorMath',-1698,-2128);v.operation='MULTIPLY'
        link(pos.outputs['Position'],v.inputs[0]);v.inputs[1].default_value=(1.18,1.21,.146)
        n=node('TexNoise',-1452,-2081);n.inputs['Scale'].default_value=6.87;n.inputs['Detail'].default_value=4
        link(v.outputs[0],n.inputs[0])
        mask=node('ValToRGB',-1173,-1966)
        mask.color_ramp.elements[0].position=.279;mask.color_ramp.elements[1].position=.691
        mask.color_ramp.elements[0].color=(.496,.455,.428,1)
        mask.color_ramp.elements[1].color=(1,1,1,1)
        link(n.outputs[0],mask.inputs[0]);attenuate(mask.outputs[0],.413,-667,-1789)
        fine=node('TexNoise',-1163,-2398);fine.inputs['Scale'].default_value=121
        fine.inputs['Detail'].default_value=2.24
        link(pos.outputs['Position'],fine.inputs[0]);bump(fine.outputs[0],.118,.0017,-1094)
        # A sub-centimetre shading fillet catches light on flat, massed edges.
        if core:
            bevel=node('Bevel',-27,-1088);bevel.samples=3;bevel.inputs['Radius'].default_value=.0037 if brick else .0066
            baseNormal=b.inputs['Normal'].links[0].from_socket;link(baseNormal,bevel.inputs['Normal']);link(bevel.outputs[0],b.inputs['Normal'])
            ao=node('AmbientOcclusion',-593,-2227);ao.samples=3;ao.inputs['Distance'].default_value=.54
            attenuate(ao.outputs['AO'],.27,-273,-1888)
        weathered+=1
    scene['facade_finishes']=weathered;scene['facade_scans']=assigned;scene['optical_glazing']=glass
    print('Restored scanned surfaces',assigned,weathered,'glass',glass,flush=True)
