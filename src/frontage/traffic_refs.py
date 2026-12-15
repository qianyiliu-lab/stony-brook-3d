"""Obtain public plan references for visual review of parking geometry.
No photographic pixel is used as a vehicle, ground or building texture.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
import requests,sys
from PIL import Image,ImageDraw
import numpy as np
here=Path(__file__).resolve().parent
folder=here/'parking'
regions={'north':(-59,-177,148),'math':(-271,-96,151),'ess':(-195,-4,121),
 'east':(231,102,124),'south':(29,205,152),'roth':(166,384,133),'union':(-32,-433,199),
 'field':(-407,-279,167),'lot13':(-379,74,143),'lake':(395,-112,169),'loop':(-116,433,186)}
aliases={'north':'east','math':'west','ess':'lower'}
def path(k):return here/('north/top_'+aliases[k]+'.jpg')if k in aliases else folder/(k+'.jpg')
def download(k):
    f=path(k)
    if f.exists():return
    center,z,r=regions[k]
    proj=Transformer.from_crs(4326,3857,always_xy=True).transform
    l,b=proj(-73.123+(center-r)/84230,40.915-(z+r)/111055)
    e,n=proj(-73.123+(center+r)/84230,40.915-(z-r)/111055)
    params=dict(bbox=f'{l},{b},{e},{n}',bboxSR=3857,imageSR=3857,size='3584,3584',format='jpg',f='image')
    url='https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export'
    q=requests.get(url,params=params,timeout=57);q.raise_for_status()
    if q.content[:2]!=b'\xff\xd8':raise ValueError('image data unavailable '+k)
    f.write_bytes(q.content);f.with_suffix('.url').write_text(q.url,encoding='utf8')
    print(k,len(q.content),flush=True)
def plan(k,x,z,w,d,a=0,ppm=9,grid=5,paths=None):
    X,Z,H=regions[k]
    src=Image.open(path(k))
    c,s=np.cos(a),np.sin(a);S=src.width/(2*H)
    l=x-w*.5*c+d*.5*s;t=z-w*.5*s-d*.5*c
    W,R=int(round(w*ppm)),int(round(d*ppm))
    im=src.transform((W,R),Image.Transform.AFFINE,(S*c/ppm,-S*s/ppm,(l-X+H)*S,S*s/ppm,S*c/ppm,(t-Z+H)*S),Image.Resampling.BICUBIC)
    draw=ImageDraw.Draw(im,'RGBA')
    if paths:
        for line,col in paths:
            px=[(((u-x)*c+(v-z)*s+w*.5)*ppm,((v-z)*c-(u-x)*s+d*.5)*ppm)for u,v in line]
            draw.line(px,col,width=2)
    if grid:
        for x0 in np.arange(np.ceil(-w/2/grid)*grid,w*.5,grid):
            xx=(x0+w*.5)*ppm
            draw.line((xx,0,xx,R),fill=(255,255,255,54));draw.text((xx+2,2),str(int(x0)),fill='white',stroke_width=1,stroke_fill='black')
        for z0 in np.arange(np.ceil(-d/2/grid)*grid,d*.5,grid):
            zz=(z0+d*.5)*ppm
            draw.line((0,zz,W,zz),fill=(255,255,255,54));draw.text((1,zz+1),str(int(z0)),fill='white',stroke_width=1,stroke_fill='black')
    im.save(folder/'detail.jpg',quality=95)
    return im
if __name__=='__main__':
    folder.mkdir(exist_ok=True)
    with ThreadPoolExecutor(3)as pool:
        for _ in pool.map(download,list(sys.argv[1:]or regions)):pass
