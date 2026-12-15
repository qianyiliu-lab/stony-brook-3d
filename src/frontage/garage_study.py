"""Public 2024 Long Island LAS returns in the Administration Garage frame.
The output is control data and top-deck plane checks for the scene.
"""
from pathlib import Path
import sys,json,math,numpy as np
here=Path(__file__).resolve().parent
root=here.parent
sys.path[:0]=[str(root),str(root/'lidar/dep'),str(here)]
from relief.field import dem,offset
from pyproj import Transformer
def here_to_world(x,z):
    return (224+x*math.cos(.157)-z*math.sin(.157),34.3+x*math.sin(.157)+z*math.cos(.157))
def world_to_here(x,z):
    return ((x-224)*math.cos(.157)+(z-34.3)*math.sin(.157),-(x-224)*math.sin(.157)+(z-34.3)*math.cos(.157))
def sample():
    import laspy
    trans=Transformer.from_crs(6347,4326,always_xy=True)
    points=[]
    with laspy.open(root/'lidar/raw/u_6570053000.las')as src:
        for part in src.chunk_iterator(960000):
            mask=(part.x>658260)&(part.x<658454)&(part.y>4530801)&(part.y<4531032)&~np.isin(part.classification,[7,18])&(part.withheld==0)
            lon,lat=trans.transform(part.x[mask],part.y[mask])
            u,v=world_to_here((lon+73.123)*84230,(40.915-lat)*111055)
            y=part.z[mask]-offset
            points.append(np.asarray([u,v,y,part.intensity[mask],part.classification[mask]],np.float32))
    np.savez_compressed(file,points=np.concatenate(points,axis=1))
file=here/'parking/garage.npz'
if not file.exists():sample()
x,z,y,intensity,label=np.load(file)['points']
def original(x,z):
    return 1.359-.03485*(x-69)+.01086*z+3.095*np.where((x>=59.34)&(x<=77.66),np.clip(z/69.407,0,1),z>=69.407)
def filtered_fit(u,v,k):
    A=np.stack([u-69,v,np.ones_like(u)],axis=1)
    mask=np.ones(len(k),bool)
    for step in [3.,1.,.54,.31,.236,.198]:
        comp=np.linalg.lstsq(A[mask],k[mask],rcond=None)[0]
        err=abs(A@comp-k)
        mask=err<step
    return comp,np.percentile(err,[25,50,75,90]),len(k),sum(mask)
def areas():
    for j,(a,b)in enumerate([(-27.42,0),(0,69.407),(69.407,112.34)]):
        for i,(c,d)in enumerate([(40.53,59.34),(59.34,77.66),(77.66,96.904)]):
            yield (i,j),(c,d,a,b)
if __name__=='__main__':
    for (i,j),(c,d,a,b)in areas():
        mask=(x>c+.521)&(x<d-.512)&(z>a+.616)&(z<b-.622)
        old=abs(original(x,z)-y)[mask]
        comp,err,n,m=filtered_fit(x[mask],z[mask],y[mask])
        print(i,j,int(n),int(m),np.round(comp,6),np.round(np.percentile(old,[50,90]),3),np.round(err,3))
