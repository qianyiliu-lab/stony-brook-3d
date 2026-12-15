"""Read check.cjs traces and report crossings with measured features and map outlines."""
import json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from shapely.geometry import LineString,Polygon,Point
ROOT=Path(__file__).resolve().parent.parent
d=json.loads((ROOT/'campus.json').read_text())
samples=np.array(json.loads((ROOT/'cast/samples.json').read_text()))
walk=samples[:,:,[0,2]].transpose((1,0,2))
for label,limit in [('measuredGrove',.66),('lamps',.49),('cars',1.26),('trees',.50)]:
    tree=cKDTree([row[:2] for row in d[label]])
    dist,index=tree.query(walk)
    for i in np.flatnonzero(dist.min(1)<limit):
        j=dist[i].argmin()
        print(label,i,round(dist[i,j],3),walk[i,j].round(2),d[label][index[i,j]][:3])
walls=[(r['n'],Polygon(r['p'],r['holes']).buffer(0)) for r in d['b']]
walls+=[('Water',Polygon(line).buffer(0)) for line in d['water']]
for actor,path in enumerate(walk):
    shape=LineString(path).buffer(.30)
    for name,obj in walls:
        overlaps=shape.intersection(obj)
        if not overlaps.is_empty and overlaps.area>.005:
            print(actor,name,round(overlaps.area,2),list(np.round(overlaps.bounds,1)))
