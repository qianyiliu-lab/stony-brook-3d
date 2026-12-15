"""Build the editable Cycles scene and independently render or verify it.

    python blender_scene.py import
    python blender_paving.py   # optional, needs base.py, Pillow and GIS dependencies
    python blender_scene.py tune
    python blender_scene.py proof 1 2 3
    python blender_scene.py final 1

Run from the project root in an environment with bpy 4.5.
The import cache is only for look-development iterations.
"""
import os,sys,math,json,pathlib,time,struct
root=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(root))
if '--' in sys.argv:
    sys.argv=[__file__]+sys.argv[sys.argv.index('--')+1:]
elif 'bpy' not in sys.modules:
    sys.path.insert(0,str(root/'.blender'))
import bpy
from mathutils import Vector
import numpy as np

work=root/'blender_proofs'
work.mkdir(exist_ok=True)
original=root/'StonyBrook.glb'
cache=work/'imported.blend'
output=root/'StonyBrook.blend' if os.environ.get('SBU_PROOF')!='1' else work/'draft.blend'
campus=json.loads((root/'campus.json').read_text(encoding='utf8'))
rad=math.radians
def log(*a):print(*a,flush=True)
def xyz(x,y,z):return Vector((x,-z,y))
from relief.native import Ground
from arena.terrain import inject as athletics_terrain
athletics_terrain(campus)
height=Ground(campus)

def stats(s):
    meshes=[o for o in s.objects if o.type=='MESH']
    tris=sum(len(o.data.loop_triangles) for o in meshes)
    count=sum(len(o.data.vertices)for o in meshes)
    vcol=sum(bool(o.data.color_attributes)for o in meshes)
    imgs=[i for i in bpy.data.images if i.type=='IMAGE']
    packed=sum(bool(i.packed_file) for i in imgs)
    report=dict(mesh_objects=len(meshes),triangles=tris,vertices=count,
        meshes_with_color=vcol,images=len(imgs),packed=packed,materials=len(bpy.data.materials),
        cameras=[o.name for o in s.objects if o.type=='CAMERA'])
    log(report)
    assert meshes and tris>100000 and vcol and imgs and packed==len(imgs)
    return report

def import_asset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with original.open('rb') as f:
        sig,version,n=struct.unpack('<4sII',f.read(12))
        assert sig==b'glTF' and version==2 and n==original.stat().st_size
        size,_type=struct.unpack('<II',f.read(8))
        doc=json.loads(f.read(size))
        # JSON.stringify converts NaN and Infinity to null. Fail before Blender's
        # importer emits a long parser error that omits the affected objects.
        broken={i for i,a in enumerate(doc['accessors']) if
                any(x is None or not math.isfinite(x) for key in ('max','min') for x in a.get(key,[]))}
        if broken:
            meshes={i for i,m in enumerate(doc['meshes']) for p in m['primitives']
                    if set(p['attributes'].values()) & broken}
            nodes=[node.get('name','?')for node in doc['nodes'] if node.get('mesh')in meshes]
            raise ValueError(f'Nonfinite GLB accessors {broken} used by {nodes}')
    log('GLB bytes',n,'mesh definitions',len(doc['meshes']),'materials',len(doc['materials']))
    assert bpy.ops.import_scene.gltf(filepath=str(original),import_pack_images=True,
        import_shading='NORMALS',merge_vertices=False,import_select_created_objects=False)=={'FINISHED'}
    s=bpy.context.scene
    report=stats(s)
    report['glb_bytes']=n
    report['glb_mtime_ns']=original.stat().st_mtime_ns
    (work/'imported.json').write_text(json.dumps(report,indent=2))
    with (work/'materials.txt').open('w',encoding='utf8')as f:
        for m in bpy.data.materials:
            print(m.name,m.users,file=f)
            if not m.use_nodes:continue
            for node in m.node_tree.nodes:
                print(' ',node.name,tuple(node.image.size) if node.type=='TEX_IMAGE' else '',
                      [(i.name,i.links[0].from_node.name)for i in node.inputs if i.is_linked],file=f)
        for o in s.objects:
            print(o.name,o.type, o.parent.name if o.parent else '-',len(o.data.vertices)if o.type=='MESH'else 0,
                    [m.name for m in o.data.materials]if o.type=='MESH' else [],file=f)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(cache),compress=False)

