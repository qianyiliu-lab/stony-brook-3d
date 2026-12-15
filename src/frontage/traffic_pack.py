"""Assemble the offline street layer. All generated data stay project-local.
Call parking_bays.py and parking_mesh.py first when OSM geometry changes.
The live JS file is only replaced after validation succeeds.
"""
from pathlib import Path
import math,json,subprocess,sys,base64
folder=Path(__file__).resolve().parent
cache=folder/'parking'
def read(k):return (folder/k).read_text(encoding='utf8')
def encode(lines):
    p=[0]*4
    buf=bytearray()
    for row in lines:
        for j,m in enumerate(row):
            v=round(m*100)
            k=v-p[j];p[j]=v
            x=(k<<1)^(k>>31)
            while x>127:
                buf.append((x&127)|128);x>>=7
            buf.append(x)
    return [4*len(lines),base64.b64encode(buf).decode('ascii')]
def spec():
    layout=json.loads((cache/'bays.json').read_text())
    lots=json.loads((cache/'asphalt.json').read_text())
    roads=json.loads((cache/'roads.json').read_text())
    roads.update(json.loads((cache/'verges.json').read_text()))
    stripes=json.loads((cache/'paint.json').read_text())
    stops=[]
    for i,x,z,a,pitch,depth,manual in layout['stalls']:
        c,s=math.cos(a),math.sin(a)
        point=lambda u,v:(x+c*u-s*v,z+s*u+c*v)
        if manual and i in (635819662,836164472,833657868,833685290,833685289,54509112):
            u,v=point(2.357,0)
            stops.append([round(u,3),round(v,3),round(a,4)])
    return dict(cars=layout['cars'],count=len(layout['stalls']),fleet=layout['fleet'],floor=lots,
      roads=roads,lines=encode(stripes),stops=stops)
def script():
    source=read('traffic_core.js')
    for key in ['materials','deck','body','cabin','lights','details','wheels','fleet','runtime']:
        source=source.replace('/* @'+key+' */',read('traffic_'+key+'.js'))
    for k in ['signs','furniture']:
        p=folder/('traffic_'+k+'.js')
        source=source.replace('/* @'+k+' */',p.read_text(encoding='utf8') if p.exists() else '')
    source=source.replace('/* @survey */',json.dumps(spec(),separators=(',',':')))
    if '/* @' in source:raise ValueError('missing component')
    return source
if __name__=='__main__':
    src=script()
    pending=folder/'traffic_check.js'
    pending.write_text(src,encoding='utf8')
    print('Compiled',len(src),'characters')
    subprocess.run(['node','--check',str(pending)],check=True,cwd=folder.parent)
    subprocess.run(['node','frontage/traffic_test.cjs'],check=True,cwd=folder.parent)
    if 'trial' not in sys.argv:
        (folder/'traffic.js').write_text(src,encoding='utf8')
