'use strict';
// Eye-level interactions. Keep the collision controller at the last legal foot
// position, including during the bend. A sitting eye is never a walking origin.
function campusRest({T,D,scene,people,camera,step,reduced,depart,arrive,hide,stop,reset,choose,opening}){
 const $=id=>document.getElementById(id),hud=$('hud'),pos=camera.position;
 const menu=$('breaks'),tab=$('rest'),dot=$('seatPin'),near=$('sitHere'),tools=$('seatTools');
 const journal=campusNotebook({T,scene,camera,people,choose,reduced,images:menu.getElementsByTagName('img')});
 let noteIndex=-1;
 function bookLabels(){
   const reading=journal.active;
   $('pages').hidden=!reading;hud.classList.toggle('reading',reading);
   $('readNotes').textContent=choose('Field notes','读手记');
   $('bookEnd').textContent=choose('Close book','合上手记');
   $('earlier').ariaLabel=choose('Previous spread','上一页');$('later').ariaLabel=choose('Next spread','下一页');
   $('noteZoom').textContent=journal.large?'A−':'A+';
   $('noteZoom').ariaLabel=journal.large?choose('Show both pages','查看整本书'):choose('Enlarge text','放大正文');
   $('noteZoom').setAttribute('aria-pressed',String(journal.large));
   $('pages').ariaLabel=choose('Campus field notes','校园手记');
   if(!reading)return;
   noteIndex=journal.spread;
   $('pageIndex').textContent=(noteIndex+1)+' / 4';
   $('noteText').textContent=journal.note
 }
 function shut(instant=false){
   if(!journal.active)return;
   const [a,b,fov]=journal.close();bookLabels();
   if(instant)setView(a,b,fov);
   else motion(pos.toArray(),a,b,fov);
   updateControls()
 }
 function read(){
   if(transition||!seat||watch)return;
   if(journal.active){shut();return}
   hide();stop();reset();
   const aim=journal.start(seat);
   if(aim){
     motion(seat.eye,...aim);bookLabels();updateControls();
     $('later').focus({preventScroll:true})
   }
 }
 $('readNotes').onclick=read;
 $('noteZoom').onclick=()=>{journal.zoom();bookLabels()};
 $('earlier').onclick=()=>journal.turn(-1);
 $('later').onclick=()=>journal.turn(1);
 $('bookEnd').onclick=()=>shut();
 function readKeys(k,e){
   if(!journal.active||['h','l','escape','r','j','f'].includes(k))return false;
   if(k==='m'||k==='g'){transition=null;shut(true);return false}
   if(['arrowright','arrowleft','a','d','pagedown','pageup',' '].includes(k)){
     e.preventDefault();if(!e.repeat)journal.turn(['arrowleft','a','pageup'].includes(k)?-1:1)
   }
   return true
 }
 const targets=campusSeats.list.map(v=>campusSeats.locationOf(D,v));
 if(D.geese?.entries.length){
   const pond=targets.find(v=>v.id==='sit-pond');
   const family=D.geese.entries.map((_,i)=>'g'+i);
   pond.watch=[...family.slice(3),...family.slice(0,3),...pond.watch];
   // The two grassy loops are between the bench and the swimming lane.
   // A close-up on the water glides out over the bank, above the foreground.
   const [sx,sz]=D.shoreSeats[pond.bench].facing;
   pond.waterEye=[pond.eye[0]+2.86*sx,pond.eye[1]+.459,pond.eye[2]+2.86*sz]
 }
 function species(key){return typeof key==='string'?D.geese.entries[+key.slice(1)]:D.flock.entries[key]}
 const occupied=people.actors.filter(p=>p.sit&&!p.path.indoors);
 const blocked=(x,z,r)=>occupied.some(p=>Math.hypot(p.path.x-x,p.path.z-z)<r);
 const benches=targets.filter(s=>s.bench!=null&&!blocked(s.eye[0],s.eye[2],.93));
 const mask=StallerTurf(D).mask,stands=new Map();
 const view=new T.Euler(0,0,0,'YXZ'),dir=new T.Vector3(),pin=new T.Vector3();
 const hypot=Math.hypot,clock=()=>performance.now();
 const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
 const horizontal=(x,z)=>hypot(x-pos.x,z-pos.z);
 const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
 let seat=null,transition=null,closeBy=null,suggest=null,returnTo=null,watch=null,skyReturn=null;
 let hint='',pinTarget=null,lastX=-1e5,lastZ=-1e5;
 function name(v){return choose(v.en,v.name)}
 function previous(q){return {eye:pos.toArray(),q:{...q},fov:camera.fov}}
 function findStart(v){
   if(stands.has(v.id))return stands.get(v.id);
   const [x,y,z]=v.eye;
   const yaw=v.bench!=null?D.shoreSeats[v.bench].yaw:Math.PI-v.yaw;
   for(const d of v.bench!=null?[.88,1.06,1.27,-.89]:[0]){
     const a=x+d*Math.sin(yaw),b=z+d*Math.cos(yaw);
     const p=step.locate(a,b,y-.77);
     if(p&&!p.id&&!blocked(a,b,.73)&&Number.isFinite(p.floor)){
       const q={...p,x:a,z:b};stands.set(v.id,q);return q
     }
   }
   return null
 }
 function nearby(q){
   const {x,z}=q;
   // An actual seat wins over a nearby grass patch.
   for(const s of benches)if(hypot(x-s.eye[0],z-s.eye[2])<2.07)return s;
   const [u,v]=D.toLawn(x,z);
   if(u< -6||u>40.1||v< -40.1||v>26.45||blocked(x,z,1.09))return null;
   const index=D.siteSurvey.steps.findIndex(([e,,,lo,hi])=>u>lo+.64&&u<hi-.64&&v>e-.69&&v<e+.92);
   if(index>=0){
     const r=D.stallerSeat(index,u);
     return !blocked(r.x,r.z,1.04)?campusSeats.locationOf(D,{...targets[3],tier:[index,u],local:true}):null
   }
   // Sample the full footprint and reject hard paving, picnic props, drops,
   // planting, the side drains and steep cuts in the lawn.
   const allowed=(du,dv)=>{
     const a=u+du,b=v+dv;
     if(!mask(a,b)||D.courtHeight(a,b)!=null||D.forecourtY(a,b)!=null)return false;
     if(b<0&&b>-26.82&&Math.abs(a-D.libraryRill(b)[0])<.37)return false;
     const [px,pz]=D.fromLawn(a,b),level=D.groundAt(px,pz);
     return Math.abs(level-q.floor)<.105&&Math.abs(level-D.outdoorY(px,pz))<.027
       &&(b<0?level<.16:level<-.48)
   };
   if(!allowed(0,0)||!allowed(.46,.37)||!allowed(.46,-.37)||!allowed(-.46,.37)||!allowed(-.46,-.37))return null;
   return {...targets[1],local:true,eye:[x,D.outdoorY(x,z)+.771,z],keepHeading:true}
 }
 function setView(pitch,yaw,fov){
   camera.quaternion.setFromEuler(view.set(pitch,yaw,0,'YXZ'));
   if(Math.abs(camera.fov-fov)>.00001){camera.fov=fov;camera.updateProjectionMatrix()}
 }
 function motion(to,pitch,yaw,fov,finish){
   view.setFromQuaternion(camera.quaternion,'YXZ');
   const start=clock(),p=view.x,y=view.y,f=camera.fov,from=pos.clone(),target=new T.Vector3(...to);
   const dy=delta(yaw-y);
   const duration=finish?555:Math.max(728,Math.min(1420,Math.abs(dy)*876));
   transition={run(now){
     const t=reduced?1:cap((now-start)/duration,0,1),e=t*t*(3-2*t);
     // Shift the weight before lowering the eyes. Reverse on rising.
     const s=finish?e*e:e*(2-e);
     pos.lerpVectors(from,target,s);
     pos.y=from.y+(target.y-from.y)*(finish?e*(1.5-.5*e):e*(.58+.42*e));
     setView(p+(pitch-p)*e,y+dy*e,f+(fov-f)*e);
     if(t>=1){
       transition=null;
       if(finish)finish();
       updateControls()
     }
   }};
   if(reduced)transition.run(start)
 }
 function address(id){
   try{history.replaceState(null,'',location.pathname+location.search+'#'+id)}catch{}
 }
 function sit(v,q){
   if(!v||transition)return;
   if(v.bench!=null&&!benches.includes(v))return;
   const start=q||findStart(v);if(!start)return;
   if(seat)clear();
   hide();stop();reset();
   campusPresentation.changed();
   depart(start,v.at,!!q);
   if(!q)camera.lookAt(...v.aim)
   returnTo=previous(start);
   view.setFromQuaternion(camera.quaternion,'YXZ');
   seat=v;near.hidden=dot.hidden=true;closeBy=pinTarget=null;
   // Sitting freely on grass preserves the direction the visitor picked.
   const yaw=v.keepHeading?view.y:-v.yaw+(innerWidth<innerHeight&&v.portrait||0),pitch=v.keepHeading?cap(view.x,-.17,.28):v.pitch;
   const fov=innerWidth<innerHeight?(v.id==='sit-pond'?84:Math.min(84,v.fov*1.38)):v.fov;
   seat={...v,home:[pitch,yaw,fov]};
   motion(v.eye,pitch,yaw,fov);
   address(v.local?v.at:v.id);
   updateControls();arrive(seat)
 }
 function stand(){
   if(!seat||transition)return;
   hide();reset();shut(true);unfocus(true);
   const dest=returnTo,at=seat.at;
   view.setFromQuaternion(camera.quaternion,'YXZ');
   const pitch=cap(view.x,-.51,.48),yaw=view.y;
   motion(dest.eye,pitch,yaw,dest.fov,()=>{
     clear();address(at);arrive(null)
   });
   updateControls()
 }
 function clear(){
   shot=null;
   if(journal.active){journal.close();bookLabels()}
   seat=watch=skyReturn=transition=returnTo=pinTarget=closeBy=suggest=null;
   $('walk').disabled=false;
   lastX=-1e5;hint='';
   near.hidden=tools.hidden=dot.hidden=true;
   hud.classList.remove('is-seated','watching','looking-up');
   menu.hidden=true;tab.setAttribute('aria-expanded','false')
 }
 function open(){
   const show=menu.hidden;hide();stop();reset();
   if(!show)return;
   menu.hidden=false;tab.setAttribute('aria-expanded','true');
   menu.querySelector('[data-seat]')?.focus({preventScroll:true})
 }
 function close(){
   menu.hidden=true;tab.setAttribute('aria-expanded','false')
 }
 function locate(id){
   if(/^clouds(-picnic|-steps)?$/.test(id)){
     if(!locate('sit-'+(id.split('-')[1]||'lawn')))return false;
     if(id==='clouds'&&opening){
       // The view is already seated. Preserve the user's camera on handoff,
       // and keep the authored home orientation for the first V keypress.
       const shot=opening;opening=null;
       transition=null;skyReturn=seat.home.slice();
       pos.fromArray(seat.eye);
       setView(shot.pitch,shot.heading,shot.fov);
       // Start the visible lawn at the captured pose. A slow first shader
       // compile must not skip several seconds of the sky or the first bite.
       let started;
       D.lawnTime=t=>{
         if(started===undefined&&window.ready)started=t;
         return started===undefined?6.3:6.3+Math.max(0,t-started)
       };
       campusClouds.advance(shot.time-6.3);
       address('clouds');updateControls()
     }else if(transition)transition.sky=true;else skyView();
     return true
   }
   if(id==='geese'){
     if(!locate('sit-pond'))return false;
     if(transition)transition.observe=true;else beginWatch();
     return true
   }
   const v=targets.find(s=>s.id===id);if(!v||!findStart(v))return false;
   transition=null;sit(v);return !!seat
 }
 function toggle(anchor){
   if(transition)return;
   if(!menu.hidden){close();return}
   if(seat){stand();return}
   // Nearby prompts are throttled while moving. Re-probe at the precise
   // anchor on the input event, including a final step of a few millimetres.
   const exact=anchor&&!anchor.id?nearby(anchor):null;
   if(exact)sit(exact,anchor);
   else open()
 }
 function updateControls(){
   hud.classList.toggle('is-seated',!!seat);
   hud.classList.toggle('watching',!!watch);
   hud.classList.toggle('looking-up',!!skyReturn);
   tools.hidden=!seat;
   const label=choose(seat?'Change seat':'Take a seat',seat?'换座':'小憩');
   tab.innerHTML=campusSeats.icon+'<span>'+label+'</span>';
   tab.title=label;tab.ariaLabel=label;
   bookLabels();if(!seat)return;
   $('readNotes').hidden=!!watch;$('readNotes').disabled=!!transition;
   $('walk').textContent=choose('Stand up','起身');$('walk').disabled=!!transition;
   $('restTitle').textContent=name(seat);
   const up=$('lookUp');
   $('duskRun').hidden=!skyReturn;$('duskRun').disabled=!!transition;
   up.hidden=!seat.lawn&&!seat.tier;up.disabled=!!transition;
   up.textContent=skyReturn?choose('Look back','看回草坪'):choose('Watch clouds','看云');
   up.title=choose('V to change view, L for light','按 V 切换视角，L 切换光线');
   $('seatFocus').hidden=!seat.watch;
   $('seatNext').hidden=!watch;
   $('ripple').textContent=choose('Ripples','涟漪');
   $('ripple').title=choose('Tap the water, or press P to make ripples','也可以直接点水面，或按 P 泛起涟漪');
   $('ripple').hidden=!seat.watch||!!watch||!D.roth.tap;
   $('ripple').disabled=!!transition;
   $('seatFocus').textContent=watch?choose('Back to bench','回到长椅'):choose('Watch birds','观鸟');
   $('seatNext').textContent=choose('Next bird','下一只');
   $('sitCard').textContent=choose('Photo','拍照');
   $('seatFocus').disabled=$('sitCard').disabled=!!transition;
   $('species').hidden=!watch;
   if(watch){
     const a=species(seat.watch[watch.i]),k=a.kind;
     $('species').textContent=k==='goose'?(a.ashore?choose('Canada goose · shore','加拿大鹅 · 岸边'):choose('Canada goose · water','加拿大鹅 · 水面')):k==='hen'?choose('Mallard · female','绿头鸭 · 雌'):choose('Mallard · male','绿头鸭 · 雄')
   }
 }
 function languageUpdate(){
   menu.setAttribute('aria-label',choose('Find a seat','选个地方坐坐'));
   menu.querySelector('h3').textContent=choose('Take a seat','选个地方坐坐');
   menu.querySelector('.close').ariaLabel=choose('Close','关闭');
   $('restCards').innerHTML=campusSeats.cards(choose);
   $('restGuide').textContent=choose('Walk up to an empty bench, the grass or a stone ledge. Select Sit or press R. Drag to look around.','也可以走到空长椅、草坪或草阶边，点「坐下」或按 R。坐下后拖动环顾。');
   $('restHelp').textContent=choose('Take a seat opens four views. Press R near an empty bench or on Staller lawn to sit, then R to get up. On a pond bench, use B to watch birds. Drag to look around, or use the arrow keys.','点「小憩」可以直接选座。在湖边空长椅、图书馆草坪和草阶旁按 R 坐下或起身。看湖时按 B 观鸟。坐下后可拖动或用方向键环顾。');
   $('seatPin').innerHTML=campusSeats.icon+'<span>'+choose('Sit','坐下')+'</span>';
   $('restHelp').textContent+=choose(' Tap the pond or press P for ripples. G finds grazing deer. B brings a deer closer, N switches subjects and C saves a photo.',' 点水面或按 P 泛起涟漪。按 G 找鹿，B 拉近，N 换一只，C 拍照。');
   $('restHelp').textContent+=choose(' On the lawn or steps, press V to look up and L to change the light. While watching the sky, press T for a time-lapse.',' 在草坪或草阶上，按 V 看云，按 L 切换光线。看云时按 T 播放或暂停暮色延时。');
   journal.translate();
   $('restHelp').textContent+=choose(' J opens your field notes. Tap the page edges or use ← and →.',' 按 J 读手记，点书页或用左右键翻页。');
   hint='';updateControls()
 }
 // Take a second look without moving the visitor's walk anchor. Preserve
 // the last hand-adjusted orientation, including zoom, across the glance.
 function skyView(){
   if(!seat||(!seat.lawn&&!seat.tier)||transition||journal.active)return;
   hide();stop();reset();
   if(skyReturn){
     const back=skyReturn;skyReturn=null;
     motion(seat.eye,...back);
     if(!seat.local)address(seat.id)
   }else{
     view.setFromQuaternion(camera.quaternion,'YXZ');
     skyReturn=[view.x,view.y,camera.fov];
     const upright=innerWidth<innerHeight;
     const heading=seat.local?view.y:seat.id==='sit-lawn'?(upright?2.051:1.945):-seat.yaw;
     const library=!seat.local&&seat.id==='sit-lawn';
     // Leave room between the study blanket and the bottom controls.
     // Gain sky by opening the lens as well as tilting the camera.
     const rise=library?(upright?cap((innerHeight-395)*.00066,.13,.333):
       cap((innerHeight-225)*.000444,.12,.299)):(upright?.514:.477);
     motion(seat.eye,rise,heading,library?(upright?88:74):(upright?87:67));
     if(!seat.local)address(seat.id==='sit-lawn'?'clouds':seat.id.replace('sit-','clouds-'))
   }
   updateControls()
 }
 $('lookUp').onclick=skyView;
 function beginWatch(){
   if(!seat?.watch||transition||journal.active)return;
   if(watch){unfocus();return}
   view.setFromQuaternion(camera.quaternion,'YXZ');
   watch={eye:[view.x,view.y,camera.fov],zoom:1,from:new T.Vector3(),to:new T.Vector3()};
   trainLens(0,true);
   if(seat.waterEye)address('geese')
 }
 function trainLens(i,first=false){
   const t=clock(),a=species(seat.watch[i]);
   watch.i=i;watch.at=t-(first?0:360);
   watch.pan=t;watch.from.copy(pos);
   watch.to.fromArray(seat.waterEye&&!a.ashore?seat.waterEye:seat.eye);
   updateControls()
 }
 function unfocus(now=false){
   if(!watch)return;
   const [p,y,f]=watch.eye;
   watch=null;
   if(seat.waterEye)address(seat.id);
   if(now)setView(p,y,f);
   else motion(seat.eye,p,y,f);
   updateControls()
 }
 function bird(dt,now){
   const u=reduced?1:cap((now-watch.pan)/673,0,1);
   pos.lerpVectors(watch.from,watch.to,u*u*(3-2*u));
   const a=species(seat.watch[watch.i]),b=a.poseAt(now*.001);
   const [X,Y,Z]=b.aim||[b.x,b.y+(a.kind==='goose'?.366:.169)*a.size,b.z];
   // The lower strip of shorter landscape screens is occupied by the
   // watching controls. Reserve room for the webbed feet without moving
   // the bench, shifting the swimmers or changing the zoom in portrait.
   const margin=a.ashore&&innerWidth>=innerHeight?cap((886-innerHeight)/227,0,2.26):0;
   const x=X-pos.x,z=Z-pos.z,y=Y-pos.y-.101*margin;
   const d=hypot(x,z);
   const converge=reduced?1:1-Math.exp(-dt*13);
   const extent=b.aim?(a.ashore?.66+.099*margin:.584):1.07;
   const v=innerWidth<innerHeight?(b.aim?Math.max(1.2,innerHeight/innerWidth*(a.ashore?.796:.68)):1.68):extent;
   const f=cap(Math.atan2(v,d)*360/Math.PI*watch.zoom,2.7,b.aim?68:19);
   view.setFromQuaternion(camera.quaternion,'YXZ');
   // Centre the bird before zooming. The walker's return anchor stays put.
   const scale=reduced?1:cap((now-watch.at)/465,0,1);
   setView(view.x+(Math.atan2(y,d)-view.x)*converge,
      view.y+delta(Math.atan2(-x,-z)-view.y)*converge,
      camera.fov+(f-camera.fov)*scale*converge)
 }
 function birdNext(){
   if(!watch)return;
   trainLens((watch.i+1)%seat.watch.length)
 }
 function adjust(amount){
   if(watch)watch.zoom=cap(watch.zoom-amount*1.1,.55,2.25);
   return !!(transition||watch||journal.active)
 }
 function point(){
   if(!watch)return !!transition;
   watch=null;
   if(seat.waterEye)address(seat.id);
   // Let the user pan immediately. The lens slides back independently.
   view.setFromQuaternion(camera.quaternion,'YXZ');
   setView(view.x,view.y,Math.max(32,camera.fov));
   updateControls();return false
 }
 function restore(){
   if(!seat||transition||journal.active)return;
   if(watch&&seat.waterEye)address(seat.id);
   if(skyReturn){skyView();return}
   watch=null;motion(seat.eye,...seat.home);updateControls()
 }
 function pinSeat(){
   const show=pinTarget;
   if(!show){dot.hidden=true;return}
   const [x,y,z]=show.eye;
   pin.set(x,y+.065,z);
   dir.copy(pin).sub(pos);
   if(camera.getWorldDirection(pin).dot(dir)<.001){dot.hidden=true;return}
   pin.set(x,y+.065,z).project(camera);
   const u=innerWidth*(pin.x*.5+.5),v=innerHeight*(.5-.5*pin.y);
   dot.hidden=u<60||u>innerWidth-60||v<97||v>innerHeight-168||pin.z>1;
   if(!dot.hidden)dot.style.transform='translate3d('+Math.round(u)+'px,'+Math.round(v)+'px,0) translate(-50%,-50%)'
 }
 function scan(q){
   if(!q||q.id||seat){
     near.hidden=dot.hidden=true;closeBy=pinTarget=suggest=null;lastX=-1e5;return
   }
   if(Math.abs(pos.x-lastX)+Math.abs(pos.z-lastZ)>.038){
     lastX=pos.x;lastZ=pos.z;
     closeBy=nearby(q);
     pinTarget=null;
     if(!closeBy&&pos.z>320&&pos.z<410){
       let distance=12;
       for(const s of benches){
         const d=horizontal(s.eye[0],s.eye[2]);
         if(d<distance){
           // Suppress the marker across water or the residence beyond the bend.
           const ok=[.22,.5,.78].every(r=>{
             const t=step.locate(pos.x+(s.eye[0]-pos.x)*r,pos.z+(s.eye[2]-pos.z)*r,q.floor);
             return t&&!t.id
           });
           if(ok){distance=d;pinTarget=s}
         }
       }
     }
   }
   pinSeat();
   near.hidden=!closeBy;
   if(!closeBy)return;
   const label=closeBy.bench!=null?choose('Sit on bench','坐在长椅上'):closeBy.tier?choose('Sit on ledge','坐在草阶上'):choose('Sit on grass','坐在草坪上');
   if(hint!==label){
     near.innerHTML=campusSeats.icon+'<span>'+label+'</span><kbd>R</kbd>';hint=label
   }
 }
 function update(now,dt,dx,dz){
   if(transition){
     const move=transition;
     move.run(now);
     if(move.observe&&!transition)beginWatch();
     if(move.sky&&!transition)skyView()
   }
   else if(journal.active){journal.tick(now);if(noteIndex!==journal.spread)bookLabels()}
   else if(watch)bird(dt,now);
   else if(seat){
     if(seat.waterEye){
       const home=dir.fromArray(seat.eye);
       if(reduced||pos.distanceToSquared(home)<1e-8)pos.copy(home);
       else pos.lerp(home,1-Math.exp(-dt*8.5))
     }
     if(!dx&&!dz)return;
     view.setFromQuaternion(camera.quaternion,'YXZ');
     const rate=Math.min(1,camera.fov/48)*dt;
     setView(cap(view.x+dz*rate*.84,-1.455,1.455),view.y-dx*rate*1.42,camera.fov)
   }
 }
 function cancel(){
   if(!menu.hidden){close();tab.focus();return true}
   if(journal.active){if(!transition)shut();return true}
   if(watch){unfocus();return true}
   if(skyReturn){skyView();return true}
   if(seat){stand();return true}
   return false
 }
 // A tap on visible water and a drag to orbit are distinct gestures.
 let press=null;
 const tappable=()=>D.roth?.tap&&seat?.watch&&!transition&&!watch&&!journal.active;
 const rippled=()=>clock()*.001-D.roth.tap?.born<.38;
 function down(e,n){
   press=tappable()&&n===1&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY,t:clock()}:null
 }
 function drag(e){
   if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)press=null
 }
 function up(e){
   drag(e);
   const tap=press;press=null;
   if(!tappable()||!tap||e.pointerId!==tap.id||clock()-tap.t>460)return;
   const r=e.currentTarget.getBoundingClientRect();
   D.roth.tap.point((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
 }
 function ripple(){
   if(!tappable()||D.roth.tap.nearest())return;
   motion(seat.eye,...seat.home,()=>D.roth.tap.nearest());
   updateControls()
 }
 $('ripple').onclick=ripple;
 function cameraFile(view){
   if(!view||transition)return;
   // Capture only the rendered frame. Do not resize or clear the live GPU target.
   const photo=document.createElement('canvas'),pen=photo.getContext('2d',{alpha:false});
   const src=document.getElementById('view');
   if(!pen||!src.width||!src.height||src.getContext('webgl2')?.isContextLost())return;
   const w=photo.width=src.width,h=src.height,border=Math.ceil(Math.min(w,h)*.085);
   photo.height=h+border;
   pen.drawImage(src,0,0);
   pen.fillStyle='#13252a';pen.fillRect(0,h,w,border);
   pen.fillStyle='#fff5e3';pen.font='italic '+border*.34+'px Georgia,serif';
   pen.fillText(name(view),border*.35,h+border*.615,w*.41);
   pen.textAlign='right';pen.fillStyle='#eadfcb';pen.font=border*.22+'px Arial,sans-serif';
   pen.fillText('STONY BROOK    /    COURTS OF LIGHT',w-border*.35,h+border*.44,w*.48);
   pen.font=border*.164+'px Arial,sans-serif';
   pen.fillText('© OpenStreetMap contributors  ·  NYS ITS / USGS 2024',w-border*.35,h+border*.73,w*.49);
   const id=view.id;
   photo.toBlob(blob=>{
     if(!blob)return;
     const a=document.createElement('a');a.download='Stony-Brook-'+id+'.jpg';
     a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();
     setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   },'image/jpeg',.968)
 }
 let shot=null;
 function afterDraw(){
   if(!shot)return;
   // Allow one blink to finish before saving a close-up.
   if(shot.view.ready&&!shot.view.ready()&&clock()<shot.until)return;
   const {view}=shot;shot=null;cameraFile(view)
 }
 function postcard(view=seat){if(view&&!transition)shot={view,until:clock()+342}}
 $('sitCard').onclick=()=>postcard();
 $('seatFocus').onclick=beginWatch;
 $('seatNext').onclick=birdNext;
 menu.onclick=e=>{const button=e.target.closest('[data-seat]');if(button)locate(button.dataset.seat)};
 tab.onclick=open;
 near.onclick=()=>toggle(suggest);
 dot.onclick=()=>{if(pinTarget)sit(pinTarget)};
 return {down,drag,up,ripple,rippled,read,readKeys,pointer:journal.pointer,get reading(){return journal.active},get spread(){return journal.spread},locate,open,close,toggle,cancel,clear,stand,restore,point,adjust,beginWatch,birdNext,skyView,get sky(){return !!skyReturn},
   languageUpdate,update,postcard,afterDraw,scan(q){scan(q);suggest=q},
   get active(){return seat},get busy(){return !!transition},get here(){return closeBy},
   get watching(){return watch?seat.watch[watch.i]:null},
   get marker(){return pinTarget?.id}
 }
}
