from catalog import *
import base64
queue=[]
t=listing('textures')
for name in ['red_brick_03','concrete_wall_004']:
    queue.extend([(name,k,'2k','jpg') for k in ['Diffuse','nor_gl','Displacement','Rough']])
    queue.extend([(name,'AO','1k','jpg'),(name,'Displacement','2k','png'),(name,'Diffuse','4k','jpg'),(name,'nor_gl','4k','jpg')])
for name in ['oak_veneer_03','american_walnut_veneer','terrazzo_tiles','fabric_leather_02','fabric_pattern_07','dirty_carpet','velour_velvet','granite_wall','precast_concrete_wall','dark_wood','red_bricks_04','brown_brick_02']:
    try:
        channels=files(name)
        print(name,t.get(name,{}).get('dimensions'),flush=True)
        for k in ('Diffuse','nor_gl','Rough'):
            if k in channels:queue.append((name,k,'1k','jpg'))
    except Exception as e:print(str(e)[:100])
for name in ['qwantani_afternoon_puresky','qwantani_late_afternoon_puresky']:
    queue.append((name,'hdri','2k','hdr'))
    queue.append((name,'hdri','4k','hdr'))
ok=[it for it in multi(queue) if it is not None]
print(len(ok),'/',len(queue))
(base/'downloads.json').write_text(json.dumps(ok,indent=1))
