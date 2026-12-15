"""Pack WebGL LODs into one script, including foliage and bark textures.

Run after prepare.py, twigs.py, atlas.py and the canopy build. See canopy/README.md.
"""
from pathlib import Path
from base64 import b64encode
import numpy as np,json,shutil,sys
from scipy.spatial import cKDTree
from twigs import routes
root=Path(__file__).resolve().parent
art=root/'art';raw=root/'raw'
def enc(a):
    return b64encode(a).decode('ascii')
def jpg(name):
    p=art/name
    if not p.exists():shutil.copyfile(raw/name,p)
    return 'data:image/jpeg;base64,'+enc(p.read_bytes())
def quantize(a,scale):
    return enc(np.round(np.clip(a*scale,-32767,32767)).astype('<i2').tobytes())

def connector(tree,tier,v,idx,extra):
    """Reconnect canopy sprays isolated by QEM using the source twig cloud.

    Each distal path is traced back toward a visible limb. Shared segments
    accumulate a thickness proportional to the square root of the leaf count.
    No stem or external crown location is changed.
    """
    near=tier=='near'
    source=tree['limb_studio_v'][:,:3]
    actual=cKDTree(source)
    support=np.r_[v[:,:3],tree['bole_'+tier+'_v'][:,:3]]
    root=cKDTree(support)
    centers=tree['mid'][:,:3]
    if near:centers=np.vstack((centers,tree['near'][::8,:3]))
    d,i=root.query(centers)
    wanted=d>(.025 if near else .043)
    pts=centers[wanted]
    if not len(pts):return v,idx
    # Follow finer, high-resolution forks where these survived the source scan.
    endpoints=source[actual.query(pts)[1]]
    pts=pts*.73+endpoints*.27
    socket,link,count=routes(pts,support)
    first=np.where((link>=0)[:,None],pts[link],support[socket])
    first=first-(pts-first)*.04
    # Bend long reconnecting shoots toward the nearest actual source sample.
    mid=(first+pts)*.5
    bend=source[actual.query(mid)[1]]
    length=np.linalg.norm(pts-first,axis=1)
    # Limit the deflection to a small fraction of the segment. This keeps
    # short connections from reversing in the absence of a detailed target.
    sh=bend-mid
    ratio=np.minimum(.41,.093*length/np.maximum(np.linalg.norm(sh,axis=1),1.e-8))
    bend=mid+sh*ratio[:,None]+np.outer(length,[0,.044,0])
    bent=length>(.039 if near else .088)
    p0=np.concatenate((first,bend[bent]))
    p1=np.concatenate((np.where(bent[:,None],bend,pts),pts[bent]))
    rad=(.000826 if near else .00144)*np.clip(np.sqrt(count),1.,3.4)
    r0=np.r_[rad,.603*rad[bent]]
    r1=np.r_[rad*np.where(bent,.641,.297),.325*rad[bent]]
    if len(extra):
        p0=np.vstack((p0,extra[:,:3]));p1=np.vstack((p1,extra[:,3:6]))
        r0=np.r_[r0,extra[:,6]];r1=np.r_[r1,extra[:,7]]
    def unit(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)
    axis=unit(p1-p0)
    side=unit(np.cross(axis,[.173,.211,.927]))
    across=np.cross(axis,side)
    angle=np.arange(3)*np.pi*2/3
    normal=side[:,None,:]*np.cos(angle)[None,:,None]+across[:,None,:]*np.sin(angle)[None,:,None]
    ring0=p0[:,None,:]+normal*r0[:,None,None]
    ring1=p1[:,None,:]+normal*r1[:,None,None]
    co=np.concatenate((ring0,ring1),axis=1)
    norm=np.concatenate((normal,normal),axis=1)
    uv=np.broadcast_to([[.160,.32],[.262,.32],[.354,.32],[.161,.74],[.262,.74],[.354,.74]],(len(axis),6,2))
    batch=np.concatenate((co,norm,uv),axis=2).reshape(-1,8).astype('f')
    triangles=np.array([[0,1,3],[1,4,3],[1,2,4],[2,5,4],[2,0,5],[0,3,5]],'i4')
    faces=(np.arange(len(axis))[:,None,None]*6+triangles+len(v)).reshape(-1,3)
    return np.r_[v,batch],np.r_[idx,faces]
