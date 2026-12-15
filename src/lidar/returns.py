"""Film insert: sample measured points only, with one return per occupied local voxel first."""
import pathlib,sys
import numpy as np
from pyproj import Transformer
root=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(root/'dep'))
import laspy

inv=Transformer.from_crs(6347,4326,always_xy=True)
X0,X1,Z0,Z1=-580,520,-600,540
target=2000000
parts=[]
for p in sorted((root/'raw').glob('u_*.las')):
    with laspy.open(p) as src:
        if (src.header.maxs[0]<657470 or src.header.mins[0]>658600 or
            src.header.maxs[1]<4530460 or src.header.mins[1]>4531630):continue
        for pts in src.chunk_iterator(1000000):
            e,n,h,cls=np.asarray(pts.x),np.asarray(pts.y),np.asarray(pts.z),pts.classification
            ok=(e>=657470)&(e<658600)&(n>=4530460)&(n<4531630)&(cls!=7)&(cls!=18)&(pts.withheld==0)
            if not np.any(ok):continue
            lon,lat=inv.transform(e[ok],n[ok])
            x=(lon+73.123)*84230
            z=(40.915-lat)*111055
            y=h[ok]-43.38
            keep=(x>=X0)&(x<=X1)&(z>=Z0)&(z<=Z1)
            parts.append(np.column_stack((x[keep],y[keep],z[keep])).astype('<f4'))
xyz=np.concatenate(parts)
del parts
rng=np.random.default_rng(837)
xyz=xyz[rng.permutation(len(xyz))]
q=np.floor(xyz/.74).astype(np.int64)
key=(q[:,0]*2048+q[:,2])*512+q[:,1]
idx=np.unique(key,return_index=True)[1]
print(len(xyz),'valid in frame,',len(idx),'occupied 74 cm voxels')
if len(idx)<target:
    mask=np.ones(len(xyz),bool)
    mask[idx]=False
    idx=np.concatenate((idx,np.flatnonzero(mask)[:target-len(idx)]))
sample=xyz[rng.permutation(idx)[:target]]
out=root/'returns.bin'
sample.tofile(out)
verify=np.fromfile(out,dtype='<f4').reshape(-1,3)
assert np.array_equal(verify,sample) and len(verify)==target and np.all(np.isfinite(verify))
print(len(verify),out.stat().st_size,'bytes',verify.min(axis=0),verify.max(axis=0))
