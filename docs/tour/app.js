'use strict';
const $=id=>document.getElementById(id),T=window.THREE,c=$('stage'),modal=$('sheet'),sheet=modal.querySelector('section'),mobile=matchMedia('(pointer:coarse)').matches;
const read=k=>{try{return localStorage.getItem(k)}catch{}},write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
let zh=(new URLSearchParams(location.search).get('lang')||read('sbu-tour-language')||'en').startsWith('zh');
const tr=(a,b)=>zh?b:a, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const spots=[
 ['S-1450','国际学生中心',[-2.6,1.44,-1.23],[1.65,1.36,-3.83]],
 ['Lounge','休闲区',[-1.92,1.41,-4.55],[3.5,1.46,-1.9]],
 ['Study counter','窗边自习区',[-1.8,1.53,-3.15],[1.18,1.13,-5.96]],
 ['World map','世界地图墙',[1.38,1.58,3.35],[3.6,1.58,3.35]],
 ['Reading corner','阅读角',[2.4,1.55,5.91],[0,1.17,3.26]],
 ['Entrance','入口',[.12,1.54,-1.37],[-3.7,1.58,-2.73]]
];
const isc={id:'isc',en:'International Student Center',name:'国际学生中心',zone:'library'};
let catalogue,renderer,scene,cam,room,sky,tex,current=null,idx=0,serial=0,spot=0,yaw=0,pitch=0,fov=65,raf=0,prevTime=0,roomScene,skyScene;
const keys=new Set(),pointers=new Map(),pad=[0,0];
let memory;
try{let q=JSON.parse(read('sbu-isc-pin'));if(q&&q.date&&!Object.hasOwn(q,"u"))memory=q;else if(q&&q.u>=0&&q.u<=1&&q.v>=0&&q.v<=1)memory=q}catch{}
const restViews=campusSeats.previews();
const isSeated=()=>current?.zone==='seat';
function browseSeats(){
  dialog('<h2>'+tr('Take a seat','选个地方坐坐')+'</h2><p>'+
    tr('Choose a view, or watch the sunset from the lawn. For birds and deer in motion, open HD walk.',
       '选个座位环顾四周，也可以去草坪看日落。想近距离观鸟、看鹿，可以进入高清步行。')+'</p>'+
    campusSeats.cards(tr)+'<div class="restLinks">'+
    '<a id="watchClouds" href="sky.html?lang='+(zh?'zh':'en')+'&amp;v=hall1">'+tr('Clouds in 360°   ↗','草坪看云 · 360°   ↗')+'</a>'+
    '<button id="watchWild" type="button">'+tr('Watch deer in HD   ↗','高清步行 · 看鹿   ↗')+'</button></div>');
  $('watchWild').onclick=()=>{modal.close();chooseWalk('deer')};
  sheet.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>go(b.dataset.seat))
}
const walkScore=window.campusMusic?.bind($('sound'),()=>current?.id||location.hash);
const panoramaVersion=id=>/^(roth-pond|sit-pond|hen|mallard|goose|flock)$/.test(id)?'hall1':'lawn2';
const phoneWalk=/(?:iPhone|iPod|iPad|Android|Mobile)/i.test(navigator.userAgent+' '+navigator.platform)||
    (/Macintosh|MacIntel/i.test(navigator.userAgent+' '+navigator.platform)&&
      (navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches));
