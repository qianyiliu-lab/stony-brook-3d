"""Build an audience copy with the exhibition, both films, music and the walking tour."""
import os,sys,zipfile,re,hashlib
from pathlib import Path
base=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(base))
from package_project import Links,output
os.chdir(base)
r=Path('Release')
text=(r/'index.html').read_text(encoding='utf8')
text=re.sub(r'(?m)^<a class="file" href="(?:model/|SBU-).*$','',text)
text=text.replace('想查看相机、灯光和树木实例，请打开 Blender 工程。GLB 用于交换，部分植被以简化模型呈现。','进入漫游后可以选择地点、切换光线，或沿着校园步道自行探索。初次载入模型和纹理可能需要一些时间。')
text=text.replace('<a class="file" href="PROCESS.md">重建手记<small>Markdown</small><span>↗</span></a>', 
    '<a class="file" href="film/SBU-Courts-of-Light-cover.jpg" download>横屏封面<small>JPG</small><span>↓</span></a>\n<a class="file" href="film/SBU-Vertical-cover.jpg" download>竖屏封面<small>JPG</small><span>↓</span></a>\n<a class="file" href="film/SBU-Courts-of-Light.en.srt" download>横屏英文字幕<small>SRT</small><span>↓</span></a>\n<a class="file" href="film/SBU-Vertical.en.srt" download>竖屏英文字幕<small>SRT</small><span>↓</span></a>')
text=text.replace('<a href="发布文案.txt">发布文案</a>','<a href="site/credits.html">资料与署名</a>')
archive=r/'SBU-Showcase.zip'
with output(archive) as tmp:
    with zipfile.ZipFile(tmp,'w') as z:
        z.writestr('index.html',text,compress_type=zipfile.ZIP_DEFLATED)
        z.writestr('README.txt',b'Extract this entire folder, then open index.html in a WebGL 2 compatible browser. No server required.\r\n'+'请完整解压，在支持 WebGL 2 的浏览器中打开根目录 index.html。使用影片及配乐时请保留署名。详见 site/credits.html。'.encode('utf8'))
        for d in ['film','audio','gallery','site']:
            for f in sorted((r/d).rglob('*')):
                if not f.is_file() or d=='film' and f.suffix=='.json':continue
                if d=='audio' and f.name not in ('master.wav','score.wav'):continue
                packed=f.suffix.lower() in {'.mp4','.jpg','.png','.mp3','.wav','.webp'}
                z.write(f,f.relative_to(r).as_posix(),compress_type=zipfile.ZIP_STORED if packed else zipfile.ZIP_DEFLATED,compresslevel=3)
        z.write(r/'发布文案.txt','发布文案.txt')
    with zipfile.ZipFile(tmp) as z:
        assert z.testzip() is None
        keys=set(z.namelist())
        for page in ['index.html','site/index.html','site/credits.html']:
            links=Links();links.feed(z.read(page).decode('utf-8-sig'))
            for href,_ in links.refs:
                if href.startswith(('http','data:','#')):continue
                assert (Path(page).parent/href.split('#')[0]).as_posix() in keys,(page,href)
        print(len(keys),'files. All three HTML entry points, local references and archive CRCs checked.')
print(archive,archive.stat().st_size)
