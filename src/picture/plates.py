"""Cycles film unit, relative to the project root. Renders full-gate RGB plates.
  blender -b --python-exit-code 1 --python picture/plates.py -- screen ref 944 5 keys:0,59 grand:0,59
  blender -b --python-exit-code 1 --python picture/plates.py -- print production 2304 auto grand keys
No baked camera motion applied to an image. Each output is a separately evaluated frame.
"""
import os,sys,math,time,bpy,json,re
from pathlib import Path
from mathutils import Vector
root=Path.cwd();sys.path.insert(0,str(root))
from picture.blocking import s as shots
from picture.concert import add_concert_rig
def out(*a):print(*a,flush=True)
mode,unit,width,samples,*requests=sys.argv[sys.argv.index('--')+1:]
assert re.fullmatch('[A-Za-z0-9_-]+',unit)
folder=root/'picture'/'plates'/unit
folder.mkdir(parents=True,exist_ok=True)
if mode=='develop':
    assert Path(bpy.data.filepath).resolve()==(root/'StonyBrook.blend').resolve()
elif mode=='street':bpy.ops.wm.open_mainfile(filepath=str(root/'proof'/'street.bench.blend'))
elif mode=='weir':bpy.ops.wm.open_mainfile(filepath=str(root/'proof'/'weir.bench.blend'))
else:bpy.ops.wm.open_mainfile(filepath=str(root/'StonyBrook.blend'))
scene=bpy.context.scene
# Optional in-memory look development on an existing scene. The print scene
# already includes these nodes. No main file is saved by the camera script.
if os.getenv('FILM_WHITEWATER')=='1':
    from lagoon.runoff import install
    install(scene)
scene.render.use_persistent_data=True
scene.render.image_settings.compression=5
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_depth='16' if mode in ('print','proof','passes') else '8'
scene.cycles.device='CPU'
scene.cycles.use_auto_tile=bool(int(os.getenv('FILM_TILE','0')))
scene.cycles.use_animated_seed=False
scene.cycles.seed=271
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.043
scene.cycles.glossy_bounces=2
scene.cycles.transmission_bounces=3
scene.cycles.max_bounces=5
scene.cycles.light_sampling_threshold=.013
scene.cycles.use_denoising=True
scene.cycles.sample_clamp_indirect=4.5
scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED'
scene.render.threads=max(1,min(128,int(os.getenv('FILM_THREADS',max(2,(os.cpu_count() or 8)-4)))))
scene.render.resolution_x=int(width)
scene.render.resolution_y=2*round(int(width)*(9/32 if mode=='screen' else 27/64))
if os.getenv('FILM_HEIGHT'):scene.render.resolution_y=int(os.getenv('FILM_HEIGHT'))
if mode=='raster':
    from picture.viewport import engine
    engine(scene,int(width))
sun=next(o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SUN')
env=next(o for o in scene.world.node_tree.nodes if o.type=='MAPPING')
bg=next(o for o in scene.world.node_tree.nodes if o.type=='BACKGROUND')
if mode=='weir':
    # A grey card behind the wet material for checking light transmission.
    nt=scene.world.node_tree
    mix=nt.nodes.new('ShaderNodeMixRGB')
    rays=nt.nodes.new('ShaderNodeLightPath')
    nt.links.new(rays.outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(bg.inputs[0].links[0].from_socket,mix.inputs[1])
    mix.inputs[2].default_value=(.0195,.0248,.0197,1)
    nt.links.new(mix.outputs[0],bg.inputs[0])
def xyz(q):return Vector((q[0],-q[2],q[1]))
def light(shot):
    azi,elev,expo,power,ambient=shot.light
    a,e=map(math.radians,[azi,elev])
    vec=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)))
    sun.location=vec*500
    sun.rotation_euler=(-vec).to_track_quat('-Z','Y').to_euler()
    sun.data.energy=power
    sun.data.color=(1,.78,.56)
    env.inputs['Rotation'].default_value[2]=math.radians(91.965+azi-218)
    bg.inputs[1].default_value=ambient
    scene.view_settings.exposure=expo+shot.gain

