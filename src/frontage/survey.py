"""Measure facade discontinuities in the 2024 NYS ITS survey of Long Island.
Run with python frontage/survey.py from project root. Inputs are listed in lidar/README.md.
Output coordinates u,v in Staller Steps' horizontal frame, Y relative to mall datum.
"""
from pathlib import Path
import sys, numpy as np
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root),str(root/'lidar/dep')]
from relief.field import rect,east,offset
here=Path(__file__).resolve().parent
if not (here/'facade.npz').exists():
    import laspy
    from pyproj import Transformer
    inv=Transformer.from_crs(6347,4326,always_xy=True)
    points=[]
    with laspy.open(root/'lidar/raw/u_6570053000.las') as src:
        for part in src.chunk_iterator(1_000_000):
            mask=(part.x>658003)&(part.x<658280)&(part.y>4530990)&(part.y<4531185)&~np.isin(part.classification,[7,18])&(part.withheld==0)
            lon,lat=inv.transform(part.x[mask],part.y[mask])
            x=(lon+73.123)*84230
            z=(40.915-lat)*111055
            y=part.z[mask]-offset
            u,v=rect(x,z)
            points.append(np.array([x,y,z,u,v,part.intensity[mask],part.classification[mask]],np.float32))
    np.savez_compressed(here/'facade.npz',points=np.concatenate(points,axis=1))
x,y,z,u,v,intensity,classification=np.load(here/'facade.npz')['points']
if __name__=='__main__':
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig,axes=plt.subplots(2,2,figsize=(19,12))
    for ax,(angle,d,s,cl,cr,b,t,name) in zip(axes.ravel(),[
      (u,v,0,-30,-16,-24,55,'Melville east'),
      (v,u,0,58,70,-109,-47,'Melville south'),
      (v,u,0,-61,-43,2,47,'Staller south'),
      (u,v,0,41,53,-55,24,'Staller west')]):
        k=(angle>cl)&(angle<cr)&(d>b)&(d<t)
        ax.scatter(d[k],y[k],c=angle[k],vmin=cl,vmax=cr,s=2,cmap='turbo')
        ax.set_xlim(b,t);ax.set_ylim(-6,25)
        ax.set_title(name)
        ax.set_xticks(np.arange(5*np.ceil(b/5),t,5));ax.set_yticks(np.arange(-6,26,2))
        ax.grid(alpha=.23)
    fig.tight_layout()
    fig.savefig(here/'facades.png',dpi=85)
    fig2,ax=plt.subplots(1,1,figsize=(14,12))
    ax.scatter(u,y*0+v,c=y,s=2.5,vmin=-5,vmax=24,cmap='turbo')
    ax.set_aspect(1)
    ax.set_xlim(-130,82);ax.set_ylim(70,-113)
    ax.set_xticks(np.arange(-130,85,5));ax.set_yticks(np.arange(-110,75,5));ax.grid(alpha=.24)
    ax.tick_params(labelsize=8)
    fig2.tight_layout()
    fig2.savefig(here/'plan.png',dpi=120)
