"""Prepare CC0 tree geometry for Blender, WebGL LOD and GLB stand-ins.

Run with Python 3.10, numpy, scipy, fast-simplification. The original files are
obtained by get_sources.py. All derived arrays use +X east, +Y up, +Z south.
"""
import json,sys,math,time
from pathlib import Path
root=Path(__file__).resolve().parent
src=root/'raw'
art=root/'art'
art.mkdir(exist_ok=True)
sys.path.insert(0,str(root/'deps'))
import numpy as np
import fast_simplification as qem
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

MODELS=[
    ('broad','jacaranda_tree',0),
    ('young','tree_small_02',0),
    ('spreading','island_tree_01',0),
    ('fir','fir_tree_01',0),
    ('firB','fir_tree_01',1),
]

def load(base,idx=0):
    doc=json.loads((src/(base+'_1k.gltf')).read_text())
    binary=src/(base+'.bin')
    assert binary.stat().st_size==doc['buffers'][0]['byteLength']
    def read(i):
        a=doc['accessors'][i]
        v=doc['bufferViews'][a['bufferView']]
        n={'VEC3':3,'VEC2':2,'VEC4':4,'SCALAR':1}[a['type']]
        return np.memmap(binary,dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']],
            mode='r',shape=(a['count'],n),offset=v.get('byteOffset',0)+a.get('byteOffset',0))
    out={}
    for p in doc['meshes'][idx]['primitives']:
        ma=doc['materials'][p['material']]
        nm=ma['name']
        if 'dead_branches' in nm:continue
        att=p['attributes']
        tex=ma['pbrMetallicRoughness']['baseColorTexture']
        uv=read(att['TEXCOORD_'+str(tex.get('texCoord',0))])
        t=tex.get('extensions',{}).get('KHR_texture_transform')
        if t:uv=uv*np.array(t['scale'],'f')+np.array(t['offset'],'f')
        key='spray' if nm.endswith(('leaves','twig')) else 'limb' if nm.endswith(('bark','branches'))else 'bole'
        path=Path(doc['images'][doc['textures'][tex['index']]['source']]['uri']).name
        out[key]=(read(att['POSITION']),read(att['NORMAL']),uv,read(p['indices']).reshape(-1,3),path)
    return out

def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)

def branches(p,n,t,f,count):
    # Remove the smallest complete twig islands before edge collapse. Triangle
    # area is a much better criterion than twig length for retaining thick limbs.
    if len(f)<count:return p,n,t,f
    g=coo_matrix((np.ones(f.size,'i1'),(f.ravel(),f[:,[1,2,0]].ravel())),shape=(len(p),len(p)))
    groups,v=connected_components(g,directed=False)
    if groups<3:return p,n,t,f
    ids=v[f[:,0]]
    sizes=np.bincount(ids,minlength=groups)
    area=np.linalg.norm(np.cross(p[f[:,0]]-p[f[:,1]],p[f[:,0]]-p[f[:,2]]),axis=1)
    totals=np.bincount(ids,weights=area,minlength=groups)
    rank=np.argsort(-totals)
    selected=rank[:np.searchsorted(np.cumsum(sizes[rank]),count)+1]
    keep=np.isin(ids,selected)
    vertices,inv=np.unique(f[keep].ravel(),return_inverse=True)
    return p[vertices],n[vertices],t[vertices],inv.reshape(-1,3)

def reduce(p,n,uv,idx,target):
    if target>=len(idx):return p,n,uv,idx
    p2,f=qem.simplify(np.asarray(p,dtype=np.float64),idx.astype('i4'),target_count=target,agg=6.5)
    # Prevent a stray collapsed tip extending past the laser-derived envelope.
    p2=np.clip(p2,p.min(axis=0),p.max(axis=0)).astype('f')
    proj=cKDTree(p).query(p2,workers=4)[1]
    return p2,n[proj],uv[proj],f.astype('i4')

