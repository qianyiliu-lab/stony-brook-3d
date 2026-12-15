from pathlib import Path
import numpy as np,json,math
from scipy.ndimage import map_coordinates
root=Path(__file__).resolve().parents[1]
meta=json.loads((root/'campus.json').read_text(encoding='utf8'))
raw=np.load(root/'lidar/grid.npz')
bare=raw['ground'];top=raw['dsm'];hits=raw['hits']
def pixel(x,z):return ((.018+z/111055)*3700/.033-.5,(.017+x/84230)*3200/.037-.5)
def sample(a,x,z,order=1):
    x,z=np.broadcast_arrays(np.array(x,dtype=float),np.array(z,dtype=float))
    return map_coordinates(a,pixel(x.ravel(),z.ravel()),order=order,mode='nearest').reshape(x.shape)
offset=float(sample(bare,118,40))
def dem(x,z):return sample(bare,x,z)-offset
def dsm(x,z):return sample(top,x,z)-offset
theta=.157
C,S=math.cos(theta),math.sin(theta)
def east(u,v):return 93+C*u-S*v,-46+S*u+C*v
def rect(x,z):return (x-93)*C+(z+46)*S,(z+46)*C-(x-93)*S
if __name__=='__main__':
 print('offset',offset)
 for b in meta['b']:
    if b['id']in [54721788,54723529,60911998]:
        print(b['id'],b['y'],b['h'])
        if b['id']==54721788:print(b['p'])
 print('First grid east along Staller plane, v toward south')
 uv=np.arange(-30,51,4)
 print('   ',''.join('%5d'%x for x in uv))
 for v in range(-48,90,4):
    x,z=east(uv,v);y=dem(x,z);print('%3d'%v,''.join('%5.1f'%h for h in y))
 print('Important points')
 for x,z in [(78,-45),(88,-47),(120,-46),(128,-58),(132,-83),(143,-72),(114,-15),(151,-13),(118,40),(222,-36),(270,-55),(16,4),(9,14),(-43,36),(-70,338)]:
    print(x,z, np.round([dem(x,z),dsm(x,z)],2))
