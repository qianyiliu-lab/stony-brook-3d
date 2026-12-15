"""Generate local comparison board from public architecture references."""
from pathlib import Path
from hashlib import md5
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote,urljoin
import requests,re
from PIL import Image,ImageOps,ImageDraw
from pyproj import Transformer
root=Path(__file__).resolve().parent/'refs'
root.mkdir(exist_ok=True)
ua={'User-Agent':'SBUArchitectureStudy/1.0 (educational local visual reference)'}
def photo(key,url,params=None):
    path=root/(key+'.jpg')
    if path.exists():return True
    try:
        with requests.get(url,params=params,timeout=22,headers=ua) as r:
            r.raise_for_status()
            if r.content[:2]==b'\xff\xd8':
                path.write_bytes(r.content)
            else:
                from io import BytesIO
                Image.open(BytesIO(r.content)).convert('RGB').save(path,quality=95)
            path.with_suffix('.url').write_text(r.url)
            print('download',path.stem,len(r.content))
            return True
    except Exception as e:print('ref',key,str(e)[:190])
    return False
def wikimedia(k,name):
    label=name.replace(' ','_');hash=md5(label.encode()).hexdigest()
    photo(k,'https://thumb.wikimedia.org/wikipedia/commons/thumb/'+hash[0]+'/'+hash[:2]+'/'+quote(label)+'/960px-'+quote(label))
def orthos():
    x0,y0=Transformer.from_crs(4326,3857,always_xy=True).transform(-73.123-59/84230,40.915-393/111055)
    h=170*1.322
    args=dict(bbox=f'{x0-h},{y0-h},{x0+h},{y0+h}',bboxSR=3857,imageSR=3857,size='3000,3000',format='jpg',f='image')
    photo('top','https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export',args)
def collage(n=3,w=475,h=310):
    images=sorted(p for p in root.glob('*.jpg') if p.stem!='top')
    if not images:return
    out=Image.new('RGB',(w*n,(h+24)*((len(images)+n-1)//n)))
    draw=ImageDraw.Draw(out)
    for i,p in enumerate(images):
        x=i%n*w;y=i//n*(h+24)
        img=ImageOps.contain(Image.open(p),(w-2,h-2))
        draw.text((x,y),p.stem,fill='white')
        out.paste(img,(x,y+24))
    out.save(root/('../science_refs.jpg' if root.name=='science' else '../roth_refs.jpg'),quality=91)
def article():
    addr='https://www.untappedcities.com/roth-quad-stony-brook-university/'
    r=requests.get(addr,headers=ua,timeout=24)
    r.raise_for_status()
    data=re.findall(r'<img\s[^>]*?src=["'+"'"+r']([^"'+ "'"+r']+)',r.text,flags=re.I)
    print('article',len(data),[t[:120] for t in data[:13]])
    for i,t in enumerate(data[:12]):
        if any(s in t.lower() for s in ('roth','stony','quad','residence','brook','architect','cafeteria','pond','untapped-new-york')):
            photo('article%02d'%i,urljoin(r.url,t))
if __name__=='__main__':
    pictures={'mount':'Mount College, Stony Brook University.jpg','mount2':'Roth Quad - Mount College.JPG',
      'gershwin':'Gershwin College, Stony Brook University.jpg','whitman':'Whitman College at Stony Brook University at night.jpg'}
    with ThreadPoolExecutor(4) as pool:
        def thumbnails():
            import time
            for k,v in pictures.items():
                wikimedia(k,v)
                time.sleep(1.2)
        tasks=[pool.submit(thumbnails),pool.submit(photo,'article00','https://www.untappedcities.com/content/images/size/w1200/2025/02/featured-roth-quad-stony-broo-university-long-island-untapped-new-york1.png')]
        tasks.extend([pool.submit(orthos),pool.submit(article)])
        for t in tasks:
            if t.exception():print(t.exception())
    collage()
