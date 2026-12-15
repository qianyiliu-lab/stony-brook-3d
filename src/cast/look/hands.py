"""Solve book-hand contacts on the clothed avatar mesh, ahead of browser playback.
Pose the wrist and five proximal joints independently, preserving the authored distal curl.
All distances for the optimiser are in millimetres in a page's local space.
"""
from pathlib import Path
import json,base64,sys
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.optimize import least_squares
CACHE=Path(__file__).resolve().parent/'cache'

def decode(index):
    row=json.loads((CACHE/('body-%02d.json'%index)).read_text())
    raw=base64.b64decode(row['data'])
    n=row['nv'];m=row['nt']
    p=np.frombuffer(raw,dtype='<i2',count=n*3).reshape(n,3)/14.
    j=np.asarray(row['joints'])*1000
    ids,w=np.frombuffer(raw,dtype='u1',count=n*8,offset=13*n+6*m).reshape(2,n,4)
    return p,j,ids,w,row

def envelope(data,side):
    p,j,ids,w,row=data
    idx=[10,16][side];start=24+5*side;s=2*side-1
    basis=R.from_quat(row['handBases'][side])
    mirror=np.diag([s,1,1])
    tags=np.arange(start,start+5)
    sel=(ids[:,0]==idx)|np.isin(ids[:,0],tags)
    base=basis.apply(j[tags]-j[idx])@mirror
    co=basis.apply(p[sel]-j[idx])@mirror
    ids=ids[sel].astype('i4')
    weight=np.sum((ids[:,:,None]==tags[None,None,:])*w[sel][:,:,None],axis=1)/255.
    envelopes=[];distal=[];pieces=[]
    for i in range(5):
        ids_i=np.flatnonzero(weight[:,i]>.85)
        length=np.linalg.norm(co[ids_i]-base[i],axis=1)
        distal.append(ids_i[length>length.max()*.79])
        envelopes.append(ids_i)
        # Save only sparse nonzero weights, full skin is still included.
        ki=np.flatnonzero(weight[:,i]>0)
        part=(co[ki]-base[i])*weight[ki,i,None]
        pieces.append((ki,part))
    return basis,mirror,co,pieces,distal,envelopes

