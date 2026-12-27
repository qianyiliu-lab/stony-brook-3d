// One fixed eye on the Melville lawn. Reuse the HD cloud field and
// relight five foreground faces, without unpacking the walking scene.
(()=>{
'use strict';
const $=id=>document.getElementById(id),canvas=$('view'),load=$('loading');
const address=new URL(location.href),touch=matchMedia('(pointer: coarse)');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const intro=address.searchParams.has('arrival')&&window.frameElement?.id==='arrivalWindow'&&parent.lawnArrival;
let zh=address.searchParams.get('lang')==='zh',toastTimeout;
const tr=(en,cn)=>zh?cn:en,lang=()=>zh?'zh':'en';
const marks=[...document.querySelectorAll('[data-sun]')];
const stops=[.12,.54,.83,1.048,1.28,1.514,1.72];
const presets={day:.12,warm:.83,dusk:1.72};
const requested=address.searchParams.get('light');
let p=Object.hasOwn(presets,requested)?presets[requested]:.83;
function sentView(){
 const key=location.hash.slice(1);
 if(!/^s=\d{1,4},-?\d{1,4},\d{3},\d{3,4},\d{1,9}$/.test(key))return null;
 const [a,x,f,s,t]=key.slice(2).split(',').map(Number);
 if(a>6284||Math.abs(x)>1559||f<250||f>980||s<120||s>1720)return null;
 return {heading:a/1000,pitch:x/1000,fov:f/10,light:s/1000,time:t/10}
}
let arrival=sentView();
if(arrival)p=arrival.light;
const code=()=>p<.49?'day':p>1.32?'dusk':'warm';
let showMode='',lapse=null,started=false,lost=false,failed=false;
function toast(s){
 $('message').textContent=s;clearTimeout(toastTimeout);
 toastTimeout=setTimeout(()=>$('message').textContent='',2800)
}
function label(id,t,tip=t){
 $(id).setAttribute('aria-label',t);$(id).title=tip
}
function caption(){
 const active=lapse&&!lapse.paused;
 const t=$('dial').getAttribute('aria-busy')==='true'?tr('Lighting…','载入光线…'):lapse?(active?tr('Pause','暂停延时'):tr('Resume','继续延时')):
   p>=1.44?tr('Replay','重看暮色'):tr('Time-lapse','暮色延时');
 $('play').querySelector('span').textContent=t;
 $('play').setAttribute('aria-pressed',String(!!active));
 label('play',t,'T · '+t)
}
function sync(){
 const id=code();
 $('range').value=Math.round((p-.12)*1000);
 if(showMode===id+lang())return;
 showMode=id+lang();
 for(const b of marks){
   b.setAttribute('aria-pressed',String(b.dataset.sun===id));
   if(b.dataset.sun===id)$('range').setAttribute('aria-valuetext',b.textContent)
 }
 $('walk').href='hd.html?walk=1&lang='+lang()+'&v=hall1'+(id==='warm'?'':'&light='+id)+'#clouds'
}
function remember(){
 address.searchParams.set('lang',lang());
 if(arrival&&Math.abs(arrival.light-p)>.0001)address.hash='';
 if(code()==='warm')address.searchParams.delete('light');
 else address.searchParams.set('light',code());
 try{history.replaceState(history.state,'',address)}catch{}
}
function translate(){
 document.documentElement.lang=zh?'zh-CN':'en';
 document.title=tr('Sunset at Stony Brook','石溪的晚霞')+' · Courts of Light';
 $('locale').textContent=tr('中文','EN');label('locale',tr('切换至中文','Switch to English'));
 $('title').textContent=tr('The library lawn','图书馆草坪');
 $('hint').textContent=touch.matches?tr('Drag to look · Pinch to zoom','拖动环顾 · 双指缩放'):tr('Drag to look · Scroll to zoom','拖动环顾 · 滚轮缩放');
 $('about').textContent=tr('Live sky · Still panorama','实时天空 · 固定全景');
 $('campus').href='./?lang='+lang()+'&v=hall1#sit-lawn';
 label('campus',tr('Courts of Light · Explore campus','Courts of Light · 校园漫游'));
 $('credits').textContent=tr('Credits','来源');$('credits').href=tr('credits.html','credits-zh.html');
 $('walk').querySelector('span').textContent=tr('HD walk','高清步行');
 $('walk').title=tr('Walk through the full scene · Large download','进入完整场景自由步行，加载量较大');
 $('view').setAttribute('aria-label',tr('Drag to look around the library lawn','拖动环顾图书馆草坪'));
 for(const [id,key,en,cn] of [['centre','V','Return to the opening view','回到起始视角'],['save','C','Save photo','保存照片'],['share','P','Share this view','分享这个视角'],['hide','H','Hide controls','隐藏界面'],['show','H','Show controls','显示界面']])
   label(id,tr(en,cn),key+' · '+tr(en,cn));
 label('dial',tr('Time of day','切换光线'));
 label('range',tr('Sun position','太阳位置'));
 marks.forEach((b,i)=>b.textContent=tr(['Daylight','Golden hour','Blue hour'][i],['日光','夕照','蓝调'][i]));
 $('notice').textContent=tr('Opening panorama…','正在打开草坪全景…');
 caption();sync()
}
translate();
const lawnScore=!intro&&window.campusMusic?.bind($('sound'),()=> 'clouds');
if(intro)document.querySelector('.screen').hidden=true;
function unavailable(){
 if(intro)intro.fallback(window);
 failed=true;load.hidden=false;document.body.classList.remove('recovering');
 $('notice').textContent=tr('The panorama could not start here.','这个浏览器暂时无法打开全景。');
 const a=document.createElement('a');a.href='between-classes/?lang='+lang()+'&v=lawn2#sky';
 a.textContent=tr('See the sky gallery instead','看天空对比图和短片');load.appendChild(a);
 const b=document.createElement('button');b.textContent=tr('Try again','重试');b.onclick=()=>location.reload();load.appendChild(b)
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
function photoTexture(T,img,mip=false){
 const tex=new T.Texture(img);
 tex.premultiplyAlpha=true;tex.generateMipmaps=mip;
 tex.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex
}
async function plate(T,file,detail=false){
 const img=new Image();img.decoding='async';
 const face=detail&&file.startsWith('view');
 if(detail)img.fetchPriority=file==='view0'?'auto':intro&&face?'high':'low';
 img.src='tour/lawn/'+file+'.webp?v=lawn2';await img.decode();
 const tex=photoTexture(T,img,detail);
 // At the periphery a screen pixel covers a long, narrow footprint on the
 // cube. Preserve leaf edges without sharpening glass masks or cloud maps.
 if(face)tex.anisotropy=touch.matches?2:4;
 return tex
}
// Straight colour in display space is recovered *after* filtering premultiplied
// texels. This keeps branches clean over both bright and dark clouds.
// The plate was exposed with the open part of the glazing black. Undo
// Three r160's display curve inside those panes, add the measured linear
// sky return, then put those pixels through the original display transform.
const glassShader=`
 varying vec3 sightline;
 uniform sampler2D glass;
 uniform vec3 axisA,axisB;
 uniform vec2 paneSize;
 uniform vec4 bounds;
 uniform float row;
 vec3 unpackLight(vec3 rgb){
   const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);
   const mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
   vec3 e=mix(rgb/12.92,pow((rgb+.055)/1.055,vec3(2.4)),step(.04045,rgb));
   vec3 f=clamp(inverse(b)*e,0.,.995);
   vec3 x=1.-.983729*f,y=.0245786-.432951*f,z=-.000090537-.238081*f;
   vec3 l=(sqrt(y*y-4.*x*z)-y)/(2.*x);
   return max(vec3(0.),inverse(a)*l)*(.60/toneMappingExposure);
 }
 vec3 reflection(vec3 rgb,vec2 uv,float quality){
   vec2 local=vec2(uv.x,1.-uv.y)*2048.-bounds.xy;
   if(!weatherReady||any(lessThan(local,vec2(0.)))||any(greaterThanEqual(local,bounds.zw)))return rgb;
   vec2 pos=vec2(local.x,paneSize.y-row-local.y)/paneSize;
   vec3 index=texture2D(glass,pos).rgb;
   float ledge=(index.b-128./255.)*smoothstep(.01,.659,night);
   rgb=clamp(rgb+quality*ledge*vec3(1.18,1.,.678),0.,1.);
   float weight=max(index.r,index.g);
   if(weight<.01)return rgb;
   vec3 ray=reflect(normalize(sightline),index.r>index.g?axisA:axisB);
   vec3 litSky=campusRadiance(ray);
   vec3 present=campusGlass(litSky);
   vec3 c=unpackLight(rgb)+present*weight;
   return sRGBTransferOETF(vec4(ACESFilmicToneMapping(c),1.)).rgb;
 }
`;
const groundShader=`
 varying vec2 q;
 uniform sampler2D atlas,detail,gains;
 uniform vec2 cell;
 uniform vec3 interval;
 uniform float crisp;
 vec2 tile(vec2 xy,vec2 offset,float width){
   return (offset+clamp(xy,vec2(.5/width),vec2(1.-.5/width)))/vec2(3.,2.);
 }
 vec3 stopsAt(float k){
   if(k<0.)return vec3(0.);
   vec2 offset=vec2(mod(k,3.),1.-floor(k/3.));
   return (texture2D(gains,tile(q,offset,448.)).rgb*255.-128.)/64.;
 }
 void main(){
   vec4 base=texture2D(atlas,tile(q,cell,512.));
   if(crisp>0.)base=mix(base,texture2D(detail,q,-.23),crisp);
   if(base.a<.002)discard;
   vec3 rgb=base.rgb/max(base.a,.001);
   vec3 g=mix(stopsAt(interval.x),stopsAt(interval.y),interval.z);
   const float black=21./255.;
   rgb=clamp((rgb+black)*exp2(g)-black,0.,1.);
   #ifdef OPEN_SKY
     rgb=reflection(rgb,q,crisp);
     if(base.a<.996){
       vec3 col=campusAir(sightline);
       rgb=mix(sRGBTransferOETF(vec4(ACESFilmicToneMapping(col),1.)).rgb,rgb,base.a);
     }
     base.a=1.;
   #endif
   gl_FragColor=vec4(rgb,base.a);
 }
`;
async function build(){
 const T=THREE;
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.05,32);
 camera.position.set(110.26747973256103,.09593007004900544,-37.71827048946936);
 const sky={sun:{value:new T.Vector3()},warm:{value:0},night:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:sky,depthWrite:false,side:T.BackSide,
   vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'});
 const fallback=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
 fallback.needsUpdate=true;
 const haze=plate(T,'veil').then(t=>sky.cloudPlate.value=t).catch(()=>{});
 const air=Promise.all([campusClouds.attach(T,mat,fallback),haze]);
 mat.defines.LAWN_PLATE=1;
 const dome=new T.Mesh(new T.SphereGeometry(12,44,24),mat);
 dome.position.copy(camera.position);dome.renderOrder=-2;scene.add(dome);
 const interval=new T.Vector3(-1,-1,0),basis=new T.Group(),faces=new Map();
 basis.position.copy(camera.position);basis.rotation.y=1.945;scene.add(basis);
 const inverse=basis.quaternion.clone().invert();
 const dirs=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],null,[0,-1,0]];
 const plane=new T.PlaneGeometry(2,2);
 let ready=false,dirty=true,elapsed=6.3,previous=0,clock=0;
 let heading,pitch,fov,home=true;
 const vertical=()=>innerWidth<innerHeight;
 function reset(){
   home=true;heading=vertical()?2.042:1.945;
   pitch=vertical()?clamp((innerHeight-390)*.00071,.142,.345):clamp((innerHeight-280)*.000398,.125,.262);
   fov=vertical()?88:67;
   if(intro){
     heading=vertical()?2.051:1.945;
     pitch=vertical()?clamp((innerHeight-395)*.00066,.13,.333):clamp((innerHeight-225)*.000444,.12,.299);
     fov=vertical()?88:74
   }
 }
 function resize(){
   if(home)reset();
   const w=innerWidth,h=Math.max(1,innerHeight);
   const dpr=Math.min(devicePixelRatio||1,3,Math.sqrt((touch.matches?3200000:6000000)/(w*h)));
   renderer.setDrawingBufferSize(w,h,dpr);
   camera.aspect=w/h;dirty=true
 }
 if(arrival){
   home=false;heading=arrival.heading;pitch=arrival.pitch;fov=arrival.fov;elapsed=arrival.time
 }
 resize();
 function light(){
   const w=Math.min(p,1),n=Math.max(0,p-1);
   sky.sun.value.set(-.77,1.25-.92*w-.26*n,.61).normalize();
   sky.warm.value=(.12+w*.85)*(1-n);sky.night.value=n;
   renderer.toneMappingExposure=1.025+n*.145;
   const j=Math.max(1,stops.findIndex(x=>x>=clamp(p,.12,1.72))),keys=[0,1,-1,2,3,4,5];
   const t=clamp((p-stops[j-1])/(stops[j]-stops[j-1]),0,1);
   const a=keys[j-1],b=keys[j];
   interval.set(t===1?b:a,t===0?a:b,t);sync();dirty=true
 }
 function draw(){
   campusClouds.tick(sky,elapsed);
   if(reduce.matches&&arrival)sky.skyTime.value=arrival.time;
   camera.rotation.set(pitch,heading,0,'YXZ');
   if(camera.fov!==fov||dirty){camera.fov=fov;camera.updateProjectionMatrix()}
   renderer.render(scene,camera);dirty=false
 }
 function reveal(){
   if(!started||lost||failed)return;
   draw();load.hidden=true;document.body.classList.remove('recovering');
   if(!intro)lawnScore?.arrive(false);
   if(intro)intro.show(window,still=>{
     if(lost||failed)return;
     draw();still.width=canvas.width;still.height=canvas.height;
     still.getContext('2d').drawImage(canvas,0,0);
     return {pitch,heading,fov,time:sky.skyTime.value}
   })
 }
 let recovery;
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();lost=true;
   if(intro){intro.fallback(window);return}
   load.hidden=false;document.body.classList.add('recovering');
   $('notice').textContent=tr('Restoring the sky…','正在恢复天空…');
   recovery=setTimeout(()=>{if(lost)unavailable()},13000)
 });
 canvas.addEventListener('webglcontextrestored',()=>{
   clearTimeout(recovery);lost=false;previous=0;resize();light();reveal()
 });
 let firstDetail=intro?plate(T,'view0',true).catch(()=>null):null;
 const atlas=await plate(T,'lawn');
 const mirrors={glass:{value:fallback},paneSize:{value:new T.Vector2(1,1)},
   axisA:{value:new T.Vector3(1,0,0)},axisB:{value:new T.Vector3(0,0,1)}};
 const useMirrors=renderer.capabilities.isWebGL2&&renderer.capabilities.maxTextures>=8;
 // Draw the lawn first so depth testing skips the cloud shader under
 // solid walls and grass. Only partially covered leaves need both layers.
 if(useMirrors)dome.renderOrder=5;
 const field=campusClouds.field;
 for(const [i,dir] of dirs.entries()){
   if(!dir)continue; // The top face is entirely sky.
   const u={atlas:{value:atlas},detail:{value:fallback},gains:{value:fallback},crisp:{value:0},
      interval:{value:interval},cell:{value:new T.Vector2(i%3,1-Math.floor(i/3))}};
   const shiny=useMirrors&&i!==5;
   if(shiny)Object.assign(u,sky,mirrors,{bounds:{value:new T.Vector4(0,0,0,0)},row:{value:0}});
   const m=new T.ShaderMaterial({transparent:!useMirrors,depthWrite:useMirrors,toneMapped:shiny,uniforms:u,
     defines:shiny?{OPEN_SKY:1,LAWN_PLATE:1}:{},
     vertexShader:'varying vec2 q;varying vec3 sightline;void main(){q=uv;sightline=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:(shiny?field+glassShader:'')+groundShader});
   const face=new T.Mesh(plane,m);
   face.position.set(...dir);face.up.set(0,i===5?0:1,i===5?-1:0);face.lookAt(0,0,0);
   basis.add(face);faces.set(i,{u,index:i,used:0,unavailable:false})
 }
 const glassReady=useMirrors&&Promise.all([
   fetch('tour/lawn/glass.json?v=lawn2').then(r=>r.json()),plate(T,'glass',true)
 ]).then(([meta,img])=>{
   mirrors.glass.value=img;
   mirrors.paneSize.value.set(img.image.width,img.image.height);
   mirrors.axisA.value.fromArray(meta.normals[0]);mirrors.axisB.value.fromArray(meta.normals[1]);
   for(const [i,o]of faces){
     const box=meta.box[i];if(!box||!o.u.bounds)continue;
     o.u.bounds.value.fromArray(box);o.u.row.value=box[4]
   }
   dirty=true
 }).catch(()=>{});
 // Rank the visible faces using a grid of sight lines. Only upload the
 // most useful tiles. A cold turn always has the complete preview behind it.
 const direction=new T.Vector3(),weights=new Float32Array(6);
 let lastChoice='',choiceAt=0,settled=false,fetching=false,lastCheck=-100;
 const cacheSize=touch.matches?2:3;
 let lastYaw,lastPitch,lastAspect,lastZoom,inFlight;
 function coverage(aspect,nx=6,ny=4){
   const sy=Math.tan(fov*Math.PI/360),sx=sy*aspect;
   weights.fill(0);
   for(let x=-nx;x<=nx;x++)for(let y=-ny;y<=ny;y++){
     const d=direction.set(sx*x/nx,sy*y/ny,-1).applyQuaternion(camera.quaternion).applyQuaternion(inverse);
     if(d.y>0&&d.y*d.y>d.lengthSq()*.36)continue;
     const a=Math.abs(d.x),b=Math.abs(d.y),c=Math.abs(d.z);
     const i=b>Math.max(a,c)?(d.y>0?4:5):a>c?(d.x>0?1:3):(d.z>0?2:0);
     weights[i]+=(!x&&!y)?22:1
   }
   return [...faces.values()].sort((a,b)=>weights[b.index]-weights[a.index]);
 }
 function refine(now){
   if(now-lastCheck<90||(settled&&lastYaw===heading&&lastPitch===pitch&&lastAspect===camera.aspect&&lastZoom===fov))return;
   lastYaw=heading;lastPitch=pitch;lastAspect=camera.aspect;lastZoom=fov;
   lastCheck=now;
   const limit=cacheSize,order=coverage(camera.aspect);
   const want=order.filter(o=>weights[o.index]>=6).slice(0,limit),key=want.map(o=>o.index).join('');
   if(lastChoice!==key){lastChoice=key;choiceAt=now;settled=false}
   if(fetching||settled||now-choiceAt<(home?70:190))return;
   for(const o of want)o.used=now;
   const o=want.find(o=>!o.unavailable&&o.u.detail.value===fallback);
   if(!o){settled=true;return}
   fetching=true;
   const tile=o.index===0&&firstDetail?firstDetail:plate(T,'view'+o.index,true);
   if(o.index===0)firstDetail=null;
   inFlight=tile.then(tex=>{
     if(!tex)throw Error('Missing lawn face');
     const stored=order.filter(k=>k.u.detail.value!==fallback);
     if(stored.length>=limit){
       const drop=stored.sort((a,b)=>a.used-b.used)[0].u;
       drop.crisp.value=0;drop.detail.value.dispose();drop.detail.value=fallback
     }
     o.u.detail.value=tex;o.u.crisp.value=.001;dirty=true;
     if(intro&&o.index===0)document.documentElement.dataset.front='loaded'
   }).catch(()=>{
     o.unavailable=true;
     toast(tr('Detail is offline · Preview available','这部分暂时只能显示预览图'))
   }).finally(()=>fetching=false)
 }
 function enableTime(value){
   for(const b of [...marks,$('range'),$('play')])b.disabled=!value;
   ready=value;
   $('dial').setAttribute('aria-busy',String(!ready));caption()
 }
 enableTime(false);
 let target=p;
 p=.83;light();
 const loadGains=()=>Promise.all([...faces].map(async([i,o])=>o.u.gains.value=await plate(T,'g'+i)))
    .then(()=>{p=target;enableTime(true);light();caption()})
    .catch(()=>{
      p=.83;light();remember();$('dial').removeAttribute('aria-busy');caption();
      $('hint').textContent=tr('Light controls offline · Drag to look around','光线切换暂不可用 · 拖动环顾');
      toast(tr('Only golden hour is available','暂时只能看夕照'))
    });
 // The warm exposure is the actual plate. Do not let the six alternate
 // exposures compete with the first sky and foreground on a cold start.
 const sunlight=Promise.race([Promise.all([air,glassReady]),wait(1450)]);
 air.then(()=>dirty=true);
 if(target===.83)await sunlight;
 else await Promise.all([sunlight,Promise.race([loadGains(),wait(2900)])]);
 function select(value){
   if(!ready)return;
   lapse=null;p=clamp(value,.12,1.72);light();caption()
 }
 function toggle(){
   if(!ready)return;
   if(lapse)lapse.paused=!lapse.paused;
   else{
     if(p>=1.44)select(.12);
     lapse={from:p,seconds:14+10*clamp((.83-p)/.71,0,1),elapsed:0,paused:false}
   }
   caption()
 }
 const hands=new Map(),keys=new Set();
 const span=()=>{
   const [a,b]=hands.values();
   return b?Math.hypot(b.x-a.x,b.y-a.y):0
 };
 const pan=(x,y)=>{
   const k=intro?-(touch.matches?.0042:.003)*Math.min(1,fov/46):fov*Math.PI/180/innerHeight;
   const limit=intro?1.526:1.559;
   heading+=k*x;pitch=clamp(pitch+k*y,-limit,limit);home=false;dirty=true
 };
 function zoom(amount){
   fov=intro?clamp(fov*amount,32,88):clamp(fov*amount,25,98);home=false;dirty=true
 }
 function release(){hands.clear();keys.clear();previous=0}
 addEventListener('blur',release);
 document.addEventListener('visibilitychange',()=>{release();dirty=true});
 addEventListener('resize',resize);
 canvas.addEventListener('pointerdown',e=>{
   if(e.button||hands.size>=2)return;
   canvas.setPointerCapture(e.pointerId);hands.set(e.pointerId,{x:e.clientX,y:e.clientY})
 });
 canvas.addEventListener('pointermove',e=>{
   const a=hands.get(e.pointerId);if(!a)return;
   const before=span(),x=e.clientX-a.x,y=e.clientY-a.y;
   a.x=e.clientX;a.y=e.clientY;
   if(hands.size===1)pan(x,y);
   else{
     const after=span();if(Math.min(before,after)>8)zoom(before/after);
     pan(x*.5,y*.5)
   }
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])
   canvas.addEventListener(type,e=>hands.delete(e.pointerId));
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?18:1)*.001,-.31,.31)))
 },{passive:false});
 const screen=document.querySelector('.screen');
 function layout(){
   screen.hidden=!screen.hidden;$('show').hidden=!screen.hidden;
   if(screen.hidden)$('show').focus({preventScroll:true});
   else $('hide').focus({preventScroll:true})
 }
 function save(){
   if(lost||failed||!started)return;
   draw();
   canvas.toBlob(blob=>{
     if(!blob)return toast(tr('Could not save photo','照片保存失败'));
     const a=document.createElement('a');
     a.href=URL.createObjectURL(blob);a.download='Stony-Brook-lawn-'+code()+'.jpg';
     document.body.appendChild(a);a.click();a.remove();
     setTimeout(()=>URL.revokeObjectURL(a.href),45000)
   },'image/jpeg',.961)
 }
 // A postcard stores only orientation, field of view, sun position and
 // cloud time. No pixel data, user ID or location leaves this browser.
 const post=$('postcard'),preview=$('cardPreview');
 let ticket=0,link='',pictureURL='',qrURL='',draftURL='',large=false,stampMode='';
 function turnCard(showQR){
   large=showQR;
   $('keepsake').src=large?qrURL:pictureURL;
   $('keepsake').alt=large?tr('QR code for this view','这个视角的二维码'):tr('Postcard from the library lawn','图书馆草坪明信片');
   preview.setAttribute('aria-pressed',String(large));
   const t=large?tr('See postcard','查看明信片'):tr('Show QR code','放大二维码');
   label('cardPreview',t);$('flipCard').textContent=t;
   $('saveCard').textContent=large?tr('Save QR code','保存二维码'):tr('Save postcard','保存明信片');
   $('saveCard').download='Stony-Brook-'+stampMode+'-'+lang()+(large?'-QR.png':'-card.jpg');
   $('saveCard').href=large?qrURL:pictureURL
 }
 async function cardExposure(n){
   // A square print sees more of the adjacent sides than a narrow phone.
   // Keep those auxiliary faces alive only while drawing the photograph.
   if(fetching)await Promise.race([inFlight,wait(2800)]);
   if(n!==ticket)return null;
   const extra=new Map(),prior=new Map();
   const order=coverage(vertical()?1:1920/1040,16,16);
   const wanted=order.filter(o=>weights[o.index]&&o.u.detail.value===fallback);
   let finished=false;
   await Promise.race([wait(6800),Promise.all(wanted.map(async o=>{
     try{
       const t=await plate(T,'view'+o.index,true);
       if(ticket!==n||finished||o.u.detail.value!==fallback)t.dispose();else extra.set(o,t)
     }catch{/* The complete preview remains available. */}
   }))]);
   finished=true;
   try{
     if(n!==ticket||!post.open)return null;
     for(const o of faces.values()){
       prior.set(o,o.u.crisp.value);
       if(extra.has(o))o.u.detail.value=extra.get(o);
       if(o.u.detail.value!==fallback)o.u.crisp.value=1
     }
     return imageForCard()
   }finally{
     for(const [o,step]of prior)o.u.crisp.value=step;
     for(const [o,t]of extra){if(o.u.detail.value===t)o.u.detail.value=fallback;t.dispose()}
   }
 }
 function imageForCard(){
   // A tiled projection widens a portrait view to include its surroundings.
   // Keep the live drawing buffer size and restore the viewport in place.
   const wide=!vertical(),W=wide?1920:1440,H=wide?1040:1440;
   const photo=document.createElement('canvas');photo.width=W;photo.height=H;
   const ctx=photo.getContext('2d',{alpha:false}),lens=camera.clone();
   const scale=renderer.getPixelRatio(),vp=renderer.getViewport(new T.Vector4());
   const dx=canvas.width,dy=canvas.height;
   if(!dx||!dy)throw Error('Empty view');
   try{
     for(let y=0;y<H;y+=dy)for(let x=0;x<W;x+=dx){
       const w=Math.min(dx,W-x),h=Math.min(dy,H-y);
       renderer.setViewport(0,0,(w+.001)/scale,(h+.001)/scale);
       lens.setViewOffset(W,H,x,y,w,h);
       renderer.render(scene,lens);
       ctx.drawImage(canvas,0,dy-h,w,h,x,y,w,h)
     }
     if(lost||renderer.getContext().isContextLost())throw Error('Camera unavailable');
     return photo
   }finally{renderer.setViewport(vp);if(!lost)draw()}
 }
 async function shareView(){
   if(!started||failed||lost||post.open)return;
   release();draw();
   const n=++ticket,tau=2*Math.PI;
   const terms=[((heading%tau+tau)%tau)*1000,pitch*1000,fov*10,p*1000,sky.skyTime.value*10].map(Math.round);
   const prefix=location.protocol==='https:'?new URL('sky.html',location.href).href:
     'https://qianyiliu-lab.github.io/stony-brook-3d/sky.html';
   link=prefix+'?lang='+lang()+'#s='+terms.join(',');
   stampMode=code();
   $('postTitle').textContent=tr('Share this view','分享这个视角');
   label('postClose',tr('Close','关闭'));label('address',tr('Link to this view','这个视角的链接'));
   $('postHint').classList.remove('offline');
   $('postHint').textContent=tr('Preparing a postcard…','正在生成明信片…');
   $('copyView').textContent=tr('Copy link','复制链接');
   $('address').hidden=preview.disabled=$('saveCard').hidden=$('flipCard').hidden=true;
   $('address').value=link;
   // Show the current photo immediately, including while offline. A
   // missing QR module must never leave an empty card in the dialog.
   canvas.toBlob(blob=>{
     if(!blob||n!==ticket||pictureURL||!post.open)return;
     draftURL=URL.createObjectURL(blob);
     $('keepsake').src=draftURL;$('keepsake').alt=tr('Current view','当前取景')
   },'image/jpeg',.9);
   post.showModal();
   try{
     const {makeCard}=await import('./lawn-card.js?v=lawn1');
     if(ticket!==n||!post.open)return;
     const photo=await cardExposure(n);
     if(!photo||ticket!==n)return;
     const {picture,qr}=await makeCard(photo,link,zh,stampMode);
     if(ticket!==n||!post.open)return;
     pictureURL=URL.createObjectURL(picture);qrURL=URL.createObjectURL(qr);
     turnCard(false);preview.disabled=$('saveCard').hidden=$('flipCard').hidden=false;
     $('postHint').textContent=tr('Scan or open the link to start from this angle and light.','扫码或打开链接，就能从此刻的光线和角度开始看云。')
   }catch{
     if(ticket===n){
       $('postHint').textContent=tr('Postcard unavailable. The link still works.','暂时无法生成明信片，仍可复制链接。');
       $('postHint').classList.add('offline')
     }
   }
 }
 $('share').onclick=shareView;
 $('postClose').onclick=()=>post.close();
 preview.onclick=$('flipCard').onclick=()=>turnCard(!large);
 $('copyView').onclick=async()=>{
   try{
     await navigator.clipboard.writeText(link);$('copyView').textContent=tr('Link copied','链接已复制')
   }catch{
     const input=$('address');input.hidden=false;input.focus();input.select();input.setSelectionRange(0,input.value.length);
     $('postHint').textContent=tr('Select and copy the link below.','长按或选中下面的链接即可复制。')
   }
 };
 post.addEventListener('close',()=>{
   ticket++;release();$('keepsake').removeAttribute('src');$('saveCard').removeAttribute('href');
   for(const url of [pictureURL,qrURL,draftURL])if(url)URL.revokeObjectURL(url);
   pictureURL=qrURL=draftURL='';dirty=true
 });
 addEventListener('hashchange',()=>{
   const incoming=sentView();if(!incoming)return;
   if(post.open)post.close();
   release();arrival=incoming;address.hash=location.hash;
   home=false;heading=incoming.heading;pitch=incoming.pitch;fov=incoming.fov;
   campusClouds.tick(sky,elapsed);
   elapsed+=incoming.time-sky.skyTime.value;
   target=incoming.light;select(target);dirty=true
 });
 $('locale').onclick=()=>{zh=!zh;translate();remember()};
 $('centre').onclick=()=>{reset();dirty=true;if(address.hash){address.hash='';remember()}};
 $('hide').onclick=$('show').onclick=layout;$('save').onclick=save;
 for(const b of marks)b.onclick=()=>{select(presets[b.dataset.sun]);remember()};
 $('range').oninput=()=>select(.12+Number($('range').value)/1000);
 $('range').onchange=remember;$('play').onclick=toggle;
 addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||post.open)return;
   const k=e.key.toLowerCase();
   if(/^arrow(up|down|left|right)$/.test(k)){
     if(e.target===$('range'))return;
     e.preventDefault();keys.add(k);return
   }
   if(intro){
     if(k==='v')reset();
     if(k==='='||k==='+')zoom(.82);if(k==='-')zoom(1/.82);
     return
   }
   if(e.repeat)return;
   if(k==='h'||(k==='escape'&&screen.hidden))layout();
   if(k==='c')save();
   if(k==='p')shareView();
   if(k==='v')$('centre').click();
   if(k==='l'&&ready){select(code()==='day'?.83:code()==='warm'?1.72:.12);remember()}
   if(k==='t')toggle();
   if(k==='='||k==='+')zoom(.82);if(k==='-')zoom(1/.82)
 });
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 function tick(now){
   if(failed)return;
   requestAnimationFrame(tick);
   if(document.hidden||lost||post.open)return;
   const dt=previous?clamp((now-previous)/1000,0,.12):0;
   previous=now;elapsed+=dt;
   if(keys.size){
     const k=innerHeight*dt*.77;
     const speed=intro?-k:k;
     pan(speed*(keys.has('arrowleft')-keys.has('arrowright')),speed*(keys.has('arrowup')-keys.has('arrowdown')))
   }
   if(lapse&&!lapse.paused){
     lapse.elapsed+=dt;
     const f=Math.min(lapse.elapsed/lapse.seconds,1);
     campusClouds.advance(dt*(8.8+5.2*Math.sin(f*Math.PI)));
     if(f>=1){select(1.72);remember()}
     else{p=lapse.from+(1.72-lapse.from)*f*f*(3-2*f);light()}
   }
   for(const {u} of faces.values())if(u.crisp.value>0&&u.crisp.value<1){
     u.crisp.value=reduce.matches?1:Math.min(1,u.crisp.value+dt*4.5);dirty=true
   }
   if(dirty||(!reduce.matches&&now-clock>=(intro?76:touch.matches?61:40))){draw();clock=now}
   refine(now)
 }
 started=true;reveal();requestAnimationFrame(tick);
 if(target===.83&&!intro)loadGains()
}
build().catch(unavailable)
})();
