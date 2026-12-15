"""Native staging import for Charles B. Wang Center. No site import or file saves."""
from pathlib import Path
import sys,os,json,math,bpy,time
import numpy as np
from mathutils import Vector
from math import sin,cos,radians
here=Path(__file__).resolve().parent.parent/'proof'
root=here.parents[1]
sys.path.insert(0,str(root))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
tag=next((a for a in args if a.startswith('take-')),'take-wang')
src=here/('wang-live.glb' if 'actual' in args else 'wang-candidate.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
s=bpy.context.scene
pool=[];tiny=[];zodiac=[];total=0;objects=0
for o in s.objects:
    if o.type!='MESH':continue
    objects+=1
    a=np.empty(len(o.data.vertices)*3,np.float32)
    o.data.vertices.foreach_get('co',a)
    assert np.isfinite(a).all()
    total+=len(o.data.polygons)
    ar=np.empty(len(o.data.polygons),dtype='f')
    o.data.polygons.foreach_get('area',ar)
    if not np.all(ar>0):tiny.append((o.name,int((ar<=0).sum())))
    if o.name.startswith('Zodiac '):zodiac.append((o.name,len(ar)))
    if o.name.startswith('Wang • reflecting pool'):
        pool.append((o.name,round((o.matrix_world@o.data.vertices[0].co).z,3)))
        assert (o.matrix_world.to_3x3()@o.data.polygons[0].normal).z>.999
print('VERIFIED',total,'triangles',pool,'packed',len(bpy.data.images),'zero area',tiny,flush=True)
assert not tiny and len(pool)==4,tiny
assert len(zodiac)==12 and min(n for _,n in zodiac)>6000
assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE')
(here/(tag+'-geometry.json')).write_text(json.dumps(dict(pool=pool,total=total,images=len(bpy.data.images),objects=objects,zero_area=tiny,zodiac=zodiac),indent=2,ensure_ascii=False),encoding='utf8')
class Location:
    def project(self,x,z,X=277,Z=-93,A=.157):
        return X+x*cos(A)-z*sin(A),Z+x*sin(A)+z*cos(A)
lo=Location()
def xyz(u,y,v):
    x,z=lo.project(u,v)
    return Vector((x,-z,y))
def link(data):
    obj=bpy.data.objects.new(data.name,data);s.collection.objects.link(obj)
    return obj
def setup():
    from interiors.studio import set_lighting
    set_lighting(s,lo)
    if 'accent' in args and not any(o.type=='LIGHT' and o.name.startswith('Wang • Servery') for o in s.objects):
        sys.path.insert(0,str(here.parent))
        from wang_lighting import wang
        def patch(name,coords,power,w,h,tint,direction):
            l=bpy.data.lights.new(name,'AREA');l.energy=power;l.color=tint
            l.shape='RECTANGLE';l.size=w;l.size_y=h
            o=link(l);o.location=coords;o.rotation_euler=Vector(direction).normalized().to_track_quat('-Z','Y').to_euler()
            return o
        wang(lo,patch)
    for o in list(s.objects):
        if o.type=='LIGHT' and not o.name.startswith('Wang'):
            bpy.data.objects.remove(o,do_unlink=True)
    s.render.engine='CYCLES'
    c=s.cycles
    c.device='CPU';c.use_adaptive_sampling=True;c.adaptive_threshold=.097
    c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
    c.sample_clamp_direct=8;c.sample_clamp_indirect=3
    c.max_bounces=5;c.glossy_bounces=2;c.transparent_max_bounces=6;c.diffuse_bounces=3
    s.render.resolution_percentage=100
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=-.34
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
    s.camera=cam=link(bpy.data.cameras.new('Survey probe'));cam.data.clip_start=.04
    sun=link(bpy.data.lights.new('Soft sun','SUN'))
    sun.rotation_euler=Vector((.77,.61,-.828)).normalized().to_track_quat('-Z','Y').to_euler()
    sun.data.energy=5.62;sun.data.angle=.022;sun.data.color=(1,.791,.585)
    w=s.world=bpy.data.worlds.new('Stony Brook')
    w.use_nodes=True
    n=w.node_tree.nodes
    hdri=n.new('ShaderNodeTexEnvironment')
    hdri.image=bpy.data.images.load(str(root/'patina/scans/qwantani_afternoon_puresky-hdri-2k.hdr'))
    w.node_tree.links.new(hdri.outputs[0],n['Background'].inputs[0]);n['Background'].inputs[1].default_value=.695
    for m in bpy.data.materials:
        mt=m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
        if not mt: continue
        if 'reflecting pool' in m.name:
            mt.inputs['Roughness'].default_value=.126
            mt.inputs['Metallic'].default_value=.54
            mt.inputs['IOR'].default_value=1.335
    return cam
def render(cam,i):
    h=1056 if 'large' in args else 640
    s.render.resolution_x=h;s.render.resolution_y=round(h*9/16)
    cam.data.type='PERSP'
    eye,aim,fov=views[i]
    cam.location=xyz(*eye)
    cam.rotation_euler=(xyz(*aim)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=cam.data.sensor_width*.5/(math.tan(radians(fov*.5))*16/9)
    s.cycles.samples=21 if 'large' in args else 9
    s.render.filepath=str(here/(tag+'-'+str(i)+'.png'))
    bpy.ops.render.render(write_still=True)
F=-4.86;L=-9.18
views=[
 ((.36,F+1.59,15.677),(-.12,F+1.31,3.087),59),
 ((-4.9,F+1.583,5.934),(.371,F+2.492,-.93),62),
 ((-18.731,F+1.63,2.352),(-33.87,F-1.131,-1.097),56),
 ((-23.76,F+1.57,-10.982),(-31.76,F+1.314,-17.983),57),
 ((-10.94,L+1.553,9.691),(2.988,L+1.941,13.302),51),
 ((0,-3.725,36.113),(.35,-.85,16.103),53),
 ((-20.036,L+1.574,.033),(-38.537,L+2.981,.203),63),
 ((-30.72,F+1.561,-5.021),(-31.035,F+2.054,-14.572),62),
 ((-19.89,F+1.531,-3.417),(-32.978,F+1.856,2.474),65),
 ((9.199,F+1.583,.006),(-5.454,F+1.977,.105),64),
 ((-7.513,L+1.606,12.027),(-5.544,L+2.514,14.17),36),
 ((-3.338,F+1.244,-3.183),(-5.183,F+.835,-4.23),36),
 ((-9.511,L+1.588,11.672),(-4.911,L+2.158,14.122),59)]
views.extend([
 ((.246,-3.915,48.913),(.021,-1.096,21.762),40),
 ((4.614,-3.997,36.256),(7.122,-4.421,29.771),57),
 ((-51.213,F+1.586,5.392),(-50.872,F+1.911,19.472),67),
 ((-28.045,F+1.603,-6.016),(-28.282,F+2.664,-10.988),58),
 ((4.91,F+1.58,.084),(8.692,F+3.355,4.671),64),
 ((-7.513,L+1.606,12.027),(-5.544,L+2.514,14.17),36),
 ((7.572,L+1.469,10.033),(-17.083,L+1.541,7.245),49),
 ((-28.612,F+1.586,-5.265),(-27.781,L+1.379,2.533),54),
 ((-29.721,F+1.614,-4.998),(-28.988,L+.926,.176),58),
 ((-31.373,F+1.523,-10.226),(-31.155,F+1.345,-21.448),61),
 ((-36.213,F+1.588,-19.664),(-34.217,F+1.009,-20.65),52)])
if any(a.isnumeric() or a=='probes' for a in args):
    cam=setup()
    for arg in args:
        if arg.isnumeric():render(cam,int(arg))
def bake_probes():
    """Capture equirectangular radiance snapshots only for local metal and stone."""
    cam.data.type='PANO';cam.data.panorama_type='EQUIRECTANGULAR'
    cam.rotation_euler=(math.pi*.5,0,0)
    s.render.resolution_x=320;s.render.resolution_y=160
    s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_mode='RGB'
    s.render.image_settings.color_depth='16';s.cycles.samples=28
    probes=[(3.6,F+1.635,2.731),(-3.197,L+1.537,10.636),(-28.544,L+1.649,1.782),(-28.284,F+1.336,-14.273)]
    for i,p in enumerate(probes):
        cam.location=xyz(*p)
        f=here/(tag+'-probe'+str(i)+'.exr')
        s.render.filepath=str(f)
        bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(str(f))
        v=np.empty(im.size[0]*im.size[1]*4,dtype='f');im.pixels.foreach_get(v)
        pixels=v.reshape(im.size[1],im.size[0],4)[:,:,:3]
        assert np.isfinite(pixels).all()
        print('PROBE',i,np.percentile(pixels,[0,15,50,85,99,100]),flush=True)
        np.save(str(f.with_suffix('.npy')),pixels)
if 'probes' in args:bake_probes()
