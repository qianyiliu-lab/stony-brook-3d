"""In-memory book bounce fixture using the existing animated prop transform.
The cover, boards, convex leaves and gutters have the same dimensions as
people.js. Ink marks in this isolated lighting test are simple abstract lines.
"""
import math,numpy as np,bpy
import memory_stage as stage

def colour(name,rgb,rough=.707):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1.)
    p.inputs['Specular IOR Level'].default_value=.271
    p.inputs['Roughness'].default_value=rough
    return m
def mount(scene,body):
    prop=next((c for c in body.children if c.name.startswith('Open textbook')),None)
    if prop is None:return None
    vertices=[];faces=[];slots=[]
    def face(a,b,c,d,kind):
        n=len(vertices);vertices.extend([a,b,c,d])
        faces.extend([(n,n+1,n+2),(n,n+2,n+3)])
        slots.extend([kind,kind])
    for s in (-1,1):
        sn=math.sin(s*.22);cs=math.cos(.22)
        def vertex(x,y,z):
            return (x*cs-y*sn,x*sn+y*cs,z)
        def board(x0,x1,y0,y1,z0,z1,kind):
            p=[vertex(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)]
            for i,j,k,h in [(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]:
                face(p[i],p[j],p[k],p[h],kind)
        board(s*.059-.0595,s*.059+.0595,-.013,-.009,-.092,.092,0)
        board(s*.058-.0565,s*.058+.0565,-.0089,.001997,-.0885,.0885,1)
        def paper(x,z,dh=0.):
            return vertex(x+s*.058,.002+.007*math.cos(math.pi*x/.113)+dh,z)
        for i in range(24):
            x=-.0565+.113*i/24;u=x+.113/24
            face(paper(x,-.0885),paper(x,.0885),paper(u,.0885),paper(u,-.0885),1)
        for i,z in enumerate(np.linspace(-.074,.07,37)):
            if i in (0,1,8,19,20,30):continue
            length=.0843-.0041*math.cos(i*.661)
            if i in (7,18,29):length*=.61
            for j in range(12):
                x=-.043+length*j/12;u=x+length/12
                face(paper(x,z,.000052),paper(x,z+.000395,.000052),paper(u,z+.000395,.000052),paper(u,z,.000052),2)
        for j in range(12):
            x=-.043+.065*j/12;u=x+.065/12
            face(paper(x,-.076,.00006),paper(x,-.0749,.00006),paper(u,-.0749,.00006),paper(u,-.076,.00006),2)
    data=stage.mesh('Study prop',stage.axis(vertices),faces)
    for name,rgb in [('Linen cover',(.087,.046,.021)),('Cotton paper',(.792,.731,.578)),('Print',(.109,.115,.107))]:
        data.materials.append(colour(name,rgb))
    data.polygons.foreach_set('material_index',np.array(slots,dtype=np.int32))
    data.polygons.foreach_set('use_smooth',np.zeros(len(slots),bool))
    obj=bpy.data.objects.new('Study prop | paper',data)
    scene.collection.objects.link(obj);obj.parent=prop
    bpy.context.view_layer.update()
    return prop
