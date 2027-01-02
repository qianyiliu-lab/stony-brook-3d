// Offline-friendly camera catalogue, foot navigation and cinematic tracking.
function startUI(){
 const opening=window.lawnArrival?.finish();
 campusPresentation.cover();
 const {choose,t}=campusLanguage;
 const $=id=>document.getElementById(id),all=selector=>Array.from(document.querySelectorAll(selector));
 const {places:views,items,zones,groups,route}=campusDestinations(D);
 // Append without changing authored route or interior indices.
 items.push({i:items.length,...{"id":"reading-break","name":"草阶上的阅读时光","en":"Reading on the Steps","zone":"out","indoor":false,"eye":[108.269,0.147,-45.433],"aim":[106.931,-0.167,-43.759],"fov":45,"spawn":[108.269,-45.433]}});
 protectWalk(D);
 const step=campusWalk(D.walkData||walkObstacles(T,D,branches));
 const compact=()=>innerWidth<760,num=i=>String(i+1).padStart(2,'0');
 const category=v=>v.indoor?'inside':v.zone;
 const groupButtons=Object.entries(groups).map(([key,name])=>'<button type="button" data-type="'+key+'">'+name+' <small>'+items.filter(v=>category(v)===key).length+'</small></button>').join('');
 const options=items.map(v=>{
   let group=v.indoor&&items[v.i-1]?.zone!==v.zone?'<div class="subgroup" data-section="'+v.zone+'">'+zones[v.zone][1]+'</div>':'';
   return group+'<button class="loc" data-id="'+v.i+'" data-group="'+category(v)+'" title="'+v.en+'"><b>'+num(v.i)+'</b><span>'+v.name+'<small>'+v.en+'</small></span><i></i></button>'
 }).join('');
 $('hud').innerHTML=`
  <aside><div class="eyebrow"><i></i>STONY BROOK &nbsp; / &nbsp; NY</div><h1>光落庭间</h1><small>石溪大学主校区 &nbsp;·&nbsp; 非官方三维漫游</small></aside>
  <nav class="control" aria-label="画面与声音">
    <button id="light" title="切换时段 · L">夕照</button><button id="sound" title="原创配乐 · 光落庭间">配乐 关</button><button id="trail"></button>
    <button id="locale"></button><button id="help" aria-label="操作说明">操作</button><button id="full" aria-label="全屏">⛶</button>
  </nav>
  <div id="helpbox" class="pane" hidden>
    <button class="close" aria-label="关闭">×</button><h3>探索校园</h3>
    <p>在「去哪里」选择室内、校园或水景。进入室内后可沿走廊和楼梯走动。选择池塘水鸟会贴近水面跟拍，拖动画面能改变跟拍角度。</p>
    <p>拖动旋转视线，滚轮或双指缩放。使用 WASD、箭头键或触屏方向键移动，按 Shift 加速。飞行时 Q / E 控制高度。点小地图可俯瞰校园。</p>
    <p>双击画面回到当前机位。按 H 隐藏界面，空格切换导览，F 切换步行，L 更改光线。打卡面板内可保存当前视角的明信片。</p>
    <p id="busHelp"></p>
    <p id="musicHelp"></p>
    <p id="restHelp"></p>
    <p><a id="album" target="_blank" rel="noopener" style="color:inherit"></a></p>
    <small>室内仅覆盖部分公共空间。高程、地图和公开影像的年代不同，局部为艺术推演。请勿用于现实导航。</small>
  </div>
  <section id="picker" class="pane" aria-label="选择地点" hidden>
    <div class="eyebrow">STONY BROOK &nbsp; / &nbsp; ${items.length} VIEWS</div>
    <button class="close" aria-label="关闭地点列表">×</button>
    <div class="kinds">${groupButtons}</div><div class="options">${options}</div>
  </section>
  <section class="pane" id="breaks" hidden>
    <button class="close" type="button">×</button><h3></h3>
    <p id="restGuide"></p><div id="restCards"></div>
    <button id="findDeer" aria-keyshortcuts="G"></button>
  </section>
  <button id="seatPin" hidden></button>
  <section class="bottom">
   <button id="sitHere" aria-keyshortcuts="R" hidden></button>
   <section id="seatTools" hidden><strong id="restTitle"></strong>
    <span id="species" aria-live="polite" hidden></span>
    <div><button id="seatFocus" aria-keyshortcuts="B"></button><button id="seatNext" hidden></button><button id="ripple" aria-keyshortcuts="P" hidden></button><button id="lookUp" aria-keyshortcuts="V" hidden></button><button id="duskRun" aria-keyshortcuts="T" hidden></button><button id="readNotes" aria-keyshortcuts="J"></button><button id="sitCard"></button></div>
   </section>
   <div id="place" aria-live="polite"></div>
   <div id="pages" role="group" hidden>
    <button id="earlier">‹</button><span id="pageIndex" aria-live="polite"></span><button id="later">›</button>
    <button id="noteZoom" aria-pressed="false">A+</button><button id="bookEnd"></button><span id="noteText" aria-live="polite"></span>
   </div>
   <div class="control">
    <button id="list" aria-controls="picker">去哪里 ⌃</button><button id="prev" aria-label="上一个">‹</button><button id="next" aria-label="下一个">›</button>
    <button id="rest" aria-controls="breaks" aria-expanded="false" aria-keyshortcuts="R"></button>
    <button id="walk">进入步行</button><button id="tour">▶ 导览</button>
   </div>
  </section>
  <div id="mini"><canvas id="map" width="440" height="362" role="img" aria-label="校园鸟瞰图，点击可前往该区域"></canvas><span>N ↑</span></div>
  <div class="pad">${[['↑','w'],['←','a'],['↓','s'],['→','d']].map(([s,key])=>'<button data-key="'+key+'" aria-label="'+s+'">'+s+'</button>').join('')}</div>
  <footer><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a> &nbsp; / &nbsp; NYS ITS · USGS 2024 &nbsp; / &nbsp; <a href="credits.html" target="_blank" rel="noopener">来源</a></footer>
  <button id="restore" hidden>显示界面</button>`;
 const map=$('map'),c=map.getContext('2d'),img=D.surveyMaterial.map.image;
 // In the embedded walk the panorama owns the same soundtrack.
 const music=window.campusMusic?.bind($('sound'),()=>{
   if(resting.sky)return 'clouds';
   if(wild)return 'deer';
   if(walk&&anchor?.id)return anchor.id;
   return items[idx]?.id||location.hash
 });
 if(!music)$('sound').hidden=true;
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
 const pos=camera.position,dir=()=>camera.getWorldDirection(V());
 let keys={},idx=0,walk=false,anchor=null,tour=false,tourAt=0,tourIdx=0,play=0,last=0,tick=0,free=false,track=false,phi=0,height=0,distance=1;
 let wild=null,focus=V(),viewStart=V(),mapZone='',which='out',eyeHeight=step.tall,changedAt=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function pickGroup(name,active=false){
   which=name;
   for(let el of all('.kinds button'))el.setAttribute('aria-pressed',String(el.dataset.type===name));
   for(let el of all('.loc'))el.hidden=el.dataset.group!==name;
   for(let el of all('.subgroup'))el.hidden=name!=='inside';
   const options=$('picker').querySelector('.options');options.scrollTop=0;
   if(active&&category(items[idx])===name){
      const x=$('picker').querySelector('.cur');
      if(x)options.scrollTop=Math.max(0,x.offsetTop-options.offsetTop-options.clientHeight*.34)
   }
 }
 for(let btn of all('.kinds button'))btn.onclick=()=>pickGroup(btn.dataset.type);
 // Stay on the same patch of ground while observing one animal. Framing
 // follows the shoulder and head, so an animal can dip and lift its nose.
 let lens=null;
 const lensMatrix=new T.Matrix4(),goal=new T.Quaternion(),offsetRot=new T.Quaternion();
 const lensAim=V(),pan=new T.Euler(0,0,0,'YXZ');
 function lensReset(restore=false){
   if(!lens)return;
   if(restore){
     camera.fov=lens.fov;camera.quaternion.copy(lens.origin);
     camera.updateProjectionMatrix()
   }
   lens=null;$('hud').classList.remove('deer-close');campusPresentation.changed()
 }
 function observe(n=0){
   if(!wild||!D.deer?.loaded)return;
   if(lens&&!n)lensReset(true);
   else{
     hidePanes();stopTour();keys={};pointers.clear();
     if(!lens)lens={i:0,origin:camera.quaternion.clone(),fov:camera.fov,zoom:1};
     else{lens.i=1-lens.i;lens.zoom=1}
     pan.set(0,0,0);
     $('hud').classList.add('deer-close');campusPresentation.changed()
   }
   setPlace()
 }
 const lensPoint=V(),right=V(),upward=V(),backward=V();
 let x0,x1,y0,y1;
 function include(point){
   const v=lensPoint.copy(point).sub(pos);
   const d=Math.max(.1,-v.dot(backward)),x=v.dot(right)/d,y=v.dot(upward)/d;
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 }
 function frameDeer(dt){
   if(!lens||!wild)return;
   const a=wild.pair[lens.i],r=a.rig;
   if(!r||!r.root.visible)return;
   // Bound the current pose in projected coordinates. This also handles
   // the perspective difference between an upturned head and near hooves.
   lensAim.copy(r.root.position);lensAim.y+=.715*a.size;
   lensMatrix.lookAt(pos,lensAim,camera.up);
   lensMatrix.extractBasis(right,upward,backward);
   x0=y0=Infinity;x1=y1=-Infinity;
   for(const p of r.hooves)include(lensPoint.copy(p).setY(p.y-.077).applyMatrix4(r.root.matrixWorld));
   const mark=(bone,x,y,z)=>include(lensPoint.set(x,y,z).applyMatrix4(r.bones[bone].matrixWorld).applyMatrix4(r.root.matrixWorld));
   mark(7,-.28,1.646,.561);mark(8,.28,1.646,.561);
   mark(6,0,1.261,.899);mark(0,0,1.072,.185);mark(0,0,1.058,-.404);
   mark(10,0,1.137,-.807);mark(0,-.21,.853,-.51);mark(0,.21,.853,-.51);
   const side=.5*(x0+x1),rise=.5*(y0+y1)-.038*(y1-y0);
   lensAim.copy(pos).sub(backward).addScaledVector(right,side).addScaledVector(upward,rise);
   lensAim.lerp(lensPoint.copy(r.aim).sub(pos).normalize().add(pos),clamp((lens.zoom-1)*.51,0,.9));
   const size=Math.max(.5*(x1-x0)/camera.aspect,.56*(y1-y0),.57*a.size/pos.distanceTo(r.root.position));
   const fov=clamp(Math.atan(size*1.27/lens.zoom)*360/Math.PI,5.9,84);
   lensMatrix.lookAt(pos,lensAim,camera.up);
   goal.setFromRotationMatrix(lensMatrix).multiply(offsetRot.setFromEuler(pan));
   const f=reduced?1:1-Math.exp(-dt*11.4);
   camera.quaternion.slerp(goal,f);
   camera.fov+=(fov-camera.fov)*f;
   camera.updateProjectionMatrix()
 }
 function snap(){
   if(wild){
     const pair=lens?[wild.pair[lens.i]]:wild.pair;
     resting.postcard({id:'deer-'+(wild.k+1),en:'White-tailed deer',name:'白尾鹿',
       ready:()=>pair.every(p=>(p.rig?.detail.morphTargetInfluences[0]||0)<.115)})
   }
   else if(resting.active)resting.postcard()
 }
 function deerTools(){
   const bar=$('place');
   const action=(id,key,label,go,icon='')=>{
     const b=document.createElement('button');
     b.id=id;b.className='wild-button';b.title=label+' · '+key;b.ariaLabel=label;
     b.setAttribute('aria-keyshortcuts',key);
     if(icon)b.innerHTML=icon;else b.textContent=label;
     b.onclick=go;bar.appendChild(b);return b
   };
   action('deerLens','B',lens?choose('Back','拉远'):choose('Closer','近看'),()=>observe())
     .setAttribute('aria-pressed',String(!!lens));
   action('deerPhoto','C',choose('Photo','拍照'),snap,'<svg viewBox="0 0 24 24" aria-hidden="true" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6.7h3.6L9.3 4h5.4l1.7 2.7H20a2 2 0 0 1 2 2v9.1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.7a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4.15"/></svg>')
 }
 function setPlace(){
   const x=items[idx],zone=anchor?.id;
   let title=choose(x.en,x.name),subtitle=choose('',x.en);
   if(walk&&zone&&zone!==x.zone&&zone in zones){title=choose(items[zones[zone][0]].en,zones[zone][1]);subtitle=choose('','Indoor walk')}
   if(free){title=t('自由探索');subtitle=choose('','Free camera')}
   if(wild){
     subtitle=choose('','White-tailed deer');
     title=choose('White-tailed deer','白尾鹿')
   }
   $('place').classList.toggle('wild-pair',!!wild);
   $('place').innerHTML='<b>'+(free?'✦':num(idx))+'</b><span>'+title+'</span><small>'+subtitle+'</small>';
   let button=document.createElement('button');button.id='shortcut';
   if(walk&&zone in zones||x.indoor){
     button.textContent='到室外 ↗';button.onclick=()=>toView(zones[zone||x.zone][0]);
   }else if(!free){
     const z=Object.keys(zones).find(id=>zones[id][0]===idx);
     if(z){button.textContent='进楼看看 ↗';button.onclick=()=>toView(items.find(v=>v.zone===z).i)}
     else if(idx===7){button.textContent='跟拍水鸟 ↗';button.onclick=()=>toView(15)}
     else if(track){button.textContent='回到岸上';button.onclick=()=>toView(7)}
     else if(idx===0){button.textContent='室内漫游 ↗';button.onclick=()=>openPicker('inside')}
     else if(idx===1){button.textContent='水景特写 ↗';button.onclick=()=>openPicker('water')}
   }
   if(wild){
      deerTools();
      button.textContent=lens?choose('Other deer','换一只'):choose('Next pair ↗','下一对鹿 ↗');
      button.onclick=()=>lens?observe(1):findPair()
   }
   if(button.textContent){button.textContent=t(button.textContent);$('place').appendChild(button)}
   for(let o of all('.loc')){
     const cur=+o.dataset.id===idx&&!free;
     o.classList.toggle('cur',cur);o.setAttribute('aria-current',cur?'true':'false')
   }
   $('walk').textContent=resting.active?choose('Stand up','起身'):t(track?'上岸步行':walk?'切到飞行':'进入步行');
   $('walk').classList.toggle('walking',walk);
 }
 function hidePanes(){resting.close();$('picker').hidden=$('helpbox').hidden=true;if($('journey'))$('journey').hidden=true}
 function openPicker(key){hidePanes();stopTour();$('picker').hidden=false;pickGroup(key,true)}
 function stopTour(){tour=false;$('tour').textContent=t('▶ 导览');$('tour').setAttribute('aria-pressed','false')}
 function enter(q,keep=false){
   if(!q)return false;
   walk=true;track=false;anchor=q;
   eyeHeight=keep?clamp(pos.y-q.floor,1.24,1.775):step.tall;
   pos.set(q.x,q.floor+eyeHeight,q.z);
   camera.near=.055;
   if(!keep)camera.fov=compact()?73:64;
   camera.updateProjectionMatrix();
   return true
 }
 function follow(time,item){
   const o=D.flock.entries[item.swimmer].poseAt(time),a=o.yaw+phi;
   const point=([u,h,w],cam)=>[o.x+(u*cos(a)+w*sin(a))*(cam?distance:1),o.y+h+(cam?height:0),o.z+(-u*sin(a)+w*cos(a))*(cam?distance:1)];
   const eye=point(item.eye,true);
   const [dx,H,dz]=item.aim;
   pos.set(...eye);
   camera.lookAt(o.x+dx*cos(o.yaw)+dz*sin(o.yaw),o.y+H,o.z-dx*sin(o.yaw)+dz*cos(o.yaw));
 }
 function toView(i,auto=false){
   ride.leave();lensReset();wild=null;
   resting.clear();
   campusPresentation.changed();
   if(!auto)stopTour();
   hidePanes();idx=(i+items.length)%items.length;
   const x=items[idx];
   walk=free=false;anchor=null;track=x.swimmer!=null;
   height=phi=0;distance=1;
   focus.set(...x.aim);viewStart.set(...x.eye);
   let fov=Math.min(83,x.fov*(innerWidth<innerHeight?(track?1.99:1.325):1));
   if(track&&innerWidth<innerHeight)fov=Math.max(fov,Math.min(83,360/Math.PI*Math.atan(.29*innerHeight/innerWidth)));
   pose(x.eye,x.aim,fov);
   if(track){camera.near=.027;camera.updateProjectionMatrix();follow(performance.now()*.001,x)}
   else if(x.indoor){
      camera.near=.047;camera.updateProjectionMatrix();
      if(!auto)enter(step.nearest(pos.x,pos.z,pos.y-step.tall,x.zone),true)
   }
   setPlace();
   tourAt=changedAt=performance.now();tick=0;mapZone='';
   if(!auto){
     try{history.replaceState(null,'',location.pathname+location.search+'#'+x.id)}catch{}
   }
 }
 function walking(route){
   if(ride.riding)return;
   lensReset(true);wild=null;
   if(resting.active){
     if(!route)return resting.stand();
     resting.clear()
   }
   hidePanes();stopTour();
   const item=items[idx];
   if(walk&&!route){
     if(anchor?.id||item.indoor)return toView(zones[anchor?.id||item.zone][0]);
     walk=false;anchor=null;
     pos.y+=12.75;camera.rotation.order='YXZ';camera.rotation.x=-.401;camera.near=.146;
     camera.updateProjectionMatrix();setPlace();return
   }
   let [x,z]=route?.from||item.spawn;
   const y=pos.y-step.tall;
   let steady=false;
   if(!route&&!track){
     const ok=step.locate(pos.x,pos.z,y);
     if(ok&&(Math.abs(pos.y-ok.floor)<6||free)){
       x=pos.x;z=pos.z;steady=true
     }
   }
   const q=step.nearest(x,z,y);
   if(enter(q)){
     const at=V(...item.aim);at.y=pos.y+.44;
     if(route)at.set(route.x,pos.y+route.rise,route.z);
     else if(item.swimmer!=null||idx===7)at.set(-78,D.siteSurvey.pond+.09,338);
     if(!steady||route)camera.lookAt(at);
     setPlace()
   }
 }
 // A short time lapse is opt-in and local to an upward view. Only the
 // light and the cloud clock accelerate. Feet, birds and water keep their
 // normal cadence. Leaving the shot keeps the light the visitor reached.
 const duskRun=$('duskRun');
 let lapse=null;
 function skyCaption(){
   const rewind=lightState>=1.44;
   duskRun.textContent=lapse?(lapse.paused?choose('Resume','继续延时'):choose('Pause','暂停延时')):
       rewind?choose('Replay dusk','重看暮色'):choose('Time-lapse','暮色延时');
   duskRun.title=choose('T · Watch the light change to blue hour','T · 看云层和校园渐渐染上暮色');
   duskRun.classList.toggle('running',!!lapse&&!lapse.paused)
 }
 function timeLabel(mode){
   play=mode;
   $('light').textContent=t(['夕照','蓝调','日光'][play]);
   $('light').dataset.mode=['evening','blue','day'][play]
 }
 function setTime(mode){
   lapse=null;light([.83,1.72,.12][mode]);timeLabel(mode);skyCaption();
   // Shared links keep the last selected sky setting, never an
   // intermediate frame of a time-lapse or the visitor's local photo.
   if(resting.sky||location.search.includes('light=')){
     const url=new URL(location.href);
     if(mode===0)url.searchParams.delete('light');
     else url.searchParams.set('light',mode===1?'dusk':'day');
     try{history.replaceState(history.state,'',url)}catch{}
   }
 }
 function changeTime(){setTime((play+1)%3)}
 function timeLapse(){
   if(!resting.sky||resting.busy||resting.reading)return;
   if(lapse)lapse.paused=!lapse.paused;
   else{
     if(lightState>=1.44)setTime(2);
     lapse={start:lightState,duration:14+10*clamp((.83-lightState)/.71,0,1),elapsed:0,paused:false}
   }
   skyCaption()
 }
 function skyStep(dt){
   if(!lapse)return;
   if(!resting.sky||resting.reading||resting.busy){
     lapse=null;skyCaption();return
   }
   if(lapse.paused||document.hidden||!dt)return;
   lapse.elapsed+=dt;
   const f=Math.min(1,lapse.elapsed/lapse.duration);
   const u=f*f*(3-2*f);
   campusClouds.advance(dt*(8.8+5.2*Math.sin(f*Math.PI)));
   if(f>=1){setTime(1);return}
   const p=lapse.start+(1.72-lapse.start)*u;
   light(p);
   const label=p<.49?2:p>1.32?1:0;
   if(label!==play)timeLabel(label)
 }
 duskRun.onclick=timeLapse;
 $('light').onclick=changeTime;$('walk').onclick=()=>walking();
 $('next').onclick=()=>toView(idx+1);$('prev').onclick=()=>toView(idx-1);
 $('tour').onclick=()=>{
    if(tour){stopTour();return}
    tour=true;tourIdx=Math.max(0,route.indexOf(idx));
    $('tour').textContent=t('Ⅱ 停止');$('tour').setAttribute('aria-pressed','true');toView(route[tourIdx],true);
 };
 $('help').onclick=()=>{
    const was=$('helpbox').hidden;hidePanes();$('helpbox').hidden=!was
 };
 $('list').onclick=()=>{if($('picker').hidden)openPicker(category(items[idx]));else hidePanes()};
 all('.close').forEach(b=>b.onclick=hidePanes);
 all('.loc').forEach(b=>b.onclick=()=>toView(+b.dataset.id));
 function toggle(){$('hud').classList.toggle('clean');$('restore').hidden=!$('hud').classList.contains('clean')}
 $('restore').onclick=toggle;
 addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
   if(e.ctrlKey||e.metaKey||e.altKey||e.key===' '&&e.target.matches?.('button,a'))return;
    let k=e.key.toLowerCase();
    if(ride.key?.(k,e))return;
    if(resting.readKeys(k,e))return;
    if([' ','arrowup','arrowdown','arrowright','arrowleft'].includes(k))e.preventDefault();
    keys[k]=1;
    if(!e.repeat){
       if(k==='h')toggle();
       if(k===' ')$('tour').click();
       if(k==='r')resting.toggle(anchor);
       if(k==='j')resting.read();
       if(k==='v')resting.skyView();
       if(k==='t')timeLapse();
       if(k==='g')findPair();
       if(k==='c')snap();
       if(k==='b'&&wild)observe();
       if(k==='n'&&lens)observe(1);
       if(k==='p')resting.ripple();
       if(k==='b'&&resting.active)resting.beginWatch();
       if(k==='n'&&resting.watching!=null)resting.birdNext();
       if(k==='escape'){
          if($('hud').classList.contains('clean'))toggle();
          else if(!$('picker').hidden||!$('helpbox').hidden||$('journey')&&!$('journey').hidden)hidePanes();
          else if(lens)observe();
          else resting.cancel();
          stopTour()
       }
       if(k==='f')walking();if(k==='l')changeTime();if(k==='m')$('list').click();
       if(k==='[')toView(idx-1);if(k===']')toView(idx+1);
    }
 });
 addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
 // In an embedded walk Chromium may suppress the compatibility click
 // after a canvas drag. Complete a single, stationary touch on release.
 // Keep dragging, scrolling, pinch, keyboard, mouse and long presses native.
 let pendingTap=null;
 const endTap=()=>{pendingTap=null};
 const panel=$('hud');
 panel.addEventListener('touchstart',e=>{
    const b=e.target.closest?.('#seatTools button,#place button,#pages button,#sitHere,#seatPin,#rest,#walk,#findDeer,[data-seat],#atBus button,#onBus button');
    const f=e.touches[0];
    pendingTap=b&&!b.disabled&&e.touches.length===1?
      {b,id:f.identifier,x:f.clientX,y:f.clientY,at:e.timeStamp}:null
 },{passive:true});
 panel.addEventListener('touchmove',e=>{
    if(!pendingTap)return;
    const f=e.touches[0];
    if(e.touches.length!==1||f.identifier!==pendingTap.id||
       hypot(f.clientX-pendingTap.x,f.clientY-pendingTap.y)>10)endTap()
 },{passive:true});
 panel.addEventListener('touchcancel',endTap,{passive:true});
 panel.addEventListener('touchend',e=>{
    const touch=pendingTap;endTap();
    if(!touch||!e.cancelable||e.defaultPrevented||e.touches.length||e.timeStamp-touch.at>650)return;
    const {b,x,y,id}=touch,f=e.changedTouches[0];
    if(!f||id!==f.identifier||hypot(f.clientX-x,f.clientY-y)>10||b.disabled||
       !b.contains(document.elementFromPoint(f.clientX,f.clientY)))return;
    e.preventDefault();b.click()
 },{passive:false});
 const pointers=new Map();let gap=0,doorTap=null;
 addEventListener('blur',()=>{keys={};pointers.clear()});
 all('[data-key]').forEach(b=>{
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.key]=1};
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=0
 });
 const separation=()=>{let [a,b]=pointers.values();return hypot(a[0]-b[0],a[1]-b[1])};
 canvas3.onpointerdown=e=>{
    stopTour();hidePanes();canvas3.setPointerCapture(e.pointerId);
    if(resting.reading){resting.pointer(e);return}
    doorTap=ride.nearby&&!pointers.size&&e.button===0&&ride.doorHit?.(e.clientX,e.clientY)?
       {id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}:null;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2)gap=separation();
    resting.down(e,pointers.size)
 };
 canvas3.onpointerup=e=>{
    const hit=doorTap;doorTap=null;
    if(hit&&hit.id===e.pointerId&&pointers.size===1&&e.timeStamp-hit.t<565&&
       hypot(hit.x-e.clientX,hit.y-e.clientY)<9&&ride.tapDoor(e.clientX,e.clientY)){
       canvas3.classList.remove('boardHere');return
    }
    if(resting.reading)resting.pointer(e);else resting.up(e)
 };
 canvas3.onlostpointercapture=canvas3.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas3.onpointermove=e=>{
    if(doorTap&&hypot(doorTap.x-e.clientX,doorTap.y-e.clientY)>=9)doorTap=null;
    const prev=pointers.get(e.pointerId);
    if(!prev){
       canvas3.classList.toggle('boardHere',!!(e.pointerType==='mouse'&&ride.nearby&&ride.doorHit(e.clientX,e.clientY)));
       return
    }
    resting.drag(e);
    const p=[e.clientX,e.clientY];pointers.set(e.pointerId,p);
    if(pointers.size===2){let d=separation();zoom((d-gap)*.003);gap=d;return}
    let x=p[0]-prev[0],y=p[1]-prev[1];
    if(ride.riding){ride.drag(x,y);return}
    if(resting.point())return;
    if(lens){
       const unit=camera.fov*.019;
       pan.y=clamp(pan.y-x*.0026*unit,-.39*unit,.39*unit);
       pan.x=clamp(pan.x-y*.0026*unit,-.29*unit,.29*unit);
       return
    }
    if(track){
       phi-=x*.0068;height=clamp(height+y*.002,-.143,2.13);return
    }
    const a=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');a.z=0;
    const rate=(e.pointerType==='touch'?.0042:.003)*Math.min(1,camera.fov/46);
    a.y-=x*rate;a.x=clamp(a.x-y*rate,-1.526,1.526);camera.quaternion.setFromEuler(a)
 };
 function zoom(amount){
    stopTour();if(ride.riding)return ride.zoom(amount);if(resting.adjust(amount))return;
    if(lens){lens.zoom=clamp(lens.zoom+amount*1.57,.71,2.89);return}
    if(track)distance=clamp(distance-amount,.58,2.2);
    else if(walk||items[idx].indoor&&!free){camera.fov=clamp(camera.fov-amount*66,32,88);camera.updateProjectionMatrix()}
    else pos.addScaledVector(dir(),amount*Math.max(9.12,pos.y-g(pos.x,pos.z)))
 }
 canvas3.onwheel=e=>{e.preventDefault();zoom(clamp(-e.deltaY*.0012,-.29,.29))};
 canvas3.ondblclick=()=>ride.riding?ride.restore():wild?observe():resting.active?(resting.rippled()||resting.restore()):toView(idx);
 const inset=document.createElement('canvas');inset.width=440;inset.height=362;
 let miniBox;
 function mini(){
    const zone=anchor?.id||(!free&&items[idx].indoor?items[idx].zone:''),id=zone||'campus';
    if(mapZone!==id){
      mapZone=id;
      let ctx=inset.getContext('2d');ctx.fillStyle='#132531';ctx.fillRect(0,0,440,362);
      if(zone){
         const room=D.rooms.registry.get(zone);
         const mid=room.box.getCenter(V()),size=room.box.getSize(V()),scale=Math.min(419/size.x,334/size.z);
         miniBox=[mid.x-220/scale,mid.z-181/scale,scale,scale];
         const [x,z]=miniBox;
         ctx.save();ctx.scale(scale,scale);ctx.translate(-x,-z);
         ctx.fillStyle='#90a9b137';ctx.strokeStyle='#d8daca99';ctx.lineWidth=1.9/scale;
         // This sketch is taken from room solids, not a source floor plan.
         for(let [u,v,w,h,a,y,Y] of room.walls||[]){
           if(Math.max(w,h)<.49||Y!=null&&Y<pos.y-1.16||y!=null&&y>pos.y+.28)continue;
           const [X,Z]=room.world(u,v);
           ctx.save();ctx.translate(X,Z);ctx.rotate(a+room.origin[2]);
           ctx.fillRect(-w/2,-h/2,w,h);if(Math.max(w,h)>2.7)ctx.strokeRect(-w/2,-h/2,w,h);ctx.restore();
         }
         ctx.restore();
         ctx.fillStyle='#ffffffbd';ctx.font='500 18px Arial';ctx.fillText(choose(items[zones[zone][0]].en+'   /   Sketch',zones[zone][1]+'   /   示意'),17,31,407)
      }else{
         miniBox=[-1260,-1140,440/2580,362/2123];
         if(D.insetSurvey)ctx.drawImage(img,0,0);
         else ctx.drawImage(img,(R-1260)*img.width/2880,(R-1140)*img.height/2880,2580*img.width/2880,2123*img.height/2880,0,0,440,362);
      }
      const [x,z,s,q]=miniBox;
      for(let v of items.filter(v=>zone?v.zone===zone:!!zonesKey(v.i)||v.i===6||v.i===7)){
         const a=zone?v.eye[0]:v.aim[0],b=zone?v.eye[2]:v.aim[2];
         ctx.fillStyle='#ffd6a8';ctx.beginPath();ctx.arc((a-x)*s,(b-z)*q,zone?5:3.8,0,tau);ctx.fill();
      }
    }
    const [x,z,s,q]=miniBox;c.drawImage(inset,0,0);
    if(!zone)ride.marker(c,x,z,s,q);
    let d=dir(),a=atan2(d.z,d.x);
    c.save();c.translate((pos.x-x)*s,(pos.z-z)*q);c.rotate(a);
    c.fillStyle='#ffc5a16b';c.beginPath();c.moveTo(0,0);c.arc(0,0,70,-.48,.48);c.fill();
    c.strokeStyle='white';c.lineWidth=3;c.fillStyle='#e54530';c.beginPath();c.arc(0,0,8,0,tau);c.fill();c.stroke();c.restore()
 }
 function zonesKey(i){return Object.keys(zones).find(z=>zones[z][0]===i)}
 map.onclick=e=>{
    if(ride.riding){$('ridePlan').click();return}
    stopTour();hidePanes();if(!miniBox)mini();
    const [mx,mz,a,b]=miniBox,r=map.getBoundingClientRect();
    const x=mx+(e.clientX-r.left)/r.width*440/a,z=mz+(e.clientY-r.top)/r.height*362/b;
    if(mapZone!=='campus'){
       const near=items.filter(v=>v.zone===mapZone).map(v=>[hypot(x-v.eye[0],z-v.eye[2]),v.i]).sort((a,b)=>a[0]-b[0]);
       if(near.length)return toView(near[0][1])
    }
    const near=items.filter(v=>zonesKey(v.i)||v.i===6||v.i===7).map(v=>[hypot(x-v.aim[0],z-v.aim[2]),v.i]).sort((a,b)=>a[0]-b[0]);
    if(near[0]?.[0]<54)return toView(near[0][1]);
    lensReset();wild=null;resting.clear();walk=track=false;anchor=null;free=true;pose([x,164,z+99],[x,g(x,z),z],49);setPlace()
 };
 // Use the actual house wall and stage limits in Staller's local coordinates.
 // A small hysteresis keeps small steps at a threshold from restarting a piece.
 let scoredRoom=null;
 const theatre=D.rooms?.registry.get('theatre');
 const embedded=window.frameElement?.id==='fullStage'?window.frameElement:null;
 function scoreTheRoom(){
   // The HD view can finish loading behind a different panorama or menu.
   if(!music||embedded&&!embedded.classList.contains('active'))return;
   const zone=walk?anchor?.id:!free&&items[idx]?.zone;
   let inside=false;
   if(zone==='theatre'&&theatre){
     const [u,v]=theatre.local(pos.x,pos.z);
     inside=Math.abs(u-30.58)<14.18&&v>=-108.62&&v<=-61.46+(scoredRoom ? .36 : -.03)
   }
   if(inside===scoredRoom)return;
   scoredRoom=inside;music.arrive(inside)
 }
 let first=true;
 function frameUI(now){
    const elapsed=last?clamp((now-last)/1000,0,.2):0;
    let dt=Math.min(.094,elapsed);last=now;
    const dx=(keys.d||keys.arrowright||0)-(keys.a||keys.arrowleft||0),dz=(keys.w||keys.arrowup||0)-(keys.s||keys.arrowdown||0),dy=(keys.e||0)-(keys.q||0);
    if(lens&&(dx||dz||dy))observe();
    if(ride.riding){} // Direction keys control the camera from the seat.
    else if(resting.active)resting.update(now,dt,dx,dz);
    else if(dx||dz||dy){
       stopTour();
       if(track){
          phi+=dx*dt*1.09;distance=clamp(distance-dz*dt*.89,.58,2.2);height=clamp(height+dy*dt*.7,-.14,2.1)
       }else{
          if(!walk&&!free&&items[idx].indoor)enter(step.nearest(pos.x,pos.z,pos.y-step.tall,items[idx].zone),true);
          let v=dir();v.y=0;v.normalize();
          const speed=dt*(keys.shift?(walk?2.23:3.26):1)*(walk?(anchor.id?2.73:3.86):clamp(12+Math.abs(pos.y)*.34,14,115))/Math.max(1,hypot(dx,dz));
          let x=(v.x*dz-v.z*dx)*speed,z=(v.z*dz+v.x*dx)*speed;
          if(walk){
             const old=anchor.id,next=step.move(anchor,x,z);
             if([next.x,next.z,next.floor].every(Number.isFinite))anchor=next;
             if(anchor.id!==old){mapZone='';setPlace()}
             pos.x=anchor.x;pos.z=anchor.z;
          }else{pos.x+=x;pos.z+=z;pos.y+=speed*dy}
       }
    }
    if(tour){
       const item=items[idx],duration=item.indoor?7170:8240;
       let k=(now-tourAt)/duration;
       if(k>=1){tourIdx=(tourIdx+1)%route.length;toView(route[tourIdx],true)}
       else if(!reduced){
         let phase=k*k*(3.-2.*k);
         if(track)phi=phase*.48-.174;
         else if(item.indoor){
           const target=V().copy(focus).sub(viewStart).applyAxisAngle(V(0,1,0),(phase-.5)*.136);
           pos.copy(viewStart).addScaledVector(target,phase*Math.min(.033,.227/Math.max(.1,target.length())));
           camera.lookAt(viewStart.clone().add(target))
         }else{
           let v=V().copy(viewStart).sub(focus);
           const arc=v.length()<30?.07:v.length()<85?.119:.251;
           v.applyAxisAngle(V(0,1,0),phase*arc);
           pos.copy(focus).addScaledVector(v,1.-phase*.083);camera.lookAt(focus)
         }
       }
    }
    if(track)follow(now*.001,items[idx]);
    else if(walk&&!resting.active&&!ride.riding){
       let y=anchor.floor+eyeHeight;
       pos.y+=(y-pos.y)*(1.-Math.exp(-dt*17.1))
    }else if(!resting.active&&(free||!items[idx].indoor)){
       pos.x=clamp(pos.x,-1240,1300);pos.z=clamp(pos.z,-1135,1300);
       pos.y=clamp(pos.y,g(pos.x,pos.z)+.342,950)
    }
    frameDeer(dt);skyStep(dt);ride.update(ride.riding?elapsed:dt,dx,dz,walk&&!tour&&!resting.active?anchor:null);
    if(!tour||track){
       let d=dir(),near=track||walk||(!free&&items[idx].indoor),pitch=near?13:48;
       const reach=near?(track?2:10):Math.min(181,Math.max(29,pos.y));
       const width=near?(track?26:55):clamp(Math.ceil((pos.y*2+84)/76)*76,88,1120);
       shadows(Math.round((pos.x+d.x*reach)/pitch)*pitch,Math.round((pos.z+d.z*reach)/pitch)*pitch,width);
    }
    if(tick++%5===0)mini();
    if(crossing){
       const [u]=hall.local(pos.x,pos.z),delta=Math.min(2.4*dt,door.X-1.9-u);
       if(delta<=.006||anchor?.id!=='library')crossing=false;
       else{
         anchor=step.move(anchor,delta*Math.cos(.157),delta*Math.sin(.157));pos.x=anchor.x;pos.z=anchor.z
       }
    }
    if(wild&&(!walk||anchor?.id||hypot(pos.x-wild.x,pos.z-wild.z)>10.5)){
      lensReset(true);wild=null;setPlace()
    }else if(!wild&&walk&&!tour&&!resting.active&&!ride.riding&&!anchor?.id&&D.deer?.loaded){
      const at=D.deer.rows.findIndex(r=>hypot(pos.x-r.x,pos.z-r.z)<5.93);
      if(at>=0){wild=D.deer.rows[at];D.deer.at=at;setPlace()}
    }
    nearRoom();
    ride.scan(walk&&!tour&&!resting.active?anchor:null);
    resting.scan(walk&&!tour&&!ride.riding?anchor:null);
    checkTrail(walk&&!resting.active&&!ride.riding,idx);
    scoreTheRoom();
    const pianoTime=window.campusMusic?.pianoTime??-1;
    if(D.playAction&&(pianoTime>=0||D.playhead)){D.playhead=pianoTime>=0;D.playAction(pianoTime,window.campusMusic?.recital?stallerRecital:null)}
    draw(now*.001);
    resting.afterDraw();
    if(first){first=false;tourAt=performance.now()}
 }

 const resting=campusRest({T,D,scene,people,camera,step,reduced,choose,opening,
   hide:hidePanes,stop:stopTour,reset:()=>{keys={};pointers.clear()},
   depart(q,place,keep){
     lensReset(true);wild=null;
     idx=items.findIndex(v=>v.id===place);
     mapZone='';free=track=false;crossing=false;
     if(!keep)enter(q)
   },
   arrive(){setPlace();tick=0;campusPresentation.changed()}
 });
 const checkTrail=trail(views,toView,walking);
 // Take a single frame on a cut. Capture immediately after drawing because
 // preserved WebGL buffers are disabled. No readback runs during a normal ride.
 let transition;
 function dissolve(){
    if(reduced||!window.ready||document.hidden||!canvas3.width||!canvas3.height||!canvas3.animate||
       renderer.getContext().isContextLost()||canvas3.style.visibility==='hidden')return;
    const still=document.createElement('canvas');
    try{
      const factor=Math.min(1,1600/Math.max(canvas3.width,canvas3.height));
      still.width=Math.max(1,Math.round(canvas3.width*factor));still.height=Math.max(1,Math.round(canvas3.height*factor));
      const c=still.getContext('2d',{alpha:false});
      draw(performance.now()*.001);c.drawImage(canvas3,0,0,still.width,still.height);
      if(renderer.getContext().isContextLost()||c.isContextLost?.())return;
      transition?.remove();transition=still;still.className='rideDissolve';
      still.setAttribute('aria-hidden','true');canvas3.after(still);
      const fade=still.animate([{opacity:1},{opacity:0}],{duration:295,easing:'ease-out',fill:'forwards'});
      fade.onfinish=fade.oncancel=()=>{still.remove();still.width=still.height=1;if(transition===still)transition=null}
    }catch{still.remove()}
 }
 const ride=campusRide({T,D,camera,step,choose,reduced,dissolve,
   reset(){keys={};pointers.clear();campusPresentation.changed()},
   prepare(){keys={};pointers.clear();hidePanes();stopTour()},
   arrive(q,[x,z],s,exit){
     resting.clear();lensReset();wild=null;free=track=false;crossing=false;
     const nearStop={1:'sac',2:'sac',3:'west-apartments',4:'west-apartments',5:'west-apartments',
       6:'west-apartments',7:'west-apartments',8:'west-apartments',9:'west-apartments',11:'roth-pond',13:'roth-pond',15:'roth-pond',
       17:'lavalle',19:'west-campus',20:'west-campus',23:'east-walk',24:'wang-center',25:'administration',26:'east-horizon'};
     idx=Math.max(0,items.findIndex(i=>i.id===nearStop[s.id]));
     enter(q);camera.lookAt(x,pos.y+(exit?-.37:-.278),z);mapZone='';tick=0;setPlace();
     campusPresentation.changed();keys={};pointers.clear();
     try{history.replaceState(null,'',location.pathname+location.search+'#bus-'+s.key)}catch{}
   },
   photo(){
     if(status.startsWith('inside'))return 'isc';
     if(resting.active)return resting.active.id;
     if(walk&&anchor?.id&&items[idx].zone!==anchor.id){
       const interior=items.find(q=>q.zone===anchor.id);if(interior)return interior.id
     }
     if(walk&&!anchor?.id){
       const checkpoint=D.stops?.checkpoints.find(c=>Math.hypot(pos.x-c.x,pos.z-c.z)<=D.stops.radius);
       if(checkpoint)return items[checkpoint.id].id
     }
     return items[idx].id
   }
 });
 // Each stamp gets a separate album action. A visit is never marked by
 // opening photos, and stamp progress isn't a prerequisite to contributing.
 for(const row of all('#journey [data-stop]')){
    const button=document.createElement('button');button.className='trailAlbum';
    button.dataset.photos=items[+row.dataset.stop].id;button.innerHTML=campusVisits.album;
    button.onclick=()=>{keys={};pointers.clear();campusVisits.photos(button.dataset.photos)};
    row.after(button)
 }
 const keepShot=document.createElement('button');keepShot.id='keepShot';keepShot.type='button';
 $('postcard').after(keepShot);
 keepShot.onclick=()=>{
    if(keepShot.disabled)return;
    keys={};pointers.clear();stopTour();
    const id=ride.place();
    const card=document.createElement('canvas'),ctx=card.getContext('2d',{alpha:false});
    // Freeze the scene synchronously so no browser controls or text entry
    // fields can appear in the photograph, even when the GPU clears its buffer.
    try{
      draw(performance.now()*.001);
      const scale=Math.min(1,1920/Math.max(canvas3.width,canvas3.height));
      card.width=Math.round(canvas3.width*scale);card.height=Math.round(canvas3.height*scale);
      const w=card.width,h=card.height;
      ctx.drawImage(canvas3,0,0,w,h);
      const u=Math.min(w/760,h/560),grad=ctx.createLinearGradient(0,h-u*150,0,h);
      grad.addColorStop(0,'#08162200');grad.addColorStop(1,'#081622ed');
      ctx.fillStyle=grad;ctx.fillRect(0,h-u*150,w,u*150);
      const label=id==='isc'?'International Student Center':ride.nearby?.label||items.find(v=>v.id===id)?.en||'West Campus';
      ctx.font='italic '+u*32+'px Georgia,serif';ctx.fillStyle='#fff1cf';ctx.fillText(label,28*u,h-54*u,w-u*56);
      ctx.font=u*14+'px Arial';ctx.fillStyle='#ffffff';
      ctx.fillText('Stony Brook  /  COURTS OF LIGHT     ·     © OpenStreetMap contributors    /    NYS ITS · USGS',28*u,h-24*u,w-u*56);
      keepShot.disabled=true;
      card.toBlob(blob=>{
        keepShot.disabled=false;
        if(blob&&$('journey').hidden===false)campusVisits.photos(id,blob);
        else if(!blob)alert(t('明信片生成失败，请重试'))
      },'image/jpeg',.945)
    }catch{keepShot.disabled=false;alert(t('明信片生成失败，请重试'))}
 };
 const hall=D.library,door=hall.door;
 const badge=document.createElement('button');badge.id='reachCenter';badge.hidden=true;$('hud').append(badge);
 function hallPose(eye,target){
   const origin=hall.world3(eye),look=hall.world3(target);
   const q=step.nearest(origin[0],origin[2],.48,'library');
   if(!q)return;enter(q);camera.lookAt(...look);camera.fov=compact()?82:66;
   camera.updateProjectionMatrix();mapZone='';setPlace()
 }
 function atDoor(){
   toView(items.findIndex(x=>x.id==='melville-library-galleria'));
   hallPose(door.approach,door.aim);
 }
 function boardView(i){
   const local=(x,y,z)=>[x+door.X,y+.48,z+door.Z];
   hallPose(i===3?local(-.43,1.65,2.95):local(-1.92,1.41,-4.55),i===3?local(3.6,1.58,3.35):local(3.5,1.46,-1.9))
 }
 let status='',crossing=false;
 function nearRoom(){
   const [u,v]=hall.local(pos.x,pos.z);
   const inside=door.inRoom(u-door.X,v-door.Z)&&pos.y<3.8;
   const near=Math.hypot(u-door.approach[0],v-door.approach[2])<.8;
   const state=anchor?.id==='library'&&!tour?(inside?'inside':near?'door':'hall'):'';
   const key=state+document.documentElement.lang;if(status===key)return;status=key;
   badge.hidden=!state;badge.textContent=state==='inside'?choose('Check in · S-1450','国际学生中心 · 去打卡'):state==='door'?choose('Walk in · S-1450','走进国际学生中心'):choose('International Student Center · S-1450','前往国际学生中心 · S-1450');
   badge.onclick=state==='inside'?()=>stampAtCenter(boardView):state==='door'?()=>{atDoor();crossing=true}:atDoor;
 }
 // A natural starting distance above a legal walk anchor. The animal
 // positions were chosen when this scene loaded, not on each menu click.
 function findPair(target){
   const herd=D.deer;
   if(!herd?.rows.length||herd.error)return;
   const at=target==null?(herd.at+1)%herd.rows.length:Math.max(0,Math.min(target,herd.rows.length-1));
   const group=herd.rows[at],{x,z}=group,level=D.outdoorY(x,z);
   const q=meadowLookout(D,group,step,innerHeight>innerWidth);
   if(!q)return;
   toView(items.findIndex(v=>v.id===group.at));
   enter(q);herd.at=at;wild=group;
   camera.lookAt(x,level+.68,z);
   camera.fov=clamp(2*Math.atan(q.width/q.dist*innerHeight/innerWidth)*180/Math.PI,33,89);
   camera.updateProjectionMatrix();
   mapZone='';tick=0;setPlace();campusPresentation.changed();
   try{history.replaceState(null,'',location.pathname+location.search+'#deer'+(at?'-'+(at+1):''))}catch{}
 }
 $('findDeer').onclick=()=>findPair();
 const direct=()=>{
   const id=location.hash.slice(1);
   if(ride.locate(id))return;
   ride.leave();
   if(/^deer(-[2-4])?$/.test(id)&&D.deer?.rows.length){findPair((+id.slice(-1)||1)-1);if(wild)return}
   if(!resting.locate(id))toView(items.find(v=>v.id===id)?.i??0)
 };
 addEventListener('hashchange',direct);
 const paintStatic=campusLanguage.staticLabels($('hud'),'aside h1,aside small,nav,nav button,#helpbox *,#picker,#picker button.close,.kinds button,.bottom button,#map,footer a,#restore');
 function changeLocale(){
   paintStatic();
   $('album').textContent=choose('Compare views and watch the short film ↗','看新旧画面对照和 30 秒短片 ↗');
   $('album').href='between-classes/?lang='+choose('en','zh');
   $('findDeer').hidden=!D.deer?.rows.length;
   $('findDeer').textContent=choose('Watch the deer   ↗','去看鹿   ↗');
   for(const el of all('.loc')){
     const v=items[+el.dataset.id];
     el.querySelector('span').firstChild.data=choose(v.en,v.name);
   }
   for(const el of all('.subgroup')){
     const z=zones[el.dataset.section];el.textContent=choose(items[z[0]].en,z[1]);
   }
   music?.refresh();
   $('busHelp').textContent=choose('Board now or walk up to the front door. Choose a destination before or during your ride to step off automatically. V changes views, P pauses, M opens the route, N skips ahead and F requests a stop or steps off. Open Shared photos for historic views and approved contributions at each stop.','可以直接上车，也可以走到右侧前门上车。出发前或途中选下车站，到站开门后自动下车。V 切换视角，P 暂停，M 选站，N 快进，F 预约下站或下车。共享相册收录各站的校园旧影和审核通过的投稿。');
   $('musicHelp').textContent=music?choose('Music is on by default. Tap Music to mute or resume. The solo piano starts when you enter the Main Stage. Tap the title or hold Music to skip.','配乐默认开启。点「配乐」静音或继续，点曲名或长按「配乐」切歌。走进斯托勒主厅时会自动切到钢琴独奏。'):'';
   $('light').textContent=t(['夕照','蓝调','日光'][play]);
   $('tour').textContent=t(tour?'Ⅱ 停止':'▶ 导览');
   document.querySelector('footer a:last-child').href=choose('credits.html','credits-zh.html');
   checkTrail.language();ride.labels();
   keepShot.textContent=choose('Submit this view','用当前画面投稿');
   for(const b of all('.trailAlbum'))b.title=b.ariaLabel=choose('Shared photos · ','共享相册 · ')+b.previousElementSibling.querySelector('span').firstChild.textContent;
   resting.languageUpdate();skyCaption();mapZone='';setPlace()
 }
 const lightMode=new URLSearchParams(location.search).get('light');
 if(lightMode==='dusk'||lightMode==='day')setTime(lightMode==='dusk'?1:2);
 pickGroup('out');direct();campusLanguage.button($('locale'),changeLocale);changeLocale();
 D.journey={ride,door:atDoor,items,zones,route,step,go:toView,walk:walking,shot:()=>({
   idx,walk,track,tour,anchor,free,deer:wild?.k??null,deerLens:lens?.i??null,looking:dir().toArray(),seat:resting.active?.id||null,
   nearby:resting.here?.id||null,sitting:resting.busy,sky:resting.sky,bird:resting.watching,marker:resting.marker,page:resting.reading?resting.spread:null
 })};
 const params=new URLSearchParams(location.search);
 if(params.has('walk')&&!walk)walking();
 if(params.has('threshold'))atDoor();
 scoreTheRoom();
 if(window.phoneHD)return phoneHD.enter(frameUI,restoreDisplay);
 campusPresentation.run(frameUI,restoreDisplay)
}

