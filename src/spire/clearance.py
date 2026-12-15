"""Check the final isolated GLB exterior against protected public corridors.

Use model intervals behind the lining and occupied elevations. AABB rejection
is followed by clipping of each candidate triangle to the tested box.
"""
from deckfit import CACHE, np, sys, json, triangles

# East, height, south in the Wang frame. Slab and lining allowances are
# deliberately excluded, so this test checks walkway and room intrusions.
regions={
   'lantern':((-18.58,-9.114,-9.06),(14.181,1.241,9.111)),
   # Door lintel starts at floor + 3.359 m. Keep the first 3.18 m unobstructed.
   'gate':((-1.58,-4.831,9.34),(1.58,-1.68,26.69)),
   'water wall':((-11.759,-9.061,9.329),(11.689,-4.986,12.308)),
   'lecture stair':((11.971,-9.029,9.547),(16.208,-4.768,11.788)),
   'east stair':((10.718,-9.051,-8.982),(13.142,-4.929,8.994)),
   'gallery':((-56.668,-9.05,-9.329),(-19.19,1.859,9.184)),
   'upper gallery':((-56.641,-4.775,9.937),(-43.899,1.719,19.491)),
   'lower gallery':((-56.684,-9.013,9.818),(-43.881,-4.969,19.371)),
   'Jasmine seating':((-40.392,-4.782,-22.531),(-19.194,.134,-9.666)),
   # Southern route, including the landing behind the stair and its path
   # across the garden. Test the new exterior meshes, not inherited rails.
   'southern approach':((-3.38,-5.31,18.147),(3.38,-2.009,27.587)),
   'southern treads':((-4.491,-5.621,27.593),(4.491,-2.207,30.286)),
   'paving':((-4.035,-6.246,30.305),(4.035,-2.511,43.531)),
   'west garden path':((-11.318,-6.124,34.676),(-4.036,-2.518,37.033))
}

def hit(poly,lo,hi):
    for sign,box in [(1,lo),(-1,hi)]:
        for k in range(3):
            p=[]
            for i,q in enumerate(poly):
                a=(q[k]-box[k])*sign
                r=poly[i-1]
                b=(r[k]-box[k])*sign
                if (a<0)!=(b<0):
                    p.append(q+a/(a-b)*(r-q))
                if a>=0:
                    p.append(q)
            if not p:return False
            poly=p
    return True

def verify(tag):
    tr=triangles(CACHE/(tag+'.glb'),True)
    mn,mx=tr.min(axis=1),tr.max(axis=1)
    result={}
    for name,(lo,hi) in regions.items():
        t=tr[np.all(mn<hi,axis=1)&np.all(mx>lo,axis=1)]
        q=[s for s in t if hit(s,lo,hi)]
        info=dict(low=lo,high=hi,candidates=len(t),intersections=len(q))
        result[name]=info
        if q:
            a=np.min(q,axis=(0,1)); b=np.max(q,axis=(0,1))
            print(name,len(q),'tris',np.round(a,3),np.round(b,3))
            info['bounds']=[a.tolist(),b.tolist()]
    (CACHE/(tag+'-clearance.json')).write_text(json.dumps(result,indent=2),encoding='utf8')
    count=sum(r['intersections'] for r in result.values())
    print(tag,len(regions),'regions,',len(tr),'triangles on envelope,',count,'intrusions')
    return count

if __name__=='__main__':
    sys.exit(int(bool(verify(sys.argv[1]))))
