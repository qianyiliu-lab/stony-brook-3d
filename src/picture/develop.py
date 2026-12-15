"""Record the real Blender Render Result editor of an isolated session.
Run Blender with --factory-startup --disable-autoexec --window-geometry 0 0 3520 1980
--python picture/develop.py -- UNIT SHOT WIDTH HEIGHT SAMPLES THREADS [DELAY]
The editor is reconfigured for the capture. Nothing is saved in the source.
"""
import bpy,time,json,sys,traceback,os,math
from pathlib import Path
from contextlib import contextmanager
root=Path.cwd()
sys.path.insert(0,str(root))
u,tag,w,h,spp,threads,*flags=sys.argv[sys.argv.index('--')+1:]
sys.argv=sys.argv[:sys.argv.index('--')]+['--','develop',u,w,spp]
os.environ['FILM_HEIGHT']=h
os.environ['FILM_THREADS']=threads
output=root/'picture'/'ui'/u
output.mkdir(parents=True,exist_ok=True)
if Path(bpy.data.filepath).resolve() != (root/'StonyBrook.blend').resolve():
    bpy.ops.wm.open_mainfile(filepath=str(root/'StonyBrook.blend'),load_ui=False,use_scripts=False)
pref=bpy.context.preferences
pref.filepaths.use_auto_save_temporary_files=False
pref.filepaths.temporary_directory=str(root/'picture/ui/temp')
pref.view.show_splash=False
pref.view.smooth_view=0
pref.view.show_statusbar_memory=False
pref.view.show_statusbar_stats=True
pref.view.render_display_type='NONE'
from picture import plates as p
scene=p.scene
s=p.shots[tag]
p.canopy(s)
p.isolate(s.zone)
p.light(s)
settings=p.action(s,0)
if int(h)>int(w):
    p.cam.data.sensor_fit='VERTICAL'
    p.cam.data.sensor_height=36*27/32
    pref.view.ui_scale=.908
else:pref.view.ui_scale=1.171
scene.cycles.samples=int(spp)
scene.cycles.adaptive_min_samples=min(6,scene.cycles.samples)
scene.cycles.diffuse_bounces=s.bounces
scene.cycles.use_adaptive_sampling=False
scene.render.image_settings.color_depth='16'
scene.render.filepath=str(output/'finished.png')
scene.render.image_settings.color_mode='RGB'
log=p.out
delay=float(flags[0]) if flags else .383
records=[]
wm=bpy.context.window_manager
win=wm.windows[0];scr=win.screen
A=max((a for a in scr.areas if a.type=='VIEW_3D'),key=lambda a:a.width*a.height)
@contextmanager
def override(a=A):
    with bpy.context.temp_override(window=win,screen=scr,area=a,region=next(r for r in a.regions if r.type=='WINDOW')):
        yield
def fit():
    with override():
        bpy.ops.image.view_all(fit_view=True)
def snap(stage,t0):
    t=time.perf_counter()-t0
    name='develop_%04d.png'%len(records)
    img=output/name
    with override():res=bpy.ops.screen.screenshot(filepath=str(img),check_existing=False)
    if 'FINISHED' not in res or not img.is_file():raise ValueError(res)
    records.append(dict(id=name,status=stage,elapsed=round(t,4),engine=scene.render.engine,camera=tag,settings=settings,samples=int(spp),
        window=[win.width,win.height],area=[A.x,A.y,A.width,A.height],resolution=[int(w),int(h)]))
    (output/'development.json').write_text(json.dumps(records,ensure_ascii=False),encoding='utf8')
    if len(records)%8==1 or stage!='rendering':log(stage,name,round(t,2))
def unit():
    log('Capture',u,win.width,win.height,A.width,A.height,scene.name)
    # Configure the existing layout. No custom text is placed over the editor.
    for area in scr.areas:
        if area.type=='PROPERTIES':area.spaces.active.context='RENDER'
    sp=A.spaces.active
    sp.overlay.show_overlays=False
    sp.show_gizmo=False
    sp.shading.type='SOLID'
    sp.shading.light='STUDIO'
    sp.shading.color_type='SINGLE'
    sp.shading.show_cavity=True
    sp.shading.cavity_type='BOTH'
    sp.clip_start=.01
    sp.camera=scene.camera
    sp.region_3d.view_perspective='CAMERA'
    with override():bpy.ops.view3d.view_center_camera()
    yield .681
    t0=time.perf_counter()
    snap('camera',t0)
    A.type='IMAGE_EDITOR'
    yield .21
    sp=A.spaces.active
    sp.show_region_ui=False
    sp.show_region_toolbar=False
    st=time.perf_counter()
    with override():
        result=bpy.ops.render.render('INVOKE_DEFAULT',write_still=True)
    log('Invoked render',result)
    yield .31
    first=True;settle=0
    for i in range(1454):
        rendering=bpy.app.is_job_running('RENDER')
        im=bpy.data.images.get('Render Result')
        if im is not None:
            if sp.image!=im:sp.image=im
            if first or settle<4:
                fit()
                settle+=1
                first=False
            A.tag_redraw()
            if rendering:
                snap('rendering',st)
        if not rendering and i>2:break
        if time.perf_counter()-st>600:raise TimeoutError('Render window')
        elapsed=time.perf_counter()-st
        yield min(delay,.25+.019*elapsed)
    if first:raise ValueError('Render Result absent')
    fit();A.tag_redraw()
    yield .627
    snap('final',st)
    if not (output/'finished.png').exists():raise ValueError('Output absent')
gen=unit()
def advance():
    try:return float(next(gen))
    except StopIteration:log('Complete',u,len(records))
    except BaseException:
        traceback.print_exc()
        (output/'capture-error.txt').write_text(traceback.format_exc(),encoding='utf8')
    bpy.ops.wm.quit_blender()
    return None
bpy.app.timers.register(advance,first_interval=.625)
