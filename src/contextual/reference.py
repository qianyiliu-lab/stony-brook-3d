"""Read ordinary public website pages as references for the reconstruction.
Responses used for visual fact-checking only. Their images are never included in site assets.
"""
import requests, concurrent.futures, json, sys, urllib.parse, pathlib, re
from html.parser import HTMLParser
here=pathlib.Path(__file__).parent
base=here.parent/'tmp'/'pdfs'
base.mkdir(exist_ok=True,parents=True)
cache=here/'refs'
cache.mkdir(exist_ok=True)
def fetch(k,url,refresh=False):
    path=(base if k.endswith('.pdf') else cache)/k
    if path.exists() and not refresh:return path
    a=requests.get(url,timeout=45,headers={'User-Agent':'Campus3D reference check / 1.0'})
    a.raise_for_status()
    if len(a.content)>60000000:raise ValueError('request too large')
    if k.endswith('.pdf') and b'%PDF' not in a.content[:400]:raise ValueError('unexpected non-PDF')
    path.write_bytes(a.content)
    (cache/(k+'.url')).write_text(a.url)
    return path
class Read(HTMLParser):
    def __init__(self,k):
        super().__init__();self.k=k;self.base=(cache/(k+'.url')).read_text();self.refs=[];self.text=[];self.skip=0
        self.feed((cache/k).read_text(encoding='utf8',errors='replace'))
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('script','style'):self.skip+=1
        if tag in ('a','img','iframe','video','source'):
            ref=urllib.parse.urljoin(self.base,a.get('data-src') or a.get('src') or a.get('href'))
            if ref and ref.startswith('http'):self.refs.append([tag,ref,a.get('alt','')])
    def handle_endtag(self,tag):
        if tag in ('script','style'):self.skip=max(0,self.skip-1)
    def handle_data(self,s):
        if not self.skip and s.strip():self.text.append(s.strip())
    def print(self,search='.',tagpattern='.'):
        for i,(tag,url,desc) in enumerate(self.refs):
            if re.search(tagpattern,tag) and re.search(search,url+' '+desc,re.I):
                print(i,url[:155],desc[:58])
    def get(self,i,k):return fetch(k,self.refs[i][1])
def batch(pages):
    def do(it):
        try:
            k,url=it
            print(k,fetch(k,url).stat().st_size)
        except Exception as e:print(k,str(e)[:180])
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(do,pages.items()))
if __name__=='__main__':batch(json.loads((here/'sources.json').read_text()))
