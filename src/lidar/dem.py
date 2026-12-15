"""Optional: obtain hydro-flattened 1 m DEM for ground elevations."""
import pathlib,requests
root=pathlib.Path(__file__).resolve().parent
url='https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer/exportImage'
params=dict(bbox='656550,4529300,659800,4533100',bboxSR=26918,imageSR=26918,size='3250,3800',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation',f='json')
r=requests.get(url,params=params,timeout=120)
r.raise_for_status()
print(r.url, r.status_code, len(r.content),r.content[:500])
link=r.json()['href'].replace('http://','https://',1)
assert link.startswith('https://elevation.its.ny.gov/')
r=requests.get(link,timeout=120)
r.raise_for_status()
assert r.content[:2] in (b'II',b'MM')
(root/'raw'/'ground.tif').write_bytes(r.content)
