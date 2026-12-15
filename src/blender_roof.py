"""Melville Library rooftop details aligned to the existing GLB and NYS orthophoto."""
import bpy,math,random

def add(s):
    rnd=random.Random(7983)
    coll=bpy.data.collections.new('06B   Melville • mechanical deck')
    s.collection.children.link(coll)
    materials=[]
    for name,col,m in [
        ('weathered zinc',(.33,.36,.39),.54),('cast shadow',(.027,.034,.044),.27),
        ('anodized silver',(.56,.59,.61),.59),('galvanized steel',(.20,.23,.25),.47),
        ('ribbed flue',(.39,.37,.32),.46),('asphalt pad',(.065,.066,.071),.03)]:
        mat=bpy.data.materials.new('Plant   /   '+name)
        mat.use_nodes=True
        mat.diffuse_color=(*col,1)
        nt=mat.node_tree
        b=nt.nodes.get('Principled BSDF')
        b.inputs['Metallic'].default_value=m
        geo=nt.nodes.new('ShaderNodeNewGeometry');geo.location=(-1020,410)
        noise=nt.nodes.new('ShaderNodeTexNoise');noise.location=(-790,410)
        noise.inputs['Scale'].default_value=5
        noise.inputs['Detail'].default_value=6
        nt.links.new(geo.outputs[0],noise.inputs[0])
        mix=nt.nodes.new('ShaderNodeMixRGB');mix.location=(-440,390)
        mix.inputs[1].default_value=(*(v*.47 for v in col),1)
        mix.inputs[2].default_value=(*(v*1.24 for v in col),1)
        nt.links.new(noise.outputs[0],mix.inputs[0])
        nt.links.new(mix.outputs[0],b.inputs['Base Color'])
        nt.links.new(noise.outputs[0],b.inputs['Roughness'])
        materials.append(mat)
    pts=[];faces=[];ids=[]
    def part(v,f,k):
        n=len(pts)
        pts.extend(v)
        faces.extend(tuple(n+i for i in face) for face in f)
        ids.extend([k]*len(f))
    def block(x,y,z,w,d,h,k,a=0):
        c=math.cos(a);t=math.sin(a)
        part([(x+i*w*c-j*d*t,y+j*d*c+i*w*t,z+l*h)for l in (-.5,.5) for i,j in
              [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],
             [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],k)
    def drum(x,y,z,r,h,k,n=20):
        part([(x+r*math.cos(i*math.tau/n),y+r*math.sin(i*math.tau/n),z+j*h)for j in (0,1) for i in range(n)],
            [(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]+[tuple(range(n,2*n))],k)
    def fan(x,y,z,r):
        drum(x,y,z,r,.15,0)
        drum(x,y,z+.15,r*.91,.026,1)
        for i in range(7):
            a=i*math.tau/7
            block(x+r*.38*math.cos(a),y+r*.38*math.sin(a),z+.19,r*.77,r*.18,.02,3,a+.44)
        for i in range(-6,7):
            block(x+i*r*.13,y,z+.224,.029,2*r*math.sqrt(.87-(i*.13)**2),.035,0)
        drum(x,y,z+.24,r*.17,.047,2)
    for side in (-1,1):
        # Original local axes: GLB southeast easting, Blender +Y toward north.
        X=36*side
        for i in range(7):
            y=27-i*9.2
            k=rnd.choice((0,0,4,3))
            block(X,y,.107,5.08,3.91,.19,5)
            block(X,y,2.147,5.01,3.78,.083,k)
            block(X,y,1.93,5.02,3.78,.151,k)
            for si in (-1,1):
                block(X+si*2.32,y,1.04,.11,3.32,1.52,1)
                block(X,y+si*1.79,1.04,4.51,.11,1.49,3)
                for l in range(10):
                    block(X+si*2.41,y,.42+.139*l,.09,3.21,.053,0)
                for l in range(13):
                    block(X-2.07+l*.345,y+si*1.88,1.03,.06,.07,1.49,k)
                block(X+si*2.44,y,1.04,.11,.09,1.53,2)
            if i%3!=1:
                for a in (-1,1):fan(X+.99*a,y,2.18,.87)
            else:
                fan(X-.98,y,2.18,.87)
                block(X+.91,y,2.38,1.66,2.28,.42,3)
                block(X+.91,y,2.60,1.78,2.42,.073,0)
            for e in (-.51,.51):
                block(side*32.54,y+e,.54,2.83,.17,.17,0)
                block(side*34.24,y+e,.75,.83,.23,.28,3)
            for x in (-2.23,2.23):
                block(X+x,y,.20,.24,3.88,.20,3)
        for e in (-.44,0,.44):block(31.19*side+e,-.6,.43,.19,58.45,.18,3 if e else 4)
        for j in range(18):block(31.19*side,-28+j*3.2,.22,1.65,.19,.33,0)
        # Orthophoto shows two transverse vent banks beyond the clerestory.
        for i in range(7):
            x=(i-3)*6.37+side*2.04
            y=side*38.9
            block(x,y,.08,3.18,2.45,.14,5)
            block(x,y,.55,1.52,1.44,.96,0)
            drum(x,y,1.02,.69,.33,1)
            drum(x,y,1.35,.86,.20,4)
            drum(x,y,1.55,.63,.055,0)
        for j in range(7):
            block(side*14.5,-16+j*5.33,1.404,3.19,.082,.087,3)
        for j in range(34):
            block(side*19.83,-20.96+j*1.28,1.191,4.57,.084,.16,3)
        for j in range(15 if side==1 else 0):
            block(0,-19.47+j*2.78,1.409,34.76,.093,.071,3)
    mesh=bpy.data.meshes.new('Air handlers, roof extractors, grilles and access runs')
    mesh.from_pydata(pts,[],faces)
    for mat in materials:mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',ids)
    mesh.update()
    obj=bpy.data.objects.new('Melville   /   roof plant',mesh)
    coll.objects.link(obj)
    obj.location=(23,53,21.8)
    obj.rotation_euler.z=-.157

    # Tonal breakup in lawn areas, where world-space grass mask selects grass.
    nt=bpy.data.materials['Campus ground'].node_tree
    b=nt.nodes.get('Principled BSDF')
    src=b.inputs['Base Color'].links[0].from_socket
    grass=next(n for n in nt.nodes if n.type=='MAP_RANGE')
    geo=nt.nodes.new('ShaderNodeNewGeometry');geo.location=(-1540,-2670)
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.location=(-1270,-2690)
    noise.inputs['Scale'].default_value=.102
    noise.inputs['Detail'].default_value=9
    noise.inputs['Roughness'].default_value=.71
    nt.links.new(geo.outputs[0],noise.inputs[0])
    ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.location=(-1000,-2710)
    nt.links.new(noise.outputs[0],ramp.inputs[0])
    a,bw=ramp.color_ramp.elements
    a.position=.295;a.color=(.54,.67,.49,1)
    bw.position=.70;bw.color=(1.38,1.18,.98,1)
    blend=nt.nodes.new('ShaderNodeMixRGB');blend.location=(520,-1910)
    blend.blend_type='MULTIPLY'
    nt.links.new(grass.outputs[0],blend.inputs[0])
    nt.links.new(src,blend.inputs[1]);nt.links.new(ramp.outputs[0],blend.inputs[2])
    nt.links.new(blend.outputs[0],b.inputs['Base Color'])
