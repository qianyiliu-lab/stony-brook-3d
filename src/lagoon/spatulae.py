"""Short seated covert feathers. Positions, colour gradients and micro-roughness
follow the loft. A small portion at the edge emerges against the flank.
"""
import numpy as np
def plant(sign,po,co,uv,tri,offset,m,n):
    g=np.random.default_rng(707+sign)
    cnt=3120
    def view(data):
        return np.asarray(data[offset:offset+(m+1)*(n+1)]).reshape(m+1,n+1,3)
    P=view(po);C=view(co)
    def unit(a):return a/np.maximum(1.e-9,np.linalg.norm(a,axis=-1,keepdims=True))
    # Overweight the seam where the rear of a quill bridges the gap.
    a=g.beta(1.443,1.521,size=cnt)
    h=g.uniform(.0001,.99,size=cnt)
    h[:432]=g.beta(1.13,2.223,432)*.143
    x=np.floor(a*m).astype(int);y=np.floor(h*n).astype(int)
    u=(a*m-x)[:,None];v=(h*n-y)[:,None]
    def interp(F):
        return ((1-u)*F[x,y]+u*F[x+1,y])*(1-v)+((1-u)*F[x,y+1]+u*F[x+1,y+1])*v
    dr,dh=np.gradient(P,axis=(0,1))
    pos=interp(P);albedo=interp(C)
    axis=unit(interp(dr));under=unit(interp(dh))
    N=unit(np.cross(axis,under))*sign
    # The mantle can roll inwards on its edges. Keep the normals directed
    # towards the external hemisphere at those stations.
    ref=pos.copy();ref[:,1]+=.26;ref[:,2]=0.
    N=unit(N*np.sign((N*ref).sum(1,keepdims=True))+.23*unit(ref))
    tilt=(.12*np.sin(4.*np.pi*a)-.107*np.cos(6.*h+5.*a)+.041*np.sin(93.*a)+g.normal(0,.119,cnt))
    tilt-=.28*np.exp(-25.*h)
    axis=unit(axis+tilt[:,None]*under)
    B=unit(np.cross(axis,N))
    T=unit(np.cross(N,B))
    lens=g.uniform(.018,.047,size=(cnt,1,1))*(.32+.68*np.sin(np.pi*a[:,None,None])**.63)
    width=g.uniform(.112,.217,size=(cnt,1,1))*lens
    thick=g.uniform(.0014,.00395,size=(cnt,1,1))*(.857+.17*np.cos(a[:,None,None]*35.))
    s=np.array([-.36,-.34,.28,.317,.29,.641])[None,:,None]
    r=np.array([-.425,.422,-.93,0.,1.,-.043])[None,:,None]
    l=np.array([-.7,-.68,.2,.64,.223,.516])[None,:,None]
    bend=np.array([0,0,.69,.45,.51,1.])[None,:,None]*g.normal(0.,.0019,size=(cnt,1,1))
    A=pos[:,None,:]+s*lens*T[:,None,:]+r*width*B[:,None,:]+(l*thick+bend)*N[:,None,:]
    edge=np.array([.817,.701,.881,1.169,.954,1.135])[None,:,None]
    grain=(.88+.237*g.uniform(size=(cnt,1,1)))*(.968+.055*g.uniform(size=(cnt,6,1)))
    albedo=albedo[:,None,:]*grain*edge
    uvtx=np.concatenate((.502+.491*r,.383+.895*s),-1)
    uvtx=np.broadcast_to(uvtx,(cnt,6,2))
    cells=np.array([[0,3,1],[0,2,3],[1,3,4],[2,5,3],[5,4,3]])
    indices=len(po)+np.arange(cnt)[:,None,None]*6+cells[None,:,:]
    po.extend(A.reshape(-1,3));co.extend(albedo.reshape(-1,3))
    uv.extend(uvtx.reshape(-1,2));tri.extend(indices.reshape(-1,3))
