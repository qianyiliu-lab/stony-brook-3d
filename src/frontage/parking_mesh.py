"""Clip asphalt to the same barycentric triangles as relief/grade.js.
Only plan geometry and lot identifiers extracted from the project OSM file
are required. The website samples local heights from the active terrain.
"""
from parking_bays import *
from shapely import intersection,contains,intersects,prepare,union_all
import base64
cache=here/'parking'
selection=json.loads((cache/'bays.json').read_text())
covered={v[0] for v in selection['stalls']}
grid=[[-D['R'],-D['R'],D['R'],D['R'],D['step']]]+[v[:5]for v in D.get('relief',())]
major={'Circle Road','John S Toll Drive','John S. Toll Drive','Campus Drive','Engineering Drive','Stadium Road','Shirley Kenny Drive',
       'Gym Road','Lake Drive','Fine Arts Drive','Fine Arts Loop','Lauterbur Drive','Bennetts Road','West Drive','North Loop Road','South Drive'}
# Road widths follow the same normalized OSM tag interpretation as prepare.py.
# Limit detailed access roads to the campus core, excluding public highways.
zone=box(-619,-603,548,612)
local=box(-981,-1110,631,997)
roads_near=[(i,l,w,t) for i,l,w,b,a,t in roads if not b and not a and ((t.get('name')in major and l.intersects(local))or l.intersects(zone))]
def road_envelope():
 pavers=union_all([line.buffer(w*.5,quad_segs=5)for i,line,w,t in roads_near]).intersection(local)
 buildings=union_all([p for p in building_fence.geometries if p.intersects(local)])
 return pavers.difference(buildings).simplify(.044)
def lot_envelope(roads):
 mask=union_all([p for i,p,t in lots if i in covered]).intersection(box(-1247,-1293,1247,1293))
 prepare(mask)
 lines=union_all([g for g in path_fence.geometries if mask.intersects(g)])
 roads2=union_all([g for g in street_fence.geometries if mask.intersects(g)])
 buildings=union_all([g for g in building_fence.geometries if mask.intersects(g)])
 return mask.difference(union_all([roads.buffer(.012),lines,roads2,buildings])).simplify(.036)
def grid_triangles(poly,x0,z0,step):
 # In the regular grid each cell has the dividing edge u+v=1.
 a,b,c,d=poly.bounds
 i=np.arange(math.floor((a-x0)/step),math.ceil((c-x0)/step))
 j=np.arange(math.floor((b-z0)/step),math.ceil((d-z0)/step))
 X,Z=np.meshgrid(i,j)
 L=np.column_stack([x0+step*X.ravel(),z0+step*Z.ravel()])
 T=np.asarray([[[0,0],[0,1],[1,0]],[[1,1],[1,0],[0,1]]])
 return (L[:,None,None,:]+T[None,:,:,:]*step).reshape(-1,3,2)
def polygons(p):
 if p is None or p.is_empty:return
 if p.geom_type=='Polygon':yield p
 if p.geom_type in ('MultiPolygon','GeometryCollection'):
    for a in p.geoms:yield from polygons(a)
