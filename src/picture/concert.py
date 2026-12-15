"""Independent light cues for the concert configuration, lamps modelled in stage coordinates.
Rig is not visible in reflections. The floor and piano reflect the softboxes.
"""
import bpy,math
from mathutils import Vector
from picture.blocking import pt,piano
def station(q,fn=pt):
    x,y,z=fn(q);return Vector((x,-z,y))
def add_concert_rig(scene):
    name='08C   Staller • recital cue'
    if name in bpy.data.collections:return
    rec=bpy.data.collections.new(name)
    scene.collection.children.link(rec)
    for o in scene.objects:
        if o.type!='LIGHT' or not o.name.startswith('Staller • '):continue
        d=o.data
        if 'concert clouds' in o.name:d.energy*=.384
        if 'stage focus' in o.name:d.energy*=.507
        if 'apron strip' in o.name:d.energy*=.382
        if 'house pendants' in o.name:
            d.energy*=1.76
            d.color=(1,.709,.561)
    def cue(name,point,target,power,size,tint,spread,close=False,angle=None):
        amp=bpy.data.lights.new(name,'SPOT' if angle else 'AREA')
        amp.color=tint;amp.energy=power
        obj=bpy.data.objects.new(name,amp)
        rec.objects.link(obj)
        fn=piano if close else pt
        orig=station(point,fn)
        obj.location=orig
        obj.rotation_euler=(station(target,fn)-orig).to_track_quat('-Z','Y').to_euler()
        if angle:
            amp.spot_size=math.radians(angle);amp.spot_blend=spread;amp.shadow_soft_size=size
        else:
            amp.shape='RECTANGLE';amp.size,amp.size_y=size;amp.spread=math.radians(spread)
        return obj
    # Warm key, cooler rim. Keep spill below the splayed shell.
    cue('Recital • FOH 01',(26.581,4.422,-91.597),(30.268,-3.854,-98.72),3932,.147,(1.,.783,.516),.663,angle=29.8)
    cue('Recital • FOH 02',(35.183,4.372,-92.012),(30.721,-3.108,-99.31),1645,.243,(.711,.832,1.),.83,angle=32.48)
    cue('Recital • strip',(30.322,3.495,-103.233),(30.517,-2.884,-99.23),369.,(2.781,.291),(.629,.776,1.),69.5)
    cue('Recital • key light',(-1.688,3.469,2.247),(-.18,.756,.75),28.1,(1.26,.326),(1.,.864,.743),91.6,True)
    cue('Recital • white edge',(2.891,2.882,1.494),(0,.864,.556),27.5,(.207,1.68),(.734,.831,1.),83.7,True)

def solo(scene):
    """Fade the flood wash and pick the grand out of the shell for the final bow."""
    if scene.get('Piano solo'):return
    scene['Piano solo']=True
    for o in scene.objects:
        if o.type!='LIGHT':continue
        for name,gain in [('Staller • concert clouds',.22),('Staller • stage focus',.176),
                          ('Staller • apron strip',.194),('Recital • FOH 01',.611),
                          ('Recital • FOH 02',.508),('Recital • strip',1.053)]:
            if o.name.startswith(name):o.data.energy*=gain
        if o.name.startswith(('Recital • FOH 01','Recital • FOH 02')):
            o.data.spot_size=math.radians(21.34);o.data.spot_blend=.524
        if o.name.startswith('Staller • tungsten fixtures') and hasattr(o.data,'energy'):o.data.energy*=.5
    rig=next(c for c in bpy.data.collections if c.name.startswith('08C '))
    def profile(k,p,target,power,angle,tint,spread=.617,r=.145):
        a=bpy.data.lights.new(k,'SPOT');a.energy=power;a.color=tint;a.shadow_soft_size=r
        a.spot_size=math.radians(angle);a.spot_blend=spread
        ob=bpy.data.objects.new(k,a);rig.objects.link(ob)
        ob.location=station(p,piano)
        ob.rotation_euler=(station(target,piano)-ob.location).to_track_quat('-Z','Y').to_euler()
    profile('Recital • circle',(.614,7.329,2.808),(.12,.06,.533),1170.,27.86,(1.,.863,.647),.338,.089)
    profile('Recital • lash',(-2.73,5.982,-1.418),(.124,1.411,.38),538.,16.83,(.78,.881,1.),.71,.221)
    profile('Recital • music desk',(-.988,5.73,3.613),(.071,.924,.392),392.,13.761,(1.,.818,.7),.889,.174)
    print('Solo accent',flush=True)
