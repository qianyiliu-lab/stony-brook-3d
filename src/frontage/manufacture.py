"""A relief sign for the foyer. Outlines are baked from the open DejaVu Sans
letterforms into the two lines of the sign. No font is required at runtime."""
import json
from pathlib import Path
from shapely.geometry import Polygon, MultiPolygon
from matplotlib.textpath import TextPath
from matplotlib.font_manager import FontProperties,findfont
import matplotlib
f=FontProperties(family='DejaVu Sans',weight='bold')
assert 'DejaVuSans-Bold' in findfont(f)
def line(text,y,width,height,tracking,f=f):
    start=0;shapes=[]
    for letter in text:
        if letter==' ':
            start+=height*.459+tracking
            continue
        path=TextPath((0,0),letter,size=1000,prop=f)
        bbox=path.get_extents();asc=height/729
        obj=Polygon()
        for poly in path.to_polygons():
            obj=obj.symmetric_difference(Polygon([(x-bbox.xmin,z) for x,z in poly]))
        for piece in getattr(obj,'geoms',[obj]):
            if piece.area<6:continue
            piece=piece.simplify(.61,preserve_topology=True)
            shapes.append([[(x*asc+start,z*asc+y) for x,z in list(ring.coords)[:-1]] for ring in [piece.exterior,*piece.interiors]])
        start+=bbox.width*asc+tracking
    length=start-tracking
    return [[[[round(width*(x/length-.5),5),round(z,5)] for x,z in r] for r in glyph] for glyph in shapes]
if __name__=="__main__":
    data=[line('STALLER',1.841,4.74,.577,.137),line('CENTER FOR THE ARTS',1.16,5.788,.213,.0552)]
    code='const words='+json.dumps(data,separators=(',',':'))+';\n'
    Path(__file__).with_name('stage_type.js').write_text(code,encoding='ascii')
    print(sum(map(len,data)),'cast letters',len(code))
