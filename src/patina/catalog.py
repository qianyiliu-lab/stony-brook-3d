"""Download the Poly Haven metadata for architectural PBR scans. CC0.
https://polyhaven.com/license . Geometry, mask and UV design are project-specific.
"""
from pathlib import Path
import sys,concurrent.futures,requests,re,json,hashlib
base=Path(__file__).resolve().parent
assets=base/'scans'
assets.mkdir(exist_ok=True)
def get(url):
    res=requests.get(url,timeout=65,headers={'User-Agent':'IndependentCampusModel/2.0 (local graphics project)'})
    res.raise_for_status()
    return res
def listing(name):
    file=base/(name+'.json')
    if not file.exists():
        res=get('https://api.polyhaven.com/assets?t='+name)
        file.write_bytes(res.content)
    return json.loads(file.read_bytes())
def files(asset):
    file=assets/(asset+'.json')
    if not file.exists():
        data=get('https://api.polyhaven.com/files/'+asset)
        file.write_bytes(data.content)
    return json.loads(file.read_bytes())
def file(asset,kind,sz,ext):
    try:
        u=files(asset)[kind][sz][ext]
        url=u['url']
        assert url.startswith('https://dl.polyhaven.org/')
        output=assets/(asset+'-'+kind+'-'+sz+'.'+ext)
        if not output.exists():
            q=get(url)
            if 'md5' in u:assert hashlib.md5(q.content).hexdigest()==u['md5']
            output.write_bytes(q.content)
        return dict(asset=asset,channel=kind,size=sz,source=url,file=output.name,sha256=hashlib.sha256(output.read_bytes()).hexdigest())
    except Exception as e:
        print(asset,kind,sz,str(e)[:100]);return None
def multi(items):
    with concurrent.futures.ThreadPoolExecutor(4) as pool:return list(pool.map(lambda args:file(*args),items))
if __name__=='__main__':
    chosen=['red_brick_03','concrete_wall_004','wood_table','dirty_carpet','qwantani_afternoon_puresky','qwantani_late_afternoon_puresky']
    cat=listing('textures')
    for a in chosen:
        meta=cat.get(a,{})
        print(a,meta.get('dimensions'),list(files(a))[:18],meta.get('authors'))
    print([a for a in cat if re.search('veneer|wood_table|dark_wood|granite|rustic|brick_0|fabric_0|carpet|terrazzo|brushed|concrete_wall|wooden_floor_0|leather_0',a)][:105])
