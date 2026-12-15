"""Render a 4x4 orthographic foliage atlas in Blender. The source models are CC0.

Columns go from individual leaves to short spurs, branchlets and terminal sprays.
The four rows use two different oak scans, a hand-traced maple and fir needles.
"""
import bpy,math,random
from pathlib import Path
from mathutils import Vector
home=Path(__file__).resolve().parent
src=home/'raw'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.device='CPU'
s.cycles.samples=8
s.cycles.use_denoising=False
s.cycles.transparent_max_bounces=60
s.render.film_transparent=True
s.render.resolution_x=1792
s.render.resolution_y=1792
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.compression=68
s.render.filepath=str(home/'art'/'sprays.png')
s.view_settings.view_transform='Standard'
camera=bpy.data.cameras.new('Orthographic leaves')
camera.type='ORTHO';camera.ortho_scale=4
cam=bpy.data.objects.new('Leaf ortho',camera)
s.collection.objects.link(cam);s.camera=cam
cam.location=(2,2,5)
colors=[]
def emission(name,albedo=None,mask=None,strength=1):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree;ns=nt.nodes
    emit=ns.new('ShaderNodeEmission')
    emit.inputs['Strength'].default_value=strength
    shade=emit.outputs[0]
    if albedo:
        tex=ns.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(src/albedo))
        gray=ns.new('ShaderNodeRGBToBW')
        nt.links.new(tex.outputs[0],gray.inputs[0])
        col=ns.new('ShaderNodeVertexColor');col.layer_name='Incident light'
        mul=ns.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY'
        mul.inputs[0].default_value=1
        nt.links.new(gray.outputs[0],mul.inputs[1]);nt.links.new(col.outputs['Color'],mul.inputs[2])
        nt.links.new(mul.outputs[0],emit.inputs[0])
    if mask:
        gate=ns.new('ShaderNodeTexImage')
        gate.image=bpy.data.images.load(str(src/mask));gate.image.colorspace_settings.name='Non-Color'
        mix=ns.new('ShaderNodeMixShader')
        tr=ns.new('ShaderNodeBsdfTransparent')
        nt.links.new(gate.outputs[0],mix.inputs[0]);nt.links.new(tr.outputs[0],mix.inputs[1])
        nt.links.new(emit.outputs[0],mix.inputs[2])
        shade=mix.outputs[0]
    nt.links.new(shade,ns.get('Material Output').inputs[0])
    colors.append(m)
emission('Maple • scan','MapleLeaf01_1K_BaseColor.png',None,3.52)
for num,gain in [(1,6.37),(2,7.3)]:
    base=f'OakLeaf0{num}_1K_front_'
    emission('Oak • scan '+str(num),base+'BaseColor.png',base+'Opacity.png',gain)
emission('Fir • Poly Haven','fir_tree_01_twig_diff_1k.jpg','fir_tree_01_twig_alpha_1k.jpg',8.40)
emission('Twigs',strength=.19)
# A hand-traced outline on the 512 px preview of the CC0 maple scan.
maple=[(228,417),(183,450),(151,456),(158,450),(112,446),(119,434),(82,426),
       (54,407),(69,393),(40,380),(44,370),(19,333),(42,317),(83,308),(51,270),
       (62,271),(35,208),(58,200),(48,177),(49,145),(63,148),(61,115),(69,114),
       (67,81),(85,58),(123,89),(128,104),(136,96),(152,130),(184,220),
       (183,155),(192,148),(189,104),(203,98),(219,56),(229,61),(253,26),(299,60),
       (304,84),(314,82),(318,110),(328,105),(321,163),(328,160),(313,252),
       (353,198),(366,199),(395,160),(405,168),(426,150),(430,156),(458,146),
       (460,153),(495,141),(479,174),(487,174),(465,231),(435,262),(467,281),
       (445,302),(452,310),(421,335),(429,336),(389,363),(433,382),
       (413,398),(416,404),(393,425),(397,428),(355,448),(321,451),(314,462),
       (273,451),(241,422)]
coords=[];uv=[];shades=[];faces=[];slots=[]
r=random.Random(791)
def point(x,y):return Vector((x,y))
def face(pts,tex,slot,brightness,z):
    start=len(coords)
    coords.extend([(p.x,p.y,z) for p in pts]);uv.extend(tex)
    shades.extend([brightness]*len(pts));faces.append(tuple(range(start,len(coords))));slots.append(slot)
def wood(p,q,radius,z):
    d=(q-p).normalized();l=point(-d.y,d.x)*radius
    face([p-l,q-l*.34,q+l*.34,p+l],[(0,0)]*4,4,1,z)
def blade(row,p,angle,size,width,z,shade):
    d=point(math.cos(angle),math.sin(angle))
    perp=point(d.y,-d.x)
    if row==0:
        outline=[(x/512,1-y/512) for x,y in maple]
        def place(u,v):return p+d*((v-.16)*size*1.24)+perp*((u-.447)*size*width)
    else:
        outline=[(0,0),(1,0),(1,1),(0,1)]
        def place(u,v):return p+d*v*size+perp*(u-.5)*size*width
    xyz=[place(u,v)for u,v in outline]
    if row==3:outline=[(.638+u*.337,.638+v*.338) for u,v in outline]
    face(xyz,outline,row,shade,z)
