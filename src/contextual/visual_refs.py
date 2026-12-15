from reference import *
from pyproj import Transformer
tx=Transformer.from_crs(4326,3857,always_xy=True)
refs={}
def tile(k,x,z,r,px):
    p,t=tx.transform(-73.123+x/84230,40.915-z/111055)
    a=r*1.322
    args=dict(bbox=f'{p-a},{t-a},{p+a},{t+a}',bboxSR=3857,imageSR=3857,size=f'{px},{px}',format='jpg',f='image')
    refs[k+'.jpg']='https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export?'+urllib.parse.urlencode(args)
tile('roth',-69,365,79,1500);tile('steps',112,-52,65,1350);tile('brook',175,5,82,1600)
tile('campus',92,8,246,2250)
lib=Read('lib.html')
for i,ref in enumerate([a for t,a,d in lib.refs if 'IMG_' in a and a.endswith('.jpg')]):
    refs[f'study{i:02}.jpg']=ref
st=Read('staller.html')
for i in range(51,55):refs[f'arts{i}.jpg']=st.refs[i][1]
batch(refs)
