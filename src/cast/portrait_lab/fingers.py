"""Extract geometric distal nail landmarks using the clothed rest hand."""
from pathlib import Path
import numpy as np
import sys
HERE=Path(__file__).resolve().parent
def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
def template(k):
    with np.load(HERE.parent/'motion.npz') as d:
        p='profile'+str(k)+'_'
        return dict(points=d[p+'p'].astype(float)/14.,normals=d[p+'n']/127.,tri=d[p+'t'],weights=d[p+'w'],rest=d['joints'][k]*1000,tint=d[p+'tint'])
def distal(tpl,b,debug=False,summary=False):
    v=tpl['points'];j=tpl['rest'];weight=tpl['weights']
    q=np.flatnonzero((tpl['tint']==0)&(weight[0,:,0]==b)&(weight[1,:,0]==255))
    x=v[q]
    side=(b-24)//5;digit=(b-24)%5
    S=1 if side==0 else -1
    wrist=j[10+6*side]
    knuckle=j[24+5*side]
    across=unit(j[27+5*side]-j[25+5*side])
    v0=j[b];d=np.linalg.norm(x-v0,axis=1)
    top=d.max();tip=x[d>top-3.3].mean(0)
    mid=x[(d>top-27)&(d<top-13)].mean(0)
    axis=unit(tip-mid)
    normal=unit(np.cross(across,axis))*S
    if digit==0:
        normal=unit(np.cross(axis,v0-wrist))*S
    lateral=unit(np.cross(axis,normal))
    basis=np.stack([lateral,axis,normal])
    y=(x-tip)@basis.T
    n=tpl['normals'][q]@basis.T
    idx=(y[:,1]>-16.)
    q=q[idx];x=x[idx];y=y[idx];n=n[idx]
    # Dominant distal face near the end of each digit.
    N=np.linalg.norm(n[:,None,:]-n[None,:,:],axis=2)
    similarity=(N<.486).sum(1)
    seed=similarity.argmax()
    def row(a):return ' '.join('%+.2f'%f for f in a)
    if not summary:print('digit',b,'normal',row(normal),'axis',row(axis),'seed',int(q[seed]),row(y[seed]),row(n[seed]),'similar',similarity[seed])
    if debug:
        for i in np.argsort(y[:,1]):
            if n[i,2]>.25 or N[i,seed]<.42:
                print('%d (%+d) %s N %s %d'%(q[i],q[i]-q.min(),row(y[i]),row(n[i]),similarity[i]))
    return q,x,y,tip,basis,seed,n
if __name__=='__main__':
    k=int(sys.argv[1]);tpl=template(k)
    for b in range(24,34):
        distal(tpl,b,str(b) in sys.argv[2:])
