"""Local exterior reference from the Wikimedia Commons buildings collection and NYS."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import roth_references as ref
from urllib.parse import urljoin
import requests,re
from pyproj import Transformer
root=ref.root=Path(__file__).resolve().parent/'quads'
root.mkdir(exist_ok=True)
photos={
'a1':'Psych Building A, Stony Brook University.jpg','a2':'010502013PsychologyA.jpg',
'a3':'PsychologysbuA.jpg','b1':'01052013PsychologyB.jpg',
'h1':'Humanities Building, Stony Brook University.jpg','h2':'01052013Humanities.jpg',
'h3':'Humanitiesdoor.jpg','j1':'Jacob Javits Lecture Center, Stony Brook University.jpg',
'j2':'JacobKJavitsCenterStonyBrookUniversity.jpg','j3':'Javits Lecture Center.jpg',
'j4':'JavitsCenterSBU.jpg','s1':'SBUWardMelvilleSBS.jpg'}
def ortho():
    x,y=Transformer.from_crs(4326,3857,always_xy=True).transform(-73.123+145/84230,40.915-153/111055)
    h=176*1.322
    args=dict(bbox=f'{x-h},{y-h},{x+h},{y+h}',bboxSR=3857,imageSR=3857,size='3380,3380',format='jpg',f='image')
    ref.photo('top','https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export',args)
def department():
    url='https://www.stonybrook.edu/cce/contact.html'
    html=requests.get(url,timeout=22,headers=ref.ua).text
    for tag in re.findall(r'<img\s+[^>]*?>',html,re.I):
        if re.search(r'behavioral|\bsbs',tag,re.I):
            image=urljoin(url,re.search(r'src=["\']([^"\']*)',tag).group(1))
            ref.photo('s2',image)
            break
if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:
        tasks=[pool.submit(ortho)]+[pool.submit(ref.wikimedia,k,v) for k,v in photos.items()]
        tasks.extend([pool.submit(department),
            pool.submit(ref.photo,'e1','https://it.stonybrook.edu/sites/default/files/styles/landscape_16x9_1200x675/public/media-libraries/images/2025-01/img-1856.jpg?itok=110CW_Mw'),
            pool.submit(ref.photo,'j5','https://www.stonybrook.edu/commcms/facilities/_images/Completed%20Projects%20-%20javits%20new%20thumbnail.png'),
            pool.submit(ref.photo,'j6','https://gazepanopticon.weebly.com/uploads/5/3/7/6/5376965/7021230_orig.png')])
        for task in tasks:task.result()
