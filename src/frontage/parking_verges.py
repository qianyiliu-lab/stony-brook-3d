"""Infer lot curb segments, entry post locations, and roadside drains.

Cadastral certainty is intentionally not claimed. Keep entrances, walkways,
and surveyed tree stems out of even the small accessory geometry.
"""
from parking_mesh import *
from shapely import shortest_line
def line_paint():
    # Do not extend bay markings into the surrounding grass. The rotated
    # rectangle used for occupancy is intentionally shorter than a stripe.
    ground=lot_envelope(road_envelope())
    margin=ground.buffer(-.087,quad_segs=3)
    source={}
    for i,x,z,a,pitch,depth,manual in selection['stalls']:
        center=frame(x,z,a)
        for side in [-1,1]:
            v=side*pitch*.5
            key=tuple(round(e*28)for e in center(0,v))
            if key in source:continue
            source[key]=[center(-depth*.5,v),center(depth*.5,v)]
    segments=shapely.linestrings(list(source.values()))
    prepare(margin)
    keep=contains(margin,segments)
    out=[list(a)for a in np.asarray(list(source.values()))[keep].reshape(-1,4)]
    for part in shapely.get_parts(intersection(segments[~keep],margin)):
        if part.geom_type=='LineString'and part.length>1.255:
            out.append([*part.coords[0],*part.coords[-1]])
    print('Stripe segments',len(segments),len(out),'clipped',sum(~keep))
    return out
def verges():
    major=road_envelope()
    study=box(-466,-338,359,438)
    walked=union_all([l.buffer(w*.5+.738,quad_segs=4)for i,l,w,b,a,t in roads if (a or b)and l.intersects(study)])
    avoid=union_all([major.buffer(1.61),walked,*[p for p in building_fence.geometries if p.intersects(study)]])
    walls=[a for i,p,t in lots if i in rows_by_lot for a in steps([p.boundary.difference(avoid).simplify(.033)],2.83)]
    print('Curb',len(walls),round(sum(LineString(x).length for x in walls)),'m')
    vehicles=tree([carbox(x,z,a,*(q*e for e in selection['fleet'][k])) for x,z,a,k,t,q in selection['cars']])
    trees=tree([Point(x,z).buffer(.463,quad_segs=3)for x,z,*_ in D['measuredGrove']])
    posts=[];drains=[]
    doors=[(i,l) for i,l,w,b,a,t in roads if not b and not a and l.intersects(study)]
    for i,p,t in lots:
        if i not in rows_by_lot:continue
        # Directional signs sit just past one end of the first embankment.
        closest=sorted(doors,key=lambda kv:p.distance(kv[1]))[:5]
        drive=union_all([l for k,l in closest])
        choices=[]
        for a in steps([p.boundary.difference(avoid).simplify(.033)],2.83):
            boundary=LineString(a)
            length=boundary.length
            for end in [0,length-1.631]:
                P=boundary.interpolate(end+.761)
                A=boundary.interpolate(end)
                B=boundary.interpolate(end+1.615)
                dx=B.x-A.x;dz=B.y-A.y
                if math.hypot(dx,dz)<1.551:continue
                angle=math.atan2(dz,dx)
                F=frame(P.x,P.y,angle)
                side=1 if p.contains(Point(*F(0,1)))else -1
                X=Point(*F(0,-.387*side))
                if min([X.distance(drive),X.distance(walked)])<.219:continue
                if any(len(mask.query(X.buffer(.617),predicate='intersects')) for mask in [*fences.values(),trees,vehicles]):continue
                Y=shortest_line(X,drive).coords[-1]
                pitch=math.atan2(Y[1]-X.y,Y[0]-X.x)
                choices.append((X.distance(drive),X.x,X.y,pitch))
                inlet=F(0,side*.492)
                if length>10 and not len(vehicles.query(Point(*inlet).buffer(.518),predicate='intersects')) and all(math.dist(row[:2],inlet)>17.1 for row in drains):
                    drains.append([*inlet,angle])
        if choices:
            low,x,z,a=min(choices)
            posts.append([i,x,z,a])
            print('Pole',i,round(low,2),round(x,2),round(z,2),round(a,2))
    sewer=[]
    for i,l,w,t in roads_near:
        if l.length<46.1 or t.get('highway')=='service' or not l.intersects(study):continue
        for j in np.arange(26.7,l.length-14,77.84):
            A=l.interpolate(j-.442);B=l.interpolate(j+.442)
            a=math.atan2(B.y-A.y,B.x-A.x)
            X=Point(*frame(B.x,B.y,a)(0,1.718))
            if not study.contains(X):continue
            if any(math.dist([X.x,X.y],row[:2])<41.21 for row in sewer):continue
            if any(math.dist([X.x,X.y],row[:2])<6.414 for row in crossings_cache):continue
            sewer.append([X.x,X.y,a])
    print('Drains',len(drains),'covers',len(sewer))
    return roundall(dict(boundary=walls,posts=posts,drains=drains,covers=sewer))
if __name__=='__main__':
    crossings_cache=json.loads((cache/'roads.json').read_text())['crossings']
    (cache/'verges.json').write_text(json.dumps(verges(),separators=(',',':')))
    (cache/'paint.json').write_text(json.dumps(line_paint(),separators=(',',':')))
