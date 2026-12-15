"""Render clothed cast close-ups in RAM. No campus load, GLB export or model save."""
from pathlib import Path
import sys,re,json,math,runpy,argparse,os
import bpy,numpy as np
from mathutils import Vector,Quaternion,Matrix
HERE=Path(__file__).resolve().parent
CAST=HERE.parent
ROOT=CAST.parent
LAB=CAST/'look'
OUT=HERE/'cache'
OUT.mkdir(exist_ok=True)
sys.path.insert(0,str(HERE))
sys.path.insert(0,str(LAB))
sys.path.insert(0,str(ROOT))
sys.dont_write_bytecode=True
from cast import motion
import memory_stage as stage
raw=sys.argv[sys.argv.index('--')+1:]
config=argparse.ArgumentParser(description=__doc__)
config.add_argument('version')
config.add_argument('shots',nargs='+')
config.add_argument('--studio',action='store_true')
config.add_argument('--light',choices=('day','window','frontsun','edge','rim'),default='day')
config.add_argument('--book',action='store_true')
config.add_argument('--base',action='store_true')
config.add_argument('--verify',action='store_true')
config.add_argument('--samples',type=int,default=12)
config.add_argument('--size',type=int,default=752)
config.add_argument('--density',type=float,default=1.)
config.add_argument('--features',default='all')
args=config.parse_args(raw)
with np.load(CAST/'motion.npz',allow_pickle=False) as data:
    meta=json.loads(data['header'].tobytes())
    profiles=motion._profiles(data,meta,set(range(len(meta['profiles']))))
def setup(i,frame):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=meta['fps']
    scene.frame_start=1;scene.frame_end=1440
    bodies=stage.assemble(scene,meta,profiles,(i,))
    ob=bodies[i]
    motion.activate(scene,ROOT,strict=False)
    rig=ob.parent
    if not args.base:
        from cast import portrait
        result=portrait.activate(scene,ROOT,ids=(i,),density=args.density,features=args.features)
        print(result)
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    return scene,ob,rig
def fitted(s,rig,j=4):
    p=rig.pose.bones[meta['bones'][j]]
    return rig.matrix_world @ p.matrix @ p.bone.matrix_local.inverted()