def device():
    p=bpy.context.preferences.addons['cycles'].preferences
    for backend in [os.environ.get('SBU_DEVICE','CPU')]:
        if backend=='CPU': break
        try:
            p.compute_device_type=backend
            p.refresh_devices()
            if not any(d.type==backend for d in p.devices): continue
            for d in p.devices:d.use=d.type==backend
            bpy.context.scene.cycles.device='GPU'
            log(backend,[d.name for d in p.devices if d.use])
            return
        except Exception as exc: log(exc)
    bpy.context.scene.cycles.device='CPU'
    log('CPU rendering')

def add_camera(s,c,name,eye,aim,vertfov,aperture=0,focus=None):
    data=bpy.data.cameras.new(name)
    obj=bpy.data.objects.new(name,data)
    c.objects.link(obj)
    obj.location=xyz(*eye)
    direction=xyz(*aim)-obj.location
    obj.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    data.sensor_fit='HORIZONTAL'
    data.sensor_width=36
    data.lens=36*9/16/(2*math.tan(rad(vertfov)/2))
    data.clip_start=.08
    data.clip_end=9000
    data.dof.use_dof=aperture>0
    data.dof.focus_distance=focus or direction.length
    if aperture:
        data.dof.aperture_fstop=aperture
        data.dof.aperture_blades=8
    data.passepartout_alpha=1
    data.display_size=2.5
    return obj

def cameras(s):
    cc=bpy.data.collections.new('07   Cinematography')
    s.collection.children.link(cc)
    pond=campus['siteSurvey']['pond']
    views=[
        ('01   Autumn over the Academic Mall',(225,70,116),(76,2,-11),32),
        ('02   Staller Steps and Melville Library',(184,46,92),(85,8,-40),33),
        ('03   Academic Fountain',(132.24,1.599,32.33),(117.88,1.71,41.98),28,3.5),
        ('04   Charles B. Wang Center',(273.838,-1.883,-38.06),(274.723,4.93,-85.189),39,4),
        ('05   Kenneth P. LaValle Stadium',(-124,74,-236),(-110,0,-431),40),
        ('06   Roth Pond',(-82,pond+1.32,343),(-70,pond+.59,338),39,3.5),
        ('07   Fountain walk',(114.23,1.73,32.8),(117.88,1.82,41.98),35,2.8),
        ('08   Wang lantern',(291,51,16),(278,6,-93),32),
        ('09   Campus buildings',(378,294,335),(37,0,-58),35),
        ('10   Library colonnade',(108,1.137,-35),(70,3.58,-43),28),
        ('11   Staller terraces',(127,1.399,-30),(123,-.632,-85),33),
        ('12   Main plaza',(234,80,43),(53,1,-37),36),
        ('13   Fall portrait',(24,51,122),(134,5,-27),30),
        ('14   Reading room',(281,89,104),(77,2,-15),32),
        ('15   Sunset plaza',(165,28,86),(60,10,-12),25),
        ('16   Staller from the south',(45,69,132),(135,2,-13),30),
        ('17   Academic Mall axis',(287,127,206),(76,3,-27),29),
        ('18   Fountain and Melville',(155,24,56),(107,5,26),25),
    ]
    cams=[add_camera(s,cc,*v) for v in views]
    s.camera=cams[0]
    return cams

def illumination(s):
    coll=bpy.data.collections.new('08   Light')
    s.collection.children.link(coll)
    azi=rad(174)
    elev=rad(22.0)
    sun=bpy.data.lights.new('Autumn sun','SUN')
    sun.angle=rad(1.5)
    sun.energy=7.2
    sun.color=(1.0,.667,.354)
    lamp=bpy.data.objects.new('01   Late afternoon',sun)
    coll.objects.link(lamp)
    v=Vector((math.sin(azi)*math.cos(elev),math.cos(azi)*math.cos(elev),math.sin(elev)))
    lamp.location=v*500
    lamp.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    s.world=w=bpy.data.worlds.new('Long Island   /   Late autumn')
    w.use_nodes=True
    nt=w.node_tree
    sky=nt.nodes.new('ShaderNodeTexSky')
    sky.sky_type='NISHITA'
    sky.sun_disc=False
    sky.sun_elevation=elev
    sky.sun_rotation=-azi
    sky.air_density=1.2
    sky.dust_density=1.45
    sky.ozone_density=1.22
    sky.location=(-670,200)
    bg=nt.nodes.get('Background')
    # Blend the below-horizon section of Nishita's sky into the distant haze.
    coord=nt.nodes.new('ShaderNodeTexCoord')
    coord.location=(-1080,-280)
    sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    sep.location=(-880,-280)
    nt.links.new(coord.outputs['Generated'],sep.inputs[0])
    amount=nt.nodes.new('ShaderNodeMapRange')
    amount.location=(-670,-280)
    nt.links.new(sep.outputs['Z'],amount.inputs[0])
    amount.inputs['From Min'].default_value=0
    amount.inputs['From Max'].default_value=.145
    fade=nt.nodes.new('ShaderNodeMixRGB')
    fade.location=(-290,0)
    fade.inputs[1].default_value=(6.04,5.43,4.7,1)
    nt.links.new(amount.outputs[0],fade.inputs[0])
    nt.links.new(sky.outputs[0],fade.inputs[2])
    nt.links.new(fade.outputs[0],bg.inputs[0])
    bg.inputs[1].default_value=.22

