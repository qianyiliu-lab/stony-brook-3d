"""Test the Wang-only staging GLB with native cameras. No .blend is read or written."""
import os,sys,math,json,time,runpy,bpy
from mathutils import Vector
import numpy as np
from pathlib import Path
base=Path(__file__).resolve().parent.parent
work=base/'proof'
root=base.parent
sys.path.insert(0,str(root))
argv=sys.argv[sys.argv.index('--')+1:]
tag=next((s for s in argv if s.startswith('take-')),'take-native')
frames=[a for a in argv if not a.startswith('-') and not a.startswith('take-')]
sys.argv=['wang-bpy.py','--',tag]
if '--actual' in argv:sys.argv.append('actual')
q=runpy.run_path(str(base/'wang_tools'/'wang-bpy.py'))
s=q['s']
def shot_vector(a):return Vector((a[0],-a[2],a[1]))
def log(*a):print(*a,flush=True)
def inspect():
    info={}
    for o in s.objects:
        if o.type not in ['LIGHT','MESH'] or not o.name.startswith(('Wang','Zodiac')):continue
        if o.type=='LIGHT':info[o.name]=[tuple(round(x,3) for x in o.location),round(o.data.energy,3)];continue
        if not o.data.vertices:continue
        m=o.data.materials[0] if o.data.materials else None
        info[o.name]=[m.name if m else None,len(o.data.vertices),len(o.data.polygons),tuple(round(x,3)for x in o.location),tuple(round(x,3)for x in o.dimensions),tuple(round(x,3)for x in o.data.vertices[0].co)]
    (work/(tag+'-scene.json')).write_text(json.dumps(info,indent=2,ensure_ascii=False),encoding='utf8')
def rig():
    sys.argv=['film-check.py']
    import blender_scene,blender_detail
    from interiors.studio import set_lighting
    from patina.glass import apply as glass
    blender_scene.illumination(s)
    blender_scene.post(s)
    blender_detail.light(s)
    set_lighting(s,q['lo'])
    for o in list(s.objects):
        if o.type=='LIGHT' and not o.name.startswith('Wang') and o.data.type!='SUN':bpy.data.objects.remove(o,do_unlink=True)
    glass(s)
    c=s.cycles;s.render.engine='CYCLES';s.render.use_persistent_data=True
    c.device='CPU';c.seed=271;c.use_adaptive_sampling=True;c.adaptive_threshold=.043
    c.samples=int(os.getenv('TAKE_SAMPLES','8'));c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
    c.sample_clamp_direct=8;c.sample_clamp_indirect=4.5
    c.max_bounces=5;c.glossy_bounces=2;c.transparent_max_bounces=24;c.diffuse_bounces=3;c.transmission_bounces=3
    c.light_sampling_threshold=.013
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.render.resolution_percentage=100;s.render.resolution_x=int(os.getenv('TAKE_WIDTH','600'))
    s.render.resolution_y=2*round(s.render.resolution_x*27/64)
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
    s.render.threads_mode='FIXED';s.render.threads=int(os.getenv('FILM_THREADS','8'))
    s.camera=q['link'](bpy.data.cameras.new('Gallery proof'))
    if '--raw' in argv:s.use_nodes=False
    return next(o for o in s.objects if o.type=='LIGHT' and o.data.type=='SUN')