def mesh(geometry):
 output=[]
 remain=geometry
 for x0,z0,x1,z1,h in grid[::-1]:
    boundary=box(x0,z0,x1,z1)
    domain=remain.intersection(boundary)
    if domain.is_empty:continue
    remain=remain.difference(boundary)
    for region in polygons(domain):
        if region.area<.005:continue
        cells=grid_triangles(region,x0,z0,h)
        if not len(cells):continue
        candidates=shapely.polygons(cells)
        prepare(region)
        keep=contains(region,candidates)
        if keep.any():output.append(cells[keep])
        trim=intersects(region,candidates)&~keep
        if not trim.any():continue
        overlap=intersection(candidates[trim],region)
        parts=shapely.get_parts(overlap)
        parts=parts[shapely.area(parts)>.004]
        if not len(parts):continue
        # GEOS constrained triangulation also preserves cutouts and holes.
        triangles=shapely.get_parts(shapely.constrained_delaunay_triangles(parts))
        if not len(triangles):continue
        tri=shapely.get_coordinates(triangles).reshape(-1,4,2)[:,:3]
        output.append(tri)
 arr=np.concatenate(output,axis=0)
 mm=np.rint(arr*100).astype(np.int32)
 d=mm[:,1]-mm[:,0];e=mm[:,2]-mm[:,0]
 signed=d[:,0]*e[:,1]-d[:,1]*e[:,0]
 mm[signed>0]=mm[signed>0][:,::-1,:]
 mm=mm[abs(signed)>12]
 uniques,indices=np.unique(mm.reshape(-1,2),axis=0,return_inverse=True)
 indices=indices.reshape(-1,3)
 # Locality improves both delta encoding and GPU vertex caching.
 order=np.lexsort((mm[:,0,1],mm[:,0,0]//300,mm[:,0,1]//3000))
 indices=indices[order].ravel()
 _,first=np.unique(indices,return_index=True)
 remap=np.argsort(first)
 address=np.argsort(remap)
 verts=uniques[remap].astype(np.int32)
 faces=address[indices].astype(np.int32)
 print('mesh',round(geometry.area),len(verts),len(faces)//3,flush=True)
 return verts,faces
def delta(a,stride=1):
 v=np.asarray(a,dtype=np.int32).reshape(-1)
 b=v.copy()
 b[stride:]=v[stride:]-v[:-stride]
 return b
def encode(v):
 buf=bytearray()
 for k in v.tolist():
    x=(k<<1)^(k>>31)
    while x>127:
        buf.append((x&127)|128);x>>=7
    buf.append(x)
 return base64.b64encode(buf).decode('ascii')
def compress_mesh(geometry):
 a,b=mesh(geometry)
 return [a.size,b.size,encode(delta(a,2)),encode(delta(b))]
def steps(lines,minlen=.21):
 for shape in lines:
    if shape.is_empty:continue
    if shape.geom_type=='LineString':
        if shape.length>=minlen:yield [list(x)for x in shape.coords]
    elif hasattr(shape,'geoms'):
        yield from steps(list(shape.geoms),minlen)
def crossings():
 selected=[]
 for key,t in points.items():
    if t.get('highway')!='crossing' or t.get('crossing')in ('unmarked',None):continue
    p=Point(nodes[key]);eligible=[]
    for i,l,w,tags in roads_near:
        d=l.distance(p)
        if d>.378:continue
        station=l.project(p);r1,r2=l.interpolate(max(0,station-1.361)),l.interpolate(min(l.length,station+1.361))
        a=math.atan2(r2.y-r1.y,r2.x-r1.x)
        eligible.append((w,a))
    if not eligible:continue
    w,a=max(eligible)
    if any(math.hypot(p.x-x,p.y-z)<3.2 for x,z,*_ in selected):continue
    selected.append([round(p.x,2),round(p.y,2),round(a,4),w,3.055 if w<8 else 3.663])
 return selected
def markings(pavements,parks):
 cross=crossings()
 holes=union_all([carbox(x,z,a,h+.421,w+1.25) for x,z,a,w,h in cross])
 majorroads=[]
 # Long centre markings are broken at crossings, driveway turnouts and
 # junctions. Twin yellow on broad two-way roads, clear asphalt on aisles.
 for i,l,w,t in roads_near:
    if t.get('name')not in major or t.get('oneway')in ('yes','1')or t.get('highway')=='service':continue
    if t.get('junction') in ('roundabout','circular'):continue
    majorroads.append(l)
 center=union_all(majorroads).intersection(local).difference(holes).simplify(.046)
 endpts=[]
 for l in majorroads:endpts.extend([Point(l.coords[0]),Point(l.coords[-1])])
 junctions=[]
 for p in endpts:
    if sum(x.distance(p)<.73 for x in majorroads)>2:junctions.append(p.buffer(5.36,quad_segs=5))
 if junctions:center=center.difference(union_all(junctions))
 # Low curb runs follow mapped edges in the central precinct. Bevel and
 # transition blocks are built after height sampling on the live mesh.
 near=box(-443,-316,355,443)
 cuts=[holes.buffer(.731)]
 for i,l,w,b,a,t in roads:
    if (a or b)and l.intersects(near):cuts.append(l.buffer(w*.5+.49,quad_segs=4))
 cuts.extend([parks.buffer(.822),union_all([b for b in building_fence.geometries if b.intersects(near)]).buffer(.253)])
 curb=pavements.boundary.intersection(near).difference(union_all(cuts)).simplify(.051)
 return dict(center=list(steps([center])),crossings=cross,curb=list(steps([curb],1.841)))
def roundall(q):
 if isinstance(q,float):return round(q,3)
 if isinstance(q,list):return [roundall(x)for x in q]
 if isinstance(q,dict):return {k:roundall(x)for k,x in q.items()}
 return q
if __name__=='__main__':
 paths=road_envelope()
 stalls=lot_envelope(paths)
 geometry={'lanes':compress_mesh(paths),'parking':compress_mesh(stalls)}
 lines=roundall(markings(paths,stalls))
 print('Crosswalks',len(lines['crossings']),'curbs',len(lines['curb']),'center',len(lines['center']))
 (cache/'asphalt.json').write_text(json.dumps(geometry,separators=(',',':')))
 (cache/'roads.json').write_text(json.dumps(lines,separators=(',',':')))
