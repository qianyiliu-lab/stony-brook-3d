"""Acquisition for timber, floorware, plaza and weathering. Source scans CC0."""
from catalog import *
import sys
preview=['terracotta_floor_tiles','square_brick_floor','slate_floor','worn_tile_floor',
         'brick_floor','brick_floor_02','brick_floor_003','brick_floor_04',
         'white_maple_veneer','walnut_veneer','wooden_floor_01','wood_floor',
         'asphalt_05','concrete_floor_02','granite_tile_03','granite_tile_02',
         'ash_veneer','natural_walnut_veneer','red_oak_veneer','raw_wooden_floor_01',
         'slate_floor_03','mossy_brick_floor','concrete_floor_01','red_brick_floor']
def download(items,target):
    for a in set(q[0] for q in items):
        try:files(a)
        except Exception as e:print(str(e)[:75])
    ok=[a for a in multi(items) if a is not None]
    (base/(target+'.json')).write_text(json.dumps(ok,indent=1))
    print(len(ok),'/',len(items),flush=True)
if __name__=='__main__':
    if len(sys.argv)==1:download([(a,'Diffuse','1k','jpg') for a in preview],'selection')
    else:download([(a,k,res,'jpg') for a in sys.argv[2:] for res in ('1k','2k') for k in ('Diffuse','nor_gl','Rough')],sys.argv[1])
