"""North walk roof and circulation survey. No generated imagery as a texture.
Run from the campus directory with Python after north_references.py.
"""
from pathlib import Path
import json,sys,math,numpy as np
root=Path(__file__).resolve().parents[1]
here=Path(__file__).resolve().parent
sys.path[:0]=[str(root),str(root/'lidar/dep'),str(here)]
from relief.field import dem,offset
from north_references import views
from shapely.geometry import Polygon
import shapely
names={'chem':60911995,'phys':60912003,'math':60912002,'sim':289263333,'frey':60911996,'ess':54722289,
       'harr':60912004,'rec':551685386,'van':60912005}
bmap={b['id']:b for b in json.loads((root/'campus.json').read_text(encoding='utf-8'))['b'] if b['id'] in names.values()}
if not (here/'north.npz').exists():
    import laspy
    from pyproj import Transformer
    trans=Transformer.from_crs(6347,4326,always_xy=True)
    points=[]
    with laspy.open(root/'lidar/raw/u_6570053000.las') as src:
        for part in src.chunk_iterator(970_000):
            mask=(part.x>657634)&(part.x<658103)&(part.y>4530898)&(part.y<4531388)&~np.isin(part.classification,[7,18])&(part.withheld==0)
            lon,lat=trans.transform(part.x[mask],part.y[mask])
            x=(lon+73.123)*84230
            z=(40.915-lat)*111055
            y=part.z[mask]-offset
            points.append(np.asarray([x,y,z,part.intensity[mask],part.classification[mask]],np.float32))
    np.savez_compressed(here/'north.npz',points=np.concatenate(points,axis=1))
x,y,z,strength,classification=np.load(here/'north.npz')['points']
def building(k):
    return bmap[names.get(k,k)]
def local(b,angle=None):
    if isinstance(b,(str,int)):b=building(b)
    Q=np.asarray(b['p']);dx,dz=np.diff(np.vstack([Q,Q[:1]]),axis=0).T
    a=np.angle(dx+1j*dz)
    theta=np.angle(np.dot(np.exp(4j*a),np.hypot(dx,dz)))/4 if angle is None else angle
    c,s=math.cos(theta),math.sin(theta)
    q=(Q-[b['x'],b['z']])@np.array([[c,-s],[s,c]])
    u=(x-b['x'])*c+(z-b['z'])*s
    v=(z-b['z'])*c-(x-b['x'])*s
    return q,u,v,theta
def relative(k,u,v,angle=None):
    b=building(k)
    a=local(k,angle)[3]
    c,s=math.cos(a),math.sin(a)
    return b['x']+u*c-v*s,b['z']+u*s+v*c
def points(k,angle=None,margin=-.6):
    q,u,v,a=local(k,angle)
    if margin is None:return u,v,y
    inside=shapely.contains_xy(Polygon(q).buffer(margin),u,v)
    return u[inside],v[inside],y[inside]
def profile(k,areas,angle=None,margin=None):
    u,v,H=points(k,angle,margin)
    for m in areas:
        l,r,z,e,h0=m[:5]
        roi=(u>l)&(u<r)&(v>z)&(v<e)&(H>=h0)
        if len(m)>5:roi&=H<m[5]
        if not roi.any():print('empty');continue
        print(len(u[roi]),np.round(np.percentile(u[roi],[2,98]),2),np.round(np.percentile(v[roi],[2,98]),2),np.round(np.percentile(H[roi],[10,50,90]),2))
def grade(k,coords,angle=None):
    for u,v in coords:
        x,z=relative(k,u,v,angle)
        print(f'({u:.2f},{v:.2f}) [{x:.2f}, {z:.2f}] y={dem(x,z):.3f}')
def table(k,l,r,v,V,s=2,angle=None,percentile=55,low=1.4):
    from scipy.stats import binned_statistic_2d
    u,z,H=points(k,angle,None)
    pick=(u>=l)&(u<r)&(z>=v)&(z<V)&(H>=low)
    us=np.arange(l,r+s*.5,s);vs=np.arange(v,V+s*.5,s)
    grid=binned_statistic_2d(z[pick],u[pick],H[pick],bins=[vs,us],
        statistic='median' if percentile==50 else lambda a:np.percentile(a,percentile)).statistic
    print('  v/u '+' '.join('%4.0f'%x for x in us[:-1]))
    for i,row in enumerate(grid):print('%5.1f '%vs[i]+' '.join('    ' if np.isnan(t) else '%4.1f'%t for t in row))
def overlay(k,angle=None,margin=9):
    from scipy.signal import find_peaks
    from scipy.ndimage import gaussian_filter1d
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.transforms import Affine2D
    from PIL import Image
    b=building(k);q,u,v,a=local(k,angle)
    inner=shapely.contains_xy(Polygon(q).buffer(-.962),u,v)
    test=(u>q[:,0].min()-margin)&(u<q[:,0].max()+margin)&(v>q[:,1].min()-margin)&(v<q[:,1].max()+margin)
    n,t=np.histogram(y[inner],bins=np.arange(-14,49,.08))
    n=gaussian_filter1d(n.astype(float),1.1)
    ii=find_peaks(n,height=10,distance=5)[0]
    print(k,'angle',round(float(a),8),'roof candidates',[(round(float(t[i]+.04),2),int(n[i])) for i in ii],flush=True)
    fig,axes=plt.subplots(1,2,figsize=(20,9.5))
    g=axes[0]
    s=8 if k in ('math','sim') else 5
    g.scatter(u[test],v[test],c=y[test],cmap='turbo',s=s,vmin=b['y']-1,vmax=max(5,np.percentile(y[inner],99.6)))
    g=axes[1]
    area='east' if k in ('chem','frey','rec','van') else 'lower' if k in ('ess',) else 'west'
    img=Image.open(here/('north/top_'+area+'.jpg'))
    x0,z0,H=views[area];cx=x0-b['x'];cz=z0-b['z']
    g.imshow(img,extent=(cx-H,cx+H,cz+H,cz-H),transform=Affine2D().rotate(-a)+g.transData)
    for g in axes:
        g.plot(*np.vstack([q,q[0]]).T,lw=.785,c='#f40046')
        for i,(A,B) in enumerate(zip(q,np.roll(q,-1,axis=0))):
            if np.linalg.norm(B-A)<2.6:continue
            g.text(*(A+B)*.5,str(i),fontsize=8.5,color='black',ha='center',va='center',bbox=dict(facecolor='yellow',alpha=.78,edgecolor='none',pad=.45))
        g.set_aspect(1)
        g.set_xlim(q[:,0].min()-margin,q[:,0].max()+margin);g.set_ylim(q[:,1].max()+margin,q[:,1].min()-margin)
        g.grid(alpha=.267)
    fig.tight_layout()
    fig.savefig(here/('north/'+k+'_plan.jpg'),dpi=102)
    plt.close()
if __name__=='__main__':
    for name in (sys.argv[1:] or list(names)):overlay(name)
