"""Nearest vertical surface below a horizontal ray origin. Re-run with
  node east/witness.cjs
  python east/deviations.py
These are fit residuals, not an independent elevation accuracy estimate.
"""
from profile import *
import numba,math
from matplotlib.path import Path as PolygonPath

@numba.njit
def project(x,y,p):
    # Group measurements into 5m squares, then raycast only intersected cells.
    step=5.
    head=np.full((112,115),-1,np.int32)
    nxt=np.empty(len(x),np.int32)
    X=np.floor((x+90)/step).astype(np.int32)
    Y=np.floor((y+170)/step).astype(np.int32)
    for j in range(len(x)):
        nxt[j]=head[X[j],Y[j]]
        head[X[j],Y[j]]=j
    result=np.full(len(x),-1e5)
    for k in range(len(p)):
        a,b,c=p[k]
        den=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])
        if abs(den)<1.e-8:continue
        for i in range(int((min(a[0],b[0],c[0])+90)/step),int((max(a[0],b[0],c[0])+90)/step)+1):
            for j in range(int((min(a[2],b[2],c[2])+170)/step),int((max(a[2],b[2],c[2])+170)/step)+1):
                m=head[i,j]
                while m!=-1:
                    t=((x[m]-a[0])*(c[2]-a[2])-(y[m]-a[2])*(c[0]-a[0]))/den
                    r=((b[0]-a[0])*(y[m]-a[2])-(b[2]-a[2])*(x[m]-a[0]))/den
                    if t>=0 and r>=0 and t+r<=1.:
                        result[m]=max(result[m],a[1]+t*(b[1]-a[1])+r*(c[1]-a[1]))
                    m=nxt[m]
    return result
def test():
    points=returns().astype('d')
    u,v,h,c,i,n=points[:,points[5]==1.]
    x,z=coord(u,v)
    old=np.full(len(x),-1e5)
    X=np.column_stack((x,z))
    ids={60922552,60922548,834561129,561120847,54509740,836633184}
    for b in meta['b']:
        if b['id'] in ids:
            for outline,H in [(b['p'],b['h']),*b['extra']]:
                mask=PolygonPath(outline).contains_points(X)
                old[mask]=np.maximum(b['y']+H,old[mask])
    tris=np.fromfile(here/'check'/'high.bin',dtype='<f4').astype('d').reshape(-1,3,3)
    tris[:,:,0],tris[:,:,2]=uv(tris[:,:,0].copy(),tris[:,:,2].copy())
    new=project(u,v,tris)
    areas=[
     ('Basic sciences',(abs(u-52.06)<24.)&(abs(v-66.18)<24.)&(h>40)),
     ('Health sciences',(abs(u-110.87)<24.)&(abs(v-124.4)<24.)&(h>81)),
     ('University hospital',((np.hypot(u-148.16,v-190.02)<16)|(np.hypot(u-177.21,v-160.27)<16))&(h>63)),
     ('Pavilion',(u>0)&(u<109)&(v>179)&(v<199)&(h>46)),
     ('MART',(u>16.2)&(u<42.7)&(v>230)&(v<312)&(h>39)),
     ('Parking decks',(((u>46)&(u<171)&(v> -88)&(v< -22))|((u>99)&(u<226)&(v>295)&(v<352)))),
    ]
    all_roofs=areas[0][1].copy()
    for _,mask in areas[1:5]:all_roofs|=mask
    areas.extend([('Combined upper roofs',all_roofs),('Full common footprint',(new>0)&(old>0))])
    def stats(d):
        diff=np.abs(d)
        return dict(zip(('mean','median','p90','p95'),np.round([diff.mean(),*np.percentile(diff,[50,90,95])],3).tolist()))
    report={}
    for name,m in areas:
        mask=m&(new>0)&(old>0)
        report[name]=dict(n=int(mask.sum()),old=stats(old[mask]-h[mask]),new=stats(new[mask]-h[mask]))
        print(name,int(mask.sum()),report[name]['old']['mean'],'->',report[name]['new'])
    path=here/'fit.json'
    path.write_text(json.dumps(report,indent=2),encoding='utf8')
if __name__=='__main__':test()
