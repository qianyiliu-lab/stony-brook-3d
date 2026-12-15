"""Bundle the facade sources with the three fixed, cast-metal signs.

Only the generated staller-extra.js is needed by the website. Source typography
is DejaVu Sans, bundled with Matplotlib. Its permission text accompanies the
fixed outlines to preserve attribution in an offline deployment.
"""
from pathlib import Path
import numpy as np, json, matplotlib
from matplotlib.textpath import TextPath
from matplotlib.font_manager import FontProperties
from shapely.geometry import Polygon
here=Path(__file__).resolve().parent
def outline(text,style):
    path=TextPath((0,0),text,size=1250,prop=FontProperties(family='DejaVu Sans',weight=style))
    box=path.get_extents()
    rings=[Polygon(p).simplify(.327,preserve_topology=True) for p in path.to_polygons() if len(p)>3]
    bounds=[p for p in rings if not p.exterior.is_ccw]
    holes=[p for p in rings if p.exterior.is_ccw]
    assert len(bounds)==len(text.replace(' ',''))+text.count('i')
    def pack(p):
        points=np.array(p.exterior.coords)[:-1]
        points-=np.array([(box.x0+box.x1)/2,(box.y0+box.y1)/2])
        return np.rint(points/[box.width,box.height]*1000000).astype(int).ravel().tolist()
    return [[pack(outer),*[pack(hole) for hole in holes if outer.contains(hole)]] for outer in bounds]
parts=['// Source and reference measurements: frontage/. Bundled for file:// deployment.']
for name in ['shell','library','arts_exterior','reflections']:
    parts.append((here/(name+'.js')).read_text(encoding='utf8'))
parts.append('const campusInscription=[')
for text,style in [('Frank Melville Jr. Memorial','bold'),('LIBRARY','normal'),('STALLER CENTER FOR THE ARTS','normal')]:
    parts.append('// '+text)
    parts.append(json.dumps(outline(text,style),separators=(',',':'))+',')
parts.append('];')
license=(Path(matplotlib.get_data_path())/'fonts/ttf/LICENSE_DEJAVU').read_text(encoding='utf8')
parts.append('/* Fixed architectural lettering. DejaVu Sans.\n'+license+'\n*/')
(here.parent/'staller-extra.js').write_text('\n'.join(parts)+'\n',encoding='utf8')
