"""Project-local visual references only. North up, ~one-to-one project metres."""
import pathlib,requests
from pyproj import Transformer
tx=Transformer.from_crs(4326,3857,always_xy=True)
root=pathlib.Path(__file__).resolve().parent
url='https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export'
for name,x,z,r,side in [('high',593,574,228,3584), ('mart',521,681,110,2000), ('towers',553,555,123,2070)]:
    x0,y0=tx.transform(-73.123+x/84230,40.915-z/111055)
    h=r*1.322
    params=dict(bbox=f'{x0-h},{y0-h},{x0+h},{y0+h}',bboxSR=3857,imageSR=3857,size=f'{side},{side}',format='jpg',f='image')
    q=requests.get(url,params=params,timeout=60)
    q.raise_for_status()
    print(q.url, q.status_code, len(q.content),q.content[:80])
    assert q.content[:2]==b'\xff\xd8'
    (root/f'{name}.jpg').write_bytes(q.content)