// Finish depths are measured directly from the authored meshes. Leave the
// door openings unchanged, including both SAC entrances and the ISC route.
function protectWalk(D){
 const add=(zone,bounds)=>{
    const room=D.rooms.registry.get(zone);
    if(!room||room.userData?.guarded)return;
    room.walls.push(...bounds);room.userData={...room.userData,guarded:true};room.refresh()
 };
 // Walnut ribs project in front of the backing wall at the west corner.
 add('sac',[
   [-72.075,24.58,.404,5.90],
   [-72.135,19.75,.26,3.77],[-72.135,2.04,.26,17.28],
   [-70.33,-6.521,3.86,.23],[-56.29,-6.521,10.26,.23]
 ]);
 // The ficus canopy spreads beyond its ceramic pot at head height.
 add('theatre',[[36.65,-55.036,1.464,1.694,0,-3.34,-.241]]);
 // Include the four projecting shades and their veneer backplates.
 add('wang',Array.from({length:4},(_,i)=>[-37.596+i*5.978,-9.134,.15,.113,0,-3.304,-2.632]))
}

// Add planting footprints to the walk controller's existing obstacle test.
// The scene's visibility-swapped trees are camera dependent. Use their root
// records here so that looking away never opens a hole through a trunk.
function walkObstacles(T,D,branches){
 const bins=new Map(),key=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4);
 let count=0;
 function circle(x,z,r){
   if(![x,z,r].every(Number.isFinite))return;
   const item={x,z,r2:r*r};count++;
   for(let u=Math.floor((x-r)/4);u<=Math.floor((x+r)/4);u++)
   for(let v=Math.floor((z-r)/4);v<=Math.floor((z+r)/4);v++){
     const k=u*8192+v;
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push(item)
   }
 }
 const tree=(x,z,h,w,d)=>{
   if(h>.2&&w>.2&&d>.2)circle(x,z,.285+Math.min(.625,Math.max(.096,.038*Math.max(w,d),.027*h)))
 };
 const measured=D.measuredGrove||[];
 for(const row of measured){
   // The low fork of the SAC tree extends beyond the central stem at eye level.
   if(Math.hypot(row[0]+30.528,row[1]-20.77)<.05)circle(row[0],row[1],.934);
   else tree(...row)
 }
 for(const row of window.SBU_WOODLAND?.season?.surveyPatches||[]){
   if(!measured.some(r=>Math.hypot(r[0]-row[0],r[1]-row[1])<1.35))tree(...row)
 }
 const matrix=new T.Matrix4();
 for(const mesh of branches?.original||[]){
   const outside=mesh.geometry.attributes.position.count<201;
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix);
     const e=matrix.elements,x=e[12],z=e[14],h=e[5];
     if(outside){
       // The pool occupies one of the retired survey positions.
       if(Math.abs(x+329.8)<.05&&Math.abs(z+79.5)<.05)continue;
       tree(Math.round(x*10)/10,Math.round(z*10)/10,h,h*.70,h*.70)
     }else tree(x,z,h,Math.hypot(e[0],e[2])*.72,Math.hypot(e[8],e[10])*.71)
   }
 }
 // The four tall shrubs by the Administration building. Low ground cover
 // does not constrain movement. Local coordinates follow administration.js.
 const room=D.rooms?.registry.get('admin');
 if(room){
   for(const [u,v,r]of [[-55.121,9.918,1.01],[-50.18,6.848,.917],[-60.417,-1.412,1.065],[-59.711,-1.731,.706]])
     circle(...room.world(u,v),r)
 }
 // Keep feet out of the bench frame. A seated visitor keeps their standing
 // anchor just outside it, so standing up does not require collision retries.
 const bank=D.shoreSeats||[];
 for(const p of people.actors){
   if(p.sit&&!p.path.indoors)circle(p.path.x,p.path.z,p.path.grass?.64:.48)
 }
 const data=Object.create(D);
 data.staticObstacle=(x,z)=>{
   if(x>-118&&x<-48&&z>330&&z<403){
     for(const s of bank){
       const [a,b]=s.facing,dx=x-s.x,dz=z-s.z;
       const u=Math.max(0,Math.abs(dx*b-dz*a)-.914);
       const v=Math.max(0,Math.abs(dx*a+dz*b+.037)-.291);
       if(u*u+v*v<.0581)return true
     }
   }
   const candidates=bins.get(key(x,z));
   if(candidates)for(const t of candidates)if((x-t.x)**2+(z-t.z)**2<t.r2)return true;
   return D.traffic?.blocked(x,z)
 };
 // The whole viewing cone should be free of trunks. Inspect only the
 // nearby bins, including trees which currently use a distant mesh.
 data.clearView=(x,z,tx,tz,width)=>{
   const dx=tx-x,dz=tz-z,den=dx*dx+dz*dz||1;
   for(let u=Math.floor((Math.min(x,tx)-width)/4);u<=Math.floor((Math.max(x,tx)+width)/4);u++)
   for(let v=Math.floor((Math.min(z,tz)-width)/4);v<=Math.floor((Math.max(z,tz)+width)/4);v++){
     const list=bins.get(u*8192+v);if(!list)continue;
     for(const o of list){
       const a=o.x-x,b=o.z-z,t=Math.max(0,Math.min(1,(a*dx+b*dz)/den));
       const r=Math.sqrt(o.r2)+width*t;
       if((a-dx*t)**2+(b-dz*t)**2<r*r)return false
     }
   }
   return true
 };
 data.traffic={blocked(x,z){
   return D.shuttle?.blocked?.(x,z)||data.staticObstacle(x,z)||!!(D.deer?.loaded&&D.deer.blocked(x,z))
 }};
 D.walkFootprints=count;
 return data
}
