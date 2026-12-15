"""Self-contained file:// material annex. Native PBR sources remain original files."""
from catalog import *
import base64
parts=[]
def attach(k,v,path,mime='image/jpeg'):
    assert path.is_file(),path
    parts.append(f"{k}['{v}']='data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}';")
parts.append('const SCANNED={};')
for name in ['red_brick_03','concrete_wall_004']:
    for k in ['Diffuse','nor_gl','Displacement','Rough','AO']:
        attach('SCANNED',name+'-'+k,assets/(name+'-'+k+('-1k.jpg' if k=='AO' else '-2k.jpg')))
for name in ['oak_veneer_03','american_walnut_veneer','terrazzo_tiles','velour_velvet','dirty_carpet','fabric_leather_02','terracotta_floor_tiles','natural_walnut_veneer','concrete_floor_01','brown_mud_leaves_01','brown_mud_02','mossy_rock']:
    for k in ['Diffuse','nor_gl','Rough']:
        src=assets/(name+'-'+k+'-1k.jpg')
        if src.exists():attach('SCANNED',name+'-'+k,src)
attach('SCANNED','pureSky',assets/'qwantani_late_afternoon_puresky-hdri-2k.hdr','application/octet-stream')
(base/'assets.js').write_text('\n'.join(parts),encoding='ascii')
print('Atlas MB',round((base/'assets.js').stat().st_size/1e6,1))