def post(s):
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=-.37
    s.view_layers[0].use_pass_mist=False
    s.view_layers[0].use_pass_z=True
    mist=s.world.mist_settings
    mist.use_mist=True
    mist.start=60
    mist.depth=1520
    mist.falloff='QUADRATIC'
    s.use_nodes=True
    nt=s.node_tree
    nt.nodes.clear()
    def node(kind,x,y):
        o=nt.nodes.new('CompositorNode'+kind)
        o.location=(x,y)
        return o
    src=node('RLayers',-1280,264)
    haze=node('MixRGB',-322,264)
    haze.label='Atmospheric perspective'
    haze.inputs[2].default_value=(1.39,1.25,1.08,1)
    # Do not feed the stochastic transparent pass to the atmosphere. Use
    # Beer-Lambert extinction at 0.000191 m^-1 after 40 m of clear foreground.
    # A separate sky has already been rendered, leave its brightness alone.
    def op(mode,source,x,y,number):
        p=node('Math',x,y);p.operation=mode
        nt.links.new(source,p.inputs[0])
        p.inputs[1].default_value=number
        return p.outputs[0]
    zpass=src.outputs['Depth']
    fg=op('LESS_THAN',zpass,-1040,-295,4250.)
    dist=op('SUBTRACT',zpass,-1040,17,40.)
    k=op('MULTIPLY',dist,-852,17,-.000191)
    exp=node('Math',-682,17)
    exp.operation='EXPONENT'
    nt.links.new(k,exp.inputs[0])
    mix=node('Math',-493,-104);mix.operation='SUBTRACT';mix.use_clamp=True
    nt.links.new(fg,mix.inputs[0]);nt.links.new(exp.outputs[0],mix.inputs[1])
    nt.links.new(mix.outputs[0],haze.inputs[0])
    nt.links.new(src.outputs['Image'],haze.inputs[1])
    glare=node('Glare',-110,220)
    glare.glare_type='FOG_GLOW'
    glare.quality='HIGH'
    glare.inputs['Threshold'].default_value=1.4
    glare.inputs['Strength'].default_value=.14
    glare.inputs['Size'].default_value=.46
    nt.links.new(haze.outputs[0],glare.inputs[0])
    out=node('Composite',260,220)
    nt.links.new(glare.outputs[0],out.inputs['Image'])

def settings(s):
    s.render.engine='CYCLES'
    device()
    cy=s.cycles
    cy.samples=96
    cy.use_adaptive_sampling=True
    cy.adaptive_threshold=.022
    cy.adaptive_min_samples=8
    cy.use_denoising=True
    cy.max_bounces=5
    cy.diffuse_bounces=2
    cy.glossy_bounces=3
    cy.transmission_bounces=3
    cy.transparent_max_bounces=24
    cy.sample_clamp_indirect=5
    cy.caustics_reflective=False
    cy.caustics_refractive=False
    s.render.resolution_x=3840
    s.render.resolution_y=2160
    s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.image_settings.color_depth='8'
    s.render.image_settings.compression=26
    s.render.filepath='//StonyBrook-Hero.png'
    s.unit_settings.system='METRIC'
    s.unit_settings.length_unit='METERS'

