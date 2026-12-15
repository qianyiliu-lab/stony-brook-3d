"""Preview a supplied pair of editorial moves on the actual acting timeline.

    ... --python cast/portrait_lab/film_fit.py -- fit duo104 detail159 --book --light frontsun --samples 8

Works in RAM. No static campus, grading, set dressing, terrain or scene save.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from study import *
from cast import portrait
from picture.blocking import Shot,world,afternoon

CAMERAS={
'duo':Shot('lawn',world,(104.71,.197,-35.78),(105.09,.173,-35.485),
           (104.833,-.114,-33.535),(104.79,-.095,-33.576),27.8,5.6,
           (2.19,1.96),afternoon,104,frames=60,rays=32),
'detail':Shot('lawn',world,(105.368,.27,-34.719),(105.426,.212,-34.511),
              (104.53,-.025,-33.71),(104.518,.048,-33.678),26.9,4.6,
              (1.34,1.2),afternoon,104,frames=60,rays=32),
}
def v(p):
    x,y,z=p
    return Vector((x,-z,y))
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=24
    scene.frame_start=1;scene.frame_end=1440
    subjects=(67,68)
    bodies=stage.assemble(scene,meta,profiles,subjects)
    motion.activate(scene,ROOT,strict=False)
    if not args.base:
        portrait.activate(scene,ROOT,subjects,density=args.density,features=args.features)
    scene.frame_set(107)
    camera_lighting(scene,bodies[67],bodies[67].parent,67,'face')
    scene.render.engine='CYCLES';scene.cycles.device='CPU'
    scene.render.threads_mode='FIXED';scene.render.threads=4
    scene.cycles.samples=args.samples;scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=3;scene.cycles.transparent_max_bounces=13
    scene.cycles.sample_clamp_indirect=5.2
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.37
    scene.render.resolution_x=args.size;scene.render.resolution_y=round(args.size*9/16)
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    return scene

def frame(scene,label):
    name,f=re.fullmatch(r'([a-z]+)([0-9]+)',label).groups()
    shot=CAMERAS[name]
    n=int(f)-shot.offset
    if not 0<=n<shot.frames:raise ValueError('Use 104 to 163')
    eye,aim,vf,lens,fd,num=shot.sample(n)
    scene.frame_set(num)
    cam=scene.camera
    cam.location=v(eye)
    cam.rotation_euler=(v(aim)-v(eye)).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=36*9/16/(2*math.tan(math.radians(vf*.5)))
    cam.data.dof.use_dof=True;cam.data.dof.aperture_fstop=lens
    cam.data.dof.focus_distance=fd
    scene.render.filepath=str(OUT/(args.version+'-'+label+'.png'))
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    scene=build()
    for label in args.shots:frame(scene,label)
