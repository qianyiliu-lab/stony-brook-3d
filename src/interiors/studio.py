"""Softbox and window bounce rig. All light fixtures are editable in Cycles."""
from math import sin,cos
from mathutils import Vector
import bpy

def set_lighting(scene,ground):
    rig=bpy.data.collections.new('08B   Public rooms • daylight and fixtures')
    scene.collection.children.link(rig)
    points=0
    # Blender converts KHR_lights_punctual photometric values on import. The web
    # fill lights become broad soft bounces rather than hard point shadows.
    for obj in list(scene.objects):
        if 'floor occlusion' in obj.name:
            obj.hide_render=True;obj.hide_set(True)
        if obj.type!='LIGHT' or obj.data.type!='POINT':continue
        if obj.name.startswith('Staller'):continue
        d=obj.data
        scale=34 if obj.name.startswith(('SAC','Wang')) else 46
        if obj.name.startswith('Melville • sconce'):scale=61
        d.energy=max(1.8,d.energy*scale)
        d.shadow_soft_size=.313 if 'sconce' in obj.name else 1.19
        points+=1
    def patch(name,coords,power,width,height,tint=(1,.859,.701),direction=(0,0,-1)):
        light=bpy.data.lights.new(name,'AREA');light.energy=power
        light.shape='RECTANGLE';light.size=width;light.size_y=height
        light.color=tint;light.spread=2.43
        o=bpy.data.objects.new(name,light);rig.objects.link(o)
        o.location=coords
        o.rotation_euler=Vector(direction).normalized().to_track_quat('-Z','Y').to_euler()
        return o
    def place(u,y,v):
        x,z=ground.project(u,v)
        return x,-z,y
    # Recessed luminous ceiling grids. North windows and the clerestory
    # contribute daylight of a colder colour than the concealed lights.
    for name,y,size,watts,xs,zs in [
            ('Central commons',3.647,4.35,77,[-54,-62,-70,-78,-85],[5.51,12.184,19.341]),
            ('North lower',4.20,4.34,85,[-84.41,-75.39,-65.83,-56.27,-45.73],[-48.27,-30.79]),
            ('North upper',8.126,4.728,92,[-85.14,-76,-66,-56,-45],[-48.323,-31.387]),
            ('Double volume',8.058,5.648,138,[-75.52,-63.48,-51.98],[-40.297]),
            ('Entry south',3.389,3.18,76,[-43.423],[40.83,48.69,56.673]),
            ('Entry east',3.239,3.22,53,[-34.71,-28.669],[4.594])]:
        for x in xs:
            for z in zs:
                patch('Melville • '+name,place(x,y,z),watts,size,size,(1,.91,.783))
    for x in [-86.481,-74.86,-62.69,-50.73,-40.61]:
        for h in (2.279,6.52):
            patch('North light • window fill',place(x,h,-54.059),138,5.83,1.96,(.707,.853,1),(-.156,-.988,-.221))
    for z in [-20.5,-8.91,2.43,13.104,25.679]:
        patch('Gallery • north skylight',place(-44.568,13.264,z),422,5.804,8.581,(.833,.893,1))
    for z in [-19.463,-15.31,-10.724,-6.074,-1.56,12.082,16.667,21.221,25.798,30.36]:
        patch('Gallery • wall wash',place(-47.931,3.166,z),7.85,.274,.289,(1,.712,.381),(-.88,.138,.453))
    from interiors.photometry import light_public_rooms
    light_public_rooms(ground,patch)
    from woodland.wang_lighting import wang
    wang(ground,patch)
    for z in [-20.195,-11.055,11.795,25.505]:
        patch('Gallery • landscape print',place(-48.142,6.518,z),4.8,1.882,.22,(1,.885,.716),(-.4,.071,-1))
    for z in [-21.88,-14.74,-7.35,.53,7.87,14.11,19.717,27.578,32.185]:
        patch('Gallery • warm gallery spill',place(-40.619,3.715,z),19.93,.638,2.495,(1,.832,.657),(-.26,.058,-1))
        patch('Gallery • corridor ceiling',place(-40.162,7.111,z),9.761,.774,3.593,(1,.896,.748))
    # The same physically placed lights retain the shape of every glazed room.
    for m in bpy.data.materials:
        if not m.use_nodes:continue
        nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
        if not b:continue
        if m.name.startswith(('Melville •','SAC interior •','Wang •','Staller •','Administration •')):
            if m.name.startswith('Melville • opal roof'):
                b.inputs['Alpha'].default_value=.355
                b.inputs['Transmission Weight'].default_value=.27
                b.inputs['Roughness'].default_value=.205
            elif 'borrowed light' in m.name:b.inputs['Emission Strength'].default_value=3.66
            elif 'opal lamps' in m.name:b.inputs['Emission Strength'].default_value=6.75
            elif 'diffuser' in m.name:b.inputs['Emission Strength'].default_value=2.52
            elif any(tag in m.name for tag in ('atrium lighting','recessed amber','opal downlights','gallery luminaires')):
                b.inputs['Emission Strength'].default_value=4.147
            elif 'Washi light' in m.name:b.inputs['Emission Strength'].default_value=.305
            if not any(p in m.name for p in ('opal lamps','diffuser','borrowed light')):
                m.cycles.emission_sampling='NONE'
    scene['room_fill_points']=points;scene['room_area_panels']=len(rig.objects)