def surfaces(s):
    foliage_mats={mat for o in s.objects if o.type=='MESH' and o.name.startswith('Autumn foliage')
                  for mat in o.data.materials}
    for m in bpy.data.materials:
        if not m.use_nodes:continue
        nt=m.node_tree
        bsdf=nt.nodes.get('Principled BSDF')
        if not bsdf:continue
        v=bsdf.inputs
        if m in foliage_mats and v['Base Color'].is_linked:
            nt.links.new(v['Base Color'].links[0].from_socket,v['Emission Color'])
            v['Emission Strength'].default_value=.29
            v['Specular IOR Level'].default_value=.10
            m.cycles.emission_sampling='NONE'
            m.name='Autumn   /   Outer woodland'
        if m.name.startswith(('Glass and blinds','Tinted curtain')):
            v['Roughness'].default_value=.14
            v['Metallic'].default_value=.29
            v['Coat Weight'].default_value=.28
            v['Emission Strength'].default_value=.25
        if not v['Normal'].is_linked and m.name.startswith(('Brick bond','Precast panels','Granite','Plaza','Walk ','Roof membrane')):
            tex=nt.nodes.get('Image Texture')
            if not tex:continue
            bump=nt.nodes.new('ShaderNodeBump')
            bump.location=(-270,-490)
            bump.inputs['Strength'].default_value=.29
            bump.inputs['Distance'].default_value=.025
            nt.links.new(tex.outputs[0],bump.inputs['Height'])
            nt.links.new(bump.outputs[0],v['Normal'])
        if m.name.startswith(('Pond ripples','Campus ground','Terraced sod')):
            pond=m.name.startswith('Pond')
            pos=nt.nodes.new('ShaderNodeNewGeometry')
            pos.location=(-1160,-490)
            noise=nt.nodes.new('ShaderNodeTexNoise')
            noise.location=(-890,-490)
            noise.inputs['Scale'].default_value=2.2 if pond else 1.1
            noise.inputs['Detail'].default_value=7
            noise.inputs['Roughness'].default_value=.68
            nt.links.new(pos.outputs[0],noise.inputs[0])
            bump=nt.nodes.new('ShaderNodeBump')
            bump.location=(-270,-620)
            bump.inputs['Strength'].default_value=.27 if pond else .19
            bump.inputs['Distance'].default_value=.077 if pond else .026
            nt.links.new(noise.outputs[0],bump.inputs['Height'])
            nt.links.new(bump.outputs[0],v['Normal'])
            if pond:
                v['Metallic'].default_value=.49
                v['Roughness'].default_value=.13
                continue
            a=nt.nodes.new('ShaderNodeMixRGB')
            a.location=(-350,-380)
            a.blend_type='MULTIPLY'
            a.inputs[0].default_value=.46
            base=v['Base Color'].links[0].from_socket
            if m.name=='Campus ground' and (work/'walks.png').exists():
                tex=nt.nodes.new('ShaderNodeTexImage')
                tex.location=(-860,-1040)
                tex.image=bpy.data.images.load(str(work/'walks.png'))
                tex.image.pack()
                tex.extension='CLIP'
                mapping=nt.nodes.new('ShaderNodeVectorMath')
                mapping.operation='MULTIPLY_ADD'
                mapping.location=(-1160,-1000)
                nt.links.new(pos.outputs[0],mapping.inputs[0])
                mapping.inputs[1].default_value=(1/512,1/512,0)
                mapping.inputs[2].default_value=(132/512,270/512,0)
                nt.links.new(mapping.outputs[0],tex.inputs[0])
                over=nt.nodes.new('ShaderNodeMixRGB')
                over.location=(-570,-300)
                nt.links.new(tex.outputs['Alpha'],over.inputs[0])
                nt.links.new(base,over.inputs[1])
                nt.links.new(tex.outputs['Color'],over.inputs[2])
                base=over.outputs[0]
            nt.links.new(base,a.inputs[1])
            nt.links.new(noise.outputs[0],a.inputs[2])
            nt.links.new(a.outputs[0],v['Base Color'])

def organize(s):
    for o in list(s.objects):
        if o.parent or o.type!='EMPTY':continue
        c=bpy.data.collections.new(o.name.replace(' / ',' - '))
        s.collection.children.link(c)
        for obj in [o,*o.children_recursive]:
            for col in list(obj.users_collection):col.objects.unlink(obj)
            c.objects.link(obj)

