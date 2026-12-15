"""Catalogue and cache selected, public architectural references locally."""
from north_references import *
from html.parser import HTMLParser
from urllib.parse import urlsplit
import sys,json
pages={
  'sa':'https://www.sasaki.com/projects/stony-brook-university-recreation-center/',
  'cr':'https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/recreation-center',
  'gh':'https://www.stonybrook.edu/commcms/geosciences/',
  'la':'https://landscapearchitecturebuilt.com/simons-center-for-geometry-and-physics/',
  'ig':'https://www.innovationglass.com/vs1-projects/simons-center-geometry-and-physics-at-stony-brook-university',
  'sc':'https://scgp.stonybrook.edu/about/about-the-building',
  'pe':'https://www.perkinseastman.com/projects/stony-brook-university-simons-center-for-geometry-physics/',
  'za':'https://azahner.com/projects/stony-brook/',
  'sp':'https://www.stonybrook.edu/facilities/projects/campus-plaza-enhancements.html',
  'ar':'https://sbmatters.stonybrook.edu/a-guide-to-art-on-campus/',
  'vt':'https://mathvis.academic.wlu.edu/2015/12/09/math-at-the-simons-center-for-geometry-and-physics/',
  'ph':'https://www.stonybrook.edu/commcms/physics/',
  'mt':'https://www.math.stonybrook.edu/',
  'do':'https://www.astro.sunysb.edu/astro/mtstonybrook/',
  'ob':'https://www.astro.sunysb.edu/observer/mtsb.html',
}
class Gallery(HTMLParser):
    def __init__(self,url):
        super().__init__();self.url=url;self.img={}
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag not in ('img','figure','source','a'):return
        path=a.get('src') or a.get('data-src') or a.get('data-lazy-src') or a.get('href')
        if not path or path.startswith('data:') or not re.search(r'\.(?:jpe?g|webp|png)(?:[?\s]|$)',path,re.I): return
        if re.search(r'(?:logo|icon|portrait|favicon|admin-bar|avatar|headshot|wp-includes|sprite)',path,re.I):return
        self.img[urljoin(self.url,path)]=a.get('alt','')
def index(k):
    page=pages[k]
    path=root/(k+'_catalog.json')
    if not path.exists():
        try:
            response=requests.get(page,timeout=26,headers=ref.ua);response.raise_for_status()
            g=Gallery(response.url);g.feed(response.text)
            path.write_text(json.dumps(g.img,indent=1),encoding='utf-8')
        except requests.RequestException as e:
            print(k,'unavailable',str(e)[:122]);return
    items=json.loads(path.read_text('utf-8'))
    for i,(src,alt) in enumerate(items.items()):print(k+str(i).zfill(2),urlsplit(src).path.split('/')[-1][:101],str(alt or '')[:67])
def get(k):
    code=k[:2];ix=int(k[2:])
    items=json.loads((root/(code+'_catalog.json')).read_text('utf-8'))
    return ref.photo(k,list(items.keys())[ix])
if __name__=='__main__':
    if len(sys.argv)==1 or sys.argv[1]=='index':
        with ThreadPoolExecutor(2) as pool:
            for task in [pool.submit(index,k) for k in (sys.argv[2:] or pages)]:task.result()
    else:
        names=sys.argv[1:]
        with ThreadPoolExecutor(3) as pool:
            for task in [pool.submit(get,k) for k in names]:task.result()
        board(names,'gallery',W=338,H=212)
