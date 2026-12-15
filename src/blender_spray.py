"""Native Geometry Nodes version of ballistic water droplets in lagoon/spray.js. The geometry is keyed to the revised bowls and weirs."""
import bpy
from math import sin, cos, tau, sqrt
from random import Random
import numpy as np

def simulation(mat):
    nt=bpy.data.node_groups.new('Ballistic arcs • slow motion','GeometryNodeTree')
    nt.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    nt.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    def make(type,x,y):
        n=nt.nodes.new(type)
        n.location=(x,y)
        return n
    def read(attr,x,y):
        n=make('GeometryNodeInputNamedAttribute',x,y)
        n.data_type='FLOAT'
        n.inputs['Name'].default_value=attr
        return n.outputs['Attribute']
    def expr(op,a,b,x,y):
        n=make('ShaderNodeMath',x,y)
        n.operation=op
        for arg,inp in zip([a,b],n.inputs):
            if isinstance(arg,(float,int)):inp.default_value=arg
            else:nt.links.new(arg,inp)
        return n.outputs[0]
    base=make('NodeGroupInput',720,700)
    moved=make('GeometryNodeSetPosition',1180,680)
    final=make('NodeGroupOutput',1460,680)
    nt.links.new(base.outputs[0],moved.inputs[0])

    seconds=make('GeometryNodeInputSceneTime',-1480,420).outputs['Seconds']
    phase=read('phase',-1090,20)
    elapsed=expr('MULTIPLY',seconds,read('rate',-1480,160),-1170,420)
    u=expr('FRACT',expr('ADD',phase,elapsed,-900,400),0,-685,380)
    dt=expr('SUBTRACT',u,phase,-435,365)
    distance=expr('SUBTRACT',1,expr('ADD',phase,u,-435,30),-220,30)
    # h(t) - h(phase) = 4H (t-phase) (1-phase-t)
    scale=expr('MULTIPLY',distance,read('height4',-220,-245),20,45)
    scale=expr('ADD',scale,read('fall',10,-362),287,24)
    offset=make('ShaderNodeCombineXYZ',925,220)
    for j,source in enumerate([read('de',15,610),read('dn',15,360),scale]):
        nt.links.new(expr('MULTIPLY',dt,source,540,560-j*245),offset.inputs[j])
    nt.links.new(offset.outputs[0],moved.inputs['Offset'])
    # Flowing droplets use a shared smooth mesh. Turning along the trajectory
    # preserves reflectance highlights at the crown. No per-drop subdivision.
    radius=read('diameter_m',-978,-632)
    age=expr('MULTIPLY',u,2.,-702,-522)
    rel=expr('SUBTRACT',1.,age,-485,-603)
    height=expr('MULTIPLY',rel,read('height4',-742,-876),-212,-792)
    height=expr('ADD',height,read('fall',-397,-1057),57,-896)
    vec=make('ShaderNodeCombineXYZ',582,-748)
    for j,source in enumerate([read('de',236,-494),read('dn',236,-688),height]):
        nt.links.new(source,vec.inputs[j])
    align=make('FunctionNodeAlignRotationToVector',915,-708);align.axis='Z'
    nt.links.new(vec.outputs[0],align.inputs['Vector'])
    # Width changes slightly as the stream atomises. Elongation dies at the apex.
    r=expr('MULTIPLY',radius,.5,-440,-409)
    amp=expr('ABSOLUTE',rel,0.,-164,-374)
    stretch=expr('ADD',expr('MULTIPLY',amp,1.66,85,-255),1.018,278,-267)
    speed=make('ShaderNodeCombineXYZ',971,-286)
    nt.links.new(r,speed.inputs[0]);nt.links.new(r,speed.inputs[1])
    nt.links.new(expr('MULTIPLY',stretch,r,584,-226),speed.inputs[2])
    mesh=make('GeometryNodeMeshIcoSphere',838,1191)
    mesh.inputs['Radius'].default_value=1.;mesh.inputs['Subdivisions'].default_value=2
    norm=make('GeometryNodeSetShadeSmooth',1070,1196)
    norm.inputs['Shade Smooth'].default_value=True
    nt.links.new(mesh.outputs[0],norm.inputs[0])
    wet=make('GeometryNodeSetMaterial',1298,1196)
    nt.links.new(norm.outputs[0],wet.inputs[0]);wet.inputs['Material'].default_value=mat
    instances=make('GeometryNodeInstanceOnPoints',1640,692)
    for a,b in [(moved.outputs[0],'Points'),(wet.outputs[0],'Instance'),
                (align.outputs[0],'Rotation'),(speed.outputs[0],'Scale')]:
        nt.links.new(a,instances.inputs[b])
    # Output a real surface for both ray tracing and the evaluated mesh check.
    # Fields are still on the editable source mesh in the .blend file.
    baked=make('GeometryNodeRealizeInstances',1931,696)
    nt.links.new(instances.outputs[0],baked.inputs[0])
    final.location=(2196,697)
    nt.links.new(baked.outputs[0],final.inputs[0])
    nt['Apex expression']='offset = 0.5 g T² u(1-u) + u Δz'
    return nt


