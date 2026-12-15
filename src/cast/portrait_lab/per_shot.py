"""Find a conservative, constant set of portrait subjects for each shot.

No scene is loaded. Use only as a framing aid for the current blocking file.
There is no occlusion, depth of field, reflection or shadow rejection here.
"""
import sys,json,ast,argparse
from pathlib import Path
sys.dont_write_bytecode=True
from blocking import s,meta,records,starts,actors,Rotation,np,candidates,ROOT,HERE
config=argparse.ArgumentParser(description=__doc__)
config.add_argument('--height',type=int,default=1080)
config.add_argument('--pixels',type=float,default=24.)
config.add_argument('--output',default='coverage')
args=config.parse_args()
source=ast.parse((HERE.parent/'portrait.py').read_text(encoding='utf8'))
declaration=next(a for a in source.body if isinstance(a,ast.Assign) and getattr(a.targets[0],'id',None)=='PRIMARY')
primary=[]
for item in declaration.value.elts:
    if isinstance(item,ast.Starred):
        assert item.value.func.id=='range'
        primary.extend(range(*[ast.literal_eval(v) for v in item.value.args]))
    else:primary.append(ast.literal_eval(item))
primary=set(primary)

def archive():
    for name,shot in s.items():
        yield name,shot.zone,[shot.sample(f) for f in range(shot.frames)]
    for name,zone,track in candidates():
        if name.isdigit():yield name,zone,track

def unit(x):return x/np.maximum(1e-10,np.linalg.norm(x,axis=-1,keepdims=True))
def pose(track):
    times=np.asarray([int(item[5])-1 for item in track],dtype=int)
    ix=np.where(np.asarray([a['moving'] for a in actors])[None,:],
                times[:,None]%1440,(times[:,None]%120)+meta['overlap'])
    raw=records[(ix+starts).ravel()]
    heading=np.zeros((len(raw),3));heading[:,1]=raw[:,3]
    yaw=Rotation.from_rotvec(heading)
    turn=yaw*Rotation.from_quat(raw[:,42:46])
    scale=np.tile([a['scale'] for a in actors],len(track)).reshape(-1,1)
    skull=raw[:,:3]+scale*(yaw.apply(raw[:,39:42])+turn.apply([0.,.051,.054]))
    return skull.reshape(len(track),len(actors),3)
def project(track):
    eye=np.asarray([item[0] for item in track],float)
    aim=np.asarray([item[1] for item in track],float)
    v=np.tan(np.radians(np.asarray([v[2] for v in track],float))*.5)
    front=unit(aim-eye)
    right=unit(np.cross(front,[0.,1.,0.]))
    up=unit(np.cross(right,front))
    gap=pose(track)-eye[:,None,:]
    def project_on(axis):return np.einsum('tij,tj->ti',gap,axis)
    z=project_on(front)
    x=project_on(right);y=project_on(up)
    span=v[:,None]*np.maximum(z,.016)
    # Include a small shoulder region, hands near a book and a frame guard.
    # Always keep the chosen IDs for the entire take.
    visible=(z>.075)&(np.abs(x)<span*16/9+.29)&(y<span+.56)&(y>-span-.21)
    diameter=.239*args.height/(2*span)
    return np.where(visible,diameter,0.).max(0)
out=dict(height=args.height,threshold=args.pixels,shots={},outsideDefault={},peakPixels={})
for name,zone,track in archive():
    peak=project(track)
    chosen=sorted(np.flatnonzero(peak>=args.pixels).tolist(),key=lambda i:-peak[i])
    ordered=[i for i in chosen if i in primary]
    extra=[i for i in chosen if i not in primary]
    out['shots'][name]=ordered
    if extra:out['outsideDefault'][name]=extra
    if chosen:
        out['peakPixels'][name]={str(i):round(float(peak[i]),1) for i in chosen}
        print(name,ordered,'extra',extra)
out['union']=sorted({i for ids in out['shots'].values() for i in ids})
target=HERE/'cache'
target.mkdir(exist_ok=True)
(target/(args.output+'.json')).write_text(json.dumps(out,indent=2),encoding='utf8')
print(len(out['shots']),'takes;',len(out['union']),'default subjects passed framing.')
