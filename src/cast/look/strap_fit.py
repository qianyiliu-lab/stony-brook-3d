"""Fit relaxed fingertips across both loaded and empty shoulder straps.
The solver projects the fitted garment and trim to the plane of the chest.
"""
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
from scipy.ndimage import map_coordinates,gaussian_filter,maximum_filter
from scipy.spatial.distance import cdist
from pathlib import Path
import json,sys,base64
from hands import decode,envelope,CACHE
sys.path.insert(0,str(CACHE.parents[1]/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

def profile(index,side):
    data=decode(index)
    p,j,ids,w,row=data
    basis,m,co,pieces,distal,groups=envelope(data,side)
    n=row['nv'];nt=row['nt'];b=base64.b64decode(row['data'])
    tint=np.frombuffer(b,dtype='u1',count=n,offset=len(b)-n)
    faces=np.frombuffer(b,dtype='<u2',count=nt*3,offset=n*10).reshape(-1,3)
    shoulder=8+6*side
    # Use the lowest stable strap surface. Skin and cloth behind the padded
    # tape are obstacles too. Exclude the bag body and the arms.
    points=(p-j[2])@m
    if '--calibrate' in sys.argv:
        # Audit poses export only armature transforms; recalibrate against
        # the actual weight-painted garment after the first neutral solve.
        candidates=[a for a in json.loads((CACHE/'straps.json').read_text()) if a['avatar']==index and a['side']==side and a['frame']==40]
        if candidates:
            a=candidates[0]
            matrices=np.array(a['m']).reshape(-1,4,4)
            posed=np.zeros_like(p)
            for ii in range(4):
                M=matrices[ids[:,ii]]
                posed+=(np.einsum('ij,ijk->ik',p,M[:,:3,:3])+M[:,3,:3]*1000)*(w[:,ii,None]/255)
            points=R.from_quat(a['q'][2]).inv().apply(posed-np.array(a['j'][2])*1000)@m
    hids=[10,16][side];base=24+side*5
    is_hand=np.isin(ids[:,0],[hids,*range(base,base+5)])
    local_faces=faces[np.all(is_hand[faces],axis=1)]
    order=np.cumsum(is_hand)-1
    local_faces=order[local_faces]
    edges=np.unique(np.sort(np.stack((local_faces.ravel(),np.roll(local_faces,-1,axis=1).ravel()),axis=1)),axis=0)
    a0,b0=edges.T
    length=np.linalg.norm(co[a0]-co[b0],axis=1)
    selection=edges[length>9.77]
    first,last=selection.T
    global_y=j[shoulder,1]-j[2,1]
    y0=global_y-215
    floor=points[:,2]>-21
    scene=EmbreeScene()
    trim=faces[np.isin(tint[faces[:,0]],[5,6,7])&np.all(floor[faces],axis=1)]
    mesh=TriangleMesh(scene,np.ascontiguousarray(points,'f4'),np.ascontiguousarray(trim,'i4'))
    N=345
    y,x=np.mgrid[:N,:N].astype('f4')
    origins=np.column_stack((x.ravel(),y.ravel()+y0,np.full(x.size,450))).astype('f4')
    ray=np.zeros_like(origins);ray[:,2]=-1
    height=450-scene.run(origins,ray,query='DISTANCE').reshape(N,N)
    ok=height>0
    u=np.arange(N)
    sx=np.array([np.mean(u[q&((u>58)&(u<187))]) if np.any(q&((u>58)&(u<187))) else 0. for q in ok])
    def strap(y):return np.interp(y-y0,u[sx>0],sx[sx>0])
    # The spine and clothing gently twist under the hold. Use their outermost
    # surface as a conservative collision envelope at rest.
    scene2=EmbreeScene()
    body=faces[np.isin(tint[faces[:,0]],[1,14,15,16,17,18,19,20])&np.all(floor[faces],axis=1)]
    garment=TriangleMesh(scene2,np.ascontiguousarray(points,'f4'),np.ascontiguousarray(np.vstack((body,trim)),'i4'))
    relief=np.maximum(0,450-scene2.run(origins,ray,query='DISTANCE').reshape(N,N))
    smoothed=gaussian_filter(relief,1.02)
    proud=maximum_filter(relief,3)
    def height_at(q,broad=False):
        return map_coordinates(smoothed if broad else relief,[q[:,1]-y0,q[:,0]],order=1,mode='nearest')
    desired_y=global_y-np.array([51.,26.,43.,60.,77.])
    desired_x=strap(desired_y)+np.array([33.,4.,-3.,-4.,0.])
    aim=np.column_stack((desired_x,desired_y))
    def transform(a):
        r=R.from_euler('YXZ',a[3:6])*R.from_rotvec([0.,a[6],0.])
        ff=np.column_stack((a[14:18]*.665,-a[14:18]*.745,-a[10:14]))
        return r,R.from_rotvec(np.vstack((a[7:10],ff)))
    def pose(a):
        r,d=transform(a)
        shape=co.copy()
        for (k,b),mat in zip(pieces,d.as_matrix()-np.eye(3)):
            shape[k]+=b@mat.T
        return r.apply(shape)+a[:3]
    h0=height_at(aim)
    init=np.r_[strap(global_y-139)+16.,global_y-139.,np.max(h0)+27.,-.047,-3.112,-.019,.584,0.,0.,0.,.44,.52,.595,.664,.10,.016,-.134,-.311]
    prior=np.r_[29.,23.,19.,.37,.32,.35,.37,.344,.317,.401,.27,.256,.25,.254,.127,.119,.128,.173]
    upper,elbow,wrist=(j[shoulder:shoulder+3]-j[2])@m
    a0=np.linalg.norm(upper-elbow);a1=np.linalg.norm(elbow-wrist)
    palm=basis.apply(j[26+5*side]-j[shoulder+2])@m
    palm/=np.linalg.norm(palm)
    def flexion(a):
        r,_=transform(a)
        d=r.apply(palm)
        arm=a[:3]-upper
        length=np.linalg.norm(arm)
        unit=arm/length
        reach=(length*length+a0*a0-a1*a1)/(2*length)
        height=np.sqrt(max(.001,a0*a0-reach*reach))
        # The same pole as the live solver at rest.
        pole=np.array([.176,-1,.091])
        pole-=unit*(unit@pole)
        pole/=np.linalg.norm(pole)
        e=upper+reach*unit+height*pole
        return ((a[:3]-e)/a1-d)
    return locals()

def fit(index,side,info=False):
    d=profile(index,side)
    init,prior,pose,dist,groups,distal,aim,h0=[d[k] for k in ('init','prior','pose','height_at','groups','distal','aim','h0')]
    first,last=d['first'],d['last']
    def bridge(q,broad):
        z=q[first]*.5+q[last]*.5
        if broad:h=dist(z,True)
        else:h=map_coordinates(d['proud'],[z[:,1]-d['y0'],z[:,0]],order=1,mode='nearest')
        return z[:,2]-h
    if '--calibrate' in sys.argv:
        candidates=[a for a in json.loads((CACHE/'straps.json').read_text()) if a['avatar']==index and a['side']==side]
        if not candidates:
            return json.loads((CACHE/'harness.json').read_text())[str(index)][side],np.full(6,np.nan)
    def details(a):
        q=pose(a)
        tips=np.stack([q[g].mean(0) for g in distal])
        y=q[:,2]-dist(q)
        gaps=np.array([y[g].min() for g in groups])
        return y.min(),gaps,tips
    if info:
        print('Start',init[:3].round(1),'aim',aim.round(1).T,'heights',h0.round(1))
        mm,g,tips=details(init);print('Initial',round(mm,2),g.round(1),tips.round(1))
    def residual(a,broad):
        q=pose(a)
        tips=np.stack([q[g].mean(0) for g in distal])
        y=q[:,2]-dist(q,broad)
        gaps=np.array([y[g].min() for g in groups])
        spread=(np.diff(tips[1:,1])+17.)/3.9
        pinch=tips[0]-tips[1]
        # Keep the thumb around the outside of the webbing, not inside the index.
        close=np.array([cdist(q[groups[0]],q[groups[1]]).min(),
                        *[cdist(q[g],q[h]).min() for g,h in zip(distal[1:4],distal[2:5])]])
        pad=(np.minimum(close-[3.8,2.8,2.6,2.3],0)/(.93 if broad else .29))
        pinch=np.minimum(np.array([pinch[0]-19.85,-pinch[2]-8.8]),0)/np.array([2.42,3.1])
        return np.r_[(a-init)/prior,((tips[:,:2]-aim)/np.array([9.2,11.4])).ravel(),
              np.diff(a[10:14])/.219, spread, pad,pinch,d['flexion'](a)/.095, ((tips[1:,2]-dist(tips[1:],True)-8.)/np.array([5.,6.,7.,8.])).ravel(),
              np.minimum(bridge(q,broad)-1.67,0)/(3.48 if broad else .44),
              (gaps-[4.9,1.38,1.24,1.64,2.47])/([8.,4.,4.,4.4,4.] if broad else [3.05,.581,.614,.924,1.36]),
              np.minimum(y-.741,0)/(4.73 if broad else .279)]
    lo=init-prior*2.42;hi=init+prior*2.42
    lo[10:14]=-.174;hi[10:14]=1.178; lo[17]=-.91; lo[2]-=45.;hi[1]+=56.;hi[4]=-2.13
    best=None
    for seed,add in enumerate(([48.,23.,-55.],[39.,18.,-41.],[19.,11.,-25.],[-8.,11.,-25.],[11.,16.,-27.],[-4.,37.,-31.])):
        start=init.copy();start[:3]+=add
        if seed<2:
            start[3:10]=[.38 if seed==0 else -.087,-2.39,-.458 if seed==0 else -.227,.79,.366,-.28,-.054]
            start[10:]=[.93,.82,.771,.773,.077,.033,-.12,-.49]
        start[7:10]=[-.19,-.128,-.352]
        a=least_squares(residual,start,args=(True,),max_nfev=58,ftol=.00018,bounds=(lo,hi),x_scale='jac').x
        r=least_squares(residual,a,args=(False,),max_nfev=71,ftol=.00009,bounds=(lo,hi),x_scale='jac')
        if best is None or r.cost<best.cost:best=r
        if best.cost<49 and details(best.x)[1][1:4].max()<2.89:break
    a=best.x
    low,gaps,tips=details(a)
    if low<.25:
        a[2]+=.25-low
        low,gaps,tips=details(a)
    if info:print('fitted',a.round(3),tips.round(1),'cost',round(best.cost,2),'flexion',np.round(np.rad2deg(2*np.arcsin(np.linalg.norm(d['flexion'](a))*.5)),2))
    # A high seam on the smaller daypack touches the base of the palm.
    # Compensate by less than the width of its decorative piping.
    if index==4 and side==0:a[:3]+=[1.78,.587,.081]
    wrist,delta=d['transform'](a);m=d['m'];basis=d['basis']
    def Q(rot):return R.from_matrix(m@rot.as_matrix()@m)*basis
    result=dict(w=np.round(a[:3]@m/1000,7).tolist(),q=[r.as_quat().round(7).tolist() for r in [Q(wrist),*[Q(wrist*r) for r in delta]]])
    return result,np.r_[low,gaps]
def main():
    ids=[int(q) for q in sys.argv if q.isdigit()]
    save=CACHE/'harness.json'
    allrows=json.loads(save.read_text()) if save.exists() else {}
    for k in ids or [0,1,4,5,7,8,11]:
        row=[]
        for side in [0,1]:
            r,d=fit(k,side,'--info' in sys.argv)
            print(k,side,'least / finger gaps mm',d.round(2),flush=True)
            row.append(r)
        allrows[str(k)]=row
    save.write_text(json.dumps(allrows,separators=(',',':')))
if __name__=='__main__':main()