const hd=id=>'hd.html?v=pocket3&lang='+(zh?'zh':'en')+'#'+(id==='isc'?'melville-library-galleria':id);
const hdWeight=()=>navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType)?122:innerWidth<740?128:innerWidth<820?133:138;
let wing,floorY=0,graphicsPaused=false;
const interior=()=>current?.zone==='library';
const corridor=()=>interior()&&current!==isc;
const walking=corridor;
const doorId='melville-library-galleria';
function boardTrip(line,start,end,board,description){
 chooseWalk(campusVisits.busLink(line,start,end,board),description)
}
function chooseWalk(destination,trip){
 if($('fullStage'))return;
 // A standalone document keeps a phone reload on the requested view and
 // releases the panorama, library and its WebGL context before the first frame.
 if(phoneWalk){
   releaseDetails();resetInput();
   location.assign(hd(destination||current.id).replace('hd.html?','hd.html?walk=1&'));
   return
 }
 const source=current.id,id=destination||source,frame=document.createElement('iframe'),bar=document.createElement('div'),status=document.createElement('button'),cancel=document.createElement('button');
 const url=hd(id).replace('hd.html?','hd.html?walk=1&');
 frame.id='fullStage';frame.title=tr('Full campus','高清校园');frame.allow='fullscreen';frame.src=url;
 status.disabled=true;bar.id='fullProgress';cancel.textContent='×';cancel.ariaLabel=tr('Cancel','取消');bar.append(status,cancel);
 status.textContent=tr('Loading HD · '+hdWeight()+' MB','高清加载中 · '+hdWeight()+' MB');
 let progress;
 if(trip){
    bar.className='boardingPass';
    const route=document.createElement('div'),stop=document.createElement('span'),badge=document.createElement('b');
    badge.className='lineBadge '+trip.line;badge.textContent=trip.line;
    stop.textContent=trip.from+(trip.to?'  →  '+trip.to:'  ·  '+campusVisits.title(trip.line));
    route.append(badge,stop);
    progress=document.createElement('progress');progress.max=1;progress.value=0;
    progress.ariaLabel=tr('Loading 3D campus','校园模型加载进度');
    bar.prepend(route,progress)
 }
 document.body.append(frame,bar);
 function show(){
    if(document.querySelector('dialog[open]'))return;
    if(!frame.contentWindow.ready&&!frame.contentWindow.hdNotice&&!frame.contentDocument.querySelector('#splash > a'))return;
    clearInterval(timer);modal.close();resetInput();releaseDetails();bar.remove();frame.classList.add('active');frame.focus();
    document.title=tr('Full 3D · Courts of Light','高清漫游 · 光落庭间')
 }
 const timer=setInterval(()=>{
   const page=frame.contentDocument;if(!page)return;
   const splash=page.getElementById('splash'),message=page.getElementById('status');
   if(progress){
      const loading=splash?.querySelector('progress');
      if(loading)progress.value=Math.max(progress.value,loading.value/loading.max);
      if(frame.contentWindow.ready)progress.value=1
   }
   if(frame.contentWindow.ready){
      if(current.id===source&&!document.querySelector('dialog[open]'))show();
      else{status.disabled=false;status.textContent=tr('Enter HD walk','进入高清步行');clearInterval(timer)}
   }else if(frame.contentWindow.hdNotice){
      status.textContent=frame.contentWindow.hdNotice;status.disabled=false
   }else if(splash&&message){
      status.disabled=true;status.textContent=message.textContent;
      if(splash.querySelector(':scope > a'))show()
   }
 },250);
 cancel.onclick=()=>{clearInterval(timer);frame.remove();bar.remove();walkScore?.arrive()};
 status.onclick=show
}
function aim(from,to){
 cam.position.set(...from);const d=new T.Vector3(...to).sub(cam.position).normalize();
 yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);fov=innerWidth<innerHeight?82:66;
}
function doorView(){
 floorY=0;aim([-7.45,1.65,-3.04],[-1,1.68,-3.04]);invalidate()
}
function updateAddress(dest){
 current=dest;if(corridor())idx=catalogue.indexOf(dest);
 history.replaceState(null,'',location.pathname+location.search+'#'+current.id);labels()
}
function moveIndoor(dx,dz){
 const n=Math.ceil(Math.hypot(dx,dz)/.06);
 const p=cam.position;
 function step(x,z){
   const u=x-35.465,v=z+47.56;
   let y=wing.floor(u,v,floorY+.48);
   if(y==null||!Number.isFinite(y)||Math.abs(y-.48-floorY)>.29||wing.solid(u,v,y,.184))return;
   p.x=x;p.z=z;floorY=y-.48
 }
 for(let i=0;i<n;i++){step(p.x+dx/n,p.z);step(p.x,p.z+dz/n)}
 p.y=floorY+1.61;
 const inside=wing.door.inRoom(p.x,p.z);
 if(inside!==!!(current===isc)){spot=0;updateAddress(inside?isc:catalogue.find(v=>v.id===doorId))}
}
const doorBounds=new T.Box3(new T.Vector3(-3.96,0,-6.84),new T.Vector3(-3.52,3.22,-1.2)),hallCone=new T.Frustum(),viewMatrix=new T.Matrix4();
let passage;
function enterDoor(){
 if(!wing||passage)return;
 resetInput();doorView();
 passage=performance.now();invalidate()
}
function visit(){
 if(isSeated()){go(current.at);return}
 if(current===isc){go(doorId);return}
 if(corridor()){enterDoor();return}
 if(current.id==='melville'){go(doorId);return}
 go('isc')
}
const visitLinks=campusVisits.links(document.body,()=>{
  resetInput();
  const nearby=current===isc?'melville':isSeated()?current.at:current?.id;
  const origin=nearby==='west-campus'?null:catalogue.find(v=>v.id===nearby)?.spawn;
  campusVisits.pick({
  origin,mb:phoneWalk?0:hdWeight(),choose:boardTrip
})},()=>{resetInput();campusVisits.photos(current?.id||'west-campus')});
visitLinks.root.hidden=true;
function labels(){
 document.documentElement.lang=zh?'zh-CN':'en';
 visitLinks.labels();visitLinks.root.hidden=!current;
 $('language').textContent=tr('中文','EN');$('brand').textContent=tr('Courts of Light','光落庭间');
 $('credits').textContent=tr('Credits','来源');$('credits').href=tr('credits.html','credits-zh.html');
 if(!current)return;
 const inside=current===isc;
 document.body.classList.toggle('room',inside||walking());
 $('dock').hidden=false;
 $('visit').hidden=false;$('visit').textContent=inside?tr('← Melville Library','← 返回梅尔维尔图书馆'):tr('Visit the International Student Center  ↗','国际学生中心打卡  ↗');
 if(corridor())$('visit').textContent=tr('Enter International Student Center · S-1450','走进国际学生中心 · S-1450');
 if(current.id==='melville')$('visit').textContent=tr('Enter Melville Library · 1F','进入图书馆一层');
 const label=tr(isSeated()?'Change seat':'Take a seat',isSeated()?'换座':'坐一会儿');
 $('takeSeat').hidden=inside||walking();$('takeSeat').innerHTML=campusSeats.icon+'<span>'+label+'</span>';
 $('takeSeat').ariaLabel=label;$('takeSeat').title=label;
 $('places').textContent=tr('Places','地点');$('act').textContent=inside?(memory?tr('✓ Checked in','✓ 已打卡'):tr('Check in','去打卡')):walking()?tr('South hall','南侧走廊'):tr('HD walk','高清步行');
 $('card').textContent=tr('Postcard','明信片');
 $('pad').hidden=!(inside||walking());
 $('type').textContent=inside?tr('Melville Library   /   1F   /   S-1450','梅尔维尔图书馆  /  一层  /  S-1450'):tr('West Campus   /   360°','西校区   /   360°')+'    '+(idx+1)+' / '+catalogue.length;
 document.querySelector('h1').textContent=zh?current.name:current.en;
 $('hint').textContent=inside?(spot?spots[spot][+zh]+'   ·   ':'')+(spot===3?tr('Tap the map to pin your hometown','点击地图标记家乡'):tr('Drag to look · Joystick or WASD to walk','拖动环顾 · 摇杆或 WASD 走动')):phoneWalk?tr('Drag to look · HD walk loads nearby places as you go','拖动环顾 · 高清步行会随位置加载附近场景'):tr('Drag to look · Arrows to travel · HD walk downloads '+hdWeight()+' MB once','拖动环顾 · 箭头换景 · 高清步行首次需约 '+hdWeight()+' MB');
 if(walking()){
  $('type').textContent=tr('Melville Library   /   Walk','梅尔维尔图书馆  /  步行');
  $('hint').textContent=tr('Drag to look · Joystick or WASD to walk','拖动环顾 · 摇杆或 WASD 走动');
 }
 if(isSeated()){
   $('type').textContent=tr('Seated view   /   360°','坐姿全景   /   360°');
   $('hint').textContent=tr('Drag to look around · Open HD walk to explore from this seat','拖动环顾 · 高清步行可在此处起身自由探索');
   $('visit').textContent=tr('Stand up ↗','起身 ↗')
 }
 if(current.id===doorId)document.querySelector('h1').textContent=tr('Melville Library','梅尔维尔图书馆');
 document.title=(zh?current.name:current.en)+' · '+$('brand').textContent;
}
function fit(){
 if(graphicsPaused||innerWidth<2||innerHeight<2)return;
 const a=innerWidth/innerHeight;
 const pano=scene&&scene===skyScene;
 let ratio=Math.min(mobile?(pano?2:1.45):(pano?2:1.7),devicePixelRatio,Math.sqrt((mobile?(pano?1510000:930000):(pano?4240000:2480000))/(innerWidth*innerHeight)));
 if(c.width!==Math.floor(innerWidth*ratio)||c.height!==Math.floor(innerHeight*ratio)||renderer.getPixelRatio()!==ratio)
   renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);
 cam.aspect=a;invalidate()
}
function invalidate(){if(!raf&&!graphicsPaused&&!document.hidden)raf=requestAnimationFrame(frame)}
function render(){
 if(graphicsPaused||!scene)return;
 cam.rotation.order='YXZ';cam.rotation.set(pitch,-yaw,0);cam.fov=fov;cam.updateProjectionMatrix();
 if(scene===roomScene&&wing){
   cam.updateMatrixWorld();
   hallCone.setFromProjectionMatrix(viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   wing.root.visible=cam.position.x< -3.5||hallCone.intersectsBox(doorBounds);
 }
 renderer.render(scene,cam);if(!c.classList.contains('painted')&&!renderer.getContext().isContextLost())c.classList.add('painted');
 if(scene===skyScene)queueDetail()
}
function frame(now){
 raf=0;if(!scene||document.hidden)return;
 const dt=Math.min(.05,(now-prevTime)*.001);prevTime=now;
 if(!modal.open){
  let dx=+keys.has('d')-keys.has('a')+pad[0],dz=+keys.has('w')-keys.has('s')-pad[1];
  yaw+=dt*1.31*(keys.has('arrowright')-keys.has('arrowleft'));pitch=clamp(pitch+dt*(keys.has('arrowup')-keys.has('arrowdown')),-1.52,1.52);
  if(passage){
    let u=clamp((now-passage)/2020,0,1),s=u*u*(3-2*u);
    moveIndoor(-7.45+5.56*s-cam.position.x,0);yaw=Math.PI*.5-.12*s;
    if(u===1)passage=0;else invalidate()
  }else if(interior()&&(dx||dz)){
    let step=dt*(corridor()?3.22:1.93)/Math.max(1,Math.hypot(dx,dz));
    moveIndoor((dx*Math.cos(yaw)+dz*Math.sin(yaw))*step,(dx*Math.sin(yaw)-dz*Math.cos(yaw))*step)
  }
  if(keys.size||pad[0]||pad[1])invalidate()
 }
 render()
}
function goSpot(i){
 floorY=0;passage=0;spot=(i+spots.length)%spots.length;const [, ,p,q]=spots[spot];
 cam.position.set(...(spot===3&&innerWidth<innerHeight?[-.43,1.65,2.95]:p));const d=new T.Vector3(...q).sub(cam.position).normalize();
 yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);fov=innerWidth<innerHeight?83:68;labels();invalidate()
}
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src='tour/'+src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
let scripts;
function skybox(){
 skyScene=new T.Scene();
 const up=new T.Vector3(0,1,0);
 sky=[];
 [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]].forEach((d,i)=>{
   const g=new T.PlaneGeometry(2.0001,2.0001),uv=g.attributes.uv;
   for(let k=0;k<4;k++)uv.setXY(k,(uv.getX(k)*.999+.0005+i%3)/3,(uv.getY(k)*.999+.0005+1-Math.floor(i/3))/2);
   const face=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
   sky.push({face,atlas:uv.array.slice(),tile:new Float32Array([0,1,1,1,0,0,1,0])});face.position.set(...d);face.up.copy(i<4?up:new T.Vector3(0,0,i===4?1:-1));face.lookAt(0,0,0);
   skyScene.add(face)
 })
}
// Keep one small atlas for uninterrupted panning. Fetch the centre tile at
// native resolution when the view settles, plus its neighbour at a seam.
const detailMaps=new Map(),misses=new Set(),toward=new T.Vector3(),inverseBasis=new T.Quaternion();
let settle,fetching,wanted='',activeAtlas=0;
function bindFace(i,map,detail=false){
 const {face,atlas,tile}=sky[i],uv=face.geometry.attributes.uv;
 uv.array.set(detail?tile:atlas);uv.needsUpdate=true;
 if(Boolean(face.material.map)!==Boolean(map))face.material.needsUpdate=true;
 face.material.map=map
}
function releaseDetails(){
 clearTimeout(settle);wanted='';misses.clear();
 fetching?.abort();fetching=null;
 for(const [i,map] of detailMaps){bindFace(i,tex);map.dispose()}
 detailMaps.clear()
}
function releaseAtlas(){
 releaseDetails();
 if(!tex)return;
 sky.forEach((_,i)=>bindFace(i,null));tex.dispose();tex=null
}
function queueDetail(){
 if(!tex||activeAtlas!==serial||document.hidden||$('fullStage')?.classList.contains('active'))return;
 cam.getWorldDirection(toward).applyQuaternion(inverseBasis);
 const {x,y,z}=toward,weights=[-z,x,z,-x,y,-y];
 const [a,b]=[0,1,2,3,4,5].sort((a,b)=>weights[b]-weights[a]);
 const key=weights[b]>weights[a]*.72?''+a+b:String(a);
 if(wanted!==key){
    wanted=key;fetching?.abort();fetching=null
 }else if(fetching||[...key].every(i=>detailMaps.has(+i)||misses.has(+i)))return;
 clearTimeout(settle);settle=setTimeout(loadDetail,160)
}
async function loadDetail(){
 if(activeAtlas!==serial||!tex||fetching||document.hidden)return;
 const order=[...wanted].map(Number);
 for(const i of order)if(detailMaps.has(i)){
   const t=detailMaps.get(i);detailMaps.delete(i);detailMaps.set(i,t)
 }
 const i=order.find(n=>!detailMaps.has(n)&&!misses.has(n));
 if(i===undefined)return;
 const token=fetching=new AbortController(),id=current.id;
 let url;
 try{
   const response=await fetch('tour/detail/'+id+'-'+i+'.webp?v='+panoramaVersion(id),{signal:token.signal});
   if(!response.ok)throw Error(response.status);
   url=URL.createObjectURL(await response.blob());
   const t=await new T.TextureLoader().loadAsync(url);
   if(fetching!==token||activeAtlas!==serial){t.dispose();return}
   t.colorSpace=T.SRGBColorSpace;
   detailMaps.set(i,t);bindFace(i,t,true);
   while(detailMaps.size>(mobile?2:3)){
     const [k,old]=detailMaps.entries().next().value;
     bindFace(k,tex);old.dispose();detailMaps.delete(k)
   }
   invalidate()
 }catch(e){if(!token.signal.aborted)misses.add(i)}
 finally{
   if(url)URL.revokeObjectURL(url);
   if(fetching===token){fetching=null;queueDetail()}
 }
}
async function openPlace(id){
 const ticket=++serial;clearTimeout(settle);fetching?.abort();
 const dest=['isc','international-student-center','s-1450'].includes(id)?isc:restViews.find(v=>v.id===id)||catalogue.find(q=>q.id===id)||catalogue[0];
 $('loading').hidden=false;$('loading').textContent=tr('Opening ','正在进入 ')+(zh?dest.name:dest.en)+'…';
 resetInput();passage=0;
 try{
  if(dest.zone==='library'){
   scripts||=Promise.all([loadScript('land.js'),loadScript('room.js?v=sky1'),loadScript('portal.js'),loadScript('wing.js'),loadScript('partition.js?v=sky1')]);await scripts;
   if(ticket!==serial)return;
   if(!room){
    roomScene=new T.Scene();roomScene.background=new T.Color(0xe6e5db);
    room=studentCenter(roomScene,invalidate,false,true);wing=interiorWing(T,roomScene,room);partitionStatic(T,wing.root,true);if(memory?.u!=null)room.pin(memory.u,memory.v)
   }
   current=dest;scene=roomScene;floorY=0;
   if(dest===isc)goSpot(0);
   else{
     idx=catalogue.indexOf(dest);
     if(dest.id===doorId)doorView();
     else {
       let v=wing.views[idx-catalogue.findIndex(x=>x.id===doorId)];
       const loc=([x,y,z])=>[x+35.465,y-.48,z-47.56];
       aim(loc(v.eye),loc(v.aim));floorY=wing.floor(v.eye[0],v.eye[2],v.eye[1]-1.65)-.48;
     }
   }
   releaseAtlas()
  }else{
   const loader=new T.TextureLoader(),url='tour/views/'+dest.id+'.webp?v='+panoramaVersion(dest.id);
   const newtex=await loader.loadAsync(url).catch(async e=>{
      if(ticket!==serial)throw e;
      await new Promise(ok=>setTimeout(ok,280));return loader.loadAsync(url)
   });
   if(ticket!==serial){newtex.dispose();return}
   newtex.colorSpace=T.SRGBColorSpace;newtex.generateMipmaps=false;newtex.minFilter=T.LinearFilter;
   if(!sky)skybox();
   releaseAtlas();tex=newtex;activeAtlas=ticket;
   sky.forEach((_,i)=>bindFace(i,tex));
   skyScene.rotation.set(dest.pitch,-dest.yaw,0,'YXZ');
   inverseBasis.copy(skyScene.quaternion).invert();
   scene=skyScene;current=dest;idx=isSeated()?catalogue.findIndex(v=>v.id===dest.at):catalogue.indexOf(dest);
   cam.position.set(0,0,0);
   const portrait=innerWidth<innerHeight;
   yaw=dest.yaw-(portrait&&dest.portrait||0);pitch=dest.pitch;
   fov=portrait?Math.min(91,dest.fov*1.76):Math.max(49,dest.fov*1.18);
   // Leave space for the tip of the extended bill in tall phone views.
   if(portrait&&['mallard','hen','goose'].includes(dest.id)){
     yaw+=({mallard:.031,hen:.012,goose:-.046})[dest.id];
     fov=Math.max(fov,Math.min(91,360/Math.PI*Math.atan(.29*innerHeight/innerWidth)))
   }
  }
  cam.far=180;cam.near=.03;fit();labels();render();
  document.documentElement.dataset.view=current.id;
  walkScore?.arrive();
  $('loading').hidden=!graphicsPaused;
  history.replaceState(null,'',location.pathname+location.search+'#'+current.id)
 }catch(e){if(ticket===serial)fail(e)}
}
function fail(e){
 console.error(e);$('loading').hidden=false;$('loading').innerHTML=tr('Cannot load this scene. Check the connection and WebGL.','无法打开场景，请检查网络和 WebGL。')+'<br><a href="">'+tr('Reload','重试')+'</a> · <a href="cover.jpg">'+tr('Still view','查看静帧')+'</a>'
}
function go(id){
 if(modal.open)modal.close();
 // Begin the transition in this event, before the next key or touch.
 // Back/forward and pasted links still come through hashchange.
 if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
 return openPlace(id)
}
async function direct(){
 const openAlbum=$('memories');
 if(openAlbum?.open){
   // A shared link can change only the fragment while the previous album
   // is still open. Honour the same draft/receipt guard as its close button.
   const canClose=openAlbum.dispatchEvent(new Event('cancel',{cancelable:true}));
   if(!canClose)return;
   const closed=new Promise(ok=>openAlbum.addEventListener('close',ok,{once:true}));
   openAlbum.close();await closed
 }
 const id=location.hash.slice(1),route=campusVisits.parseRide(id),album=/^photos-([a-z0-9-]+)(?:~([a-f0-9-]{36}))?$/.exec(id);
 await openPlace(route?'sac':album?album[1]:id);
 if(route&&current)campusVisits.pick({...route,mb:phoneWalk?0:hdWeight(),choose:boardTrip});
 else if(album&&current)campusVisits.photos(album[1],null,album[2])
}
function shift(k){if(isSeated())go(restViews[(restViews.indexOf(current)+restViews.length+k)%restViews.length].id);else if(current===isc)goSpot(spot+k);else go(catalogue[(idx+catalogue.length+k)%catalogue.length].id)}
function dialog(content){
 resetInput();sheet.innerHTML=content;if(!modal.open)modal.showModal();modal.scrollTop=0
}
function places(){
 const opt=q=>'<button data-open="'+q.id+'" class="'+(q===isc?'new':current===q?'here':'')+'">'+(zh?q.name:q.en)+'</button>';
 let s='<h2>'+tr('Explore West Campus','探索西校区')+'</h2><div class="options">'+opt(isc)+'</div>';
 s+='<h3>'+tr('Take a seat','小憩')+'</h3><div class="options">'+restViews.map(opt).join('')+'</div>';
 if(current===isc)s+='<div class="options">'+spots.map((p,i)=>'<button data-spot="'+i+'">'+p[+zh]+'</button>').join('')+'</div>';
 for(const [zone,en,cn] of [['out','Campus','校园'],['library','Melville Library','图书馆'],['water','Water views','水景'],['theatre','Staller Center','艺术中心'],['wang','Wang Center','王嘉廉中心'],['admin','Administration','行政楼'],['sac','Student Activities Center','学生活动中心']]){
   s+='<h3>'+tr(en,cn)+'</h3><div class="options">'+catalogue.filter(q=>q.zone===zone).map(opt).join('')+'</div>'
 }
 dialog(s);sheet.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>go(b.dataset.open));
 sheet.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>{modal.close();goSpot(+b.dataset.spot)})
}
function info(){
 dialog('<h2>'+tr('Explore at your pace','选择漫游方式')+'</h2><p>'+(phoneWalk?tr('Drag to look around. Pinch to zoom. HD walk loads nearby areas as you move.','拖动环顾，双指缩放。高清步行会随位置加载附近的建筑和景观。'):tr('Explore the 3D library and panoramic campus views. Drag or use the arrow keys to look around. Pinch or scroll to zoom. HD walk loads the original scene with full textures and the five-stop trail (about '+hdWeight()+' MB).','校园全景视点来自项目的三维渲染。拖动或方向键环顾，双指或滚轮缩放。高清步行含自由移动、光照和五站打卡，需下载约 '+hdWeight()+' MB。'))+'</p><p>'+tr('Choose a bus route and a boarding stop. Set a destination for an automatic stop or ride freely. Open Shared photos for historic campus views and approved contributions. You can preview a photo and submit it for review.','点「坐校巴」选线路和上车站，直接乘车或先去站台。选好目的地后到站自动下车，也可以随车游览。「共享相册」收录了校园旧影和审核通过的投稿。你也可以预览并投稿。')+'</p><p>'+tr('Music is on by default. Tap the note to mute or resume. Tap the title or hold the note to skip. The Main Stage has a solo piano performance.','配乐默认开启。点一下音符静音或继续，点曲名或长按音符切歌。进入斯托勒主厅会自动播放钢琴独奏。')+'</p><p>'+tr('Walk through the marked S-1450 door on the first floor of Melville Library. Use the joystick or WASD. Tap the wall map to check in. Your pin stays in this browser. Dimensions and furnishings are estimates. Independent work by Qianyi Liu.','从图书馆一层的 S-1450 门可直接走进国际学生中心。可用摇杆或 WASD 步行。点击墙面地图打卡，标记仅保存在当前浏览器。家具与尺寸为参考照片估算。独立创作，作者 Qianyi Liu。')+'</p><a href="'+hd(current.id)+'">'+tr('Open full 3D · '+hdWeight()+' MB','进入高清三维 · '+hdWeight()+' MB')+'</a><p><a href="qr/'+(current===isc?'center':'campus')+'-poster.png" target="_blank" rel="noopener">'+tr('Share this tour by QR code','打开漫游二维码海报')+'</a></p><p><a href="between-classes/?lang='+(zh?'zh':'en')+'&amp;v=lawn2" target="_blank" rel="noopener">'+tr('Compare six views and watch the short film ↗','看新旧画面对照和 30 秒短片 ↗')+'</a></p>')
}
function localDate(){const d=new Date();return new Date(+d-60000*d.getTimezoneOffset()).toISOString().slice(0,10)}
function checkIn(){
 goSpot(3);
 dialog('<h2>'+tr('Where is home?','你的家乡在哪里？')+'</h2><p>'+tr('Tap the map, then save your stamp. Your approximate pin stays on this device.','点选家乡的大致位置，再盖章。标记只保存在本机。')+'</p><canvas id="board" width="1000" height="500" tabindex="0"></canvas><button class="primary" id="stamp">'+tr('Save stamp','盖章留念')+'</button> <button id="noPin">'+tr('Skip the pin','仅盖章')+'</button>');
 let b=$('board'),ctx=b.getContext('2d'),point=memory?.u!=null?memory:null;
 function paint(){
   ctx.fillStyle='#24495e';ctx.fillRect(0,0,1000,500);ctx.fillStyle='#e6c590';
   for(const poly of continents){ctx.beginPath();for(const [lon,lat] of poly)ctx.lineTo((lon+180)*1000/360,(90-lat)*500/180);ctx.closePath();ctx.fill()}
   if(point){ctx.beginPath();ctx.arc(point.u*1000,point.v*500,14,0,Math.PI*2);ctx.fillStyle='#be1732';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke()}
   $('stamp').disabled=!point;$('stamp').style.opacity=point?1:.48
 }
 b.onclick=e=>{const r=b.getBoundingClientRect();point={u:(e.clientX-r.left)/r.width,v:(e.clientY-r.top)/r.height};paint()};paint();
 function stamp(pt){
   memory={...pt,date:localDate()};
   const saved=write('sbu-isc-pin',JSON.stringify(memory));
   if(pt)room.pin(pt.u,pt.v);else room.clearPin();
   goSpot(pt?3:1);
   dialog('<h2>'+tr('Stamped at S-1450','已在 S-1450 盖章')+'</h2><p>'+tr('Melville Library · International Student Center','梅尔维尔图书馆 · 国际学生中心')+'<br>'+memory.date+(saved?'':'<br>'+tr('Session only','仅此会话有效'))+'</p><button class="primary" id="souvenir">'+tr('Make a postcard','制作明信片')+'</button> <button id="back">'+tr('Explore','继续探索')+'</button>');
   const album=document.createElement('button');album.id='iscPhotos';album.textContent=tr('Shared photos','共享相册');
   album.onclick=()=>campusVisits.photos('isc');$('back').before(album);
   $('souvenir').onclick=postcard;$('back').onclick=()=>modal.close()
 }
 $('stamp').onclick=()=>stamp(point);$('noPin').onclick=()=>stamp(null)
}
function postcard(){
 render();
 const a=document.createElement('canvas'),w=a.width=1200,h=Math.round(w*c.height/c.width),p=a.height=h+220,d=a.getContext('2d');
 d.fillStyle='#f9f1df';d.fillRect(0,0,w,p);d.drawImage(c,20,20,w-40,h-20);
 d.fillStyle='#a32834';d.font='bold 23px Arial';d.fillText('COURTS OF LIGHT     /     STONY BROOK, NY',48,h+58);
 d.font='54px Georgia';d.fillStyle='#182c38';d.fillText(zh?current.name:current.en,46,h+126,860);
 d.font='24px Arial';d.fillText('© Qianyi Liu    /    OSM contributors    /    NYS ITS · USGS',48,h+181);
 d.save();d.translate(1066,h+111);d.rotate(-.15);d.strokeStyle=d.fillStyle='#992137';d.textAlign='center';
 for(let r of [83,89]){d.lineWidth=r===89?4:1.5;d.beginPath();d.arc(0,0,r,0,Math.PI*2);d.stroke()}
 const check=current===isc&&memory;
 d.font='bold 16px Arial';d.fillText(check?'CHECKED IN':'WEST CAMPUS',0,-31);d.font='bold 32px Georgia';d.fillText(current===isc?'S-1450':'SBU',0,9);d.font='bold 17px Arial';d.fillText(check?memory.date:localDate(),0,42);d.restore();
 dialog('<h2>'+tr('Your postcard','你的明信片')+'</h2><img id="preview" alt="Postcard"><a class="save" download="SBU-'+current.id+'.jpg">'+tr('Save image','保存图片')+'</a>');
 sheet.querySelector('.save').href=$('preview').src=a.toDataURL('image/jpeg',.93);
 campusVisits.cardButton(sheet,a,current.id||'isc')
}
function resetInput(){keys.clear();pointers.clear();pad[0]=pad[1]=0;$('pad').firstElementChild.style.transform=''}
function zoom(d){fov=clamp(fov+d,30,103);invalidate()}
function quiet(){document.body.classList.toggle('quiet');$('show').hidden=!document.body.classList.contains('quiet')}
function hit(e){
 if(corridor()){
   const clickRay=new T.Raycaster();clickRay.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
   const door=clickRay.ray.intersectPlane(new T.Plane(new T.Vector3(1,0,0),3.75),new T.Vector3());
   if(door&&door.z< -1.21&&door.z> -6.8&&door.y>0&&door.y<3.2)enterDoor();
   return
 }
 if(current!==isc)return;
 const ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
 const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(-1,0,0),3.63),new T.Vector3());
 if(p&&Math.abs(p.z-3.35)<1.5&&Math.abs(p.y-1.67)<.8)checkIn();
 else if(p&&Math.abs(p.z+1.08)<1.13&&Math.abs(p.y-1.97)<.63)places()
}
function bind(){
 $('next').onclick=()=>shift(1);$('prev').onclick=()=>shift(-1);$('places').onclick=places;
 $('act').onclick=()=>current===isc?checkIn():walking()?go(doorId):chooseWalk();
 $('visit').onclick=visit;$('takeSeat').onclick=browseSeats;
 $('close').onclick=()=>modal.close();$('card').onclick=postcard;
 $('clean').onclick=$('show').onclick=quiet;$('help').onclick=info;
 $('language').onclick=()=>{
   zh=!zh;let l=zh?'zh':'en';write('sbu-tour-language',l);let u=new URL(location);u.searchParams.set('lang',l);
   history.replaceState(null,'',u.href);labels()
 };
 c.onwheel=e=>{e.preventDefault();zoom(e.deltaY*.038)};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY,0])};
 const dist=()=>{let [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 c.onpointermove=e=>{
   let p=pointers.get(e.pointerId);if(!p)return;
   let x=e.clientX-p[0],y=e.clientY-p[1],a=pointers.size>1?dist():0;
   p[0]+=x;p[1]+=y;p[2]+=Math.abs(x)+Math.abs(y);
   if(pointers.size>1){zoom((a-dist())*.17);return}
   let k=fov*.018/innerHeight;yaw-=x*k;pitch=clamp(pitch+y*k,-1.52,1.52);invalidate()
 };
 c.onpointerup=e=>{if(pointers.get(e.pointerId)?.[2]<6&&pointers.size===1)hit(e);pointers.delete(e.pointerId)};
 c.onpointercancel=e=>pointers.delete(e.pointerId);
 const joy=$('pad');joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);move(e)};
 function move(e){
  if(!joy.hasPointerCapture(e.pointerId))return;
  const r=joy.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,len=Math.max(31,Math.hypot(x,y));
  pad[0]=x/len;pad[1]=y/len;
  joy.firstElementChild.style.transform='translate('+pad[0]*29+'px,'+pad[1]*29+'px)';invalidate()
 }
 joy.onpointermove=move;joy.onlostpointercapture=resetInput;
 addEventListener('keydown',e=>{
  if(!current||document.querySelector('dialog[open]')||$('fullStage')?.classList.contains('active'))return;
  const k=e.key.toLowerCase();
  if(k==='h'&&!e.repeat)quiet();
  if(k==='m')places();
  if(k==='r'&&!e.repeat){
    const leaving=isSeated()&&!location.hash.startsWith('#sit-');
    if(isSeated()&&!leaving)visit();else browseSeats()
  }
  if(['w','s','a','d','arrowright','arrowleft','arrowup','arrowdown'].includes(k)){e.preventDefault();keys.add(k);invalidate()}
 });
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',resetInput);
 document.addEventListener('visibilitychange',()=>{resetInput();if(!document.hidden)invalidate()});
 let resizeTimer,waitForGPU;
 function resize(){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!document.hidden&&!graphicsPaused){fit();render()}},90)}
 addEventListener('resize',resize);addEventListener('pageshow',resize);addEventListener('hashchange',direct);
 c.addEventListener('webglcontextlost',e=>{
   e.preventDefault();graphicsPaused=true;resetInput();c.classList.remove('painted');
   document.body.classList.add('interrupted');
   if(raf)cancelAnimationFrame(raf);raf=0;
   $('loading').hidden=false;$('loading').textContent=tr('Restoring this view…','正在恢复画面…');
   clearTimeout(waitForGPU);waitForGPU=setTimeout(()=>{
     if(graphicsPaused)$('loading').innerHTML=tr('Graphics paused. ','画面已暂停。')+'<a href="'+location.hash+'">'+tr('Reload','重新载入')+'</a>';
     if(graphicsPaused)$('loading').querySelector('a').onclick=e=>{e.preventDefault();location.reload()}
   },15000)
 });
 c.addEventListener('webglcontextrestored',()=>{
   clearTimeout(waitForGPU);graphicsPaused=false;
   requestAnimationFrame(()=>{fit();render();document.body.classList.remove('interrupted');if(scene)$('loading').hidden=true})
 })
}
(async()=>{
 try{
  catalogue=await (await fetch('tour/places.json?v=sky1')).json();
  renderer=new T.WebGLRenderer({canvas:c,antialias:true,alpha:false,powerPreference:'low-power'});
  cam=new T.PerspectiveCamera(60,1,.03,80);fit();labels();bind();await direct()
 }catch(e){fail(e)}
})()