def prune(v,idx):
    # Catch slim decimated bark faces lost when packing into signed shorts.
    # Do this ahead of time so the browser and depth renderer see the same mesh.
    verts=np.rint(v[:,:3]*24000).astype(np.int64)
    i,j,k=verts[idx].transpose(1,0,2)
    keep=np.any(np.cross(j-i,k-i)!=0,axis=1)
    idx=idx[keep]
    a,b,c=np.sort(idx,axis=1).astype(np.int64).T
    canonical=(a*len(v)+b)*len(v)+c
    take=np.unique(canonical,return_index=True)[1]
    return idx[np.sort(take)]

def pack():
    # Native unfolded leaf blades use the original CC0 1K vein normals.
    for file in ('MapleLeaf01_1K_Normal.png','OakLeaf01_1K_front_Normal.png','OakLeaf02_1K_front_Normal.png'):
        if not (art/file).exists():shutil.copyfile(raw/file,art/file)
    tips=np.load(art/'woodtips.npz')
    result={'atlas':'data:image/png;base64,'+enc((art/'sprays.png').read_bytes()),
            'texture':{},'trees':{},'season':json.loads((art/'season.json').read_text('utf8'))}
    for name in ('broad','young','spreading','fir','firB'):
        tree=np.load(art/(name+'.npz'))
        rec={}
        for part in ('bole','limb'):
            path=str(tree[part+'_path'])
            normal=path.replace('_diff_','_nor_gl_')
            jpg(path);jpg(normal)
            if part=='limb':path='island_tree_01_branches_diff_1k.jpg'
            rec[part]=path
            result['texture'][path]=jpg(path)
            if part=='bole':
                n=path.replace('_diff_','_nor_gl_')
                result['texture'][n]=jpg(n)
        for tier in ('near','mid','far','proxy'):
            piece={'leaf':quantize(tree[tier],24000)}
            if tier=='far':piece['cluster']=quantize(tips[name+'_far'],24000)
            rec[tier]=piece
            if tier=='proxy':continue
            anchors=[]
            for part in ('bole','limb'):
                tag=part+'_'+tier
                v=tree[tag+'_v'].astype('f')
                if part=='limb':
                    # The trunk uses continuous surface projection. Branch charts repeat over the
                    # original fine twigs. Limit outliers in far-away islands.
                    v[:,6:]=np.clip(v[:,6:],-15,15)
                idx=tree[tag+'_f']
                if part=='limb' and tier in ('near','mid'):
                    v,idx=connector(tree,tier,v,idx,tips[name+'_'+tier+'_bridge'])
                anchors.append(v[:,:3])
                idx=prune(v,idx)
                assert idx.max()<65535
                piece[part]=[quantize(v,np.array([24000]*3+[32000]*3+[2048]*2)),
                             enc(idx.astype('<u2').tobytes())]
            # One wood attachment for every leaf centre. The browser builds
            # the last slender shoots from these compact indices at load time.
            supports=np.vstack(anchors)
            assert len(supports)<65535
            _,target=cKDTree(supports).query(tree[tier][:,:3])
            piece['shoots']=enc(target.astype('<u2').tobytes())
            if tier=='near':
                # In the near tier use terminal junctions shared by a pair of
                # neighbouring sprays. High bit means a spray, not a stem.
                assert len(supports)<32768,(name,len(supports))
                anchor,peer,load=routes(tree[tier][:,:3],supports)
                joint=np.where(peer>=0,peer+32768,anchor)
                piece['parent']=enc(joint.astype('<u2').tobytes())
                piece['load']=enc(load.astype('u1').tobytes())

        result['trees'][name]=rec
    result['soil']=jpg('forest_ground_06_diff_1k.jpg')
    # The two linear masks and clustered branch records are browser-only.
    # Blender continues to read the original tree scans from woodland/art.
    canopy=root.parent/'canopy'
    for field in ('sprigs','lamina'):
        result[field]='data:image/png;base64,'+enc((canopy/(field+'.png')).read_bytes())
    result['hulls']=json.loads((canopy/'hulls.json').read_text('ascii'))
    payload='// CC0 tree LODs. See woodland/README.md for provenance.\nwindow.SBU_WOODLAND='+json.dumps(result,separators=(',',':'))+';\n'
    if '--proof' in sys.argv:(root/'proof').mkdir(exist_ok=True)
    (root/('proof/assets2.js' if '--proof' in sys.argv else 'assets.js')).write_text(payload,encoding='utf-8')
    print('Packed',len(payload),'bytes')
if __name__=='__main__':pack()