def tune():
    manifest=json.loads((work/'imported.json').read_text())
    if original.stat().st_size!=manifest['glb_bytes'] or original.stat().st_mtime_ns!=manifest['glb_mtime_ns']:
        raise RuntimeError('GLB was updated. Run python blender_scene.py import before tune.')
    bpy.ops.wm.open_mainfile(filepath=str(cache))
    s=bpy.context.scene
    settings(s)
    organize(s)
    surfaces(s)
    from blender_spray import add_spray
    add_spray(s)
    cams=cameras(s)
    illumination(s)
    post(s)
    if (work/'assets'/'sources.json').exists():
        import blender_detail
        blender_detail.apply(s,work,campus,height)
        from woodland.studio import apply as woodland
        woodland(s,height)
        from woodland import garden
        garden.apply(s)
        from relief.meadow import add as fescue
        fescue(s,root)
        # Keep the far landscape available for rendering without drawing its
        # thousands of proxies in a normal edit session.
        for child in bpy.context.view_layer.layer_collection.children:
            if child.name.startswith('05W   '):child.hide_viewport=True
        from frontage.blender_staller import apply as staller
        staller(s)
        from picture.concert import add_concert_rig
        add_concert_rig(s)
        from picture.keys import register as register_keys
        register_keys(s,root)
        from interiors.studio import set_lighting
        set_lighting(s,height)
        from lagoon.studio import water
        water(s,work,root)
        from lagoon.runoff import install as install_overfalls
        install_overfalls(s)
        from cast import motion
        motion.activate(s,root)
        from cast import portrait
        portrait.activate(s,root)
        from patina.studio import restore
        restore(s,root)
        from patina.close import apply as close_focus
        close_focus(s)
        from patina.foyer import finish
        finish(s,root)
        from patina.glass import apply as glazing
        glazing(s)
        from interiors.optics import library_optics
        library_optics(s,height)
        from woodland.wang_film import apply as water_bells
        water_bells(s)
        from spire.finish import apply as wang_foil
        s['wang_silver_coatings']=wang_foil()
        from arena.studio import apply as lavalle_rig
        lavalle_rig(s)
        from cinematography import register
        register(s,bpy.data.collections['07   Cinematography'],add_camera,campus,height,root)
        from picture.diagram import arrange
        arrange(s)
        s.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active
                v.clip_end=9600
                v.clip_start=.08
                v.region_3d.view_perspective='CAMERA'
                v.region_3d.view_camera_zoom=6
                v.overlay.show_overlays=False
                v.shading.type='SOLID'
                v.shading.color_type='TEXTURE'
                v.shading.show_backface_culling=False
                v.shading.show_cavity=True
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)

