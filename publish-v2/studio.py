from pathlib import Path
import hashlib,json,zipfile,shutil,os
d=Path(__file__).resolve().parent
r=d.parent/'Release';a=d/'assets';s=d/'studio'
s.mkdir(exist_ok=True)
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  while b:=f.read(4<<20):h.update(b)
 return h.hexdigest()
def cp(p,t):
 t.parent.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(p,t)
with zipfile.ZipFile(r/'SBU-Source.zip') as z:
 for p in z.infolist():
  if p.file_size>1600000 or Path(p.filename).suffix not in ('.md','.js','.cjs','.mjs','.py','.ps1','.csv','.glsl','.frag','.vert','.css','.html','.json','.txt','.srt'):continue
  if '..' in p.filename.split('/') or p.filename.startswith(('Release/','/')):continue
  z.extract(p,s/'src')
for name in ('test.cjs','loader.js','build.py','prepare.py','studio.py'):
 cp(d/name,s/'publish-v2'/name)
for name in ('share_delivery.py','live_timing.py','inventory.py'):
 cp(d.parent/'proof'/name,s/'src/proof'/name)
for p in r.rglob('*'):
 if p.is_file() and not p.is_relative_to(r/'site') and p.stat().st_size<3e6:
  cp(p,s/'Release'/p.relative_to(r))
for p in [r/'SBU-Source.zip',r/'SBU-Web.zip',r/'SBU-Showcase.zip', *sorted((r/'audio').glob('*.wav'))]:
 if not (a/p.name).exists():os.link(p,a/p.name)
with zipfile.ZipFile(r/'SBU-Showcase.zip') as z:
 for p in (r/'film').glob('*.mp4'):
  v=p.relative_to(r).as_posix()
  assert z.getinfo(v).file_size==p.stat().st_size
manifest={p.name:[p.stat().st_size,sha(p)] for p in sorted(a.iterdir()) if p.name!='ASSETS.sha256'}
(s/'assets.json').write_text(json.dumps(manifest,indent=2))
(a/'ASSETS.sha256').write_text(''.join(v[1]+'  '+k+'\n' for k,v in manifest.items()))
print(manifest)