def shoot(row,col,root,tip,pairs,size,top,main=False):
    """Small branch with an oblique bend, alternating petioles and leaf gaps."""
    axis=tip-root
    side=point(axis.y,-axis.x)
    curvature=r.uniform(-.121,.121)
    def path(t):
        return root+axis*t+side*(curvature*math.sin(math.pi*t))
    trace=4 if main else 2
    for i in range(trace):
        w=(.0067 if main else .0041)*(1.-.52*i/trace)*(.632 if col==3 else 1.)
        wood(path(i/trace),path((i+1)/trace),w,top+.002*i)
    for k in range(2*pairs+1):
        terminal=k==pairs*2
        if not terminal and col>1 and r.random()<.112:continue
        opposite=row in (0,3)
        a=(k//2+.39)/pairs if opposite else (k+.42)/(pairs*2)
        t=1. if terminal else min(.966,.13+.835*a+r.uniform(-.046,.046))
        if main and col>=2 and not terminal and t<.335:continue
        loc=path(t)
        vec=path(t)-path(t-.049)
        tilt=r.uniform(.538,1.392)
        ang=math.atan2(vec.y,vec.x)+(r.uniform(-.28,.28)if terminal else (-tilt if k%2 else tilt))
        width=r.uniform(.408,1.057)
        if row==3:width=r.uniform(.826,1.183)
        total=size*r.uniform(.695,1.112)*(.922+.127*t)
        if terminal:total=size*r.uniform(.981,1.065)
        depth=top+.011+.0026*k
        d=point(math.cos(ang),math.sin(ang))
        normal=point(d.y,-d.x)
        neck=r.uniform(.048,.126)*total if row!=3 else .015*total
        # Preserve a transparent gutter for mip filtering. The maple silhouette
        # extends just beyond its petiole in the source scan.
        for _ in range(26):
            foot=loc+d*neck
            ext=1.135 if row==0 else 1.
            bounds=[foot+(d*b+normal*(.55*width*w))*total for w in (-1,1) for b in (.063,ext)]
            if all(col+.021<x.x<col+.979 and 3-row+.021<x.y<3-row+.98 for x in bounds):break
            total*=.871
        if total<size*.28:continue
        wood(loc,loc+d*(neck+.123*total),max(.00196,total*.012),depth-.001)
        value=r.uniform(.473,.967)+.201*t+.077*int(terminal)
        blade(row,foot,ang,total,width,depth,value)
    return path
for row in range(4):
    for col in range(4):
        origin=point(col+.49,3-row+.038)
        if not col:
            blade(row,origin,math.pi/2,.928,.97,.3,1)
            continue
        if col==1:
            start=origin
            end=point(col+.548,3-row+.574)
            shoot(row,col,start,end,3,.397,.451,True)
            continue
        # Each terminal spray has independent fork and leaflet angles.
        reach=.166 if col==2 else .103
        top=point(col+r.uniform(.425,.596),3-row+(.769 if col==2 else .842))
        stem=shoot(row,col,origin,top,6,reach,.249,True)
        count=6 if col==2 else 9
        for j in range(count):
            right=1 if j%2==0 else -1
            t=(j+.36)/count
            turn=(r.uniform(.191,.386)-.091*t)*right
            start=stem(.084+.758*t)
            up=.151+.21*math.sin(1.2+2.5*t)+r.uniform(-.052,.056)
            bud=point(col+.5+turn,min(3-row+.833,start.y+up))
            depth=.369+j*.067
            side=shoot(row,col,start,bud,4,reach,depth)
            if col==2:continue
            # Extra leaders break up repeated fan silhouettes at a distance.
            for off in (1,-1):
                twig=side(r.uniform(.22,.68))
                pointX=twig.x+right*(r.uniform(.064,.114) if off<0 else r.uniform(-.072,.097))
                pointY=twig.y+off*r.uniform(.082,.179)+.034
                end=point(min(col+.871,max(col+.129,pointX)),min(3-row+.853,max(3-row+.197,pointY)))
                if (end-twig).length<.066:continue
                shoot(row,col,twig,end,3,reach,depth+.017*off)

        if col==3:
            for leader in (0,1):
                drift=r.uniform(-.15,.14)
                start=stem(.19+.224*leader)
                shoot(row,col,start,point(col+.5+drift,3-row+.631+.177*leader),6,reach,.962+.037*leader)
mesh=bpy.data.meshes.new('Optical leaf shapes')
mesh.from_pydata(coords,[],faces)
for m in colors:mesh.materials.append(m)
mesh.polygons.foreach_set('material_index',slots)
mesh.uv_layers.new().data.foreach_set('uv',[q for pair in uv for q in pair])
c=mesh.color_attributes.new(name='Incident light',type='FLOAT_COLOR',domain='POINT')
c.data.foreach_set('color',[q for k in shades for q in (k,k,k,1)])
obj=bpy.data.objects.new('Optical leaf shapes',mesh)
s.collection.objects.link(obj)
bpy.ops.render.render(write_still=True)
