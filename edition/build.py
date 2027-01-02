from pathlib import Path
import hashlib,gzip,json,re,shutil
d=Path(__file__).resolve().parent
import sys
from ui_update import update
base=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else d.parent
r=base/'English/site'
out=d.parent/'docs'
shutil.copytree(base/'Release/site',r,dirs_exist_ok=True)
update(r)
shutil.copyfile(d/'locale.css',r/'locale.css')
if (d/'credits.html').exists():
 zh=(r/'credits.html').read_text(encoding='utf8').replace('href="index.html"','href="index.html?lang=zh"').replace('<div class="top">','<div class="top"><a href="credits.html" lang="en">English</a>')
 (r/'credits-zh.html').write_text(zh,encoding='utf8')
 shutil.copyfile(d/'credits.html',r/'credits.html')
html=(r/'index.html').read_text(encoding='utf8').replace('lang="zh-CN"','lang="en"').replace('光落庭间 · Stony Brook University 3D','Courts of Light · Stony Brook 3D')
html=html.replace('</head>', '<link rel="stylesheet" href="locale.css"><link rel="icon" href="data:,"><meta name="description" content="Explore Stony Brook University’s West Campus in an independent, interactive 3D reconstruction by Qianyi Liu."><meta property="og:title" content="Courts of Light · Stony Brook 3D"><meta property="og:image" content="https://qianyiliu-lab.github.io/stony-brook-3d/cover.jpg"></head>')
html=html.replace('</main>', '''<button id="langStart"></button></main><script>'''+(d/'locale.js').read_text(encoding='utf8')+'''
{
 const refresh=campusLanguage.staticLabels(document,'#splash strong,#status,#splash progress');
 campusLanguage.button(document.querySelector('#langStart'),()=>{
  refresh();const message=document.querySelector('#status');
  if(message.dataset.step)message.textContent=campusLanguage.t(message.dataset.step).replace(/^(Loading campus|下载校园模型)/,campusLanguage.choose('Loading campus','下载校园模型'));
 });
}
</script>''')
(r/'index.html').write_text(html,encoding='utf8')
import zipfile
archive=base/'English/SBU-Web-Bilingual.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for p in sorted(r.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(r).as_posix())
with zipfile.ZipFile(archive) as z:
 assert not z.testzip()
 for html_name in ['index.html','credits.html','credits-zh.html']:
  for link in re.findall(r'(?:href|src)="([^"]+)"',z.read(html_name).decode('utf8')):
   if not link.startswith(('https:','#','data:','http:')):assert link.split('?')[0] in z.namelist(),link
print('Bilingual offline archive checked',archive.stat().st_size)
if '--offline' in sys.argv:sys.exit()

(out/'chunks').mkdir(parents=True,exist_ok=True)
for f in r.iterdir():
 # Keep the live music player and production notes separate from the offline credits.
 if f.name in {'credits.html','credits-zh.html'} and (out/f.name).exists():continue
 if f.is_file() and (f.suffix!='.js' or f.name=='data.js') and f.name!='index.html':
  shutil.copy2(f,out/f.name)
(out/'.nojekyll').touch()
html=(r/'index.html').read_text(encoding='utf8')
scripts=re.findall('<script src="([^"]+)"',html)
offsets=[];start=0
with (base/'English/resources.gz').open('wb') as file:
 with gzip.GzipFile(filename='',fileobj=file,mode='wb',compresslevel=5,mtime=0) as z:
  for name in scripts:
   data=(r/name).read_bytes()
   offsets.append([start,start+len(data)]);start+=len(data)
   z.write(data)
chunks=[]
with (base/'English/resources.gz').open('rb') as f:
 while b:=f.read(6*1024**2):
  sha=hashlib.sha256(b).hexdigest()
  name='chunks/'+sha[:20]+'.bin'
  (out/name).write_bytes(b)
  chunks.append([name,len(b),sha])
loader=(d/'loader.js').read_text(encoding='utf8').replace('__CHUNKS__',json.dumps(chunks)).replace('__BOUNDARIES__',json.dumps(offsets))
html=html.replace('</head>','<link rel="stylesheet" href="tour/visits.css?v=ride4"><script defer src="tour/visits.js?v=album5"></script><link rel="stylesheet" href="tour/walk-score.css?v=hall1"><script defer src="tour/walk-score.js?v=ride4"></script></head>')
html=html.split('<script src=')[0]+'<link rel="stylesheet" href="tour/threshold.css"><link rel="stylesheet" href="tour/rest.css?v=lawn2"><link rel="stylesheet" href="tour/presentation.css?v=steady3"><script src="tour/presentation.js?v=pocket1"></script><script src="tour/bridge.js?v=door3"></script><script src="tour/land.js"></script><script src="tour/room.js?v=sky1"></script><script src="tour/portal.js"></script><script src="tour/partition.js?v=sky1"></script><script src="tour/stamp.js?v=ride4"></script><script>'+loader+'</script></body></html>'
(out/'hd.html').write_text(html,encoding='utf8')
print(len(chunks),len(scripts),start,(base/'English/resources.gz').stat().st_size)
