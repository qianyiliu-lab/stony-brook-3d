"""Extract campus-scale georeferenced heights from NYS public 2024 survey."""
import json, pathlib, sys, time
import numpy as np
import rasterio
from pyproj import Transformer
from scipy.ndimage import distance_transform_edt, map_coordinates

root = pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(root/'dep'))
import laspy

raw = root/'raw'
west, south, east, north = -73.140,40.900,-73.103,40.933
H,W = 3700,3200
tx = Transformer.from_crs(4326,6347,always_xy=True)
inv = Transformer.from_crs(6347,4326,always_xy=True)
cols = west+(np.arange(W)+.5)*(east-west)/W
rows = north-(np.arange(H)+.5)*(north-south)/H
ground = np.empty((H,W),np.float32)
with rasterio.open(raw/'ground.tif') as src:
    base = src.read(1)
    assert src.transform.a==1 and src.transform.e==-1
    for r in range(0,H,100):
        x,y=tx.transform(*np.meshgrid(cols,rows[r:r+100]))
        ground[r:r+100] = map_coordinates(base,[src.bounds.top-y-.5,x-src.bounds.left-.5],order=1,cval=np.nan)
assert np.all(np.isfinite(ground)) and ground.min()>-10
print('DTM',ground.shape,ground.min(),ground.max(),flush=True)
dsm=np.full(H*W,-1e5,np.float32)
hits=np.zeros(H*W,np.uint16)
multi=np.zeros_like(hits)
tiles=[raw/x['attributes']['FILENAME'] for x in json.loads((root/'index.json').read_text())['features']]
assert len(tiles)==11
stats=[]
deadline=time.time()+300
for path in sorted(tiles,key=lambda p:not p.exists()):
    while not path.is_file() and time.time()<deadline:
        time.sleep(2)
    with laspy.open(path) as src:
        n=0
        gtest=[]
        assert '6347' in str(src.header.parse_crs()) and '5703' in str(src.header.parse_crs())
        for pts in src.chunk_iterator(1_000_000):
            x,y,z,cls=np.asarray(pts.x),np.asarray(pts.y),np.asarray(pts.z),pts.classification
            ok=(x>=656550)&(x<659800)&(y>=4529300)&(y<4533100)&(cls!=7)&(cls!=18)&(pts.withheld==0)
            ids=np.flatnonzero(ok)
            if not len(ids): continue
            lon,lat=inv.transform(x[ids],y[ids])
            c=np.floor((lon-west)*(W/(east-west))).astype(np.int32)
            r=np.floor((north-lat)*(H/(north-south))).astype(np.int32)
            keep=(c>=0)&(c<W)&(r>=0)&(r<H)
            ids=ids[keep]
            pix=r[keep]*W+c[keep]
            np.maximum.at(dsm,pix,z[ids].astype('f4'))
            np.add.at(hits,pix,1)
            np.add.at(multi,pix[pts.number_of_returns[ids]>1],1)
            n+=len(ids)
            bare=(cls[ids]==2)
            gtest.extend((z[ids][bare][::100]-ground.ravel()[pix[bare][::100]]).tolist())
        test=np.round(np.percentile(np.abs(gtest),[50,95]),3).tolist() if gtest else None
        stats.append(dict(tile=path.name,all_points=src.header.point_count,used=n,ground_abs_delta_m_p50_p95=test))
        print(stats[-1],flush=True)
hits=hits.reshape(H,W)
multi=multi.reshape(H,W)
dsm=dsm.reshape(H,W)
dist,ij=distance_transform_edt(hits==0,return_indices=True)
empty=hits==0
dsm[empty]=dsm[ij[0,empty],ij[1,empty]]
dsm[dist>2.5]=ground[dist>2.5]
dsm=np.maximum(dsm,ground)
assert np.all(np.isfinite(dsm))
summary=dict(total_points=sum(int(q['all_points']) for q in stats),used=sum(int(q['used']) for q in stats),
             occupied_fraction=float((hits>0).mean()),filled_nearest_fraction=float((empty&(dist<=2.5)).mean()),
             filled_terrain_fraction=float((dist>2.5).mean()),ground_m=[float(ground.min()),float(ground.max())],
             max_dsm_m=float(dsm.max()),tiles=stats)
print(summary)
(root/'stats.json').write_text(json.dumps(summary,indent=2,default=int))
np.savez(root/'grid.npz',ground=ground,dsm=dsm,hits=hits.astype(np.uint8),multi=multi.astype(np.uint8),
         bounds=[west,south,east,north])
