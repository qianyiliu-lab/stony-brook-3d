"""Estimate screen size of performers' faces in the editorial camera list.
The report includes potential occlusions. It never modifies the campus.
"""
import ast,sys,math,json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT))
sys.dont_write_bytecode=True
from picture.blocking import s,pt
CACHE=ROOT/'cast/cache'
meta=json.loads((CACHE/'joints.json').read_text())
actors=meta['actors'][:meta['people']]
records=np.memmap(CACHE/'joints.bin',dtype='f4',mode='r').reshape(-1,meta['stride'])
starts=np.cumsum([0]+[a['frames'] for a in actors[:-1]])
focus=[67,68]
def candidates():
    for name,shot in s.items():
        if name in ('reading','sconces','mezzanine','red','commons','face','lawn','orchard','mall','book','piazza') or shot.zone.lower()=='wang':
            zone=shot.zone if shot.zone in ('library','wang','theatre','admin','sac') else None
            yield name,zone,[shot.sample(int(f)) for f in np.linspace(0,shot.frames-1,5)]
    for node in ast.walk(ast.parse((ROOT/'cinematography.py').read_text(encoding='utf8'))):
        if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id=='local':
            k=ast.literal_eval(node.args[0])
            if k not in (22,23,26,27,37,38,39):continue
            k,label,a,b,v,*extra=[ast.literal_eval(x) for x in node.args]
            f,*o=extra or [4.]
            yield str(k),'wang' if k in (26,27) else 'library',[(pt(a,*o),pt(b,*o),v,f,0,1)]

def head(p,frame):
    a=actors[p]
    t=(frame-1)%1440 if a['moving'] else ((frame-1)%120+meta['overlap'])
    r=records[starts[p]+t]
    k=11+4*7
    yaw=Rotation.from_rotvec([0,r[3],0])
    turn=yaw*Rotation.from_quat(r[k+3:k+7])
    skull=r[:3]+a['scale']*yaw.apply(r[k:k+3])
    return skull+turn.apply([0,.051,.054]),turn.apply([0,0,1])

def report():
    for name,zone,track in candidates():
        seen={}
        for view in track:
            eye,aim,fov,_,_,t=view
            front=np.subtract(aim,eye)
            front/=np.linalg.norm(front)
            right=np.cross(front,[0,1,0])
            right/=np.linalg.norm(right)
            up=np.cross(right,front)
            for a in actors:
                i=a['id']
                if a.get('host')!=zone:continue
                pos,d=head(i,t)
                offset=pos-eye
                z=offset@front
                if z<.15 or z>22:continue
                scale=z*math.tan(math.radians(fov)*.5)
                xy=np.array([offset@right*9/16,offset@up])/scale
                if (np.abs(xy)>1.15).any():continue
                pixels=.239/scale*540
                dot=-(offset@d)/np.linalg.norm(offset)
                if i not in seen or seen[i][0]<pixels:seen[i]=(pixels,dot,t,np.round(xy,2))
        print(name,zone)
        for idx,(px,d,t,xy) in sorted(seen.items(),key=lambda e:-e[1][0])[:7]:
            a=actors[idx]
            print(' %03d %4s %7s %3dpx %+.2f %3d %+.2f/%+.2f'%(idx,a['name'],a['role'],px,d,t,*xy))
            if px>38 and idx not in focus:focus.append(idx)
    print('Candidates',focus)
if __name__=='__main__':report()
