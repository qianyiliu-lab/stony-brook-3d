from pathlib import Path
import requests, concurrent.futures, hashlib,json
root=Path(__file__).resolve().parent
def asset(name):
 r=requests.get('https://api.polyhaven.com/files/'+name,headers={'User-Agent':'StonyBrookProject/1.0 (independent local computer graphics)'},timeout=30)
 r.raise_for_status()
 a=r.json()
 for kind in ['Diffuse','nor_gl','Rough']:
  try:
   opt=a[kind]['1k']['jpg'];url=opt['url']
   if not url.startswith('https://dl.polyhaven.org/'):raise ValueError('unknown host')
   p=root/(name+'-'+kind+'.jpg')
   if not p.exists():
    d=requests.get(url,timeout=40);d.raise_for_status();assert d.content[:2]==b'\xff\xd8'
    if 'md5' in opt:assert hashlib.md5(d.content).hexdigest()==opt['md5']
    p.write_bytes(d.content)
   print(p.name,p.stat().st_size)
  except Exception as e:print(name,kind,str(e))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
 list(ex.map(asset,['red_brick_03','brown_brick_02','concrete_panels','jolcham_oak_bark_01','bitumen']))