def validate_rig(s,cams):
    """Check the animation, linked mesh instances and packed look assets after a cold reopen."""
    info={'blender':bpy.app.version_string, 'device':s.cycles.device,
          'fps':s.render.fps, 'resolution':[s.render.resolution_x,s.render.resolution_y]}
    assert s.render.engine=='CYCLES' and s.render.fps==24
    assert s.camera==cams[0] and len(cams)>=20
    info.update(botanical_trees=s['woodland_total'],measured_crowns=s['woodland_measured'],
        outer_transplants=s['woodland_legacy'],shrubs=len(bpy.data.collections['05C   Underplanting'].objects))
    assert len(bpy.data.collections['05D   Woodland'].objects)==s['woodland_total'] and s['woodland_measured']>450
    assert len([o for o in s.objects if o.name.startswith(('Roth hen ','Roth drake ','Roth goose ')) and o.animation_data])==11
    normals=[]
    for material in ('Brick bond','Roof membrane','Precast panels','Campus ground'):
        b=bpy.data.materials[material].node_tree.nodes.get('Principled BSDF')
        assert b and b.inputs['Normal'].is_linked,material
        normals.append(material)
    info['normal_map_check']=normals
    plant=s.objects.get('Melville   /   roof plant')
    if plant:
        v=np.empty(len(plant.data.vertices)*3,dtype=np.float32)
        plant.data.vertices.foreach_get('co',v)
        assert np.isfinite(v).all() and len(plant.data.materials)==6
        info['melville_deck_triangles']=len(plant.data.loop_triangles)
        assert info['melville_deck_triangles']>20000
    info['world_environments']=[n.image.name for n in s.world.node_tree.nodes if n.type=='TEX_ENVIRONMENT']
    info['packed_bytes']=sum(im.packed_file.size for im in bpy.data.images if im.packed_file)
    drops=bpy.data.collections['Fountain spray • droplets'].objects
    info['droplets']=sum(o.get('Drop count',len(o.data.vertices)//6) for o in drops)
    assert info['droplets']>17000
    assert s.cycles.sample_clamp_direct>0 and s.cycles.sample_clamp_indirect>0
    # Evaluate fresh dependency graphs at several times. No simulation cache is required.
    coords=[]
    for frame in (1,30,60):
        s.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        point=drops[0].evaluated_get(dg).data.vertices[0].co
        coords.append(tuple(point))
    assert np.isfinite(coords).all() and np.ptp(coords,axis=0).max()>.04
    info['droplet_motion_check']=coords
    for cam,n in zip(cams[18:],(288,60)):
        assert cam.animation_data and cam.animation_data.action
        track=cam.animation_data.action.fcurves
        assert len(track)==6 and all(len(c.keyframe_points)==n for c in track)
        pos=np.array([[kp.co.y for kp in c.keyframe_points] for c in track if c.data_path=='location'])
        steps=np.linalg.norm(np.diff(pos),axis=0)
        assert np.isfinite(pos).all() and steps.max()<3
        info[cam.name]={'keyframes':n,'arc_m':round(float(sum(steps)),3),
                       'max_step_m':round(float(max(steps)),3)}
    s.frame_set(1)
    (work/'rig_validation.json').write_text(json.dumps(info,indent=2))
    log('Checked animation and materials',info)

def render(indices,final=False,macro=False,still=False):
    bpy.ops.wm.open_mainfile(filepath=str(output))
    s=bpy.context.scene
    device()
    report=stats(s)
    assert len(report['cameras'])>=8 and s.world.use_nodes
    (work/'verified.json').write_text(json.dumps(report,indent=2))
    cams=sorted((o for o in s.objects if o.type=='CAMERA'),key=lambda o:o.name)
    if not indices and len(cams)>=20:
        validate_rig(s,cams)
    if macro:
        s.render.resolution_x=1920
        s.render.resolution_y=1080
        s.cycles.samples=int(os.environ.get('SBU_SAMPLES','8'))
        s.cycles.adaptive_min_samples=3
        s.cycles.diffuse_bounces=1
        s.cycles.glossy_bounces=2
        s.cycles.max_bounces=4
        s.render.use_persistent_data=True
        s.render.image_settings.compression=8
        s.cycles.use_animated_seed=False
        s.camera=cams[19]
        target=work if os.environ.get('SBU_PROOF')=='1'else root/'macro'
        target.mkdir(exist_ok=True)
        for frame in indices:
            s.frame_set(frame)
            s.render.filepath=str(target/f'{frame:04d}.png')
            tick=time.time()
            bpy.ops.render.render(write_still=True)
            log('Macro frame',frame,round(time.time()-tick,2),'seconds')
        return
    if still:
        s.render.resolution_x=2560
        s.render.resolution_y=1440
        s.cycles.samples=48
    if not final:
        s.render.resolution_x=960
        s.render.resolution_y=540
        s.cycles.samples=5
        s.cycles.adaptive_min_samples=2
        s.cycles.diffuse_bounces=1
        s.cycles.glossy_bounces=2
        s.render.use_persistent_data=True
    for num in indices:
        s.camera=cams[num-1]
        s.frame_set(int(os.environ.get('SBU_FRAME','1')))
        if final:
            path=root/('StonyBrook-Hero.png' if num==1 else f'StonyBrook-{num:02d}.png')
        else:
            path=work/(os.environ.get('SBU_PREFIX','proof')+f'{num:02d}.png')
        s.render.filepath=str(path)
        tick=time.time()
        bpy.ops.render.render(write_still=True)
        log('Rendered',s.camera.name,path.name,round(time.time()-tick,2),'seconds')

if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='import':import_asset()
    elif mode=='tune':tune()
    elif mode=='macro':render([int(v)for v in sys.argv[2:]]or range(1,61),macro=True)
    elif mode=='still':render([int(v)for v in sys.argv[2:]],final=True,still=True)
    elif mode in ('proof','final','verify'):render([int(x)for x in sys.argv[2:]],mode=='final')
    elif mode=='test':
        s=bpy.context.scene
        settings(s)
        cameras(s)
        illumination(s)
        post(s)
        s.render.resolution_x=320
        s.render.resolution_y=180
        s.cycles.samples=1
        s.cycles.adaptive_min_samples=1
        bpy.ops.render.render()
