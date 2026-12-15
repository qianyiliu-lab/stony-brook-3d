"""Acquire local public façade and plan references for architectural review.
Original photos are for model study, never textures or published assets.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin
import requests,re
import roth_references as ref
from pyproj import Transformer
from PIL import Image,ImageDraw,ImageOps
root=ref.root=Path(__file__).resolve().parent/'north'
root.mkdir(exist_ok=True)
photos={
'chem1':'Chemistry building, Stony Brook University, north facade.jpg',
'chem2':'Chemistry building, Stony Brook University.jpg',
'chem3':'Chemisty1.jpg','chem4':'SBU Chemistry.jpg','chem5':'SBU01.JPG',
'math1':'Mathematics building, Stony Brook University.jpg',
'math2':'04272013Mathematics.jpg','math3':'Mathphysics.jpg',
'math4':'Umbilic Torus and Mathematics Tower, Stony Brook University.jpg',
'phys1':'Physics Building, Stony Brook University.jpg','phys2':'04272013StonyBrookPhysics.jpg',
'sim1':'Simons Center for Geometry and Physics, Stony Brook University.jpg',
'sim2':'04272013SimonsCenterStonyBrookU.jpg',
'sim3':'Simons Center for Geometry and Physics.JPG','sim4':'SimonsCenterSBU.jpg',
'ess1':'Earth and Space Sciences, Stony Brook University.jpg',
'ess2':'042713-ESS-StonyBrookU.jpg','ess3':'ESS SBU.jpg',
'frey1':'FreyHall.jpg','frey2':'FreyHall-OldChemistry-StonyBrookU.jpg','frey3':'SUNYSB OldChemistry.jpg',
'harr1':'04272013HarrimanHallStonyBrookU.jpg','harr2':'Stony Brook University - Harriman Hall.JPG',
'harr3':'College of Business, Stony Brook University.jpg',
'rec1':'Walter J. Hawrys SBU.jpg'}
# Half extents are measured along the campus grid, not projected Mercator.
views={'east':(-59,-177,148),'west':(-271,-96,151),'lower':(-195,-4,121)}
def ortho(key):
    xx,zz,H=views[key]
    proj=Transformer.from_crs(4326,3857,always_xy=True).transform
    x0,y0=proj(-73.123+(xx-H)/84230,40.915-(zz+H)/111055)
    x1,y1=proj(-73.123+(xx+H)/84230,40.915-(zz-H)/111055)
    args=dict(bbox=f'{x0},{y0},{x1},{y1}',bboxSR=3857,imageSR=3857,size='3596,3596',format='jpg',f='image')
    ref.photo('top_'+key,'https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export',args)
def board(names,path='photos',W=340,H=215,cols=4):
    items=[(n,root/(n+'.jpg')) for n in names if (root/(n+'.jpg')).is_file()]
    if not items:return
    im=Image.new('RGB',(cols*W,(H+18)*((len(items)+cols-1)//cols)),(30,30,33))
    draw=ImageDraw.Draw(im)
    for i,(name,p) in enumerate(items):
        pic=ImageOps.contain(Image.open(p).convert('RGB'),(W-2,H-2))
        x=(i%cols)*W;y=(i//cols)*(H+18)
        draw.text((x+3,y+1),name,fill='white')
        im.paste(pic,(x+(W-pic.width)//2,y+18))
    im.save(root/(path+'.jpg'),quality=94)
if __name__=='__main__':
    with ThreadPoolExecutor(3) as pool:
        tasks=[pool.submit(ortho,k) for k in views]
        tasks.extend(pool.submit(ref.wikimedia,k,v) for k,v in photos.items())
        for task in tasks:task.result()
    board(photos)
