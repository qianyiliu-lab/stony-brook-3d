"""Numerical QA for a projected mask and navigation probes at one view."""
from pathlib import Path
from PIL import Image
import numpy as np
import sys,json

work=Path(__file__).resolve().parent.parent/'proof'/sys.argv[1]
def read(name):
    return json.loads((work/(name+'.json')).read_text(encoding='utf8'))

def pix(name):
    with Image.open(work/(name+'.jpg')) as image:
        return np.asarray(image).astype(float)

report={}
if (work/'shadowOff.jpg').exists():
    original=pix('shadowOff')
    diff=(original-pix('shadow')).mean(axis=2)
    report['wire']=dict(min=float(diff.min()),max=float(diff.max()),dark=int((diff>5).sum()),
            changed=int((abs(diff)>5).sum()),count=int(diff.size),mean=float(diff.mean()))
if (work/'walk.json').exists():
    walk=read('walk')
    routes=walk.get('routes',[])+walk.get('pathLog',[])
    blocked=[r['name'] for r in routes if r.get('blocked') or r.get('error',0)>.043 or r.get('indoor',0)>0]
    report['routes']=dict(count=len(routes),blocked=blocked,
       maxStep=max([r.get('maxStep',0) for r in routes],default=0),treeOffsets=walk.get('treeOffsets',[]))
if (work/'status.json').exists():
    info=read('status')
    report['browser']=dict(pages=len(info['requests']),errors=info['errors'],hash=info['hash'])
if (work/'metrics.json').exists():
    stats=read('metrics')
    stats.pop('profile',None)
    report['scene']=stats
(work/'scores.json').write_text(json.dumps(report,indent=1),encoding='utf8')
print(report)