def add_spray(s):
    collection = bpy.data.collections.new('Fountain spray • droplets')
    s.collection.children.link(collection)
    mat = bpy.data.materials.new('Aerated water • spray')
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.578, .751, .85, 1)
    bsdf.inputs['Roughness'].default_value = .135
    bsdf.inputs['IOR'].default_value=1.333
    bsdf.inputs['Transmission Weight'].default_value=.34
    bsdf.inputs['Coat Weight'].default_value=.34
    bsdf.inputs['Coat Roughness'].default_value=.09
    bsdf.inputs['Emission Color'].default_value = (.72, .911, .992, 1)
    bsdf.inputs['Emission Strength'].default_value = .16
    mat.cycles.emission_sampling='NONE'
    mat.diffuse_color = (.74, .92, 1, 1)
    rng = Random(170123)
    uniform = rng.uniform
    objects = []
    sim=simulation(mat)
    for main, name, east, north, wl in [
            (1, 'Academic Fountain • droplets', 117.88, -41.98, -.331),
            (0, 'Wang Center • droplets', 223.4, 34.66, -3.986),
            (2, 'Cascade • rebound', 117.88, -41.98, 0.)]:
        verts, diameters, dynamics = [], [], []

        def stream(x,z,dx,dz,height,count,spread,radius,base=.381,fall=-.156,style='core'):
            for _ in range(count):
                a=uniform(0,tau)
                f=rng.random()
                outward=spread*rng.random()**1.96
                core=style=='core'
                h=height*(uniform(.47,1.067) if core else uniform(.956,1.038) if style=='arc' else uniform(.31,1.13))
                dt=(sqrt(2*h/9.81)+sqrt(2*max(.0001,h-fall)/9.81))
                dy=4.905*dt*dt
                vx=dx+cos(a)*outward+.055*dt**2
                vz=dz+sin(a)*outward
                dynamics.append((f,.42/dt,dy,vx,-vz,fall))
                r=uniform(.0033,.0162) if core else uniform(.0024,.0087) if style=='arc' else uniform(.0022,.0103)
                # The mesh records position at zero time for every seed.
                # The node group above evaluates all remaining frames.
                verts.append((x+uniform(-radius,radius)+f*vx,-z+uniform(-radius,radius)-f*vz,
                              base+dy*f*(1-f)+f*fall))
                diameters.append(r*(1.16 if core else 1.25 if style=='arc' else 1.11))
        if main==2:
            co,sn=.8091,-.5877
            for i,(u,y,w) in enumerate([(32.436,-.521,.63),(48.754,-.953,.937),(56.793,-1.419,.92),
                    (64.728,-1.871,.937),(72.471,-2.339,.945),(85.501,-2.857,.94),(88.562,-3.467,1.39)]):
                for k in range(63):
                    v=uniform(-w,w)
                    x,z=co*u-sn*v,sn*u+co*v
                    stream(x,z,co*.21,sn*.21,uniform(.032,.149),23,.198,.046,y,0,'foam')
        else:
            if main:
                for j in range(4):
                    a=j*tau/4+.151
                    x,z=cos(a),sin(a)
                    # Four fans. The preliminary spout divides into five
                    # parallel threads before it breaks into beads.
                    for nozzle in range(-2,3):
                        lateral=nozzle*.0146
                        stream(x*2.673-z*lateral,z*2.673+x*lateral,
                          -1.92*x-z*lateral*1.295,-1.92*z+x*lateral*1.295,
                          1.966+.135*cos(j*2.06)-.034*abs(nozzle),596,.112,.0076,.477,-.25,'arc')
            n=8 if main else 12
            d=.084 if main else .438
            k=.58 if main else 1.07
            for j in range(n):
                a=tau*j/n
                stream(d*cos(a),d*sin(a),k*cos(a),k*sin(a),
                    uniform(2.97,3.57) if main else uniform(1.53,2.082),
                    2194 if main else 1040,1.22 if main else .73,.044,.381 if main else .215,-.157 if main else 0.)
            stream(0,0,.21,.02,3.82 if main else 3.426,3612,1.78 if main else .945,.064,.399 if main else .212,-.183 if main else 0.)
            for _ in range(192):
                a=uniform(0,tau)
                d=uniform(.47,1.601 if main else 1.954)
                stream(cos(a)*d,sin(a)*d,uniform(-.22,.217),uniform(-.21,.23),uniform(.024,.179),23,.217,.018,
                       .226+.026*d*d if main else .226,0,'foam')
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], [])
        mesh.materials.append(mat)
        mesh.update()
        attr=mesh.attributes.new('diameter_m','FLOAT','POINT')
        attr.data.foreach_set('value',np.array(diameters,'f4'))
        data=np.array(dynamics,'f4')
        for j,field in enumerate(['phase','rate','height4','de','dn','fall']):
            attr=mesh.attributes.new(field,'FLOAT','POINT')
            attr.data.foreach_set('value',data[:,j].copy())
        obj = bpy.data.objects.new(name, mesh)
        obj.location = (east, north, wl)
        collection.objects.link(obj)
        obj.modifiers.new('Flight • 0.42×','NODES').node_group=sim
        obj['Drop count']=len(verts)
        obj['Time scale']=.42
        objects.append(obj)
    for obj in s.objects:
        if obj.name.startswith('Fountain • frozen spray'):
            obj.hide_render=True
            obj.hide_viewport=True
            obj['Replacement']='Animated droplet seeds in Fountain spray'
        if obj.name.split('.')[0] in ['Fountain • pressurized streams']:
            # Use the 86 longitudinal samples and 10–13 section segments
            # authored on each branch. Avoid rebuilding isolated subdivision
            # patches for every thread of the five-spout fans on each frame.
            obj.data.polygons.foreach_set('use_smooth',[True]*len(obj.data.polygons))
            for m in obj.data.materials:
                bs=m.node_tree.nodes.get('Principled BSDF')
                if not bs:continue
                bs.inputs['Transmission Weight'].default_value=.21
                bs.inputs['IOR'].default_value=1.333
                bs.inputs['Roughness'].default_value=.19
    return objects
