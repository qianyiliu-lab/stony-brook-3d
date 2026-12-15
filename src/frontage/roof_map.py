"""Roof shape residuals, showing tree overlaps as well as differences in structures."""
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np,math,shapely
from shapely.geometry import Polygon
from pathlib import Path
import json
here=Path(__file__).resolve().parent
grid=np.fromfile(here/'roof-check.f32',dtype='f4').reshape(2301,2451)
campus=json.loads((here.parent/'campus.json').read_text(encoding='utf8'))['b']
known=[(55675447,.1587192028),(54719325,.163439413),(60912001,.1525929736),(529707497,.149854181),(54719246,.157107493),(60911990,.1597970716)]
fig,axs=plt.subplots(3,4,figsize=(17,12))
for k,(id,angle) in enumerate(known):
    b=next(b for b in campus if b['id']==id)
    ds='science' if id in (54719325,529707497) else 'quads'
    x,y,z,_,cl=np.load(here/(ds+'.npz'))['points']
    sel=shapely.contains_xy(Polygon(b['p'],b['holes']).buffer(-.8),x,z)&(y>2.9)&(cl!=2)
    x,y,z=x[sel],y[sel],z[sel]
    h=grid[np.rint((z-40)*5).astype(int),np.rint((x+190)*5).astype(int)]
    Q=np.asarray(b['p']);A=np.array([[math.cos(angle),-math.sin(angle)],[math.sin(angle),math.cos(angle)]])
    uv=(np.c_[x,z]-[b['x'],b['z']])@A
    q=(Q-[b['x'],b['z']])@A
    for j in range(2):
        ax=axs.flat[k*2+j]
        ax.plot(*np.vstack([q,q[:1]]).T,lw=.732,c='k')
        ax.set_aspect(1);ax.invert_yaxis()
        if j==0:
            ax.scatter(*uv.T,c=y,s=5,cmap='turbo',vmin=np.percentile(y,9)-1,vmax=np.percentile(y,94)+.35)
            ax.set_title(b['n']+' LAS',fontsize=9)
        else:
            ax.scatter(*uv.T,c=h-y,s=7,cmap='RdBu_r',vmin=-2,vmax=2)
            ax.set_title('model - LAS (blue = below)',fontsize=9)
        ax.grid(alpha=.138)
    print(id,'p',np.round(np.percentile(y,[5,10,25,50,75,90,95]),2),'res',np.round(np.percentile(h-y,[5,25,50,75,95]),2))
    if (h==0).sum():print(np.round(uv[h==0][::4],1))
fig.tight_layout();fig.savefig(here/'residuals.jpg',dpi=98)
