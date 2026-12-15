from pathlib import Path
import hashlib,gzip,json,re,shutil
d=Path(__file__).resolve().parent
r=d.parent/'Release/site'
out=d/'web/docs'
(out/'chunks').mkdir(parents=True,exist_ok=True)
for f in r.iterdir():
 if f.is_file() and (f.suffix!='.js' or f.name=='data.js') and f.name!='index.html':
  shutil.copy2(f,out/f.name)
(out/'.nojekyll').touch()
html=(r/'index.html').read_text(encoding='utf8')
scripts=re.findall('<script src="([^"]+)"',html)
offsets=[];start=0
with (d/'resources.gz').open('wb') as file:
 with gzip.GzipFile(filename='',fileobj=file,mode='wb',compresslevel=5,mtime=0) as z:
  for name in scripts:
   data=(r/name).read_bytes()
   offsets.append([start,start+len(data)]);start+=len(data)
   z.write(data)
chunks=[]
with (d/'resources.gz').open('rb') as f:
 while b:=f.read(6*1024**2):
  sha=hashlib.sha256(b).hexdigest()
  name='chunks/'+sha[:20]+'.bin'
  (out/name).write_bytes(b)
  chunks.append([name,len(b),sha])
loader=(d/'loader.js').read_text(encoding='utf8').replace('__CHUNKS__',json.dumps(chunks)).replace('__BOUNDARIES__',json.dumps(offsets))
html=html.split('<script src=')[0]+'<script>'+loader+'</script></body></html>'
html=html.replace('</head>','<meta name="description" content="漫游石溪大学西校区，探访梅尔维尔图书馆、王嘉廉中心和罗斯池塘。独立三维重建作品。"><meta property="og:title" content="光落庭间 · Stony Brook 3D"><meta property="og:image" content="cover.jpg"></head>')
(out/'index.html').write_text(html,encoding='utf8')
print(len(chunks),len(scripts),start,(d/'resources.gz').stat().st_size)
