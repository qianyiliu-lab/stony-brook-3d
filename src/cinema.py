from enhance_util import amend
from pathlib import Path
s=Path('film.js').read_text(encoding='utf8')
Path("film.js").write_text(s[:s.index('function shot(t)')],encoding='utf8')
amend('film.js',('function filmInit(vertical=false,scale=1){','function filmInit(vertical=false,scale=1,uhd=false){\n const factor=uhd?2:1;'),
 ('vertical?1080:1920','vertical?1080:1920*factor'),('vertical?1920:1080','vertical?1920:1080*factor'),
 ('size:1.74','size:1.66*scale*factor'),
 ('enable:{value:1},','focus:{value:new T.Vector2(0,0)},enable:{value:1},'),
 ('uniform vec2 pix,nf;', 'uniform vec2 pix,nf,focus;'),
 ('float d=depth(tc);float ao=0.;vec3 sum=vec3(0.);', 'float d=depth(tc);float ao=0.;vec3 sum=vec3(0.);'),
 ('col=col*vec3(1.02,1.,.98)+vec3(.002,.005,.009);','''if(focus.y>.1){
 float radius=clamp(abs(d-focus.x)/(d+.001)*focus.y,0.,22.);
 if(radius>1.){
 vec3 blur=vec3(0.); float total=0.;
 for(int j=0;j<38;j++){
 float i=float(j)+.5;
 vec2 p=tc+pix*vec2(cos(i*2.39996),sin(i*2.39996))*sqrt(i/38.)*radius;
 float d2=depth(p); float wt=.02+.98*smoothstep(.4,1.,abs(d2-focus.x)/(d2+.001)*focus.y/max(1.,radius));
 vec3 rgb2=texture2D(rgb,p).rgb;
 blur+=min(vec3(5.),rgb2)*wt;total+=wt;
 }
 col=mix(col,blur/total,.9*smoothstep(1.,3.,radius));
 }}
 col=col*vec3(1.015,.994,.976)+vec3(.005,.009,.014);
 col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),.083);
 '''),
 ('(.016+.032*dusk)','(.024+.049*dusk)'),
 ('float vignette=smoothstep(.24,.74,length(tc-.5));','float vignette=smoothstep(.21,.76,length(tc-.5));'),
 ('1.-.16*vignette','1.-.21*vignette'),('+.017*(grain','+.012*(grain'),
 ('let u=.038+.962*smooth(k*1.45)','let u=.052+.948*smooth(k*1.47)'))
amend('filming.cjs',("await p.addScriptTag({path:'film.js'});","await p.addScriptTag({path:'film.js'});await p.addScriptTag({path:'direction.js'});"),
 ("prefix=vertical?'vertical':'film';","uhd=args.includes('uhd'),prefix=vertical?'vertical':uhd?'master':'film';"),
 ('([v,s])=>filmInit(v,s),[vertical,preview?.75:1.25]', '([v,s,u])=>filmInit(v,s,u),[vertical,preview?.9:uhd?1:1.34,uhd]'),
 ("[2.5,7,13,17,23,27.5,32,38,42,47,52,57]","[1.5,4,7,12,16,19.9,22,26,28.5,31.5,34,37,41,44,47,51,54,57]"),
 ("codec:'avc1.64002a',width:W,height:H,bitrate:22000000","codec:W>2000?'avc1.640034':'avc1.64002a',width:W,height:H,bitrate:W>2000?65000000:26500000"))
