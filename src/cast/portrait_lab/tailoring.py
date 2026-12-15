"""Numerically measure UV landmarks for buttons on imported clothing textures.

This developer helper reads the source atlas. It does not transform any image.
Units in this script are millimetres. Blender uses metres in portrait.py.
"""
import numpy as np,json,base64,sys
from pathlib import Path
from PIL import Image
import fingers as F
BASE=Path(__file__).resolve().parents[1]/'look'/'cache'
def load_uv(k):
    profile=json.loads((BASE/f'body-{k:02}.json').read_text())
    raw=base64.b64decode(profile['data'])
    n=profile['nv']
    return np.frombuffer(raw,dtype='<u2',count=2*n,offset=6*n).reshape(-1,2)/65535.
def raycast(tpl,pts):
    """Project (x,z) positions onto the frontmost garment surface."""
    p=tpl['points'];tri=tpl['tri']
    keep=((tpl['tint']==1)&(p[:,1]<0)&(np.abs(p[:,0])<115))
    f=tri[keep[tri].all(1)]
    q=np.asarray(pts,float).reshape(-1,2)
    xy=p[f][:,:,[0,2]]
    a=xy[:,0]
    e,f2=xy[:,1]-a,xy[:,2]-a
    cross=lambda x,y:x[...,0]*y[...,1]-x[...,1]*y[...,0]
    det=cross(e,f2)
    det[np.abs(det)<1e-12]=np.nan
    batch=[];wt=[];hit=[]
    for j in range(0,len(q),384):
        r=q[j:j+384,None]-a
        u=cross(r,f2)/det;v=cross(e,r)/det
        bary=np.stack([1.-u-v,u,v],axis=2)
        depth=np.sum(p[f,1]*bary,axis=2)
        depth=np.where((bary>=-1e-8).all(2),depth,1.e5)
        idx=np.argmin(depth,axis=1)
        batch.append(f[idx]);wt.append(bary[np.arange(len(idx)),idx])
        hit.append(np.min(depth,axis=1)<0)
    return np.vstack(batch),np.vstack(wt),np.concatenate(hit)
def sample(photo,uv):
    px=np.rint(uv*np.array(photo.size)-.5).astype(int)
    px[:,1]=photo.height-1-px[:,1]
    return np.asarray([photo.getpixel(tuple(q))[:3] for q in px],float)
if __name__=='__main__':
    photo=Image.open(BASE/'atlas.webp')
    for k in map(int,sys.argv[1:]):
        tpl=F.template(k)
        a,b=tpl['rest'][[0,3],2]
        y=np.arange(int(a)-20,int(b)-1)
        x=np.arange(-21.,22.,2.)
        grid=np.stack(np.meshgrid(x,y),axis=2)
        ids,wt,hit=raycast(tpl,grid)
        uv=np.einsum('ij,ijk->ik',wt,load_uv(k)[ids])
        xyz=np.einsum('ij,ijk->ik',wt,tpl['points'][ids])
        z=sample(photo,uv.clip(.0003,.9997)).reshape(len(y),len(x),3).mean(2)
        z[~hit.reshape(z.shape)]=0
        from scipy.signal import find_peaks
        print(k,'range',y[0],y[-1])
        med=np.median(z[:,[1,2,3,-4,-3,-2]],1)
        mx=np.max(z[:,6:16],axis=1)
        for signal,name in [(mx-med,'light'),(med-z[:,6:16].min(1),'dark')]:
            peaks,_=find_peaks(signal,prominence=20,distance=57)
            for i in peaks:
                print(name,int(y[i]),round(signal[i]),*np.rint(z[i]).astype(int))
