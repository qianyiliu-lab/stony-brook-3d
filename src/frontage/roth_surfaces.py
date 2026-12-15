"""Inspect the dorm roofs and walls against NYS 2024 LAS, orthos and source polygons."""
from pathlib import Path
import json,sys,math,numpy as np
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root),str(root/'lidar/dep')]
from relief.field import dem,offset
here=Path(__file__).resolve().parent
indices=(60922577,60922585,60922576,60922579,60922584,60922575)
bmap = {b['id']:b for b in json.loads((root/'campus.json').read_text(encoding='utf-8'))['b'] if b['id'] in indices}
if not (here/'roth.npz').exists():
    import laspy
    from pyproj import Transformer
    trans=Transformer.from_crs(6347,4326,always_xy=True)
    points=[]
    with laspy.open(root/'lidar/raw/u_6570053000.las') as src:
        for part in src.chunk_iterator(1_000_000):
            mask=(part.x>657884)&(part.x<658158)&(part.y>4530493)&(part.y<4530732)&~np.isin(part.classification,[7,18])&(part.withheld==0)
            lon,lat=trans.transform(part.x[mask],part.y[mask])
            x=(lon+73.123)*84230
            z=(40.915-lat)*111055
            y=part.z[mask]-offset
            points.append(np.asarray([x,y,z,part.intensity[mask],part.classification[mask]],np.float32))
    np.savez_compressed(here/'roth.npz',points=np.concatenate(points,axis=1))
x,y,z,strength,classification=np.load(here/'roth.npz')['points']
def planar(b):
    Q=np.asarray(b['p']);dx,dz=np.diff(np.vstack([Q,Q[:1]]),axis=0).T
    a=np.angle(dx+1j*dz)
    theta=np.angle(np.dot(np.exp(4j*a),np.hypot(dx,dz)))/4
    c,s=math.cos(theta),math.sin(theta)
    q=(Q-[b['x'],b['z']])@np.array([[c,-s],[s,c]])
    u=(x-b['x'])*c+(z-b['z'])*s
    v=(z-b['z'])*c-(x-b['x'])*s
    return q,u,v,theta
def analysis(b):
    from matplotlib.path import Path as M
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from scipy.signal import find_peaks
    from scipy.ndimage import gaussian_filter1d
    from matplotlib.transforms import Affine2D
    from PIL import Image
    q,u,v,a=planar(b)
    pick=(u>q[:,0].min()-4)&(u<q[:,0].max()+4)&(v>q[:,1].min()-4)&(v<q[:,1].max()+4)
    slab=M(q).contains_points(np.c_[u,v])
    wall=M(q).contains_points(np.c_[u,v],radius=1.7)^M(q).contains_points(np.c_[u,v],radius=-1.7)
    k=slab&(y>4)
    n,t=np.histogram(y[k],bins=np.arange(-5,24,.08))
    n=gaussian_filter1d(n.astype(float),1.2)
    ii=find_peaks(n,height=35,distance=4)[0]
    print(b['n'], 'roof candidates',[(round(float(t[i]+.04),2),int(n[i])) for i in ii],'ground',np.round(np.percentile(y[pick&(classification==2)],[5,20,50,80,95]),2),'angle',round(a,5),flush=True)
    fig,ax=plt.subplots(2,2,figsize=(17,11))
    def plotq(g,color):
        points=np.vstack([q,q[0]])
        g.plot(*points.T,lw=.6,c=color)
        for i,(a,b) in enumerate(zip(points,points[1:])):
            d=np.linalg.norm(b-a)
            if d<2.5:continue
            g.text(*(a+b)*.5,str(i),fontsize=8.5,color='black',ha='center',va='center',bbox=dict(facecolor='yellow',alpha=.7,edgecolor='none',pad=.5))
        g.set_aspect(1)
        g.set_xlim(q[:,0].min()-4,q[:,0].max()+4);g.set_ylim(q[:,1].max()+4,q[:,1].min()-4)
    g=ax[0,0]
    pts=g.scatter(u[pick],v[pick],c=y[pick],cmap='turbo',s=4,vmin=0,vmax=20)
    plotq(g,'black')
    g=ax[0,1]
    img=Image.open(here/'refs/top.jpg')
    a0=-59-b['x'];b0=393-b['z'];H=170.08
    g.imshow(img,extent=(a0-H,a0+H,b0+H,b0-H),transform=Affine2D().rotate(-a)+g.transData)
    plotq(g,'white')
    for g,h,c in zip(ax[1],[u,v],[v,u]):
        g.scatter(h[wall],y[wall],s=3,c=c[wall],cmap='turbo')
        g.set_xlim(h[pick].min(),h[pick].max());g.set_ylim(-1,21)
        g.set_yticks(np.arange(0,20.5,1));g.grid(alpha=.21)
    fig.tight_layout()
    fig.savefig(here/(b['n'].split()[0].lower()+'_check.jpg'),dpi=104)
    plt.close()
if __name__=='__main__':
    for k in indices:analysis(bmap[k])