def fit(data,side,debug=False):
    basis,mirror,co,pieces,distal,envelopes=envelope(data,side)
    s=2*side-1
    # Contact reference with page curling towards the top of the block.
    def top(x):
        return 2+7*np.sin(np.clip((x-1.5)/113.,0,1)*np.pi)
    def signed(q):
        x,y,z=q.T
        # Bound the covering and the upper page independently.
        cover=np.maximum(np.abs(x-59)-59.5,np.maximum(np.abs(y+11)-2,np.abs(z)-92))
        sheets=np.maximum(np.maximum(np.abs(x-58)-57,np.abs(z)-89.5),np.maximum(-9-y,y-top(x)))
        return np.minimum(cover,sheets)
    def rotations(a):
        return R.from_euler('Z',a[3])*R.from_euler('YXZ',a[4:7]),R.from_rotvec(np.vstack((a[7:10],np.column_stack((a[10:14],np.zeros(4),a[14:18])))))
    def forward(a):
        wrist,delta=rotations(a)
        out=co.copy()
        for (ki,m),r in zip(pieces,delta.as_matrix()-np.eye(3)):
            out[ki]+=m@r.T
        return out@wrist.as_matrix().T+a[:3]
    # Poses have a small deliberate stagger, mirroring the leading thumb.
    side_shift=5*s
    hint=np.array([146,-26,-99+side_shift,-.71,-.13,-1.806,.04,-.25,-.02,-.12,.02,.02,.045,.083,-.027,-.033,-.069,-.097])
    lo=np.array([110,-71,-145,-1.7,-.76,-2.5,-.62,-1.2,-1.2,-1.25,-.40,-.34,-.34,-.43,-.68,-.68,-.68,-.68])
    hi=np.array([196,13,-58,-.10,.61,-1.12,.62,1.2,1.2,1.09,.43,.34,.34,.49,.49,.49,.49,.49])
    priors=np.array([15,17,19,.35,.28,.24,.28,.36,.47,.41,.106,.083,.086,.127,.23,.23,.23,.23])
    aims=np.array([[91,13,21],[73,-21,51],[54,-21,32],[49,-24,10],[56,-30,-14]])
    aims[:,2]+=side_shift
    def error(a,final):
        q=forward(a)
        tips=np.array([q[ii].mean(0) for ii in distal])
        residual=[(a-hint)/priors,((tips-aims)/[16,6,19]).ravel(),
                  (np.diff(a[10:14])-[.009,.013,.008])/.15,
                  np.diff(a[14:18])/.23]
        # Require the thumb to rest *above* the page, not in the page edge.
        signed_y=q[distal[0],1]-top(q[distal[0],0])
        touches=[signed_y.min()]
        for i in range(1,5):
            env=q[distal[i]]
            touches.append(-env[:,1].max()-13)
        residual.append((np.asarray(touches)-[.13,.15,.24,1.7,5.7])/
                        ([.75,.19,.41,2.2,5] if final else [1.,1.,1.7,4.,6.]))
        residual.append((np.diff(-tips[:,2])-[0,21,21,19])[1:]/6.0)
        residual.append(np.array([(tips[0,0]-99)*.16,(tips[1,0]-77)*.12]))
        if final:
            d=signed(q)
            residual.append(np.array([(d[envelopes[0]].min()-.11)/.12]))
            # Penalize all intersecting skin samples, including the palm.
            residual.append(np.minimum(0,d)/.12)
        else:residual.append(np.minimum(0,signed(q))*.13)
        return np.concatenate(residual)
    a=least_squares(error,hint,args=(False,),bounds=(lo,hi),max_nfev=42,ftol=.0006,x_scale='jac').x
    res=least_squares(error,a,args=(True,),bounds=(lo,hi),max_nfev=52,ftol=.0001,x_scale='jac')
    if signed(forward(res.x)).min()<-.11:
        # Widen the initial palm and repeat the final constrained solve. A
        # thumb caught on the corner otherwise creates a false local minimum.
        start=res.x.copy()
        start[0]=min(start[0]+5,hi[0]-.01)
        start[1]=max(start[1]-2,lo[1]+.01)
        second=least_squares(error,start,args=(True,),bounds=(lo,hi),max_nfev=67,ftol=.00002,x_scale='jac')
        if second.cost<res.cost:res=second
    a=res.x
    wrist,delta=rotations(a)
    q=forward(a)
    e=signed(q)
    tips=np.array([q[ii].mean(0) for ii in distal])
    contacts=np.array([e[ii].min() for ii in distal])
    contacts[0]=e[envelopes[0]].min()
    dist=np.array([e.min(),*contacts])
    if debug:
        print('Pose',np.round(a,3),'tips',np.round(tips,1),'error',np.round(res.fun,1),'cost',round(res.cost,2))
    leaf=R.from_euler('Z',s*.22)
    transform=leaf*R.from_matrix(mirror@wrist.as_matrix()@mirror)
    orient=[transform*basis]
    for d in delta:
        orient.append(transform*R.from_matrix(mirror@d.as_matrix()@mirror)*basis)
    solution={'w':np.round(leaf.apply(mirror@a[:3])/1000.,7).tolist(),'q':[rot.as_quat().round(7).tolist() for rot in orient]}
    return solution,dist

def main():
    only=[int(x) for x in sys.argv[1:] if x.isdigit()]
    solutions={};report=[]
    path=CACHE/'grips.json'
    if only and path.exists():solutions=json.loads(path.read_text())
    for index in only or range(13):
        data=decode(index)
        duo=[]
        for side in (0,1):
            grip,errors=fit(data,side,'--details' in sys.argv)
            duo.append(grip)
            print(index,side,'Worst clearance / pad gaps mm',errors.round(2),flush=True)
            report.append(errors)
        solutions[str(index)]=duo
    path.write_text(json.dumps(solutions,separators=(',',':')))
    print('Maximum penetration',round(float(-np.min(report)),3),'mm. Max thumb/index gaps',np.max(report,axis=0)[1:3].round(2),'mm.')
if __name__=='__main__':main()
