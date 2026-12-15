# Light copies for messaging and slow connections. Keep original masters.
from finish_film import run,out,audit
import json
stats=[]
for kind,w,h in [('9x16',1080,1920),('4K',1920,1080)]:
    final=out/('Share-'+('Vertical' if w<h else '1080p')+'.mp4')
    run(['-i',out/('Courts-of-Light-'+kind+'.mp4'),'-map','0:v:0','-map','0:a:0','-vf',f'scale={w}:{h}:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','fast','-crf','20','-maxrate','10M','-bufsize','18M','-threads','12','-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709','-c:a','copy','-movflags','+faststart',final])
    stats.append(audit(final,w,h))
(out/'share-check.json').write_text(json.dumps(stats,indent=2))