# Exclude departments not seen through a closed room. The model on disk
# stays untouched. For exterior plates all sky, vegetation and reflections remain.
department={o:c.name for c in bpy.data.collections for o in c.objects}
zeros=[(o,o.hide_render)for o in scene.objects if o.type in ('LIGHT','MESH') and not department.get(o,'').startswith(('05W ','05D '))]
layers=[(c,c.exclude)for c in scene.view_layers[0].layer_collection.children]
leaves=[(o,o.hide_render) for o in scene.objects if o.type=='MESH' and department.get(o,'').startswith(('05D ','05W '))]
last=None
def isolate(q):
    global last
    if last==q:return
    if last is not None:
        for c,b in layers:c.exclude=b
        for o,b in zeros:o.hide_render=b
        if last.endswith('_full'):
            for o,b in leaves:o.hide_render=b
    last=q
    if q!='pond':
        for c,b in layers:
            if c.name.startswith('04D '):c.exclude=True
    courtyard=q.endswith('_full')
    q=q.removesuffix('_full')
    garden=q in ('atrium','window') or courtyard
    closed=q in ('house','library','atrium','window','wang','admin','sac')
    if courtyard:
        # For a window at eye height, rays need the ground beyond the sill
        # and vegetation to interrupt the brightest parts of the sky.
        for c,b in layers:
            if c.name.startswith(('Fountain spray','05L ')):c.exclude=True
        x0,y0,rad={'wang':(277.,148.,96.),'library':(40.,82.,149.),
              'sac':(-47.,-47.,143.),'admin':(229.,-28.,118.)}[q]
        shown=0
        for o,h in leaves:
            if h:continue
            v=o.matrix_world.translation
            o.hide_render=(v.x-x0)**2+(v.y-y0)**2>rad*rad
            if not o.hide_render:shown+=1
        for o,h in zeros:
            if h or o.type!='MESH':continue
            p=o.parent.name if o.parent else ''
            if o.name.startswith(('Roth • rippled','Roth down','Roth drake','Roth hen','Roth goose')) or p.startswith(('Roth drake','Roth goose','Roth hen','Roth Pond • waterfowl')):
                o.hide_render=True
        out('Visible through glass',q,shown)
    elif garden:
        for c,b in layers:
            if c.name.startswith(('05W','Fountain spray','05L ')):c.exclude=True
    elif q in ('plaza','air','lawn'):
        # Screenspace reflections in an exterior perspective cannot include the
        # pond 300 m behind concrete walls. Prevent evaluating its animated grids.
        if q!='air' and os.getenv('FILM_FAR','0')!='1':
            skip=0
            enclosed=('Staller • Main','Melville • Galleria','SAC • Atrium','Wang Center • public','Administration • public')
            for o,b in zeros:
                if b or o.type!='MESH':continue
                p=o.parent.name if o.parent else ''
                d=department.get(o,'')
                if o.name.startswith(('Roth • rippled','Roth down','Roth drake','Roth goose')) or p.startswith(('Roth drake','Roth goose','Roth Pond • waterfowl')) or (mode=='raster' and p.startswith(enclosed) and 'piano' in o.name.lower()):
                    o.hide_render=True;skip+=1
            out('Offscreen grids',skip)
        if os.getenv('FILM_SCOPE') and q!='air':
            from picture.coverage import hide
            points=[(117.88,41.98),(169.3,4.23)] if q=='plaza' else [(104.8,-34.1),(109.2,-48.6)]
            out('Long-distance cut',hide(scene.objects,department,points))
        omitted=tuple(os.getenv('FILM_EXCLUDE','NONE').split(','))
        for c,b in layers:
            if c.name.startswith(omitted):c.exclude=True

        for c,b in layers:
            if c.name.startswith(('08B','Staller • interior','08C ')):c.exclude=True
            if q!='air' and c.name.startswith('05W'):c.exclude=True
            if q!='lawn' and c.name.startswith('05L'):c.exclude=True
        return
    elif closed:
        for c,b in layers:
            if c.name.startswith(('01 ','02 ','04 ','05','Fountain spray')):c.exclude=True
    elif q=='pond':
        for c,b in layers:
            if c.name.startswith(('05L','Fountain spray','08B','Staller • interior')):c.exclude=True
    else:return
    focus=(135.,78.,106.) if q=='window' else (139.,132.,44.) if q=='house' else (43,41,103) if q in ('library','atrium') else (-73.52,-345.,246.)
    focus={'wang':(268.,92.,88.),'admin':(224.,-34.,51.),'sac':(-68.,-52.,84.)}.get(q,focus)
    if q in ('house','window'):add_concert_rig(scene)
    if closed:
        tag={'wang':'Wang','sac':'SAC','admin':'Administration'}.get(q,'Staller' if q in ('house','window') else 'Melville')
        avoid=('08B',) if q in ('house','window') else ('Staller • interior','08C ')
        for c,b in layers:
            if c.name.startswith(avoid):c.exclude=True
    for o,hidden in zeros:
        if hidden:continue
        col=department.get(o,'')
        if not col.startswith(('03 ','06 ','08B ','05D ','05W ','05C ','04 ','Staller • interior')):continue
        if closed and not garden and col.startswith('03 '):
            group=o.parent.name if o.parent else ''
            if not (o.name.startswith(tag) or group.startswith(tag) or (o.parent and o.parent.parent and o.parent.parent.name.startswith(tag))):
                o.hide_render=True
        elif col.startswith(('06 ','08B ','05D ','05W ','05C ')):
            p=o.matrix_world.translation
            if math.hypot(p.x-focus[0],p.y-focus[1])>focus[2]:
                o.hide_render=True
        elif q=='pond' and col.startswith(('04 ','03 ')):
            if o.parent and 'Roth' not in o.parent.name and 'Roth' not in o.name and not o.name.startswith('West Campus'):o.hide_render=True
    out('Zone',q)
