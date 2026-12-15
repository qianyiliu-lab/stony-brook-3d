from pathlib import Path
def replace(file,*pairs):
 p=Path(file);s=p.read_text(encoding='utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s,encoding='utf8')
replace('index.html',('<script src="light.js">','<script src="walks.js"></script><script src="optics.js"></script><script src="atmosphere.js"></script><script src="light.js">'))
replace('light.js',('let lm,lightState','let air,updateOptics,lm,lightState'),('lm.update(t,night);','lm.update(t,night);air?.update(t,night);updateOptics?.(t);'),('build.visible=false;light(.83);','if(typeof addAtmosphere==="function")air=addAtmosphere(T,flora,D);updateOptics=await optics();build.visible=false;light(.83);'))
replace('film.js',('lm.update(t,night);','lm.update(t,night);air?.update(t,night);updateOptics?.(t);'))
