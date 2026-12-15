"""Characterise garment loop seams in fitted body space."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import compile as C
from build import face
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

for index in [2,9]:
    name,sex,pigment,physique,head,outfit,shoe,hair,iris,brow,pack,specs=C.CAST[index]
    xyz=face.shape(index)
    joints=C.joints_for(xyz)
    apparel=C.clothing('M02' if index==2 else outfit)
    print(index,apparel)
    p,t,f,w,d=C.fit(apparel,xyz)
    channel=C.cloth_parts(p,f)
    e=f[:,:,0]
    ordered=np.sort(np.stack((e.ravel(),np.roll(e,1,axis=1).ravel()),axis=1),axis=1)
    edges,counts=np.unique(ordered,axis=0,return_counts=True)
    a=edges[counts==1]
    n,label=connected_components(coo_matrix((np.ones(len(a)),(a[:,0],a[:,1])),shape=(len(p),len(p))),directed=False)
    for row in np.unique(label[a.ravel()]):
        ii=np.flatnonzero(label==row)
        if len(ii)<4:continue
        pts=(p[ii]-joints[0])*100
        print(row,len(ii),channel[ii[0]],'min',pts.min(0).round(),'max',pts.max(0).round())
