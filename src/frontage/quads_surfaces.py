"""LiDAR profiles and orthophotographs along the Psychology / Humanities walk."""
from pathlib import Path
import json,sys,math,numpy as np
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root),str(root/'lidar/dep')]
from relief.field import dem,offset
here=Path(__file__).resolve().parent
indices=(60912001,55675447,55675448,60911990,835679665,54719246)
bmap={b['id']:b for b in json.loads((root/'campus.json').read_text(encoding='utf-8'))['b'] if b['id'] in indices}
if not (here/'quads.npz').exists():
    import laspy
    from pyproj import Transformer
    trans=Transformer.from_crs(6347,4326,always_xy=True)
    points=[]
    with laspy.open(root/'lidar/raw/u_6570053000.las') as src:
        for part in src.chunk_iterator(1_000_000):
            mask=(part.x>658050)&(part.x<658371)&(part.y>4530732)&(part.y<4530983)&~np.isin(part.classification,[7,18])&(part.withheld==0)
            lon,lat=trans.transform(part.x[mask],part.y[mask])
            x=(lon+73.123)*84230
            z=(40.915-lat)*111055
            y=part.z[mask]-offset
            points.append(np.asarray([x,y,z,part.intensity[mask],part.classification[mask]],np.float32))
    np.savez_compressed(here/'quads.npz',points=np.concatenate(points,axis=1))
x,y,z,strength,classification=np.load(here/'quads.npz')['points']
def local(b):
    Q=np.asarray(b['p']);dx,dz=np.diff(np.vstack([Q,Q[:1]]),axis=0).T
    a=np.angle(dx+1j*dz)
    theta=np.angle(np.dot(np.exp(4j*a),np.hypot(dx,dz)))/4
    c,s=math.cos(theta),math.sin(theta)
    q=(Q-[b['x'],b['z']])@np.array([[c,-s],[s,c]])
    u=(x-b['x'])*c+(z-b['z'])*s
    v=(z-b['z'])*c-(x-b['x'])*s
    return q,u,v,theta
if __name__=='__main__':
    from scipy.signal import find_peaks
    from scipy.ndimage import gaussian_filter1d
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.path import Path as M
    from matplotlib.transforms import Affine2D
    from PIL import Image
    for k,b in bmap.items():
        q,u,v,a=local(b)
        inner=M(q).contains_points(np.c_[u,v]);test=M(q).contains_points(np.c_[u,v],radius=-8)
        n,t=np.histogram(y[inner],bins=np.arange(-6,30,.08))
        n=gaussian_filter1d(n.astype(float),1.2)
        ii=find_peaks(n,height=42,distance=4)[0]
        print(b['n'],'roof candidates',[(round(float(t[i]+.04),2),int(n[i])) for i in ii],flush=True)
        fig,axes=plt.subplots(1,2,figsize=(17,8))
        g=axes[0]
        g.scatter(u[test],v[test],c=y[test],cmap='turbo',s=3,vmin=0,vmax=31 if k==60911990 else 17)
        g=axes[1]
        img=Image.open(here/'quads/top.jpg')
        a0=145-b['x'];b0=153-b['z'];H=176.25
        g.imshow(img,extent=(a0-H,a0+H,b0+H,b0-H),transform=Affine2D().rotate(-a)+g.transData)
        for g in axes:
            g.plot(*np.vstack([q,q[0]]).T,lw=.867,c='#e71752')
            for i,(A,B) in enumerate(zip(q,np.roll(q,-1,axis=0))):
                if np.linalg.norm(B-A)<2.5:continue
                g.text(*(A+B)*.5,str(i),fontsize=8.5,color='black',ha='center',va='center',bbox=dict(facecolor='yellow',alpha=.8,edgecolor='none',pad=.5))
            g.set_aspect(1)
            g.set_xlim(q[:,0].min()-6,q[:,0].max()+6);g.set_ylim(q[:,1].max()+6,q[:,1].min()-6)
            g.grid(alpha=.182)
        fig.tight_layout()
        fig.savefig(here/('quads_'+str(k)+'.jpg'),dpi=94)
        plt.close()
