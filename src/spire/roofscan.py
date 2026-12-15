"""Vertical profile used to locate discontinuities between adjacent roofs.

Run with the tag of an isolated GLB created by audit.cjs. No satellite pixels
are incorporated in the scan. Height is local Three.js y, units are metres.
"""
from deckfit import CACHE,top,triangles,np,sys
def sample(tag,step=.12):
    data=triangles(CACHE/(tag+'.glb'))
    x=np.arange(-78,68,step)
    z=np.arange(-51,31,step)
    xx,zz=np.meshgrid(x,z,indexing='ij')
    H=top(xx.ravel(),zz.ravel(),data,-12.).reshape(xx.shape)
    np.savez_compressed(CACHE/(tag+'-scan.npz'),u=x,v=z,h=H)
    return x,z,H

def read(tag):
    with np.load(CACHE/(tag+'-scan.npz')) as a:
        return a['u'],a['v'],a['h']

def grid(tag,u0,u1,v0,v1,width=2):
    u,v,H=read(tag)
    # Highest triangle under a vertical ray. Codes for empty and subsurface
    # samples make discontinuities more apparent in numeric inspections.
    us=np.arange(u0,u1,width)
    vs=np.arange(v0,v1,width)
    def row(z):
        i=np.argmin(abs(v-z))
        vals=[H[np.argmin(abs(u-x)),i] for x in us]
        return ' '.join(f'{h:4.1f}' if h>-9.96 else '....' if h<-50 else '----' for h in vals)
    print('   z/x',' '.join(f'{u:4.1f}' for u in us))
    for z in vs:print(f'{z:6.1f}',row(z))

if __name__=='__main__':
    if len(sys.argv)==2:sample(sys.argv[1])
    else:grid(sys.argv[1],*map(float,sys.argv[2:]))
