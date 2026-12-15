"""Calibrate the stadium-local metre frame with 2024 NYS Long Island LAS.

Run after lidar/download.py and lidar/extract.py. The tracked geometry uses
small derived measurements only. Raw returns remain in arena/analysis.
"""
from pathlib import Path
import math
import sys
import json
import numpy as np
from pyproj import Transformer
from scipy.ndimage import map_coordinates

here = Path(__file__).resolve().parent
base = here.parent
out = here / 'analysis'
out.mkdir(exist_ok=True)
sys.path.insert(0, str(base/'lidar'/'dep'))
import laspy

X0, Z0, a = -109.4775, -431.255, .16013760094
c, s = math.cos(a), math.sin(a)


def local(x, z):
    return (x-X0)*c + (z-Z0)*s, (z-Z0)*c - (x-X0)*s


def world(u, v):
    return X0 + c*u - s*v, Z0 + s*u + c*v


def ortho(i, j):
    return local(X0 + (i-1250)*.1, Z0 + (j-1250)*.1)


def raw_las():
    path = out / 'area.npz'
    if path.exists():
        return np.load(path)
    tx = Transformer.from_crs(4326, 6347, always_xy=True)
    un = Transformer.from_crs(6347, 4326, always_xy=True)
    xy = [tx.transform(-73.123+x/84230, 40.915-z/111055)
          for x,z in [world(u,v) for u in (-285, 155) for v in (-335,124)]]
    lo, bot = np.min(xy, axis=0)
    hi, top = np.max(xy, axis=0)
    partial = []
    for file in (base/'lidar'/'raw').glob('*.las'):
        with laspy.open(file) as src:
            x1, y1, _ = src.header.maxs
            x0, y0, _ = src.header.mins
            if x1<lo or y1<bot or x0>hi or y0>top:
                continue
            print('Reading', file.name, flush=True)
            for p in src.chunk_iterator(500000):
                x, y = np.asarray(p.x), np.asarray(p.y)
                ok = ((x>lo) & (x<hi) & (y>bot) & (y<top) &
                      (p.withheld==0) & (p.classification!=7) & (p.classification!=18))
                if not ok.any():
                    continue
                lon, lat = un.transform(x[ok],y[ok])
                u, v = local((lon+73.123)*84230,(40.915-lat)*111055)
                partial.append(np.column_stack([u,v,p.z[ok],p.classification[ok],p.intensity[ok]]).astype('f4'))
    data = np.concatenate(partial)
    np.savez(path, u=data[:,0], v=data[:,1], y=data[:,2], cls=data[:,3], intensity=data[:,4])
    return np.load(path)


q = raw_las()
u,v = q['u'],q['v']
raw_y = q['y']
datum = np.median(raw_y[(abs(u)<20)&(abs(v)<40)])
y = raw_y - datum
terrain = np.load(base/'lidar'/'grid.npz')['ground']


def ground(U,V):
    x,z=world(U,V)
    x,z=np.broadcast_arrays(x,z)
    points = ((.018+z.ravel()/111055)*3700/.033-.5,(.017+x.ravel()/84230)*3200/.037-.5)
    return map_coordinates(terrain,points,order=1,mode='nearest').reshape(x.shape)-datum


def rows(a,b,d,lo,hi,sideline=True):
    w,t = (u,v) if sideline else (v,u)
    valid = (w>=a)&(w<b)&(t>=lo)&(t<hi)
    w,h = w[valid],y[valid]
    result = []
    for x in np.arange(a,b,d):
        field = h[(w>=x)&(w<x+d)]
        if len(field):
            result.append((float(round(x+d*.5,2)),*[float(round(r,2)) for r in np.percentile(field, [5,50,95,100])]))
    return result


def towers():
    from scipy.spatial import cKDTree
    # Exclude the red elevator cap above the south stair drum.
    m = (abs(u)<90)&(abs(v)<95)&(y>29)&~((u>59)&(u<70)&(v>14)&(v<24))
    points = np.column_stack((u[m],v[m],y[m]))
    order = np.argsort(-points[:,2])
    tree = cKDTree(points[:,:2])
    seen = set()
    groups=[]
    for i in order:
        if i in seen:
            continue
        idx = [j for j in tree.query_ball_point(points[i,:2],8) if j not in seen]
        seen.update(idx)
        p = points[idx]
        if len(p)<5:
            continue
        c = (p.min(0)+p.max(0))*.5
        groups.append(dict(u=float(c[0]),v=float(c[1]),min_y=float(p[:,2].min()),max_y=float(p[:,2].max()),n=len(p)))
    return sorted(groups,key=lambda g:g['u'])


def dubin_fit():
    """Estimate the barrel apex, tangent slope and heading from roof returns.

    The model and residuals describe only this interior subset of the roof,
    not the building envelope or any ground-level positional uncertainty.
    """
    from scipy.optimize import least_squares
    t=.235
    c,s=math.cos(t),math.sin(t)
    x=(u-31.5)*c+(v+243.55)*s
    z=-(u-31.5)*s+(v+243.55)*c
    f=(abs(x)<31)&(abs(z)<46)&(y>12)
    x,z,H=(p[f].astype(float) for p in (x,z,y))
    def residual(theta):
        top,slope,shift,yaw,d=theta
        a=abs(x-shift+z*yaw)
        return top-slope*(a*a-np.maximum(a-d,0)**2)/(2*d)-H
    result=least_squares(residual,[26.7,.45,0,.001,10],loss='soft_l1',f_scale=.10)
    top,slope,shift,yaw,d=result.x
    return dict(n=int(len(x)),height=top,slope=slope,half_barrel=d,
                yaw=t+yaw,center=[31.5+shift*c-.75*s,-243.55+shift*s+.75*c],
                fit_absolute_error_P50_P90_P99=np.percentile(abs(result.fun),[50,90,99]).tolist())


def report():
    print('LAS',len(y),'pitch NAVD88',datum,'project y',datum-43.38)
    sections = dict(west=rows(-64,-32,.25,-39,45),east=rows(34,75,.25,-15,15),
                    north=rows(-118,-55,.25,-8,8,False),south=rows(54,102,.25,3,12,False),
                    press=rows(-29,29,.5,60,68,False),entrance=rows(54,102,.25,-4,4,False),
                    practice=rows(-90,117,.5,-260,-230))
    for key,values in sections.items():
        print(key,' '.join(f'{x:.1f}/{m:.1f}/{p:.1f}' for x,_,m,p,_ in values[::8]))
    print('Towers',[(round(g['u'],1),round(g['v'],1),round(g['max_y'],1),g['n']) for g in towers()])
    print('Dubin',dubin_fit())
    (out/'sections.json').write_text(json.dumps(dict(pitch=float(datum),sections=sections,masts=towers(),dubin=dubin_fit()), indent=1))
    us = np.arange(-80,81,5)
    print('     '+''.join(f'{u:5.0f}' for u in us))
    for r in np.arange(-105,106,10):
        print(f'{r:5.0f}'+''.join(f'{h:5.1f}' for h in ground(us,r)))


if __name__=='__main__':
    report()
