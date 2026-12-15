"""Optional Cycles finish for the existing Melville room.

Call library_optics(scene,ground) immediately after patina.glass.apply(scene).
Coordinates are in the same metre grid as the public Web model. No external
images, hidden geometry, postprocessing or camera movement are required.
"""
from math import radians

def library_optics(scene,ground,rig=None):
    import bpy
    from mathutils import Vector
    if rig is None:
        rig=bpy.data.collections.get("08B   Public rooms • daylight and fixtures") or scene.collection
    finish={
        # Index of refraction, clear finish, coat roughness, cloth sheen.
        'Waxed quarter-sawn oak': (1.517,.424,.157,.0),
        'Crimson embossed treads': (1.526,.336,.151,.0),
        'Ribbed stair nosing': (1.491,.352,.123,.0),
        'Oxide red risers': (1.512,.167,.251,.0),
        'Bent steel apron': (1.486,.187,.238,.0),
        'painted clay brick': (1.492,.212,.197,.0),
        'brown ceramic pavers': (1.497,.356,.132,.0),
        'lounge • leather': (1.469,.228,.348,.059),
        'Bound leather seams': (1.455,.171,.303,.054),
        'reading • upholstery': (1.459,.0,.391,.234),
        'Tensioned mesh backs': (1.449,.0,.429,.128),
        'jacket cloth': (1.482,.0,.394,.204),
        'work surface': (1.491,.244,.229,.0),
        'joinery • oak': (1.509,.177,.261,.0),
        'millwork • veneer': (1.497,.136,.297,.0),
        'Acid etched dividers': (1.47,.071,.304,.0),
    }
    metal={
        'Brushed tubular rail':(.839,.525),
        'Polished swivel base':(.694,.461),
        'Anodised lighting frames':(.471,.218),
        'Oil rubbed bronze':(.623,.341),
        'steel fitting':(.669,.298),
    }
    touched=0
    for mat in bpy.data.materials:
        if not mat.use_nodes or not mat.name.startswith('Melville • '):
            continue
        node=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if node is None:continue
        def socket(key,value,alias=None):
            target=node.inputs.get(key)
            if target is None and alias:target=node.inputs.get(alias)
            # Keep every roughness/normal/albedo map from the GLB intact.
            if target is not None and not target.is_linked:
                target.default_value=value
        name=mat.name[len('Melville • '):]
        if name in finish:
            ior,coat,width,sheen=finish[name]
            socket('IOR',ior)
            socket('Coat Weight',coat,'Clearcoat')
            socket('Coat Roughness',width,'Clearcoat Roughness')
            socket('Sheen Weight',sheen,'Sheen')
            if sheen:socket('Sheen Roughness',.512)
            if name=='Acid etched dividers':
                socket('Transmission Weight',.158,'Transmission')
            touched+=1
        elif name in metal:
            metallic,anisotropy=metal[name]
            socket('Metallic',metallic)
            socket('Anisotropic IOR Level',anisotropy,'Anisotropic')
            touched+=1
        elif name in ('Blown glass globe','Blown opaline globe'):
            socket('IOR',1.478)
            socket('Transmission Weight',.316,'Transmission')
            socket('Coat Weight',.381,'Clearcoat')
            socket('Coat Roughness',.097,'Clearcoat Roughness')
            touched+=1
    def at(point):
        u,h,v=point
        x,z=ground.project(u,v)
        return Vector((x,-z,h))
    def panel(name,position,target,size,power,color,spread):
        full='Melville • '+name
        if bpy.data.objects.get(full) is not None:return 0
        light=bpy.data.lights.new(full,'AREA')
        light.shape='RECTANGLE'
        light.size,light.size_y=size
        light.spread=radians(spread)
        light.energy=power
        light.color=color
        obj=bpy.data.objects.new(full,light)
        rig.objects.link(obj)
        obj.location=at(position)
        obj.rotation_euler=(at(target)-obj.location).to_track_quat('-Z','Y').to_euler()
        return 1
    added=0
    # A pair of narrow ceiling returns creates long grazing highlights on
    # the curved rail. The larger existing panels still provide the key.
    for j,x in enumerate((-55.626,-50.831)):
        added+=panel('Reading room • coffer return '+str(j),
            (x,7.921,-39.824),(x,3.32,-37.423),(.436,3.817),
            86.3,(.876,.931,1.),137.)
    # Half bowls cast upward from the two faces of the balcony. Place
    # the emitters just above the metal rim so the housing limits the wash.
    for i in range(5):
        x=-81.515+5.83*i
        for side,z,tag in ((1,-44.74,'N'),(-1,-35.266,'S')):
            if side<0 and x>-57.866:continue
            added+=panel('Reading room • bowl '+tag+str(i),
                         (x,5.268,z+side*.178),(x,5.52,z+side*.054),
                         (.164,.071),1.248,(1.,.741,.449),126.)
    scene['melville_finish_count']=touched
    scene['melville_trim_lights']=scene.get('melville_trim_lights',0)+added
    _optical_layers(scene)
    _north_balance(scene)
    return touched,added

