"""Measure parking coverage against project-local OSM polygons and survey.
No external data or imagery is embedded in the released scene.
"""
import sys,json,math
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
sys.path.insert(0,str(root))
import shapely
import numpy as np
from base import paths,nodes,points,Point,LineString,Polygon,box,Counter
D=json.loads((root/'campus.json').read_text(encoding='utf8'))
rows=list(paths())
garages={54509111}
lots=[(i,Polygon(p).buffer(0),t) for i,p,t in rows if t.get('amenity')=='parking' and len(p)>3 and p[0]==p[-1] and i not in garages]
lot_union=shapely.union_all([q for i,q,t in lots])
def road_info(p,t):
    tag=t.get('highway')
    if not tag or t.get('area')=='yes' or t.get('tunnel')=='yes':return
    walk=tag in ['path','footway','cycleway','steps','pedestrian']
    width=2.6 if walk else 6.4 if tag=='service' else 9.5 if tag in ['trunk','primary','tertiary'] else 7.8
    aisle=t.get('service')=='parking_aisle'
    if aisle:width=5
    if t.get('footway')=='sidewalk':width=1.7
    try:width=min(20,max(1,float(t['width'])))
    except Exception:pass
    return (LineString(p),width,walk,aisle)
roads=[(i,*m,t)for i,p,t in rows if (m:=road_info(p,t))]
aisles=[(i,l,w,t)for i,l,w,b,a,t in roads if a]
def tree(values):
    return shapely.STRtree([v.buffer(0) if not v.is_valid else v for v in values])
building_fence=tree([Polygon(b['p'],b['holes']).buffer(.297)for b in D['b']])
tree_fence=tree([Point(x,z).buffer(min(.617,max(.313,h*.031)),quad_segs=3)for x,z,h,*_ in D['trees']])
lamp_fence=tree([Point(x,z).buffer(.337,quad_segs=3)for x,z in D['lamps']])
street_fence=tree([l.buffer(w*.5-.051,quad_segs=3)for i,l,w,b,a,t in roads if not a and not b])
lane_fence=tree([l.buffer(w*.5-.08,quad_segs=3)for i,l,w,b,a,t in roads if a])
path_fence=tree([l.buffer(w*.5-.092,quad_segs=3)for i,l,w,b,a,t in roads if b])
fences=dict(building=building_fence,street=street_fence,aisles=lane_fence,footpath=path_fence,trunk=tree_fence,lamp=lamp_fence)
def carbox(x,z,a,length=4.69,width=1.966):
    c,s=math.cos(a),math.sin(a)
    return Polygon([(x+c*u-s*v,z+s*u+c*v)for u,v in [(-length/2,-width/2),(length/2,-width/2),(length/2,width/2),(-length/2,width/2)]])
def report(cars,label='existing'):
    print(label,len(cars),'vehicles')
    boxes=np.array([carbox(*row[:5]) for row in cars])
    ids=shapely.STRtree(boxes)
    i,j=ids.query(boxes,predicate='intersects')
    print('Intersections',sum(i<j),'pairs')
    errors=np.zeros(len(boxes),dtype=bool)
    errors[i[i!=j]]=True
    for name,mask in fences.items():
        i,j=mask.query(boxes,predicate='intersects')
        print(name,len(np.unique(i)))
        errors[i]=True
    inside=shapely.contains(lot_union.buffer(.253),boxes)
    print('Outside parking polygons',sum(~inside))
    errors[~inside]=True
    print('Any violations',int(sum(errors)))
    return errors
def current():
    return [(x+1.51*math.sin(a),z-1.51*math.cos(a),a,4.42,1.88)for x,z,a in D['cars']]
if __name__=='__main__':
    report(current())
    print('OSM lots',len(lots),'Aisles',len(aisles))
    print('Nominal garage-free lot area',round(lot_union.area),'square metres')
    print('Total aisles length',sum(l.length for i,l,w,t in aisles))
    print('Campus relief extents',[v[:6] for v in D['relief']])
