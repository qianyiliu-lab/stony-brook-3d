"""Real Blender screen capture for the process reel (not a desktop capture).

Start a fresh Blender window with --factory-startup --disable-autoexec and
--python picture/atelier.py -- TEST. The internal screen operator reads only
this window's own pixels. No OS keystrokes or other application windows.
"""
import sys, traceback, json, bpy, math, time
from pathlib import Path
from mathutils import Vector,Quaternion
from contextlib import contextmanager
root=Path.cwd()
sys.path.insert(0,str(root))
args=sys.argv[sys.argv.index('--')+1:]
unit=args[0];cfg=set(args[1:])
log=lambda *a:print(*a,flush=True)
out=root/'picture'/'ui'/unit
out.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.view.show_splash=False
bpy.context.preferences.filepaths.use_auto_save_temporary_files=False
bpy.context.preferences.filepaths.temporary_directory=str(root/'picture/ui/temp')
bpy.context.preferences.view.smooth_view=0
bpy.context.preferences.view.show_statusbar_memory=False
bpy.context.preferences.view.show_statusbar_stats=True
tall='tall' in cfg
data=json.loads((root/'proof/inventory.json').read_text(encoding='utf8'))
records={item[0]:item for group in data.values() for item in group['items']}
groups={'melville':'Melville • library and glazed court','staller':'Staller • theatre and arts wing','turf':'Staller Steps • measured lawn','house':'Staller • Main Stage and public lobby','lights':'Staller • interior lights'}
def objects(group):
    return [item[0] for item in records.values() if item[4]==groups.get(group,group) and isinstance(item[1],int)]
def import_from(groups):
    targets=set(groups)
    targets.update(records[n][4] for n in list(targets) if n in records and records[n][4] in records)
    with bpy.data.libraries.load(str(root/'StonyBrook.blend'),link=False) as (src,dst):
        missing=targets-set(src.objects)
        if missing:log('Missing',str(missing)[:180])
        dst.objects=[n for n in src.objects if n in targets]
    return {o.name:o for o in dst.objects if o is not None}