def _optical_layers(scene):
    """Refine the thin-surface networks *after* patina.glass.apply.
    Keep architectural pane transmission independent of diffuse/shadow rays.
    """
    import bpy
    targets={
        'Melville • Blown glass globe':'sphere',
        'Melville • Blown opaline globe':'sphere',
        'Melville • Tempered glass lettering':'etch',
        'Melville • opal roof diffuser':'roof',
        'Melville • room partitions':'partition',
        'Melville • potted foliage':'leaves',
        'East reading room • clear glazing':'entry',
        'South reading room • clear glazing':'entry',
        'East reading room • gallery glass':'entryUpper',
        'South reading room • gallery glass':'entryUpper',
    }
    changed=0
    for mat in list(bpy.data.materials):
        kind=targets.get(mat.name)
        if not kind or not mat.use_nodes:continue
        nt=mat.node_tree
        def pick(code):return next((n for n in nt.nodes if n.type==code),None)
        out=pick('OUTPUT_MATERIAL');b=pick('BSDF_PRINCIPLED')
        if not out or not b or not out.inputs[0].is_linked:continue
        if mat.get('Melville optical pass')==3:continue
        src=out.inputs[0].links[0].from_node
        def plug(socket,value):
            if isinstance(value,(int,float,tuple)):socket.default_value=value
            else:nt.links.new(value,socket)
        def add(kind,label,x,y):
            n=nt.nodes.new('ShaderNode'+kind);n.location=(x,y);n.label='Melville • '+label
            return n
        def noise(position,scale,label,x,y):
            n=add('TexNoise',label,x,y)
            plug(n.inputs['Vector'],position)
            n.inputs['Scale'].default_value=scale
            n.inputs['Detail'].default_value=2.36
            n.inputs['Roughness'].default_value=.491
            return n.outputs['Fac']
        def spread(source,low,high,x,y):
            n=add('MapRange','Ground glaze',x,y)
            n.clamp=True
            plug(n.inputs['Value'],source)
            n.inputs['From Min'].default_value=.184
            n.inputs['From Max'].default_value=.816
            n.inputs['To Min'].default_value=low
            n.inputs['To Max'].default_value=high
            return n.outputs[0]
        if kind=='etch':
            # The donor lettering is an alpha-masked solid, not a pane.
            # Restore its indexed lettering material after generic glazing.
            if b.inputs['Alpha'].is_linked:
                plug(out.inputs[0],b.outputs[0])
                b.inputs['Metallic'].default_value=.416
                b.inputs['Roughness'].default_value=.294
        elif kind=='leaves':
            if src!=b:continue
            tint=b.inputs['Base Color']
            leaf=add('BsdfTranslucent','Leaf transmission',230,-280)
            plug(leaf.inputs['Color'],tint.links[0].from_socket if tint.is_linked else tuple(tint.default_value))
            mix=add('MixShader','Folded needle',564,84)
            plug(mix.inputs[0],.243);plug(mix.inputs[1],b.outputs[0]);plug(mix.inputs[2],leaf.outputs[0])
            plug(out.inputs[0],mix.outputs[0])
            out.location=(824,106)
        else:
            if src.type!='MIX_SHADER':continue
            transparent=pick('BSDF_TRANSPARENT')
            glossy=next((n for n in nt.nodes if n.bl_idname=='ShaderNodeBsdfAnisotropic'),None)
            path=pick('LIGHT_PATH');fresnel=pick('FRESNEL')
            if not (transparent and glossy and path):continue
            geometry=add('NewGeometry','World coordinates',-983,-1280)
            pos=geometry.outputs['Position']
            broad=noise(pos,2.821,'Clouding',-735,-1150)
            rough={
                'sphere':(.067,.132),'roof':(.105,.224),'partition':(.044,.097),
                'entry':(.046,.126),'entryUpper':(.063,.138),
            }[kind]
            plug(glossy.inputs['Roughness'],spread(broad,*rough,-449,-1150))
            if kind=='sphere':
                transparent.inputs[0].default_value=(.967,.973,.952,1)
                if fresnel:fresnel.inputs['IOR'].default_value=1.487
                relief=noise(pos,179.2,'Frosting',-721,-1447)
                height=add('Bump','Fired skin',-454,-1488)
                plug(height.inputs['Height'],relief)
                height.inputs['Distance'].default_value=.000089
                height.inputs['Strength'].default_value=.24
                plug(glossy.inputs['Normal'],height.outputs['Normal'])
                # Subtle veiling from etched lamp glass, visible only to the
                # camera. Direct illumination comes from the existing bulb.
                haze=add('Emission','Opal film',835,-237)
                haze.inputs['Color'].default_value=(1.,.877,.683,1)
                haze.inputs['Strength'].default_value=1.932
                camera=add('Math','Frosted envelope',618,-928);camera.operation='MULTIPLY'
                plug(camera.inputs[0],path.outputs['Is Camera Ray']);camera.inputs[1].default_value=.202
                mix=add('MixShader','Lamp shell',1112,85)
                plug(mix.inputs[0],camera.outputs[0])
                plug(mix.inputs[1],src.outputs[0]);plug(mix.inputs[2],haze.outputs[0])
                plug(out.inputs[0],mix.outputs[0])
            elif kind=='roof':
                transparent.inputs[0].default_value=(.897,.948,.983,1)
                # Keep the top surface directional above the roof. The
                # interior sees translucent material backed by a bright sky.
                if src.inputs[2].is_linked and src.inputs[2].links[0].from_node.type=='EMISSION':
                    haze=src.inputs[2].links[0].from_node
                    haze.inputs['Color'].default_value=(.834,.925,1.,1)
                    haze.inputs['Strength'].default_value=.841
                    back=add('Math','Opal underside',-87,-1311)
                    back.operation='MULTIPLY_ADD'
                    plug(back.inputs[0],geometry.outputs['Backfacing'])
                    back.inputs[1].default_value=.317;back.inputs[2].default_value=.105
                    weigh=add('Math','Directional roof film',154,-1121);weigh.operation='MULTIPLY'
                    plug(weigh.inputs[0],back.outputs[0]);plug(weigh.inputs[1],path.outputs['Is Camera Ray'])
                    plug(src.inputs[0],weigh.outputs[0])
            else:
                transparent.inputs[0].default_value=(.936,.972,.963,1.) if kind=='partition' else (.882,.934,.956,1.)
                if fresnel:fresnel.inputs['IOR'].default_value=1.514 if kind=='entry' else 1.506
                # A very broad roll in architectural panes gives reflections
                # a soft break without distorting the room through the glass.
                ripple=add('Bump','Annealed sheet',-152,-1477)
                plug(ripple.inputs['Height'],broad)
                ripple.inputs['Distance'].default_value=.00323
                ripple.inputs['Strength'].default_value=.347
                plug(glossy.inputs['Normal'],ripple.outputs['Normal'])
        mat['Melville optical pass']=3
        changed+=1
    scene['melville_glass_count']=scene.get('melville_glass_count',0)+changed
    return changed

