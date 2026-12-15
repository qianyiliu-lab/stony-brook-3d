from reference import *
import hashlib
w=Read('water.html')
refs={}
for k in ['canada-goose','mallard-duck']:
    q=Read(k+'.html')
    assert q.refs[24][1]=='https://creativecommons.org/publicdomain/zero/1.0/'
    assert q.refs[15][1].startswith('https://mint.gg/free-3d-models/download/')
    refs[k+'.glb']=q.refs[15][1]
refs['atrium.jpg']=Read('atrium.html').refs[48][1].split('?')[0]
for i in [41,44,47,50,56,71]:
    ref=w.refs[i][1].split('?')[0]
    refs[f'mall{i}.jpg']=re.sub(r'/\d+px-',r'/960px-',ref)
batch(refs)
for k in refs:
    if k.endswith('glb') and (cache/k).exists():
        data=(cache/k).read_bytes()
        print(k,data[:11],hashlib.sha256(data).hexdigest())
