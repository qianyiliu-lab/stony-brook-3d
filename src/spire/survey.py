"""Measure Wang Center roof returns in the same frame as woodland/wang.js.

Use: python spire/survey.py [tiles|plot|ortho]. Cached diagnostics stay in
spire/proof, never in the distribution. NYS ITS, USGS, OpenStreetMap contributors.
"""
import os
for k in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS'):
    os.environ[k] = '1'
import sys, json, pathlib
import numpy as np
from pyproj import Transformer

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
CACHE = HERE/'proof'
CACHE.mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/'lidar'/'dep'))
DECK = CACHE/'returns.npz'
a = 0.157
cs,sn = np.cos(a),np.sin(a)

def local(x,z):
    return (x-277)*cs+(z+93)*sn, (z+93)*cs-(x-277)*sn

def footprint():
    found = next(b for b in json.loads((ROOT/'campus.json').read_text(encoding='utf-8'))['b'] if b['id']==60911998)
    return np.stack(local(*np.asarray(found['p']).T)).T

def solve():
    import laspy
    inv=Transformer.from_crs(6347,4326,always_xy=True)
    e0,n0=Transformer.from_crs(4326,6347,always_xy=True).transform(-73.123+277/84230,40.915+93/111055)
    store=[]
    for path in sorted((ROOT/'lidar'/'raw').glob('u_*.las')):
        with laspy.open(path) as f:
            if any(hi<origin-100 or lo>origin+100 for lo,hi,origin in zip(f.header.mins,f.header.maxs,(e0,n0))):
                continue
            print(path.name,flush=True)
            for p in f.chunk_iterator(750000):
                ex,ny,cls=np.asarray(p.x),np.asarray(p.y),p.classification
                keep=(abs(ex-e0)<100)&(abs(ny-n0)<100)&(cls!=7)&(cls!=18)&(p.withheld==0)
                if not np.any(keep):
                    continue
                lon,lat=inv.transform(ex[keep],ny[keep])
                x,z=local((lon+73.123)*84230,(40.915-lat)*111055)
                ok=(x>=-84)&(x<=82)&(z>=-63)&(z<=46)
                if np.any(ok):
                    store.append(np.stack([x,z,np.asarray(p.z)[keep]-43.38,cls[keep],
                                          np.asarray(p.intensity)[keep],np.asarray(p.number_of_returns)[keep]])[:,ok])
    all=np.hstack(store)
    np.savez_compressed(DECK,points=all)
    print('Retained',all.shape[-1],'points, highest',np.round(all[:,all[2].argmax()],3))
    return all

def returns():
    return np.load(DECK)['points'] if DECK.exists() else solve()

def fit():
    x,z,h,c,i,n=returns()
    dx,dz=abs(x-1.49),abs(z+.67)
    tower=(dx<4.1)&(dz<4.1)&(h>10)
    envelope=tower&((dx>3.1)|(dz>3.1))&(h<23)
    groups=[h[envelope&(abs(h-(11.53+k*1.86))<.75)] for k in range(7)]
    centers=np.array([np.median(a) for a in groups])
    k=np.arange(7)
    spacing,origin=np.polyfit(k,centers,1)
    east=x[envelope]
    south=z[envelope]
    midpoint=lambda a,lo,hi: .5*(np.median(a[abs(a-lo)<.2])+np.median(a[abs(a-hi)<.2]))
    u=midpoint(east,-2,4.92)
    v=midpoint(south,-4.12,2.81)
    target=11.5277+1.8677*k
    legacy=10.22+2.054*k+.461
    info=dict(returns=int(h.size),tower=int(tower.sum()),per_band=[len(q) for q in groups],
              outer_frame_medians=centers.round(4).tolist(),fitted_pitch=spacing,intercept=origin,
              maximum_absolute_residual=float(max(abs(spacing*k+origin-centers))),
              estimated_center=[u,v],center_adjustment=-float(np.hypot(u,v)),
              peak=float(h[tower].max()),top_median=float(np.median(h[tower&(h>30)])),
              comparable_top_frame_mae_before=float(np.mean(abs(legacy-centers))),
              comparable_top_frame_mae_after=float(np.mean(abs(target-centers))))
    (CACHE/'fit.json').write_text(json.dumps(info,indent=2))
    print(json.dumps(info,indent=2))