cam=bpy.data.objects.new('Picture • principal',bpy.data.cameras.new('Full gate'))
scene.collection.objects.link(cam)
def action(shot,f):
    eye,aim,vf,F,fd,num=shot.sample(f)
    scene.camera=cam
    scene.frame_set(num)
    scene.camera=cam
    d=cam.data;d.sensor_width=36;d.lens=36*9/16/(2*math.tan(math.radians(vf*.5)))
    d.sensor_fit='HORIZONTAL';d.clip_start=.019;d.clip_end=7600
    cam.location=xyz(eye)
    direction=xyz(aim)-cam.location
    cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    d.dof.use_dof=F>0;d.dof.focus_distance=fd or direction.length
    d.dof.aperture_fstop=F;d.dof.aperture_blades=9;d.dof.aperture_rotation=.12
    return dict(eye=eye,target=aim,focal=d.lens,distance=d.dof.focus_distance,fstop=F,animation_frame=num)
def assembly(label,shot,f):
    # Actual viewport render from this shot, with the same projection as Cycles.
    scene.render.engine='BLENDER_WORKBENCH'
    d=scene.display
    d.render_aa='16' if int(width)<1400 else '32'
    sh=d.shading
    sh.light='STUDIO'
    sh.color_type='SINGLE'
    sh.single_color=(.845,.803,.761)
    sh.show_shadows=True
    sh.show_cavity=True;sh.cavity_type='BOTH'
    sh.cavity_ridge_factor=1.31;sh.cavity_valley_factor=1.92
    sh.curvature_ridge_factor=1.732;sh.curvature_valley_factor=1.58
    sh.show_object_outline=True;sh.object_outline_color=(.028,.031,.048)
    sh.show_specular_highlight=True
    sh.background_type='WORLD'
    d.matcap_ssao_distance=.681
    scene.render.use_compositing=False
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=.514
def choose_pass(label,shot,f):
    # One low-sample to final sequence. Use a common start sample and seed,
    # no early termination, no artificial noise plate or faked sample counter.
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.use_denoising=f==shot.frames-1
    scene.cycles.samples=int(samples) if scene.cycles.use_denoising else 2**f
