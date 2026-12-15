"""Probe the base actor's eye surfaces in the actual macro camera frustum."""
import sys, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from mathutils.bvhtree import BVHTree
from study import *
for label in args.shots:
    i=int(re.search(r'\d+',label)[0]); f=int(label.split('@')[1])
    s,body,rig=setup(i,f)
    camera_lighting(s,body,rig,i,label)
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    obj=body.evaluated_get(graph)
    tree=BVHTree.FromObject(body,graph)
    cam=obj.matrix_world.inverted()@s.camera.matrix_world
    print('Shot',i,f,flush=True)
    origin=cam.translation
    def sample(x,y):
        row=Vector(((x-376.)/752.,(235.-y)/752.,-s.camera.data.lens/36.))
        vec=(cam.to_3x3()@row).normalized()
        hits=[]
        pos=origin
        for depth in range(6):
            point,n,j,dist=tree.ray_cast(pos,vec)
            if point is None:break
            poly=obj.data.polygons[j]
            fac=obj.data.color_attributes[motion.MASK].data[poly.vertices[0]].color
            label='I' if fac[3]>.9 else 'S' if fac[0]>.9 else 'L' if fac[2]>.3 else '?'
            if n.dot(vec)>0.:label=label.lower()
            hits.append((label,round(float((point-origin).length)*1000,3),j))
            pos=point+vec*.000012
        return hits
    for u,v in [(526,274),(536,280),(545,284),(550,284),(516,281),(538,290)]:
        print(u,v,sample(u,v),flush=True)
    for y in range(258,303,3):
        print(y,''.join(sample(x,y)[0][0] for x in range(464,623,2)),flush=True)