def plots():
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib import ticker,colors
    x,z,h,c,i,n=returns()
    foot=footprint()
    for name,region,bounds,width,step,dots in [
        ('all',(-80,76,-58,36),(-7.5,8.5),17,5,6),
        ('tower',(-7,7,-7,7),(5,30),8,1,38),
        ('entrance',(-18,18,-13,32),(-6,9),10,2,19),
        ('roofwest',(-79,-9,-39,33),(-3,9),13,4,12),
        ('roofeast',(7,75,-39,32),(-5,6),13,4,12),
    ]:
        l,r,b,t=region
        ok=(x>=l)&(x<=r)&(z>=b)&(z<=t)
        if name=='tower':
            ok &= h>5
        fig,ax=plt.subplots(figsize=(width,width*(t-b)/(r-l)+.3),constrained_layout=True)
        order=np.flatnonzero(ok)[np.argsort(h[ok])]
        ax.set_facecolor('#dfe6e5')
        cmap=plt.colormaps.get_cmap('turbo').copy()
        cmap.set_over('#380060')
        cmap.set_under('#e0d6c9')
        im=ax.scatter(x[order],z[order],s=dots,c=h[order],vmin=bounds[0],vmax=bounds[1],cmap=cmap,linewidths=0)
        ax.plot(*foot.T,color='k',lw=.85)
        if name=='tower':
            for s in (-1,1):
                for q in (-1,1):
                    ax.add_patch(plt.Circle((2.02*s,2.02*q),.205,fill=False,color='#444',lw=.95))
            for m in range(8):
                theta=m*np.pi/4
                xx=np.array([1.65,-1.65])
                ax.plot(xx*np.cos(theta)-3.921*np.sin(theta),xx*np.sin(theta)+3.921*np.cos(theta),color='#444',lw=.75)
        ax.set(xlim=(l,r),ylim=(t,b),xticks=np.arange(np.ceil(l/step)*step,r+1e-3,step),yticks=np.arange(np.ceil(b/step)*step,t+1e-3,step))
        ax.set_aspect('equal')
        ax.grid(alpha=.3,color='#132e55',lw=.7)
        ax.tick_params(axis='x',top=True,labeltop=True)
        fig.colorbar(im,ax=ax,shrink=.9,pad=.02,extend='both')
        fig.savefig(CACHE/f'{name}.png',dpi=110)
        plt.close(fig)
    print('Tower returns over 8 m')
    q=(abs(x)<6)&(abs(z)<6)&(h>8)
    print(np.round(np.stack([x[q],z[q],h[q],i[q]]).T,2))
    print('OSM 60911998')
    for idx,p in enumerate(foot):
        print(idx,*np.round(p,2))

def ortho():
    """Local reference from the NYS public ortho service. Only used to inspect edges."""
    import requests
    tx=Transformer.from_crs(4326,3857,always_xy=True)
    url='https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export'
    x0,y0=tx.transform(-73.123+277/84230,40.915+93/111055)
    w,h=87*1.322,65*1.322
    opts=dict(bbox=f'{x0-w},{y0-h},{x0+w},{y0+h}',bboxSR=3857,imageSR=3857,
              size='2436,1820',format='jpg',f='image')
    req=requests.get(url,params=opts,timeout=55)
    req.raise_for_status()
    assert req.content[:2]==b'\xff\xd8'
    (CACHE/'reference.jpg').write_bytes(req.content)
    (CACHE/'reference.url.txt').write_text(req.url)
    print('NYS ITS orthophoto, for local inspection only',len(req.content))

if __name__=='__main__':
    for arg in sys.argv[1:] or ['plot']:
        {'tiles':solve,'plot':plots,'ortho':ortho,'fit':fit}[arg]()
