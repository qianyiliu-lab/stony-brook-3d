from pathlib import Path
import zipfile,re,hashlib,shutil
r=Path('Release')
a=Path('publish-v2/assets')
with zipfile.ZipFile(r/'SBU-Source.zip') as z:
 for p in z.infolist():
  if Path(p.filename).suffix not in ('.py','.js','.mjs','.ps1','.cjs','.md','.txt','.html','.json','.csv','.css','.osm','.gltf'):continue
  data=z.read(p)
  for n,pat in [('token',rb'gh[pours]_[0-9A-Za-z]{30}|github_pat_|AKIA[A-Z0-9]{16}|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9_-]{40}'),('login',rb'(?i)\b(?:password|passwd|api_key|access_token|client_secret)\s*[:=]'),('local',rb'(?i)GEO-IGML-01|qianyiliu-lab|@163\.com|@gmail\.com|[a-z]:[\\/]+Users[\\/]+')]:
   if re.search(pat,data):print(n,p.filename,flush=True)
print('Review complete',flush=True)
m=r/'model/StonyBrook.blend'
h=hashlib.sha256()
with m.open('rb') as s:
 for i in (1,2):
  size=1250000000 if i==1 else m.stat().st_size-1250000000
  with (a/('StonyBrook.blend.00'+str(i))).open('wb') as d:
   while size:
    f=s.read(min(1<<22,size));assert f
    size-=len(f);h.update(f);d.write(f)
 assert not s.read(1)
assert h.hexdigest() in (r/'SHA256SUMS.txt').read_text('utf8')
print('BLEND',h.hexdigest(),flush=True)
with zipfile.ZipFile(a/'StonyBrook-GLB.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for p in ('StonyBrook.glb','model-audit.json','THREE-LICENSE.txt'):
  z.write(r/'model'/p,p)
with zipfile.ZipFile(a/'StonyBrook-GLB.zip') as z:
 assert not z.testzip()
print('GLB compressed', (a/'StonyBrook-GLB.zip').stat().st_size)
