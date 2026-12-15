"""Measure physical separation of vector paint above the six-metre cut."""
from pathlib import Path
import sys,math,json
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from audit import load
camp=json.loads((root.parent/'campus.json').read_text(encoding='utf8'))
g=np.array(camp['ground']).reshape((481,481))


def inspect(label):
    doc,_,get=load(root/'proof'/label/'venue.glb')
    node=next(n for n in doc['nodes'] if n.get('name','').startswith('Kenneth'))
    X,Y,Z=node['translation']
    a=-2*math.asin(node['rotation'][1])
    C,S=math.cos(a),math.sin(a)
    def ground(p):
        x,z=p[...,0],p[...,2]
        xx=(X+C*x-S*z+1440)/6
        zz=(Z+S*x+C*z+1440)/6
        i,j=xx.astype(int),zz.astype(int)
        u,v=xx-i,zz-j
        return np.where(u+v<=1,g[j,i]*(1-u-v)+u*g[j,i+1]+v*g[j+1,i],
                g[j+1,i+1]*(u+v-1)+(1-u)*g[j+1,i]+(1-v)*g[j,i+1])-Y
    def inside(p):
        x,z=p[...,0]+204.06,p[...,2]+96.406
        a=-.0033514
        u=x*math.cos(a)+z*math.sin(a)
        v=z*math.cos(a)-x*math.sin(a)
        r=np.hypot(u,np.maximum(abs(v)-38.185,0))
        return ((r>=38.73)&(r<47.76))|((abs(u)>38.73)&(abs(u)<47.76)&(abs(v)<78.97))
    for group in doc['meshes']:
        for part in group['primitives']:
            name=doc['materials'][part['material']]['name']
            if not name.endswith(('Cast concrete and asphalt','Stadium legends')):continue
            p=get(part['attributes']['POSITION']).astype(float)
            idx=get(part['indices']).reshape(-1,3)
            q=p[idx]
            q=q[inside(q.mean(axis=1))]
            h=q[:,:,1]-ground(q)
            q=q[(np.max(h,axis=1)<.1)&(np.min(h,axis=1)>.0743)]
            den=8 if len(q)>100 else 26
            ij=np.array([(i/den,j/den) for i in range(den+1) for j in range(den+1-i)])
            f=np.column_stack((1-ij.sum(axis=1),ij)).T
            p=(q.transpose(0,2,1)@f).transpose(0,2,1)
            gap=(p[:,:,1]-ground(p)-.074)*1000
            print(ascii(name),q.shape[0],'triangles',gap.size,'probes',np.round(np.percentile(gap,[0,1,50,99,100]),3),'mm')


if __name__=='__main__':
    inspect(sys.argv[1])
