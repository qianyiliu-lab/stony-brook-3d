"""Thin the NYS LAS tiles to the two interactive clearings. No redistribution of LAS."""
import sys,numpy as np
from pathlib import Path
from pyproj import Transformer
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root),str(root/'lidar/dep')]
from relief.field import offset,rect,dem
import laspy
tx=Transformer.from_crs(4326,6347,always_xy=True)
inv=Transformer.from_crs(6347,4326,always_xy=True)
windows=[[-135,-145,320,158],[-165,260,10,430]]
def build():
  bounds=np.array([tx.transform(-73.123+x/84230,40.915-z/111055) for x in (-200,360) for z in (-180,465)])
  w,s=bounds.min(axis=0);e,n=bounds.max(axis=0)
  data=[]
  for file in sorted((root/'lidar/raw').glob('*.las')):
    with laspy.open(file) as reader:
      if (reader.header.mins[:2]>[e,n]).any() or (reader.header.maxs[:2]<[w,s]).any():continue
      print(file,flush=True)
      for points in reader.chunk_iterator(1000000):
        E,N=map(np.asarray,(points.x,points.y))
        q=(E>w)&(N>s)&(E<e)&(N<n)&(points.withheld==0)&~np.isin(points.classification,[7,18])
        if q.sum()==0:continue
        lon,lat=inv.transform(E[q],N[q])
        x=(lon+73.123)*84230
        z=(40.915-lat)*111055
        idx=np.logical_or.reduce([(x>a-18)&(z>b-18)&(x<c+18)&(z<d+18) for a,b,c,d in windows])
        if not idx.sum():continue
        y=points.z[q]-offset
        data.append(np.array([x,y,z,points.intensity[q],points.classification[q],points.return_number[q],points.number_of_returns[q]],dtype=np.float32)[:,idx])
  arr=np.concatenate(data,axis=1)
  np.savez_compressed(root/'relief/samples.npz',p=arr)
  print(arr.shape,np.unique(arr[4],return_counts=True))
def points():
  return np.load(root/'relief/samples.npz')['p']
if __name__=='__main__':build()
