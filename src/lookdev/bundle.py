from pathlib import Path
import base64,subprocess,json
root=Path(__file__).resolve().parent
ff=next((root.parent/'.tools/imageio_ffmpeg/binaries').glob('*.exe'))
loader=(root/'RGBELoader.js').read_text(encoding='utf8').replace("import {","const {",1).replace("} from 'three';","}=THREE;").replace("export { RGBELoader };","window.RGBELoader=RGBELoader;")
with (root.parent/'daylight-data.js').open('w',encoding='utf8') as f:
 f.write("(()=>{"+loader+"})();\nconst SUNSET={};\n")
 for name in ['ambient','bounce5','bounce13','bounce25','autumn_park_2k']+[t+'-'+n for t in ['red_brick_03','concrete_wall_004','bitumen','jolcham_oak_bark_01']for n in ['Diffuse','Rough','nor_gl']]:
  path=(root/(name+'.jpg'))
  if name=='autumn_park_2k':path=path.with_suffix('.hdr')
  elif '-' in name:
   w,h=(512,1024) if 'oak_bark' in name else (1024,1024) if 'Diffuse'in name else (512,512)
   dest=root/(name+'-web.jpg')
   subprocess.run([ff,'-hide_banner','-loglevel','error','-y','-i',str(path),'-vf',f'scale={w}:{h}:flags=lanczos','-pix_fmt','yuvj444p','-q:v','3',str(dest)],check=True)
   path=dest
  kind='image/jpeg' if path.suffix=='.jpg' else 'application/octet-stream'
  f.write("SUNSET['"+name+"']='data:"+kind+";base64,"+base64.b64encode(path.read_bytes()).decode()+"';\n")
