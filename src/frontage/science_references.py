"""Public landscape, architectural and archival reference for the two science buildings."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin
import requests,re
import roth_references as ref
from pyproj import Transformer
root=ref.root=Path(__file__).resolve().parent/'science'
root.mkdir(exist_ok=True)
def page(label,url):
    html=requests.get(url,headers=ref.ua,timeout=22).text
    urls=[]
    for im in re.findall(r'https://[^"\'\s<>]+\.(?:jpg|jpeg|png)|(?:src|href)=["\']([^"\'\s<>]+\.(?:jpg|jpeg|png))',html,flags=re.I):
        if im:urls.append(urljoin(url,im))
    urls.extend(re.findall(r'https://[^"\'\s<>]+\.(?:jpg|jpeg|png)',html,flags=re.I))
    seen=[]
    for im in urls:
        if any(t in im.lower() for t in ['rss','wp-content/plugins','avatar','logo','icon-','favicon','-300x','-600x','-150x','-750x','gravatar','sbusocial']):continue
        key=re.sub(r'-\d+x\d+\.','. ',im.split('/')[-1]).split('.')[0]
        if key in seen:continue
        if any(s in im.lower() for s in ['2015/06','2015/07','comput','stony','brook','csb','sbu','cs-','ny-314','cs_','stb','sunysb']):
            if len(seen)>13:break
            seen.append(key)
            ref.photo(label+str(len(seen)),im)
    print(label,seen[:12])
def orthos():
    x0,y0=Transformer.from_crs(4326,3857,always_xy=True).transform(-73.123,40.915-247/111055)
    h=126*1.322
    args=dict(bbox=f'{x0-h},{y0-h},{x0+h},{y0+h}',bboxSR=3857,imageSR=3857,size='2400,2400',format='jpg',f='image')
    ref.photo('top','https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export',args)
if __name__=='__main__':
    with ThreadPoolExecutor(4) as pool:
        tasks=[pool.submit(orthos)]
        for k,url in [('library','https://library.stonybrook.edu/2015/06/30/from-the-archives-computer-science-at-sbu/'),
                      ('architect','https://www.mitchellgiurgola.com/portfolio/projects/computer-science-building-stony-brook-university/'),
                      ('construction','https://siny.org/project/new-computer-science-building-stony-brook-university/')]:
            tasks.append(pool.submit(page,k,url))
        for i in range(1,4):
            tasks.append(pool.submit(ref.photo,'garden'+str(i),'https://www.rklastudio.com/projects/images/stony-brook-university/'+str(i)+'sb.jpg'))
        for t in tasks:
            if t.exception():print(t.exception())
    ref.collage(n=4,w=366,h=223)