def capture(sun,label):
    from picture.blocking import s as originals,Shot,wang
    shots=dict(originals)
    for label_,eye,aim,FV in [
        ('garden',(-.131,-3.349,-8.415),(4.324,-4.672,-36.21),46),
        ('parapet',(14.178,-3.418,-34.955),(9.249,-4.654,-44.219),54),
        ('bend',(3.995,-3.731,-45.578),(4.444,-4.003,-54.547),47),
        ('south',(-9.675,-2.753,-18.469),(1.282,-6.042,-29.871),57),
        ('overview',(4.084,31.973,-34.778),(4.087,-5.314,-35.017),57)]:
        shots[label_]=Shot('wang',wang,eye,eye,aim,aim,FV,0.)
    name,_,n=label.partition('.');f=int(n or 0)
    shot=shots[name]
    eye,aim,vf,F,fd,num=shot.sample(f)
    azi,elev,expo,power,ambient=shot.light
    a,e=map(math.radians,[azi,elev]);v=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)))
    sun.location=v*500;sun.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    sun.data.energy=power;sun.data.color=(1,.78,.56)
    s.view_settings.exposure=expo+shot.gain
    s.frame_set(num)
    c=s.camera;d=c.data;d.sensor_width=36;d.lens=36*9/16/(2*math.tan(math.radians(vf*.5)))
    d.sensor_fit='HORIZONTAL';d.clip_start=.019;d.clip_end=7600
    c.location=shot_vector(eye);direction=shot_vector(aim)-c.location
    c.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    d.dof.use_dof=F>0;d.dof.focus_distance=fd or direction.length
    d.dof.aperture_fstop=F;d.dof.aperture_blades=9;d.dof.aperture_rotation=.12
    s.render.filepath=str(work/(tag+'-'+label+'.png'))
    t=time.time();bpy.ops.render.render(write_still=True)
    log('SHOT',tag,label,num,round(time.time()-t,2))
sun=rig()
if '--base' not in argv:
    from woodland.wang_film import apply
    log('Integrated',apply(s))
    totals=lambda:(len(s.objects),len(bpy.data.materials),len(bpy.data.lights),len(bpy.data.meshes),sum(len(o.data.polygons)for o in s.objects if o.type=='MESH'))
    a=totals();log('Repeat',apply(s));b=totals();log('IDEMPOTENT',a,b);assert a==b
inspect()
def check_flow():
    """Inspect evaluated meshes, including shape keys as sampled at shot times."""
    from woodland.wang_film import find,LEVEL
    shell=find(s,'water bells')
    spray=find(s,'Impact beads')
    assert shell and spray
    assert len(shell.data.vertices)==30176 and len(shell.data.polygons)==29440
    assert len(spray.data.vertices)==4992 and len(spray.data.polygons)==6656
    assert len(shell.data.shape_keys.key_blocks)==5 and len(spray.data.shape_keys.key_blocks)==24
    details=[]
    keep=s.frame_current
    for f in [1,4,13,24,25,35,49,91,124,150,182,1441]:
        s.frame_set(f)
        deps=bpy.context.evaluated_depsgraph_get()
        for obj in [shell,spray]:
            mesh=obj.evaluated_get(deps).data
            co=np.empty(len(mesh.vertices)*3,dtype=np.float32)
            mesh.vertices.foreach_get('co',co)
            assert np.isfinite(co).all()
            zz=co[2::3]
            area=np.empty(len(mesh.polygons),np.float32)
            mesh.polygons.foreach_get('area',area)
            assert np.all(np.isfinite(area)) and np.all(area>0)
            if obj==shell:
                assert zz.min() < LEVEL-.004 and LEVEL+.5<zz.max()<LEVEL+.8
                shade=np.empty(3*len(mesh.polygons),np.float32)
                mesh.polygons.foreach_get('normal',shade)
                # At the outer skirt the meridian at azimuth zero faces east.
                assert shade[3*39]>.715
            if obj==spray:assert LEVEL-.05<zz.min() and zz.max()<LEVEL+.165
            details.append({'frame':f,'name':obj.name,'lowest':float(zz.min()),'highest':float(zz.max()),'smallest_area':float(area.min())})
    s.frame_set(keep)
    (work/(tag+'-flow.json')).write_text(json.dumps(details,indent=2,ensure_ascii=False),encoding='utf8')
    log('VERIFIED',len(details),'animated mesh evaluations')
if '--check-flow' in argv:check_flow()

for f in frames:capture(sun,f)