def disk(scene,name,loc,target,energy,width,color):
    d=bpy.data.lights.new(name,'AREA');d.shape='DISK'
    d.size=width;d.energy=energy;d.color=color
    obj=bpy.data.objects.new(name,d);scene.collection.objects.link(obj)
    obj.location=loc
    obj.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def camera_lighting(s,body,rig,i,shot):
    profile=profiles[meta['actors'][i]['profile']]
    skull=fitted(s,rig)
    scale=meta['actors'][i]['scale']
    def local(x):
        return skull.to_3x3()@Vector(x)
    def joint(k):
        return fitted(s,rig,k)@Vector(profile['rest'][k])
    mid=joint(21).lerp(joint(22),.5)
    target=mid
    if args.book or 'read' in shot:
        import paper
        book=paper.mount(s,body)
    else:book=None
    size=.382
    angle=.29
    tilt=.075
    if 'face' in shot:target=target+local((0,.012,-.011))
    if 'read' in shot:
        if book is None:raise ValueError('Choose an actor with a textbook')
        target=mid.lerp(book.matrix_world.translation,.443)
        size=.913;angle=.463;tilt=.169;skull=rig.matrix_world.copy()
    if 'ear' in shot:
        target=mid+local((.072,.076,-.012));angle=1.121;tilt=.064;size=.155
    if 'front' in shot:angle=.016
    if 'side' in shot:angle=1.107
    if 'back' in shot:angle=2.16
    if 'close' in shot:size=.24
    if 'eyes' in shot:
        size=.09;target+=local((0,-.007,.003))
    if 'hair' in shot:
        size=.266;target+=local((0,.021,.061));tilt=.442
    if 'lip' in shot:
        size=.123;target+=local((0,-.009,-.06))
    if 'shirt' in shot:
        target=joint(2);skull=fitted(s,rig,2);size=.511
    if 'torso' in shot:
        target=joint(2).lerp(mid,.486);skull=fitted(s,rig,2);size=.726
    if 'button' in shot:
        from cast import portrait
        k=meta['actors'][i]['profile']
        query=np.asarray(portrait._PLACKETS[k])*1.e-3
        raw,normals,weights,valid=portrait._garment(profile,query)
        j=int(len(query)*.63)
        aim=sum(((fitted(s,rig,b)@Vector(raw[j]))*float(weight) for b,weight in enumerate(weights[j]) if weight>0.),Vector((0.,0.,0.)))
        target=aim;skull=fitted(s,rig,2);size=.084;angle=.381
    if 'nail' in shot or 'palm' in shot:
        m=fitted(s,rig,10)
        target=joint(25).lerp(joint(27),.56)
        ends=[k for k in range(25,29)]
        def end(k):
            p=profile['points'][(profile['tint']==0)&(profile['weights'][0,:,0]==k)]
            origin=profile['rest'][k]
            v=p-origin
            return fitted(s,rig,k)@Vector(origin+v[np.argmax(np.linalg.norm(v,axis=1))])
        tip=(end(25)+end(26)+end(27))/3
        if 'nail' in shot:
            size=.079;target=target.lerp(tip,.925)
        else:
            size=.204;target=target.lerp(tip,.294)
        across=joint(27)-joint(25)
        along=tip-joint(10)
        out=along.cross(across).normalized()
        if 'inside' in shot:out=-out
        camera=target+out*.376+along.normalized()*.064
        up=along.normalized()
    else:
        camera=target+local((math.sin(angle)*.696,-.696*math.cos(angle),tilt))
        up=local((0,0,1)).normalized()
    z=(camera-target).normalized()
    x=up.cross(z).normalized()
    y=z.cross(x).normalized()
    axes=Matrix((x,y,z)).transposed().to_4x4()
    cam=bpy.data.cameras.new('Portrait')
    cam.sensor_fit='HORIZONTAL'
    cam.sensor_width=36
    cam.lens=36*(camera-target).length/(size*1.6*scale)
    cam.clip_start=.01;cam.clip_end=1000
    obj=bpy.data.objects.new('Camera',cam)
    s.collection.objects.link(obj);s.camera=obj
    axes.translation=camera;obj.matrix_world=axes
    s.world=w=bpy.data.worlds.new('Window sky')
    w.use_nodes=True
    nt=w.node_tree
    bg=nt.nodes.get('Background')
    if args.studio:
        bg.inputs[0].default_value=(.859,.92,1,1)
        bg.inputs[1].default_value=.328
        disk(s,'Softbox',target-1.143*x+.921*y+1.568*z,target,137,1.368,(.993,.877,.737))
        disk(s,'Rim',target+1.472*x+.899*y-1.8*z,target,251,1.021,(1.,.846,.666))
        disk(s,'Wall',target+.81*x-.07*y+1.29*z,target,37,1.379,(.859,.916,1.))
    else:
        env=nt.nodes.new('ShaderNodeTexEnvironment')
        env.image=bpy.data.images.load(str(ROOT/'lookdev/autumn_park_2k.hdr'))
        nt.links.new(env.outputs[0],bg.inputs[0])
        bg.inputs[1].default_value=.856
        if args.light in ('frontsun','edge','rim'):
            sun=bpy.data.lights.new('Grounded sun','SUN')
            sun.energy=4.36 if args.light=='frontsun' else 6.49
            sun.angle=math.radians(.639)
            sun.color=(1.,.804,.628)
            so=bpy.data.objects.new('Grounded sun',sun)
            s.collection.objects.link(so)
            axis=(z*.916-x*.432+y*.637) if args.light=='frontsun' else (-z*.842-x*.468+y*.341)
            if args.light=='rim':axis=-z*.281+x*.967+y*.171
            so.location=target+axis*3.
            so.rotation_euler=(-axis).to_track_quat('-Z','Y').to_euler()
            bg.inputs[1].default_value=.697 if args.light=='frontsun' else .784
        if args.light=='window':
            bg.inputs[1].default_value=.244
            disk(s,'North library glazing',target-1.873*x+1.344*y+1.228*z,target,254,2.38,(.785,.878,1.))
            disk(s,'Warm reading lamp',target+.764*x+.564*y-.156*z,target,30,.492,(1.,.726,.475))
    emission=nt.nodes.new('ShaderNodeBackground')
    emission.inputs[0].default_value=(.206,.253,.282,1)
    emission.inputs[1].default_value=.961
    ray=nt.nodes.new('ShaderNodeLightPath')
    mix=nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(ray.outputs['Is Camera Ray'],mix.inputs[0]);nt.links.new(bg.outputs[0],mix.inputs[1])
    nt.links.new(emission.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs[0])
def render(shot):
    k=shot.split('@')
    label=k[0];frame=int(k[1]) if len(k)>1 else 39
    i=int(re.search(r'\d+',label)[0])
    s,body,rig=setup(i,frame)
    s.render.engine='CYCLES';s.cycles.device='CPU'
    s.render.threads_mode='FIXED';s.render.threads=4
    s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=3;s.cycles.transparent_max_bounces=13
    s.cycles.samples=args.samples;s.cycles.use_denoising=True
    s.cycles.use_adaptive_sampling=False
    s.cycles.sample_clamp_indirect=5.2
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.37
    s.render.resolution_x=args.size;s.render.resolution_y=round(args.size*.625)
    s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.filepath=str(OUT/(args.version+'-'+shot+('-studio' if args.studio else '-'+args.light)+'.png'))
    camera_lighting(s,body,rig,i,label)
    print('Rendering',body.name,shot,s.render.filepath,flush=True)
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for name in args.shots:render(name)
