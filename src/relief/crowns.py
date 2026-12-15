"""Individual tree proxies, estimated from the NY 2024 leaf-off laser returns.

A ground-normalised raster supplies suppressed candidate peaks.  Multi-return
evidence, obstacle-free roots and crown spread are tested on the native pulses.
No species classification or surveyed trunk coordinates are implied.
"""
from survey import *
import json,shapely
from shapely.geometry import Polygon
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from relief.field import meta
rng=np.random.default_rng(228)
def design():
    x,y,z,a,c,ri,n=points()
    h=y-dem(x,z)
    blocks=shapely.union_all([Polygon(b['p'],b['holes']).buffer(0) for b in meta['b'] if -245<b['x']<440 and -245<b['z']<520])
    thaw=Polygon(meta['water'][2]).buffer(.28)
    noPlant=blocks.buffer(1.28).union(thaw).union(shapely.Point(118,42).buffer(7.15)).union(shapely.Point(223.5,-35).buffer(8.6))
    blocked=shapely.contains_xy(noPlant,x,z)
    skeleton=shapely.contains_xy(blocks.buffer(.5),x,z)
    indices=(h>1.55)&(h<38)&~skeleton&(c!=2)
    prim=indices&(ri==1)
    # A small canopy raster. In leaf-off data big open crowns can lack returns
    # over their centre. Fill only tiny voids, preserving independent rows.
    pitch=.5
    ix,iz=(np.rint((v+205)/pitch).astype(np.int32) for v in [x,z])
    chm=np.zeros((1320,1120),dtype=np.float32)
    np.maximum.at(chm,(iz[prim],ix[prim]),h[prim])
    multi=np.zeros_like(chm);np.add.at(multi,(iz[prim],ix[prim]),(n[prim]>1)*1.)
    p90=nd.percentile_filter(chm,91,size=3)
    tmax=nd.maximum_filter(chm,3)
    field=nd.gaussian_filter(.32*tmax+.68*p90,1.65)
    peak=(field==nd.maximum_filter(field,9))&(field>2.5)
    mask=shapely.contains_xy(noPlant,np.arange(chm.shape[1])[None,:]*pitch-205,np.arange(chm.shape[0])[:,None]*pitch-205)
    peak &= ~mask
    cand=np.column_stack(np.where(peak));cand=cand[np.argsort(-field[peak])]
    roots=[]
    XY=np.column_stack([x,z])
    ids=np.flatnonzero(indices)
    tree=cKDTree(XY[ids])
    for i,j in cand:
        X,Z=j*pitch-205,i*pitch-205
        f=field[i,j]
        pp=ids[tree.query_ball_point([X,Z],max(1.65,min(f*.27,4.2)))]
        if len(pp)<6:continue
        height=float(np.percentile(h[pp],98))
        if height<3.05:continue
        ratio=(n[pp]>1).mean()
        spread=float(np.percentile(h[pp],90)-np.percentile(h[pp],12))
        if (ratio<.07 and np.median(a[pp])>280) or spread<height*.115:continue
        if (ratio<.035 and spread<height*.36) or (len(pp)<12 and ratio<.22):continue
        if any((X-rx)**2+(Z-rz)**2<min(7,max(2.5,ht*.18+height*.18))**2 for rx,rz,ht in roots):continue
        roots.append((X,Z,height))
    # Partition the irregular aboveground returns, then derive the two
    # horizontal principal axes from trimmed crown points. Move each stem
    # toward low woody pulses, avoiding buildings and open water.
    roots=np.array(roots)
    dest=cKDTree(roots[:,:2])
    dist,index=dest.query(XY[ids])
    samples=[]
    for k,(X,Z,H) in enumerate(roots):
        p=ids[(index==k)&(dist<np.clip(1.4+.385*H,2.25,10.3))]
        if len(p)<8:continue
        direct=p[h[p]>.36*H]
        if len(direct)<6:continue
        pts=XY[direct]
        if (n[direct]>1).mean()<.04 and np.ptp(np.percentile(h[direct],[15,85])) < .22*H:continue
        center=np.median(pts,axis=0)
        d=np.linalg.norm(XY[p]-center,axis=1)
        wood=p[(h[p]<H*.47)&(d<min(H*.24,3.6))]
        if len(wood)>=6:center=center*.38+np.median(XY[wood],axis=0)*.62
        if np.linalg.norm(center-[X,Z])>min(3,H*.18):center=.55*center+.45*np.array([X,Z])
        if shapely.contains_xy(noPlant,*center):center=np.array([X,Z])
        X,Z=map(float,center)
        if not any(x0<=X<=x1 and z0<=Z<=z1 for x0,z0,x1,z1 in windows):continue
        if any((X-rx)**2+(Z-rz)**2 < (.13*(ht+H)+.72)**2 for rx,rz,ht,*_ in samples):continue
        sigma=np.cov(pts.T);val,vect=np.linalg.eigh(sigma);axis=vect[:,1]
        dims=np.diff(np.percentile((pts-center)@vect,[1,99],axis=0),axis=0)[0]
        H=float(np.percentile(y[direct],99.5)-dem(X,Z))
        if H<2.9 or H>35:continue
        maj,minor=np.clip(dims[::-1]*1.035, np.array([.33,.25])*H+.5,[1.55*H,1.15*H])
        if maj<1.35 and minor<1.43:continue
        # Height/width and vertical foliage concentration are only cues for
        # choosing an available visual profile; these are not botanical IDs.
        top=h[direct]/H
        radial=np.linalg.norm(pts-center,axis=1)
        lean=(np.median(radial[top>.72])+.01)/(np.median(radial[top<.62])+.01) if (top<.62).sum()>8 else 1.
        con=(H>7 and maj/H<.55 and (lean<.74 or ((a[direct]>200).mean()>.40 and lean<.98))) 
        habit='conifer' if con else 'small' if H<6.8 else 'deciduous'
        if con:minor=min(maj,max(minor,maj*.8))
        angle=float(np.arctan2(axis[1],axis[0])+rng.integers(2)*np.pi)
        samples.append([X,Z,H,maj,minor,angle,habit])
    return [[*[round(float(t),3) for t in row[:-1]],row[-1]] for row in samples]
def plot(samples):
    from matplotlib import pyplot as plt
    from matplotlib.patches import Ellipse
    from collections import Counter
    print('N',len(samples),Counter([row[-1] for row in samples]))
    fig,axes=plt.subplots(1,2,figsize=(16,7),gridspec_kw={'width_ratios':[3.2,1]})
    for ax,(x0,z0,x1,z1) in zip(axes,windows):
        for b in meta['b']:ax.fill(*np.transpose(b['p']),color='#e1d4c7')
        for w in meta['water']:ax.fill(*np.transpose(w),color='#b1dae0')
        for x,z,h,w,d,t,kind in samples:
            if not (x0-10<x<x1+10 and z0-10<z<z1+10):continue
            ax.add_patch(Ellipse((x,z),w,d,angle=np.degrees(t),color={'conifer':'#254b50','small':'#ca9229','deciduous':'#619964'}[kind],alpha=.67))
            ax.plot(x,z,'.k',ms=1.65)
        ax.set_xlim(x0,x1);ax.set_ylim(z1,z0);ax.set_aspect(1);ax.grid(alpha=.23)
    fig.tight_layout()
    fig.savefig(root/'relief/trees.png',dpi=80)
if __name__=='__main__':
    samples=design()
    (root/'relief/grove.json').write_text(json.dumps(samples,separators=(',',':')))
    plot(samples)
