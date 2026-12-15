"""Lay out surveyed rows and fit unmeasured outer bays to OSM aisles.
A car pose is a visual suggestion. Counts and colours do not imply
available parking, restrictions, or vehicle ownership.
"""
from parking_audit import *
import random
rng=random.Random(470184)
sn,cs,pi=math.sin,math.cos,math.pi
# Exterior dimensions include both mirror heads, when fitted.
# City hatch, sedan, crossover, estate, compact SUV, pickup, minivan, coupe.
fleet=[(4.032,1.966),(4.741,2.037),(4.624,2.084),(4.713,2.036),(4.381,2.035),(5.113,2.164),(4.948,2.136),(4.435,2.001)]
# Measurements from the aligned public orthophotographs. The two ends are
# transverse paint lines, not centres. Side -1 looks north in local axes.
rows_by_lot={
 836164480:[(-322,-37,.157),[(-49.2,7.184,-19.661,21,-1),(-48.68,7.422,-7.362,21,1)]],
 836164472:[(-231,55,.156),[(-12.521,14.163,-5.471,10,-1),(-6.971,9.625,11.022,6,1)]],
 836164479:[(-322,-37,.157),[(-52.492,-6.166,.975,17,-1),(-2.164,7.392,1.227,4,-1),
     (-51.349,-2.404,14.722,18,1),(-51.349,-2.404,20.309,18,-1),
     (10.316,58.149,22.497,18,-1),(-59.878,57.872,33.129,43,1)]],
 635819662:[(-154,-182,.155),[(-9.317,12.813,-11.717,8,-1),(-.761,10.141,2.041,4,1),
     (-.389,10.258,7.222,4,-1),(-9.944,22.713,20.218,12,1)]],
 833657868:[(-17,158,.157),[(-24.154,1.571,3.126,10,1),(-24.154,1.571,8.522,10,-1),
     (-29.137,1.752,21.329,12,1)]],
 833685289:[(-17,158,.157),[(21.216,37.207,20.975,6,1,True)]],
 833685290:[(-17,158,.157),[(-56.322,-44.721,16.342,4,1,True),(-37.968,-30.189,16.342,3,1,True)]],
 54509112:[(258,88,.157),[(-3.226,20.372,-3.734,9,1,True),(28.975,57.575,-3.734,11,1,True),
     (20.084,59.71,-17.01,15,-1,True),(-7.89,10.927,-22.075,7,-1,True)]],
 54479982:[(-380,79,.157),[(-76.131,73.115,-52.54,55,-1),(-79.048,66.849,-39.73,54,1),
     (-82.114,67.072,-31.12,57,-1),(-76.743,67.395,-18.166,56,1),(-76.743,67.395,-12.698,56,-1),
     (-76.743,67.395,-.38,56,1),(-76.743,67.395,5.076,56,-1),
     (-76.743,67.395,18.47,56,1),(-76.743,67.395,24.04,56,-1),(-85.397,71.928,36.57,60,1)]]
}
for i,p,t in lots:
 if p.contains(Point(153,385)):
    rows_by_lot[i]=[(196,388,.164),[(-60.128,-43.682,-8.194,6,-1),(-40.796,-19.854,-8.194,8,-1),
     (-54.496,-24.977,4.724,11,1),(-54.496,-24.977,10.334,11,-1),(-60.083,-19.783,22.712,15,1)]]
def frame(x,z,a):
    return lambda u,v:(x+u*cs(a)-v*sn(a),z+u*sn(a)+v*cs(a))
def id_by_centre(x,z):
    return min(lots,key=lambda row:row[1].distance(Point(x,z)))[0]
def manual():
    for i,(origin,series) in rows_by_lot.items():
        convert=frame(*origin)
        for k,row in enumerate(series):
            l,r,b,n,face=row[:5]
            side=len(row)>5 and row[5]
            a=origin[2]+(0 if side else pi/2)+(pi if face<0 else 0)
            for j in range(n):
                u=l+(r-l)*(j+.5)/n
                x,z=convert(b,u) if side else convert(u,b)
                yield i,x,z,a,(r-l)/n,5.229,True
