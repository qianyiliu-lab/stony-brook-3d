"""Reassemble a verified Release directory from the GitHub release, without changing project files."""
from pathlib import Path
from zipfile import ZipFile
import hashlib,json,shutil,subprocess,sys
base=Path(__file__).resolve().parent
dest=base/'Restored'
assets=base/'downloads'
manifest=json.loads((base/'assets.json').read_text())
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  while b:=f.read(4<<20):h.update(b)
 return h.hexdigest()
def check(p,sha):
 if not p.is_file() or digest(p)!=sha:raise ValueError('Check failed: '+str(p))
def copy(i,o):
 o.parent.mkdir(parents=True,exist_ok=True)
 if o.exists():raise FileExistsError(o)
 shutil.copyfile(i,o)
if dest.exists():raise FileExistsError(dest)
assets.mkdir(exist_ok=True)
for name,(size,h) in manifest.items():
 p=assets/name
 if not p.exists():
  subprocess.run(['gh','release','download','v2.0.0','--repo','qianyiliu-lab/stony-brook-3d','--dir',str(assets),'--pattern',name],check=True)
 check(p,h)
shutil.copytree(base/'Release',dest)
for p in manifest:
 if p.startswith('SBU-'):copy(assets/p,dest/p)
 elif p.endswith('.wav'):copy(assets/p,dest/'audio'/p)
with ZipFile(assets/'SBU-Web.zip') as z:
 z.extractall(dest/'site')
with ZipFile(assets/'SBU-Showcase.zip') as z:
 for n in ('film/SBU-Courts-of-Light.mp4','film/SBU-Vertical.mp4'):
  z.extract(n,dest)
with ZipFile(assets/'StonyBrook-GLB.zip') as z:
 z.extract('StonyBrook.glb',dest/'model')
with (dest/'model/StonyBrook.blend').open('xb') as f:
 for k in ('001','002'):
  with (assets/('StonyBrook.blend.'+k)).open('rb') as part:shutil.copyfileobj(part,f,4<<20)
for line in (dest/'SHA256SUMS.txt').read_text(encoding='utf8').splitlines():
 h,n=line.split('  ',1)
 check(dest/n,h)
print('Verified all files. Open',dest/'index.html')
