"""Lightweight binary glTF checks for an isolated LaValle export."""
from pathlib import Path
import io,json,struct,sys
import numpy as np
from PIL import Image

def load(path):
    with open(path,'rb') as f:
        magic,version,size=struct.unpack('<4sII',f.read(12))
        assert magic==b'glTF' and version==2 and size==Path(path).stat().st_size
        n,k=struct.unpack('<II',f.read(8))
        doc=json.loads(f.read(n))
        n,k=struct.unpack('<II',f.read(8))
        raw=f.read(n)
    def view(i):
        item=doc['bufferViews'][i]
        a=item.get('byteOffset',0)
        return raw[a:a+item['byteLength']]
    def accessor(i):
        a=doc['accessors'][i]
        code={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
        count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        data=np.frombuffer(view(a['bufferView']),dtype=code,offset=a.get('byteOffset',0),count=count)
        return data.reshape((a['count'],-1))
    return doc,view,accessor


def audit(path):
    doc,view,get=load(path)
    attribs=[]
    for group in doc['meshes']:
        for part in group['primitives']:
            a={k:get(i) for k,i in part['attributes'].items()}
            assert all(np.isfinite(q).all() for q in a.values())
            p=a['POSITION']
            n=a['NORMAL']
            ij=get(part['indices']).reshape(-1,3)
            assert ij.max()<len(p)
            tri=p[ij].astype(float)
            area=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
            mag=np.linalg.norm(area,axis=1)
            dot=(area*n[ij].mean(axis=1)).sum(axis=1)
            attribs.append(dict(name=doc['materials'][part['material']]['name'],vertices=len(p),faces=len(ij),
                                unused=len(p)-int(len(np.unique(ij))),zero=int((mag<1e-9).sum()),
                                tiny=int((mag<1e-6).sum()),flipped=int((dot<-1.e-10).sum()),
                                short_normal=int((np.linalg.norm(n,axis=1)<.97).sum())))
    textures=[]
    for tx in doc['textures']:
        image=doc['images'][tx['source']]
        raw=view(image['bufferView'])
        with Image.open(io.BytesIO(raw)) as img:
            img.verify()
            textures.append(dict(name=tx['name'],format=img.format,bytes=len(raw),size=img.size))
    summary={k:sum(i[k] for i in attribs) for k in ['vertices','faces','unused','zero','tiny','flipped','short_normal']}
    summary.update(bytes=Path(path).stat().st_size,materials=len(doc['materials']),textures=len(textures))
    report=dict(summary=summary,groups=attribs,textures=textures)
    Path(path).with_suffix('.audit.json').write_text(json.dumps(report,indent=1),encoding='utf8')
    print(summary)
    for q in attribs:
        if q['zero']+q['short_normal']+q['flipped']+q['unused']>0:
            print(ascii(q))
    return report


if __name__=='__main__':
    audit(sys.argv[1])
