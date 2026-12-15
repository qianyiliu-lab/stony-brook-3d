"""Local geometry appraisal for the Health Sciences skyline, using New York 2024 lidar.
Run from the project folder. No satellite image textures are needed or produced.
"""
from pathlib import Path
import os,sys
here=Path(__file__).absolute().parent
root=here.parent
sys.path.insert(0,str(root))
sys.path.insert(0,str(root/'lidar'/'dep'))
from relief.field import dsm,dem,meta,np,offset,json
from pyproj import Transformer
theta=np.arctan2(23.77,144.42)
cs,sn=np.cos(theta),np.sin(theta)
def coord(u,v):
    return 484.01+u*cs-v*sn,446.26+v*cs+u*sn
def uv(x,z):
    return (x-484.01)*cs+(z-446.26)*sn,(z-446.26)*cs-(x-484.01)*sn
def build():
    import laspy
    cache=here/'check'
    cache.mkdir(exist_ok=True)
    x0,z0=coord(101,123)
    inv=Transformer.from_crs(6347,4326,always_xy=True)
    E,N=Transformer.from_crs(4326,6347,always_xy=True).transform(-73.123+x0/84230,40.915-z0/111055)
    stack=[]
    for path in sorted((root/'lidar'/'raw').glob('u_*.las')):
        with laspy.open(path) as f:
            if any(mx<o-328 or mn>o+328 for mn,mx,o in zip(f.header.mins,f.header.maxs,(E,N))):continue
            print(path.name,flush=True)
            for p in f.chunk_iterator(600000):
                e,n=np.asarray(p.x),np.asarray(p.y)
                keep=(np.abs(e-E)<325)&(np.abs(n-N)<325)&(p.classification!=7)&(p.classification!=18)&(p.withheld==0)
                if not np.any(keep):continue
                lon,lat=inv.transform(e[keep],n[keep])
                u,v=uv((lon+73.123)*84230,(40.915-lat)*111055)
                ok=(u>=-58)&(u<=370)&(v>=-148)&(v<=356)
                if np.any(ok):
                    stack.append(np.array([u,v,np.asarray(p.z)[keep]-offset,p.classification[keep],p.intensity[keep],np.asarray(p.number_of_returns)[keep]])[:,ok])
    pts=np.hstack(stack).astype('f4')
    np.savez(cache/'east.npz',pts=pts)
    print('Saved',len(pts[0]),'points, offset',offset)
    return pts
def returns():
    path=here/'check'/'east.npz'
    return np.load(path)['pts'] if path.exists() else build()
def survey():
    points=returns();u,v,h,c,amp,n=points
    for b in meta['b']:
        a,d=uv(b['x'],b['z'])
        if a<-8 or a>313 or d<-140 or d>350:continue
        m=np.column_stack(uv(*np.asarray(b['p']).T))
        print(b['id'],b['n'],b['y'],round(b['y']+b['h'],2),np.round(m,1).tolist())
    print('bounds',np.round(points.min(axis=1),3),np.round(points.max(axis=1),3))
    plot('contour',-28,334,-93,342,10,4.25,5)
    plot('cores',-6,214,28,258,5,7,12)
    plot('base',-10,197,-15,195,5,6,0,hi=25)
    plot('court',-20,185,136,322,5,6.5,3,hi=66)
def plot(name,l,r,t,b,tick,k=6,cut=0,hi=100):
    import matplotlib as mpl
    mpl.use('Agg')
    import matplotlib.pyplot as plt
    u,v,h,c,i,n=returns()
    m=(u>l)&(u<r)&(v>t)&(v<b)&(n==1)&(h>=cut)&(h<=hi)
    fig,ax=plt.subplots(figsize=((r-l)*k/120,(b-t)*k/120))
    y=ax.scatter(u[m],v[m],s=1.1*k,c=h[m],vmin=cut,vmax=hi,cmap='turbo',lw=0)
    ax.set_xticks(np.arange(np.ceil(l/tick)*tick,r,tick))
    ax.set_yticks(np.arange(np.ceil(t/tick)*tick,b,tick))
    ax.grid(color='#003745',alpha=.4,ls='--',lw=.55)
    ax.tick_params(labelsize=8,top=True,labeltop=True,right=True,labelright=True)
    fig.colorbar(y,orientation='horizontal',pad=.041,shrink=.58,aspect=44)
    ax.set_xlim(l,r);ax.set_ylim(b,t)
    ax.set_aspect('equal')
    fig.savefig(here/'check'/(name+'.png'),bbox_inches='tight',dpi=128,pad_inches=.08)
    plt.close(fig)
if __name__=='__main__':survey()
