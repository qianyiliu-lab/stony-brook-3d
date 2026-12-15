import xml.etree.ElementTree as ET, glob,os, numpy as np
from shapely.geometry import Polygon,LineString,Point,box
from collections import Counter
nodes={}; ways={}; points={}; rels={}
def loc(a):
    return (round((float(a['lon'])+73.123)*84230,2),round((40.915-float(a['lat']))*111055,2))
for f in sorted(glob.glob('campus*.osm')):
    for e in ET.parse(f).getroot():
        if not 'id' in e.attrib:continue
        id=int(e.get('id'))
        tags={t.get('k'):t.get('v') for t in e.findall('tag')}
        if e.tag=='node':
            nodes[id]=loc(e.attrib)
            if tags:points[id]=tags
        elif e.tag=='way':
            ways[id]=([int(n.get('ref')) for n in e.findall('nd')],tags)
        elif e.tag=='relation':
            rels[id]=([(n.get('role'),int(n.get('ref'))) for n in e.findall('member') if n.get('type')=='way'],tags)
def paths():
    for i,(nds,t) in ways.items():
        if all(n in nodes for n in nds) and len(nds)>1:yield i,[nodes[n] for n in nds],t
if __name__=='__main__':
    print(len(nodes),len(ways),len(rels));print(Counter(t.get('building') for _,p,t in paths()))
    for i,p,t in paths():
        a=LineString(p);x,z=a.centroid.coords[0]
        if (abs(x)<640 and abs(z)<560 and t.get('building')) or t.get('amenity')=='fountain' or t.get('natural')=='water' or t.get('amenity')=='university':
            print(i,t.get('name','?'),tuple(round(q) for q in a.bounds),t.get('building:levels'),t.get('height'))
    print([(nodes[i],t) for i,t in points.items() if t.get('amenity')=='fountain'])
