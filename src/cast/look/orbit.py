import sys
import numpy as np
from build import C,face
for i in (0,2,3,4,9):
    x=face.shape(i)
    p,t,f,w,d=C.fit('high-poly',x)
    u=t[f[:,:,1]]
    shell=np.all((u[:,:,0]>.831)&(u[:,:,1]<.168),axis=1)
    ids=f[~shell].reshape(-1,2);ids=np.unique(ids,axis=0)
    pp=p[ids[:,0]];tt=t[ids[:,1]]
    g=pp-C.landmark(x,'eye.L')
    g=g[pp[:,0]>0]*100
    uv=tt[pp[:,0]>0]
    r=np.linalg.norm(g[:,:2],axis=1)
    print(i,'eye L',g.min(0).round(2),g.max(0).round(2),'highest',uv[np.argmax(g[:,2])].round(4))
    if i not in (0,9):continue
    for rad in np.arange(1,16,1):
        hit=(r>rad-1)&(r<=rad)&(g[:,2]>0)
        if hit.any():
            z=g[hit,2]
            print(rad,np.round([r[hit].mean(),z.min(),z.max(),np.sqrt((g[hit]**2).sum(1)).mean()],2),uv[hit].mean(0).round(3),np.std(uv[hit],0).round(3))