def _north_balance(scene):
    """Balance window light, luminous panels and the Galleria's wall lamps."""
    import bpy
    import math
    # This rig uses the studio area lights already present. Retain each
    # fixture's angular extent and location. The windows face cool north sky.
    shifts=[
        ('North light • window fill',2.994,(.687,.827,1.)),
        ('Melville • North lower',.951,(1.,.951,.866)),
        ('Melville • North upper',.941,(1.,.946,.873)),
        ('Melville • Double volume',1.157,(1.,.943,.875)),
        ('Melville • reading task',.898,(1.,.917,.814)),
        ('Melville • north void',.749,(1.,.943,.881)),
        ('Melville • gallery sky bounce',1.721,(1.,.927,.852)),
        ('Melville • sconce bounce',3.281,(1.,.793,.496)),
        ('Gallery • north skylight',1.447,(.864,.916,1.)),
        ('Gallery • wall wash',.021,(1.,.776,.502)),
        ('Gallery • warm gallery spill',1.461,(1.,.862,.684)),
        ('Gallery • corridor ceiling',1.214,(1.,.912,.843))
    ]
    for o in scene.objects:
        if o.type!='LIGHT' or o.data.get('North daylight')==1:continue
        for key,power,tint in shifts:
            if o.name.startswith(key):
                x,y,z=o.matrix_world.translation
                if key.endswith('sky bounce') and z<6.:power=1.057
                if key.endswith('sconce bounce'):o.data.shadow_soft_size=.129
                o.data.energy*=power*(.978+.137*math.sin(.651*x+.526*y-.37*z))
                o.data.color=tint
                o.data['North daylight']=1
                break
    # Small dye and value adjustments under the physical light sources.
    # Values are material multipliers, not a change to the camera look.
    grades={
        'Melville • Crimson embossed treads':(1.012,.911,.497),
        'Melville • Oxide red risers':(.963,.905,.497),
        'Melville • Waxed quarter-sawn oak':(.989,.991,.517),
        'Melville • floor • carpet':(1.319,1.151,.5),
        'Melville • painted clay brick':(1.142,.871,.5),
        'Melville • lounge • leather':(1.241,1.085,.5),
    }
    for m in bpy.data.materials:
        name=m.name
        if not m.use_nodes or m.get('Melville panel pass')==1:continue
        if name not in grades and name not in ('Melville • diffuser • prismatic grid','Melville • diffuser'):continue
        nt=m.node_tree
        b=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not b:continue
        def add(kind,label,x,y):
            n=nt.nodes.new('ShaderNode'+kind)
            n.label=label;n.location=(b.location.x+x,b.location.y+y)
            return n
        def put(slot,val):
            if isinstance(val,(int,float,tuple)):slot.default_value=val
            else:nt.links.new(val,slot)
        if name in grades:
            value,saturation,hue=grades[name]
            base=b.inputs['Base Color']
            if base.is_linked:
                mod=add('HueSaturation','Local light response',-311,186)
                put(mod.inputs['Hue'],hue)
                put(mod.inputs['Saturation'],saturation)
                put(mod.inputs['Value'],value)
                put(mod.inputs['Color'],base.links[0].from_socket)
                put(base,mod.outputs[0])
        elif 'prismatic' in name:
            # Meshes carry UVs from one corner of each five-by-five coffer
            # to its opposite. Apply one photometric falloff per square.
            tex=add('TexCoord','Panel coordinates',-1537,-1191)
            def vec(op,src,v,x):
                n=add('VectorMath','Prismatic cell',x,-1207);n.operation=op
                put(n.inputs[0],src)
                if op=='SCALE':put(n.inputs['Scale'],v)
                elif v is not None:put(n.inputs[1],v)
                return n.outputs['Value' if op=='DISTANCE' else 'Vector']
            uv=vec('SCALE',tex.outputs['UV'],5.,-1317)
            cell=vec('FRACTION',uv,None,-1112)
            d=vec('DISTANCE',cell,(.5,.5,0.),-908)
            profile=add('MapRange','Lamp roll-off',-664,-1190)
            profile.interpolation_type='SMOOTHERSTEP'
            for i,val in enumerate((d,.156,.707,3.192,1.847)):put(profile.inputs[i],val)
            # Exported fixture quads are two independent triangles. Vary
            # slowly in world units so their diagonal stays invisible.
            geo=add('NewGeometry','Ceiling sample',-1331,-1558)
            freq=add('TexNoise','Fixture field',-1042,-1558)
            put(freq.inputs['Vector'],geo.outputs['Position'])
            put(freq.inputs['Scale'],.263);put(freq.inputs['Detail'],.693)
            output=add('Math','Driver variation',-683,-1551)
            output.operation='MULTIPLY_ADD'
            for i,val in enumerate((freq.outputs['Fac'],.516,.747)):put(output.inputs[i],val)
            watts=add('Math','Prismatic output',-398,-1197);watts.operation='MULTIPLY'
            put(watts.inputs[0],profile.outputs[0]);put(watts.inputs[1],output.outputs[0])
            put(b.inputs['Emission Strength'],watts.outputs[0])
            emit=b.inputs['Emission Color']
            if emit.is_linked:
                tint=add('MixRGB','Daylight phosphor',-364,-921);tint.blend_type='MULTIPLY'
                put(tint.inputs[0],1.)
                put(tint.inputs[1],emit.links[0].from_socket)
                put(tint.inputs[2],(.956,.981,1.145,1.))
                put(emit,tint.outputs[0])
        else:
            b.inputs['Emission Color'].default_value=(.964,.945,.914,1.)
            b.inputs['Emission Strength'].default_value=3.02
        m['Melville panel pass']=1