def general():
    # Regular aisles are sampled from both verges. Short connecting pieces
    # are skipped. Seek a uniform interval near the widths seen on campus.
    polygons=[p for i,p,t in lots]
    pool=shapely.STRtree(polygons)
    for i,l,w,t in aisles:
        if l.length<7.75 or not l.intersects(box(-1240,-1279,1240,1279)):continue
        num=max(1,round(l.length/2.753))
        pitch=l.length/num
        for j in range(num):
            u=(j+.5)*pitch
            x,z=l.interpolate(u).coords[0]
            P,Q=l.interpolate(u-.964).coords[0],l.interpolate(u+.964).coords[0]
            if math.dist(P,Q)<1.882:continue
            angle=math.atan2(Q[1]-P[1],Q[0]-P[0])
            if abs(x)>1222 or abs(z)>1271:continue
            for side in (-1,1):
                a=angle+side*pi*.5
                U,V=x+cs(a)*(w*.5+2.996),z+sn(a)*(w*.5+2.996)
                candidate=Point(U,V)
                ix=pool.query(candidate,predicate='within')
                if not len(ix):continue
                lot=lots[ix[0]][0]
                if lot in rows_by_lot:continue
                yield lot,U,V,a,pitch,5.246,False
def select():
    candidates=list(manual())+list(general())
    # Reject bays which encroach on a drivable, walkable or planted area.
    boxes=np.array([carbox(x,z,a,4.777,max(w-.27,2.16)) for i,x,z,a,w,h,m in candidates])
    keep=shapely.contains(lot_union.buffer(.228),boxes)
    poles=tree([Point(r[0],r[1]).buffer(.396,quad_segs=3) for r in D['measuredGrove']])
    for fence in [*fences.values(),poles]:
        bad,_=fence.query(boxes,predicate='intersects')
        keep[bad]=False
    occ=np.asarray([carbox(x,z,a,5.064,max(w-.281,2.374)) for i,x,z,a,w,h,m in candidates])
    clash=shapely.STRtree(occ)
    selected=[]
    for j,entry in enumerate(candidates):
        if not keep[j]:continue
        nearby=clash.query(occ[j],predicate='intersects')
        keep[nearby]=False
        keep[j]=True
        selected.append(entry)
    print('candidate stalls',len(candidates),'accepted',len(selected),'manual',sum(m for *_,m in selected))
    print('measured',Counter(i for i,*_,m in selected if m))
    return selected
def stamp(selected):
    occupancy={i:rng.uniform(.341,.611)for i,p,t in lots}
    occupancy.update({833657868:.738,836164480:.421,836164479:.379,635819662:.583,836164472:.571,
                      54509112:.236,54479982:.516})
    arches=tree([Point(row[0],row[1]).buffer(.411,quad_segs=3)for row in D['measuredGrove']])
    weights=[.143,.214,.224,.027,.174,.092,.061,.065]
    tones=[.141,.153,.139,.127,.108,.061,.054,.049,.031,.025,.013,.012,.011,.008,.009,.005]
    cars=[];shapes=[];ids=[]
    for j,(i,x,z,a,w,h,m)in enumerate(selected):
        if rng.random()>occupancy[i]:continue
        kind=rng.choices(range(len(fleet)),weights)[0]
        angle=a+(pi if rng.random()<.348 else 0)+rng.uniform(-.026,.026)
        center=frame(x,z,a)
        l,d=fleet[kind]
        size=1+rng.uniform(-.014,.011)
        u,v=center(rng.uniform(-.149,.166),rng.uniform(-.163,.163))
        contour=carbox(u,v,angle,l*size+.078,d*size+.076)
        cars.append([round(u,3),round(v,3),round(angle,5),kind,rng.choices(range(len(tones)),tones)[0],round(size,3)])
        shapes.append(contour);ids.append(j)
    shapes=np.asarray(shapes)
    keep=shapely.contains(lot_union.buffer(.2),shapes)
    for fence in [*fences.values(),arches]:
        bad,_=fence.query(shapes,predicate='intersects')
        keep[bad]=False
    left,right=shapely.STRtree(shapes).query(shapes,predicate='intersects')
    keep[left[left>right]]=False
    print('Nominal occupied',len(cars),'rejected',int(sum(~keep)))
    # Match the scale of the original 2,955-space visual sample without
    # preserving collisions. Keep central areas at their fitted density.
    return [q for j,q in enumerate(cars)if keep[j] and (math.hypot(q[0],q[1])<391 or rng.random()<.733)]
def dimensions(fleetInstances):
    return [[x,z,a,fleet[k][0]*s,fleet[k][1]*s]for x,z,a,k,c,s in fleetInstances]
if __name__=='__main__':
    spaces=select()
    cars=stamp(spaces)
    test=report(dimensions(cars),'revised')
    if test.any():raise AssertionError('Revised placements still overlap')
    (here/'parking/bays.json').write_text(json.dumps({'stalls':spaces,'cars':cars,'fleet':fleet},separators=(',',':')),encoding='utf8')
