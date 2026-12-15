import json,struct,pathlib,numpy as np
from collections import Counter
p=pathlib.Path("StonyBrook.glb")
with p.open("rb") as f:
 magic,version,size,length,tag=struct.unpack('<4sIII4s',f.read(20));assert (magic,version,tag,size)==(b'glTF',2,b'JSON',p.stat().st_size)
 d=json.loads(f.read(length));size,tag=struct.unpack('<I4s',f.read(8));assert tag==b'BIN\0'
 blob=f.read();assert len(blob)==size
views=d['bufferViews']
def arr(i):
 a=d['accessors'][i];v=views[a['bufferView']];off=a.get('byteOffset',0)+v.get('byteOffset',0)
 dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
 width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 return np.ndarray((a['count'],width),dt,blob,off,strides=(v.get('byteStride',dt.itemsize*width),dt.itemsize))
for i,a in enumerate(d['accessors']):
 b=arr(i)
 assert np.isfinite(b).all(),i
count=0;norm=0;faces=[]
for mesh in d['meshes']:
 start=count
 for primitive in mesh['primitives']:
  a=primitive['attributes']
  n=len(arr(a['POSITION']))
  assert primitive.get('mode',4)==4
  if 'indices'in primitive:
   ids=arr(primitive['indices']);assert ids.min()>=0 and ids.max()<n
   count+=len(ids)//3
  else:count+=n//3
  if 'COLOR_0' in a:
   rgb=arr(a['COLOR_0']);assert rgb.max()<=1 and rgb.min()>=0,(mesh['name'],rgb.min(),rgb.max())
  if 'NORMAL' in a:
   norm+=np.count_nonzero(abs(np.linalg.norm(arr(a['NORMAL']),axis=1)-1)>.001)
 faces.append(count-start)
assert all('bufferView'in im for im in d['images'])
seen=set()
def traverse(i):
 assert i not in seen,i
 seen.add(i)
 node=d['nodes'][i]
 extra=node.get('extensions',{}).get('EXT_mesh_gpu_instancing',{}).get('attributes',{})
 n=d['accessors'][next(iter(extra.values()))]['count'] if extra else 1
 return (n*faces[node['mesh']] if 'mesh' in node else 0)+sum(traverse(j) for j in node.get('children',[]))
placed=sum(traverse(i) for i in d['scenes'][d.get('scene',0)]['nodes'])
actions={d['nodes'][i]['extras']['midi'] for i in seen if 'midi' in d['nodes'][i].get('extras',{})}
assert actions==set(range(21,109))
tracks=Counter()
for clip in d['animations']:
 for c in clip['channels']:
  sample=clip['samplers'][c['sampler']]
  t=arr(sample['input']).ravel()
  assert len(t)>=2 and np.all(np.diff(t)>0)
  assert c['target']['node'] in seen
  tracks[c['target']['path']]+=1
summary=dict(size_bytes=p.stat().st_size,meshes=len(d['meshes']),materials=len(d['materials']),images=len(d['images']),accessors=len(d['accessors']),nonunit_normals=int(norm),triangles=count,placed_triangles=placed,keyboard_pivots=len(actions),nodes_used=len(seen),animation_channels=dict(tracks))
print(summary)
pathlib.Path('model-audit.json').write_text(json.dumps(summary,indent=2))
