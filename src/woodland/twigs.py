"""Attach source sprays to the surviving decimated limbs for Cycles.

Run after prepare.py. Only NumPy and SciPy are needed in the preprocessing
environment. These attachment maps avoid a runtime SciPy dependency in Blender.
"""
import sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
root=Path(__file__).resolve().parent
art=root/'art'

def routes(crown,bark):
    """Grow a directed twig forest from the surviving branches.

    Every spray terminates on a nearer shoot or a point on the real wood.
    Greedily favour unoccupied junctions and discourage downward or converging
    shoots. Distance to bark strictly decreases, so the graph cannot cycle.
    """
    d,anchor=cKDTree(bark).query(crown)
    dist,ix=cKDTree(crown).query(crown,k=11)
    delta=crown[ix]-crown[:,None,:]
    inner=d[ix]<d[:,None]-.0017
    up=np.maximum(delta[:,:,1],0)
    inward=np.maximum(np.sum(delta*crown[:,None,:],axis=2),0)
    score=np.where(inner,dist+.301*d[ix]+.171*up+.34*inward,1e6)
    link=np.full(len(d),-1,dtype='i4')
    # A fine grid prevents pairs of almost identical bark vertices at a UV
    # seam from degenerating into a single radial bundle of thick twigs.
    cell=np.floor(bark[anchor]*128).astype('i4')
    code=cell[:,0]*2048**2+cell[:,1]*2048+cell[:,2]
    group=np.unique(code,return_inverse=True)[1].ravel()
    born=np.zeros(len(d));nested=np.zeros(len(d));load=np.ones(len(d))
    for i in np.argsort(-d):
        value=score[i]+.0045*nested[ix[i]]**2
        j=np.argmin(value)
        if value[j]<.988*d[i]+.0055*born[group[i]]:
            peer=ix[i,j]
            link[i]=peer
            nested[peer]+=1
            load[peer]+=load[i]
        else:born[group[i]]+=1
    return anchor,link,np.minimum(36,load)

def sockets(tree,tier):
    crown=tree['near' if tier in ('near','studio') else 'mid'][:,:3]
    stem=np.vstack([tree[part+'_'+tier+'_v'] for part in ('bole','limb')])
    anchor,link,load=routes(crown,stem[:,:3])
    # Embed the root into the supporting branch under the scanned bark.
    at=stem[anchor,:3]-.00016*stem[anchor,3:6]
    origin=np.where((link<0)[:,None],at,crown[link])
    return np.column_stack([origin,load]).astype('<f4')

def distant(tree):
    """Centres of compact sprays for a supporting middle-distance tier."""
    p=tree['buds']
    count=229
    best=None
    lo,hi=.009,.39
    for _ in range(11):
        side=(lo+hi)/2
        vx,vy,vz=np.floor((p+1)/side).astype('i4').T
        _,idx,num=np.unique(vx*4096**2+vy*4096+vz,return_inverse=True,return_counts=True)
        if best is None or abs(len(num)-count)<abs(len(best[0])-count):
            best=num,idx.ravel(),side
        if len(num)>count:lo=side
        else:hi=side
    num,idx,side=best
    keep=num>3
    points=np.column_stack([np.bincount(idx,weights=a)/num for a in p.T])
    width=side*np.clip((num/(len(p)/count))**.125,.66,1.34)
    return np.column_stack([points,width])[keep].astype('<f4')


def bridges(tree,tier):
    """Connect isolated branch roots to the coarser wood that supports them.

    Distances are measured to the *surface* of an older branch. Estimating
    centres from the terminal cross sections avoids a long bark projection.
    Every link is to a larger component or to the trunk. Refreshes are sparse
    to keep dense forests affordable to process.
    """
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    trunk=tree['bole_'+tier+'_v'][:,:3]
    branch=tree['limb_'+tier+'_v'][:,:3]
    faces=tree['limb_'+tier+'_f']
    links=coo_matrix((np.ones(faces.size,'i1'),(faces.ravel(),faces[:,[1,2,0]].ravel())),shape=(len(branch),len(branch)))
    count,component=connected_components(links,directed=False)
    ids=component[faces[:,0]]
    u,v,w=branch[faces].transpose(1,0,2)
    area=np.bincount(ids,weights=np.linalg.norm(np.cross(v-u,w-u),axis=1),minlength=count)*.5
    order=np.argsort(component)
    cuts=np.r_[0,np.cumsum(np.bincount(component,minlength=count))]
    pieces=[branch[order[cuts[k]:cuts[k+1]]] for k in np.argsort(-area)]
    bank=[];out=[];last=-80
    for i,child in enumerate(pieces):
        if len(child)<4:continue
        if i-last>=max(6,i*.22):
            stem=np.vstack([trunk,*bank]);kd=cKDTree(stem);last=i
        bank.append(child)
        x=child-child.mean(0)
        axis=np.linalg.eigh(x.T@x)[1][:,-1]
        projection=x@axis
        distance=np.ptp(projection)
        if distance<.009:continue
        f=(projection-projection.min())/distance
        ends=[child[f<.079],child[f>.921]]
        cent=np.array([t.mean(0) for t in ends])
        gaps,idx=kd.query(cent)
        which=np.argmin(gaps+.029*cent[:,1])
        r=np.clip(np.median(np.linalg.norm(np.cross(ends[which]-cent[which],axis),axis=1)),.00059,.0052)
        gap=gaps[which]
        if gap<max(.0021,1.16*r):continue
        parent=stem[idx[which]]
        end=cent[which]
        tangent=axis*(1 if which==0 else -1)
        # Keep a short overlap at each end. Resolve the final bend towards
        # the measured orientation of the attached segment.
        steps=1 if gap<.019 else 2 if gap<.052 else 3
        t=np.linspace(0,1,steps+1)[:,None]
        ctrl=(.459*parent+.541*end)-tangent*gap*.194+np.array([0,.051*gap,0])
        center=(1-t)**2*parent+2*t*(1-t)*ctrl+t*t*end
        center[0]-=(end-parent)*min(.12,r/gap*.52)
        center[-1]+=tangent*min(.0017,r*.88)
        radius=r*(1.17-t*.305)
        out.append(np.hstack((center[:-1],center[1:],radius[:-1],radius[1:])))
    return np.vstack(out).astype('f') if out else np.empty((0,8),'f')


if __name__=='__main__':
    out={}
    for name in ('broad','young','spreading','fir','firB'):
        with np.load(art/(name+'.npz')) as data:
            out[name+'_far']=distant(data)
            for tier in ('studio','near','mid'):
                out[name+'_'+tier]=sockets(data,tier)
                out[name+'_'+tier+'_bridge']=bridges(data,tier)
    dest=(root/'proof' if '--proof' in sys.argv else art)/'woodtips.npz'
    dest.parent.mkdir(exist_ok=True)
    np.savez_compressed(dest,**out)
    print(len(out),'branch sets',dest.stat().st_size,'bytes')