class Edit:
 def __init__(self):
    self.w=bpy.context.window_manager.windows[0];self.screen=self.w.screen
    self.scene=self.w.scene;self.vl=self.w.view_layer
    self.view=self.area('VIEW_3D')
    self.node=None;self.objects={};self.active=None
    self.history=[];self.name='';self.number=-1
    self.scene.render.image_settings.file_format='PNG'
    self.scene.render.image_settings.color_mode='RGB'
    self.scene.render.image_settings.color_depth='8'
    self.scene.render.image_settings.compression=12
    self.scene.render.fps=24;self.scene.frame_end=288
    self.scene.render.engine='CYCLES'
    self.scene.view_settings.view_transform='Standard'
    self.scene.view_settings.look='None'
    self.scene.name='Stony Brook • West Campus'
    self.scene.unit_settings.system='METRIC'
    self.scene.cursor.location=(0,0,0)
    for o in list(self.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
    self.coll=self.scene.collection.children[0]
    self.coll.name='Assembly'
    self.v3().clip_end=4900;self.v3().clip_start=.014
    self.v3().overlay.show_cursor=False
    self.v3().overlay.show_relationship_lines=False
    self.v3().overlay.show_ortho_grid=True
    self.v3().overlay.show_object_origins=False
    self.v3().overlay.show_floor=True
    self.v3().overlay.show_axis_x=True
    self.v3().overlay.show_axis_y=True
    self.v3().overlay.grid_scale=1.
    self.shading()
    self.v3().region_3d.view_perspective='PERSP'
    log('Blender window',self.w.width,self.w.height)
 def area(self,typ):return max((a for a in self.screen.areas if a.type==typ),key=lambda a:a.width*a.height)
 def v3(self):return self.view.spaces.active
 @contextmanager
 def context(self,a=None):
    a=a or self.view
    with bpy.context.temp_override(window=self.w,screen=self.screen,area=a,region=next(r for r in a.regions if r.type=='WINDOW')):yield
 def redraw(self):
    for area in self.screen.areas:area.tag_redraw()
 def shading(self,col='SINGLE',edges=False):
    v=self.v3();sh=v.shading
    sh.type='SOLID'
    sh.light='STUDIO';sh.color_type=col
    sh.single_color=(.773,.808,.841)
    sh.background_type='VIEWPORT';sh.background_color=(.037,.043,.052)
    sh.show_specular_highlight=True
    sh.show_cavity=True;sh.cavity_type='BOTH'
    sh.cavity_ridge_factor=1.44;sh.cavity_valley_factor=1.59
    sh.curvature_ridge_factor=1.416;sh.curvature_valley_factor=1.21
    v.overlay.show_wireframes=edges;v.overlay.wireframe_threshold=.98
    v.overlay.wireframe_opacity=.37
    v.overlay.show_outline_selected=True
    v.show_gizmo=True
 def view_at(self,target,az,el,distance,lens=55.,ortho=False):
    v=self.v3();r=v.region_3d
    r.view_perspective='ORTHO' if ortho else 'PERSP'
    a,b=math.radians(az),math.radians(el)
    direction=-Vector((math.cos(b)*math.sin(a),-math.cos(b)*math.cos(a),math.sin(b)))
    r.view_rotation=direction.to_track_quat('-Z','Y')
    r.view_location=target;r.view_distance=distance;v.lens=lens
    r.update()
 def fit(self,selection=None):
    S=selection or [o for o in self.coll.objects if o.type=='MESH' and not o.hide_viewport]
    self.vl.update()
    pts=[o.matrix_world@Vector(q) for o in S for q in o.bound_box]
    l=Vector([min(q[i] for q in pts) for i in range(3)])
    h=Vector([max(q[i] for q in pts) for i in range(3)])
    return (l+h)/2,(h-l).length,h-l
 def load(self,tag,items):
    self.exit_edit()
    if self.node:self.node.spaces.active.pin=False
    for o in list(self.coll.objects):self.coll.objects.unlink(o)
    self.coll.name=tag
    self.objects=import_from(items)
    for o in self.objects.values():
        self.coll.objects.link(o)
        o.hide_viewport=False
        if o.type=='EMPTY':o.empty_display_size=.03
    self.vl.update()
    for o in self.objects.values():
        o.select_set(False)
        if o.type=='EMPTY':o.hide_set(True)
    self.scene.frame_set(1);self.vl.update()
    self.active=None
    log('Loaded',tag,len(self.objects))
 def exit_edit(self):
    with self.context():
        if bpy.context.mode!='OBJECT':bpy.ops.object.mode_set(mode='OBJECT')
 def select(self,name=None):
    self.exit_edit()
    for obj in self.objects.values():
        if obj.select_get():obj.select_set(False)
    self.active=self.objects[name] if name else None
    if self.active:
       self.active.hide_set(False);self.active.select_set(True)
    self.vl.objects.active=self.active
    self.vl.update()
 def edit(self):
    with self.context():
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_mode(type='EDGE')
        bpy.ops.mesh.select_all(action='DESELECT')
 def record(self,tag,index=0,pause=.075):
    self.name=tag;self.number=index
    self.redraw();return ('snap',pause)
 def save(self):
    path=out/f'{self.name}_{self.number:04d}.png'
    with self.context():
        result=bpy.ops.screen.screenshot(filepath=str(path),check_existing=False)
    if 'FINISHED' not in result or not path.is_file():raise RuntimeError(str(result))
    self.history.append(dict(file=path.name,window=[self.w.width,self.w.height],workspace=self.w.workspace.name,frame=self.scene.frame_current,
        scene=self.scene.name,subject=self.active.name if self.active else '',mode=self.active.mode if self.active else '',
        layers=sum(o.visible_get() for o in self.coll.objects),shading=self.v3().shading.color_type))
    if len(self.history)%8==1:log('Recorded',path.name)
    (out/'sessions.json').write_text(json.dumps(self.history,ensure_ascii=False),encoding='utf8')
 def split(self):
    old=self.view
    with self.context():
        status=bpy.ops.screen.area_split(direction='HORIZONTAL' if tall else 'VERTICAL',factor=.447 if tall else .566)
    log('split',status)
    yield .37
    candidates=[a for a in self.screen.areas if a.type=='VIEW_3D']
    self.view=min(candidates,key=lambda a:-a.y if tall else a.x)
    self.node=max(candidates,key=lambda a:-a.y if tall else a.x)
    if self.node==self.view:raise ValueError('Missing node editor')
    self.node.type='NODE_EDITOR';self.node.ui_type='ShaderNodeTree'
    self.redraw();yield .52
 def nodes(self,kind='shader'):
    a=self.node
    a.ui_type='GeometryNodeTree' if kind=='modifier' else 'ShaderNodeTree'
    yield .13
    sp=a.spaces.active;sp.pin=False;sp.show_region_ui=False;sp.show_region_toolbar=False
    with self.context(a):
       if kind=='shader':sp.shader_type='OBJECT'
       else:sp.geometry_nodes_type='MODIFIER'
       self.redraw()
    yield .46
    with self.context(a):
       log('Editor',sp.tree_type,sp.edit_tree and sp.edit_tree.name)
       if sp.edit_tree:bpy.ops.node.view_all()
    yield .25
 def start(self):
    self.load('Melville • East entrance',objects('melville'))
    q,r,ext=self.fit()
    log('Envelope',tuple(q),r,tuple(ext))
    self.view_at(q,53,26,r*1.086)
    self.select('Melville • Precast panels');self.shading(edges=False)
    yield self.record('test',0,.87)
    self.edit();yield self.record('test',1,.395);self.exit_edit()
    yield from self.split()
    self.view_at(q,49,24,r*1.12)
    yield from self.nodes()
    self.shading('TEXTURE');yield self.record('test',2,.612)
    self.load('Roth • waterfowl',['Roth drake 01','Roth iris 01','Roth covert 01','Roth down 01'])
    self.select('Roth drake 01')
    q,r,d=self.fit()
    log('Drake',tuple(q),r,tuple(d))
    self.view_at(q,68,16,r*1.118)
    yield from self.nodes()
    self.shading('TEXTURE');yield self.record('test',3,.61)
    self.load('Staller • Fescue',['Staller • individual grass roots','Fescue • nursery'])
    self.select('Staller • individual grass roots')
    q,r,d=self.fit([self.active])
    self.view_at(q,170,21,r*1.12)
    yield from self.nodes('modifier')
    self.shading('VERTEX');yield self.record('test',4,.62)
def make():
    global editor
    editor=Edit()
    if 'test' in cfg:yield from editor.start()
    else:
        from picture.record import take,bind
        bind(globals())
        yield from take(editor,cfg)
seq=make()
should_save=False
def tick():
    global should_save
    try:
        if should_save:
            editor.save()
            should_save=False
        v=next(seq)
        if isinstance(v,tuple):
            should_save=True
            return float(v[1])
        else:
            editor.redraw()
            return float(v)
    except StopIteration:
        log('Complete',unit,len(editor.history))
    except BaseException:
        traceback.print_exc()
        (out/'capture-error.txt').write_text(traceback.format_exc(),encoding='utf8')
    bpy.ops.wm.quit_blender();return None
bpy.app.timers.register(tick,first_interval=.721)
