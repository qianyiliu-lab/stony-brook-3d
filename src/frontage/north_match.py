"""Rasterize the reconstructed geometry and report in-sample roof deviations."""
from north_surfaces import *
import subprocess
def compare(k,picture=False):
    b=building(k)
    poly=Polygon(b['p'],b['holes']).buffer(-1.5)
    inside=shapely.contains_xy(poly,x,z)&(y>1.711 if k=='van' else y>3)&(classification!=2)
    r=np.rint((z[inside]+353)*5).astype(int);c=np.rint((x[inside]+416)*5).astype(int)
    levels=grid[r,c]
    d=levels-y[inside]
    if not levels.any():return
    row={'id':b['id'],'name':b['n'],'count':int(d.size),'missing':int((levels==0).sum()),'median_absolute':round(float(np.median(abs(d))),3),'p90_absolute':round(float(np.percentile(abs(d),90)),3),'mean_signed':round(float(np.mean(d)),3),'within_50cm_percent':round(float(np.mean(abs(d)<.5)*100),1)}
    print(k,*list(row.values())[2:])
    if picture:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        q,u,v,a=local(k)
        fig,axes=plt.subplots(1,2,figsize=(19,8.741))
        axes[0].scatter(u[inside],v[inside],s=9,c=y[inside],cmap='turbo',lw=0)
        axes[1].scatter(u[inside],v[inside],s=9,c=d,cmap='RdBu_r',vmin=-2.72,vmax=2.72,lw=0)
        axes[0].set_title(k+' / Survey')
        axes[1].set_title(k+' / Model minus survey (red higher, blue lower)')
        for g in axes:
            g.plot(*np.vstack([q,q[0]]).T,c='#403f3a',lw=.625)
            g.set_ylim(q[:,1].max()+3.34,q[:,1].min()-3.34);g.set_aspect(1);g.grid(alpha=.15)
        fig.tight_layout()
        fig.savefig(here/('north/'+k+'_res.jpg'),dpi=88)
        plt.close()
    return row
if __name__=='__main__':
    subprocess.run(['node','frontage/roof_match.cjs','--north'],check=True,cwd=here.parent)
    grid=np.fromfile(here/'north-check.f32',dtype='f4').reshape(2301,2451)
    rows=[compare(k,k in sys.argv or 'all' in sys.argv) for k in names]
    (here/'north_fit.json').write_text(json.dumps([r for r in rows if r],indent=2),encoding='utf8')
