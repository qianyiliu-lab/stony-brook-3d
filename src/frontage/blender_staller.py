"""Local Cycles lighting for the Staller Center. Call apply(scene) after glTF import.

Physical apertures follow the Web scene's cans. Several pendants share one
emitter per cluster to bound the number of lights in the full campus scene.
"""
import bpy, math
from mathutils import Vector

def xyz(u, y, v):
    c, s = math.cos(.157), math.sin(.157)
    return Vector((93+c*u-s*v, 46-s*u-c*v, y))

def apply(scene):
    if 'Staller • interior lights' in bpy.data.collections:
        return
    if not any('Staller • piano lacquer' in m.name for m in bpy.data.materials):
        return
    rig = bpy.data.collections.new('Staller • interior lights')
    scene.collection.children.link(rig)
    for o in scene.objects:
        if o.type != 'LIGHT':
            continue
        if o.name.startswith('Staller • stage focus'):
            o.data.energy=855
            o.data.shadow_soft_size=.28
        elif o.name.startswith('Staller • foyer globe'):
            o.data.energy=97
            o.data.shadow_soft_size=.26
    def patch(label, p, watts, width, depth, colour, target=None):
        name = 'Staller • ' + label
        data = bpy.data.lights.new(name, 'AREA')
        data.energy = watts
        data.color = colour
        data.shape='RECTANGLE'
        data.size=width
        data.size_y=depth
        data.spread=math.radians(127)
        obj=bpy.data.objects.new(name, data)
        rig.objects.link(obj)
        obj.location=xyz(*p)
        if target is not None:
            obj.rotation_euler=(xyz(*target)-obj.location).to_track_quat('-Z','Y').to_euler()
        else:
            obj.rotation_euler.z=-.157
    warm=(1.,.808,.621)
    ivory=(1.,.918,.817)
    for i in [-1,0,1]:
        for j in [0,1,2]:
            patch('concert clouds',(30.58+4.001*i,3.501,-103.71+3.195*j),
                  250 if j<2 else 302, 2.81,1.21,ivory if j==2 else warm)
        patch('apron strip',(30.58+4.161*i,4.348,-91.716),347,1.26,.42,
              ivory,(30.58+4.161*i,-2.651,-98.8))
        for j in [3,5,7,9]:
            y=6.812+(j-3)*.332
            patch('house pendants',(30.58+i*8.814,y-.259,-96.762+j*3.588),
                  231 if j<6 else 161, 4.47,2.416,warm)
        patch('foyer downlight',(30.58+i*6.099,6.287,-57.17),
              215 if i else 396,3.01,3.14,(1.,.839,.693))
        patch('mixing desk',(30.58+i*7.38,5.228,-65.54),
              75 if i else 18,3.85,.581,warm,(30.58+i*7.38,4.192,-62.143))
    for mat in bpy.data.materials:
        if not mat.name.startswith('Staller • tungsten fixtures') and not mat.name.startswith('Staller • aisle lights'):
            continue
        for node in mat.node_tree.nodes:
            if node.type=='BSDF_PRINCIPLED':
                node.inputs['Emission Strength'].default_value = 11.2 if 'tungsten' in mat.name else 2.3
