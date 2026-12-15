"""Reference material for comparing geometry locally. No image from this script is distributed with the scene."""
import requests,concurrent.futures, pathlib
from pyproj import Transformer
root=pathlib.Path(__file__).resolve().parent
tx=Transformer.from_crs(4326,3857,always_xy=True)
url='https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export'
x0,y0=tx.transform(-73.123+70/84230,40.915+55/111055)
h=125*1.322
params=dict(bbox=f'{x0-h},{y0-h},{x0+h},{y0+h}',bboxSR=3857,imageSR=3857,size='2000,2000',format='jpg',f='image')
urls={
    'auditorium0':'https://assets.simpleviewinc.com/simpleview/image/upload/crm/longisland/DSC03768_5033A86C-4C30-4A77-9215781087B2C92E_659d37dd-14df-4d2d-8156542dfd739b5d.jpg',
    'auditorium2':'https://i.pinimg.com/originals/41/91/71/41917151c86094019c0c4416f02039d8.jpg',
    'auditorium3':'https://patch.com/img/cdn/users/319129/2013/02/raw/5cdfc358fab428f3f8e467a73b7756f4.jpg',
    'auditorium4':'https://pub-d0cd0a3335584cdfb1d943a15fa855c0.r2.dev/venue-photos/staller-center-for-the-arts-stony-brook-university/0.jpg',
    'auditorium5':'https://pub-d0cd0a3335584cdfb1d943a15fa855c0.r2.dev/venue-photos/staller-center-for-the-arts-stony-brook-university/1.jpg',
    'auditorium8':'https://www.stallercenter.com/_SBSOImageFinal.jpg',
    'roof':url,
    'beauty':'https://www.stallercenter.com/commcms/staller-center/_images/_generic/Staller%20Center_BeautyShot2.JPG',
    'east':'https://www.llrc.stonybrook.edu/commcms/art/_images/about/Staller.jpg',
    'library':'https://upload.wikimedia.org/wikipedia/commons/6/6c/Melville_Library.jpg',
    'about':'https://stonybrook.edu/images/about-sliders-inset-1.jpg',
}
def grab(t):
    out=root/(t+'.jpg')
    if out.exists():return
    r=requests.get(urls[t],headers={'User-Agent':'SBUArchitectureStudy/1.0 (educational local visual reference)'},params=params if t=='roof' else None,timeout=40)
    print(t,r.status_code,len(r.content))
    if r.status_code==200 and r.content[:2]==b'\xff\xd8':
        out.write_bytes(r.content)
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    for result in concurrent.futures.as_completed([pool.submit(grab,t) for t in urls]):
        if result.exception():print(str(result.exception())[:160])