def sweep(p,n,uv,f,count,support):
    """Extract principal limbs from branch charts before mesh reduction.

    Uniform quadric simplification can flatten an entire fork to a paper-thin
    triangle in the most slender source trees. Preserve the bend of the wood
    by sweeping a tapered cross-section along each source island instead.
    """
    g=coo_matrix((np.ones(f.size,'i1'),(f.ravel(),f[:,[1,2,0]].ravel())),shape=(len(p),len(p)))
    groups,v=connected_components(g,directed=False)
    ids=v[f[:,0]]
    twice=np.linalg.norm(np.cross(p[f[:,0]]-p[f[:,1]],p[f[:,0]]-p[f[:,2]]),axis=1)
    area=np.bincount(ids,weights=twice,minlength=groups)*.5
    rank=np.argsort(-area)
    # Keep small growth twigs separately in twigs.py. Here we need the
    # largest continuous structural elements and a few secondary forks.
    order=np.argsort(v);edges=np.r_[0,np.cumsum(np.bincount(v,minlength=groups))]
    timber=support.copy()
    points=[];normals=[];maps=[];tris=[];endpoint=0;cost=0;last=-10
    for index,k in enumerate(rank):
        if cost>=count:break
        q=p[order[edges[k]:edges[k+1]]].astype(float)
        if len(q)<6 or area[k]<1.e-6:continue
        center=q.mean(axis=0)
        cov=(q-center).T@(q-center)
        tangent=np.linalg.eigh(cov)[1][:,-1]
        station=(q-center)@tangent
        dist=np.ptp(station)
        if dist<.009:continue
        estimate=area[k]/(2*np.pi*dist)
        if estimate<.00024:continue
        # Refresh the support tree periodically as the primary scaffold grows.
        if index-last>=max(6,index//4):
            if points:timber=np.concatenate([support,*points])
            kd=cKDTree(timber)
            last=index
        t=(station-station.min())/dist
        num=12 if count>50000 else 9 if count>7000 else 6 if count>1000 else 4
        segments=int(np.clip(np.ceil(dist*(num*2.25)),2,num))
        bins=np.linspace(0.,1.,segments+1)
        weights=np.exp(-.5*((t[None,:]-bins[:,None])*(segments*2.37))**2)
        guide=(weights@q)/weights.sum(1)[:,None]
        fit=(weights@station)/weights.sum(1)
        guide+=np.outer(station.min()+dist*bins-fit,tangent)
        # Mild curvature smoothing leaves the complete silhouette intact.
        guide[1:-1]=.194*guide[:-2]+.612*guide[1:-1]+.194*guide[2:]
        close,ix=kd.query(guide[[0,-1]])
        scores=close+.057*guide[[0,-1],1]
        root=int(np.argmin(scores))
        if root:guide=guide[::-1].copy()
        if close[root]>.004 and close[root]>.036*dist:
            # Preserve the observed fork junction unless there is a gap
            # between the surviving branch and its supporting parent.
            guide=np.vstack([timber[ix[root]],guide])
        if count>7000:
            # Preserve the organic arc through long gaps instead of turning
            # them into perfectly straight wires visible against the sky.
            split=[guide[0]]
            for j,(first,last_point) in enumerate(zip(guide,guide[1:])):
                d=last_point-first
                length=np.linalg.norm(d)
                if length>.035:
                    side=unit(np.cross(d,[.672,-.225,.318]))
                    arch=side*(.054*math.sin(j*1.53+index*22.771))+[0,.039,0]
                    split.append(first+.481*d+arch*length)
                split.append(last_point)
            guide=np.array(split)
        span=np.linalg.norm(np.diff(guide,axis=0),axis=1)
        guide=guide[np.r_[True,span>.00035]]
        if len(guide)<2:continue
        span=np.linalg.norm(np.diff(guide,axis=0),axis=1)
        arc=np.r_[0.,np.cumsum(span)]
        length=arc[-1]
        r=np.clip(.912*estimate,.00034,.0104)
        radius=r*(.274+1.249*(1-arc/length)**.811)
        radius[-1]*=.57
        if count>7000:
            m=8 if r>.005 else 6 if r>.0025 else 5 if r>.00148 else 3
        else:m=4 if r>.0024 else 3
        axis=unit(np.gradient(guide,axis=0))
        # Keep a consistent tangent frame along the spine.
        ref=np.eye(3)[np.argmin(np.abs(axis).max(axis=0))]
        b=unit(np.cross(axis,ref));c=unit(np.cross(axis,b))
        angles=(np.arange(m+1)/m*np.pi*2)[None,:,None]
        normal=b[:,None,:]*np.cos(angles)+c[:,None,:]*np.sin(angles)
        guide[0]-=axis[0]*min(.00128,radius[0]*.8)
        pos=guide[:,None,:]+radius[:,None,None]*normal
        tex=np.empty((len(arc),m+1,2),'f')
        tex[:,:,0]=np.linspace(0,.996,m+1)[None,:]
        tex[:,:,1]=1.-arc[:,None]*np.minimum(43.,13./length)
        base=endpoint+np.arange(len(arc)-1)[:,None]*(m+1)+np.arange(m)[None,:]
        ii=base.ravel()
        lower=np.stack((ii,ii+1,ii+m+1),axis=1)
        upper=np.stack((ii+1,ii+m+2,ii+m+1),axis=1)
        tris.extend((lower,upper))
        normals.append(normal.reshape(-1,3));points.append(pos.reshape(-1,3));maps.append(tex.reshape(-1,2))
        endpoint+=pos.size//3;cost+=len(lower)*2
    return tuple(np.concatenate(c).astype('f')for c in (points,normals,maps))+(np.concatenate(tris).astype('i4'),)


def graft(dst,suffix):
    """Follow exposed fork ends of the branched Jacaranda trunk.

    These points are normalised coordinates on *this* source scan, distinct
    from the landscape placements. A few decimated lateral branches truncated
    at old pruning cuts benefit from a short taper into the surviving canopy.
    Each new fork grows towards actual bark vertices on a surviving limb.
    """
    joints=[
      ([ .082,.525, .129],[ .041,.927, .373],.0079),
      ([ .017,.465,-.185],[-.062,.701,-.711],.0069),
      ([ .236,.424, .002],[ .384,.670, .635],.0081),
      ([ .220,.404,-.016],[ .687,.719, .105],.0073),
      ([ .028,.428,-.113],[ .432,.609,-.665],.0069),
      ([ .113,.360, .115],[ .449,.835, .318],.0071),
      ([ .163,.323,-.083],[ .277,.948, .157],.0061),
      ([-.132,.319, .000],[-.435,.761,-.481],.0073),
      ([-.052,.262,-.158],[-.694,.579,-.428],.0081)
    ]
    vtag='bole_'+suffix+'_v'
    ftag='bole_'+suffix+'_f'
    tree=dst['limb_'+suffix+'_v'][:,:3]
    sides={'studio':10,'near':7,'mid':4}[suffix]
    ends=2 if suffix!='mid' else 1
    for i,(origin,axis,r) in enumerate(joints):
        axis=unit(np.array(axis));origin=np.array(origin)
        to=tree-origin
        length=np.linalg.norm(to,axis=1)
        along=to@axis
        use=(length<.139)&(length>.039)&(along>.026)
        if not use.any():continue
        tips=tree[use]
        directions=unit(tips-origin)
        distance=length[use]
        cost=abs(distance-.082)+.19*(1-directions@axis)
        for arm in range(ends):
            k=np.argmin(cost)
            if cost[k]>.104:continue
            tip=tips[k]
            direction=directions[k]
            cost+=np.maximum(0,directions@direction-.807)*.94
            root=origin-axis*.013
            ctrl=origin+axis*distance[k]*(.64 if not arm else .276)
            layers=6 if suffix=='studio' else 4 if suffix=='near' else 3
            t=np.linspace(0,1,layers+1)[:,None]
            c=root*(1-t)**2+2*t*(1-t)*ctrl+t*t*tip
            c[:,1]+=.0024*np.sin(np.pi*t[:,0])*math.sin(i*2.34)
            path=unit(np.gradient(c,axis=0))
            ref=np.eye(3)[np.argmin(np.abs(path).max(axis=0))]
            left=unit(np.cross(path,ref))
            up=unit(np.cross(path,left))
            a=np.arange(sides+1)*math.tau/sides
            normal=np.cos(a)[None,:,None]*left[:,None,:]+np.sin(a)[None,:,None]*up[:,None,:]
            radius=r*(.594 if arm else 1.0)*(.127+.987*(1-t)**1.19)
            co=c[:,None,:]+radius[:,None,:]*normal
            uv=np.empty((len(t),sides+1,2))
            uv[:,:,0]=.09+.125*a[None,:]/math.tau
            uv[:,:,1]=.012+t*.299
            ix=np.arange(layers)[:,None]*(sides+1)+np.arange(sides)[None,:]
            j=ix.ravel()+len(dst[vtag])
            f=np.vstack([np.column_stack([j,j+1,j+sides+1]),np.column_stack([j+1,j+sides+2,j+sides+1])])
            dst[vtag]=np.vstack((dst[vtag],np.concatenate([co,normal,uv],axis=2).reshape(-1,8))).astype('f')
            dst[ftag]=np.vstack((dst[ftag],f)).astype('i4')


def build(name,base,idx):
    start=time.time()
    data=load(base,idx)
    rng=np.random.default_rng(377+7*idx)
    v=data['spray'][0]
    trunk=data['bole'][0]
    sample=v[rng.integers(0,len(v),size=140000)].copy()
    height=sample[:,1].max()
    root_center=trunk[trunk[:,1]<height*.024][:,[0,2]].mean(axis=0)
    center=(np.quantile(sample[:,[0,2]],.996,axis=0)+np.quantile(sample[:,[0,2]],.004,axis=0))*.5
    # The stems remain rooted at the surveyed point. Center only wind-swept
    # crowns; a full recenter would shear trunks over their first two metres.
    def straighten(p):
        a=p.copy()
        t=np.clip(a[:,1]/height*1.54-.09,0,1)
        a[:,[0,2]]-=root_center+(center-root_center)*t[:,None]**2*(3-2*t[:,None])*.78
        return a
    f=straighten(sample)
    scale=np.ptp(np.quantile(f,[.0007,.9993],axis=0),axis=0)
    scale[1]=height
    # Subtract only a tiny amount of stem at grade to tolerate uneven terrain.
    def normalize(p):
        b=straighten(p)/scale
        k0={'broad':.78,'spreading':.50,'young':.96}.get(name,.99)
        f=np.clip((b[:,1]-.068)/.31,0,1)
        b[:,[0,2]]*=(k0+(1-k0)*f*f*(3-2*f))[:,None]
        b[:,1]-=.009*np.clip(1-b[:,1]*11,0,1)
        return b.astype('f')
    print(name,'source dimensions',scale,'center',center,flush=True)
    dst={}
    for part in ('bole','limb'):
        p,n,uv,faces,tex=data[part]
        isstem=part=='bole'
        normalized=normalize(p)
        # Calculate in a common isotropic metric. Keep the source UV layers
        # and avoid a costly second decimation of the high-poly source.
        live=(normalized,(n*scale).astype('f'),uv.astype('f'),faces)
        for suffix,total in (('studio',72000 if isstem else 132000),('near',5900 if isstem else 12800),
                          ('mid',1220 if isstem else 2420),('far',279 if isstem else 417)):
            if not isstem and name=='broad' and suffix=='studio':
                p1,n1,t1,i1=branches(*live,186000)
            elif not isstem and name=='broad':
                p1,n1,t1,i1=sweep(normalized,n,uv,faces,17400 if suffix=='near' else total,dst['bole_'+suffix+'_v'][:,:3])
            else:
                if not isstem:live=branches(*live,total*2.2)
                p1,n1,t1,i1=reduce(*live,total)
                if len(i1)>total*1.08:p1,n1,t1,i1=branches(p1,n1,t1,i1,total)
            live=p1,n1,t1,i1
            tag=part+'_'+suffix
            dst[tag+'_v']=np.hstack([p1,unit(n1),t1]).astype('f4')
            dst[tag+'_f']=i1.astype('i4')
            print(tag,len(p1),len(i1),round(time.time()-start,2),flush=True)
        dst[part+'_path']=np.array(tex)
    # Keep the original centreline and tips. Replace the UV-cut scans with
    # a closed, level-by-level collar before attaching the short pruned forks.
    from root_flare import replace
    replace(dst,name,normalize(data['bole'][0]),data['bole'][3],qem)
    if name=='broad':
        for suffix in ('studio','near','mid'):graft(dst,suffix)
    # Sample the original spray locations. Aggregating by occupied voxels
    # keeps the canopy openings, unlike a fit to an ellipsoid.
    p=normalize(sample)
    dst['buds']=p[:51000]
    for tier,npts in (('near',9200),('mid',670),('far',89),('proxy',24)):
        best=None
        lo,hi=.006,.46
        for step in range(10):
            side=(lo+hi)/2
            vox=np.floor((p[:65000]+1)/side).astype('i4')
            codes=vox[:,1]*4096**2+vox[:,0]*4096+vox[:,2]
            _,inv,cnt=np.unique(codes,return_inverse=True,return_counts=True)
            if len(cnt)>npts:lo=side
            else:hi=side
            if best is None or abs(len(cnt)-npts)<abs(len(best[0])-npts):
                best=cnt,inv.ravel(),side
        cnt,inv,side=best
        keep=cnt>=max(1,int(len(p[:65000])/npts*.028))
        # Blend a sampled point with the local center of mass for tips.
        pos=np.stack([np.bincount(inv,weights=a)/cnt for a in p[:65000].T],axis=1)
        pos=pos[keep]
        density=(cnt[keep]/(65000/npts))**.11
        dst[tier]=np.c_[pos,side*np.clip(density,.70,1.31)].astype('f4')
        print(tier,len(pos),round(side,4),flush=True)
    np.savez(art/(name+'.npz'),**dst)
    print('Done',name,time.time()-start,flush=True)

if __name__=='__main__':
    for item in MODELS:
        if len(sys.argv)==1 or item[0] in sys.argv[1:]:
            build(*item)