def canopy(shot):
    if mode=='weir':return
    if shot.zone in ('house','library','wang','admin','sac'):return
    from woodland.studio import lod
    start,aim=shot.sample(0)[:2];end,finish=shot.sample(shot.frames-1)[:2]
    points=[(p[0],p[2]) for p in (start,aim,end,finish)]
    if mode=='raster':
        rad,cull=(2.,122.) if shot.zone=='air' else (11.25,111.)
    elif shot.zone in ('atrium','window'):
        rad,cull=23.,164.
    elif shot.zone=='air':
        rad,cull=21.,211.
    elif shot.zone.endswith('_full'):
        rad,cull=(2.,36.) if shot.zone=='wang_full' else (16.,134.)
    else:rad,cull=48.,265.
    params=(float(os.getenv('FILM_GROVE',rad)),float(os.getenv('FILM_ORCHARD',cull)))
    out('Foliage',params,str(lod(scene,focus=points,near=params[0],far=params[1]))[:250])
def take(label,shot,f):
    path=folder/f'{label}_{f:04d}.png'
    if path.exists() and mode=='print' and path.stat().st_size>8192:
        out('Cached',label,f);return
    tick=time.perf_counter()
    fx=action(shot,0 if mode in ('passes','gel') else f)
    scene.cycles.samples=shot.rays if samples=='auto' else int(samples)
    scene.cycles.adaptive_min_samples=min(5,scene.cycles.samples)
    scene.cycles.diffuse_bounces=shot.bounces
    if mode=='passes':choose_pass(label,shot,f)
    if mode=='bench':assembly(label,shot,f)
    if mode=='raster':scene.eevee.taa_render_samples=scene.cycles.samples
    scene.render.filepath=str(path.with_suffix('.pending.png'))
    out('Evaluated',label,f,round(time.perf_counter()-tick,3))
    bpy.ops.render.render(write_still=True)
    Path(scene.render.filepath).replace(path)
    stats=dict(camera=label,frame=f,resolution=[scene.render.resolution_x,scene.render.resolution_y],engine=scene.render.engine,samples=scene.cycles.samples,denoised=scene.cycles.use_denoising,adaptive=scene.cycles.use_adaptive_sampling,lighting=shot.light,scene=Path(bpy.data.filepath).name,seconds=round(time.perf_counter()-tick,3),**fx)
    with open(folder/'records.jsonl','a',encoding='utf8') as fp:fp.write(json.dumps(stats,ensure_ascii=False)+'\n')
    out('Frame',label,f,stats['seconds'],'s',path.stat().st_size)
for item in requests:
    label,sep,spec=item.partition(':')
    shot=shots[label]
    if os.getenv('FILM_WINDOWS','0')=='1' and shot.zone in ('wang','library','sac','admin'):
        from dataclasses import replace
        shot=replace(shot,zone=shot.zone+'_full')
    canopy(shot);isolate(shot.zone);light(shot)
    if shot.zone=='plaza' and 'Fountain spray • droplets' in bpy.data.collections:
        # Leave the correct emitters active in each close-up. The second
        # fountain and the spillways do not project into the bronze insert.
        for obj in bpy.data.collections['Fountain spray • droplets'].objects:
            allowed=('Academic Fountain',) if label.startswith(('pool','bronze')) else ('Cascade',) if label.startswith('nappe') else ('Academic','Cascade','Wang')
            obj.hide_render=not obj.name.startswith(allowed)
    if scene.get('campus_portraits'):
        from cast import portrait
        location=shot.zone.removesuffix('_full')
        actors={'house':range(115,125),'window':range(113,125),'library':range(125,165),
                'wang':[77,78,81,82,83], 'lawn':[16,17,32,33,34,40,41,67,68,69,70,165,166],
                'air':[],'pond':[],'plaza':[16,17,32,33,34,40,41,67,68,69,70,165,166]}
        ids=actors.get(location)
        if os.getenv('FILM_CAST'):ids=list(map(int,os.environ['FILM_CAST'].split(',')))
        portrait.sync_visibility(scene,ids)
    if label in ('closing','accent','bow'):
        from picture.concert import solo
        solo(scene)
    out('Shot',label)
    if not sep:
        requested=range(shot.frames)
    elif '-' in spec:
        first,stop=map(int,spec.split('-'));requested=range(first,stop+1)
    else:requested=map(int,spec.split(','))
    for f in requested:
        assert 0<=f<shot.frames
        take(label,shot,f)
out('Done',unit)
