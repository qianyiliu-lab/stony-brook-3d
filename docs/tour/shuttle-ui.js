'use strict';
function campusRide({T,D,camera,step,choose,reset,arrive,prepare,photo,reduced,dissolve}){
 const $=id=>document.getElementById(id),hud=$('hud'),ui=window.campusVisits,sim=D.shuttle;
 const place=()=>sim&&near?albumId(near):photo();
 const links=ui.links(hud,()=>pick(),()=>{prepare();ui.photos(place())});
 const albumId=s=>s.id===1?'sac':'bus-'+s.id;
 if(!sim){$('rideBus').hidden=true;return {place:photo,labels:links.labels,leave(){},scan(){},update(){},marker(){},locate(){}}}
 const {clock,routes,platforms,model}=sim;
 const frame=window.frameElement?.id==='fullStage'?window.frameElement:null;
 let riding=false,near=null,chosen='I',bell=null,view=0,rate=1,notify=0,booked=null,planned=null;
 let yaw=0,pitch=0,scale=1,outer=1,initial=true,was='',mark='',goalYaw=0,goalPitch=0,goalScale=1;
 let paused=false,folded=false,atOrigin=false,signalled=false,aimHeight=0,lead=0,hill=0,lastText=0;
 const v=(...args)=>new T.Vector3(...args),aim=v(),local=v(),offset=v(),facing=v(),tail=v();
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const smooth=(a,b,dt,k)=>initial?b:a+(b-a)*(1-Math.exp(-dt*k));
 const set=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 const icon=d=>'<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
 const film=icon('<path d="M4 5h11v14H4zM15 10l6-4v12l-6-4Z"/>');
 const foldIcon=icon('<path d="M5 9l7 7 7-7"/>');
 const playIcon=icon('<path fill="currentColor" d="M7 4l12 8-12 8Z"/>');
 const pauseIcon=icon('<path stroke-width="4" d="M8 5v14m8-14v14"/>');
 hud.insertAdjacentHTML('beforeend',`
   <section id="atBus" hidden><div class="bayTitle"><b class="lineBadge"></b><span></span></div>
     <small id="bayPlan" hidden></small>
     <div><button id="boardBus"></button><button id="pickBus"></button></div>
   </section>
   <section id="onBus" hidden>
     <div class="rideInfo"><b class="lineBadge"></b><div class="rideWhere"><small id="rideState"></small><strong id="rideStop" aria-live="polite"></strong></div>
       <div class="planBox"><span id="rideDistance"></span><button id="ridePlan" aria-haspopup="dialog"></button>
         <button id="rideFold" aria-expanded="true">${foldIcon}</button></div></div>
     <div class="lineProgress"><i></i></div>
     <div id="rideHint"></div>
     <div class="rideActions"><button id="rideView" aria-expanded="false" aria-controls="rideCameras">${film}<span></span></button>
       <button id="ridePause" aria-pressed="false"></button><button id="rideSpeed"></button>
       <button id="rideSkip"></button><button id="leaveBus"></button></div>
     <div id="rideCameras" hidden></div>
   </section>
   <span role="status" hidden id="busNote"></span>`);
 const wait=$('atBus'),ribbon=$('onBus'),board=$('boardBus'),leave=$('leaveBus'),meter=ribbon.querySelector('.lineProgress i');
 const views=$('rideCameras'),viewBtn=$('rideView'),pause=$('ridePause'),fold=$('rideFold'),plan=$('ridePlan'),skip=$('rideSkip');
 const viewNames=()=>[choose('Front','前排'),choose('Right','右窗'),choose('Chase','跟拍'),choose('Left','左窗'),choose('Cabin','车厢')];
 const note=(s,ms=2450)=>{const n=$('busNote');n.textContent=s;n.hidden=false;clearTimeout(notify);notify=setTimeout(()=>n.hidden=true,ms)};
 const flag=(el,line)=>{let b=el.querySelector('.lineBadge');b.textContent=line;b.className='lineBadge '+line};
 const displayName=s=>s.id===1?ui.stopName(s.key[0]):s.label;
 function pick(line=near?.key[0]||chosen,stop=near?.id||1){
    if(riding)return;
    prepare();
    const pos=camera.position;
    const origin=near||pos.y-D.outdoorY(pos.x,pos.z)>45?null:[pos.x,pos.z];
    ui.pick({line,stop,to:planned?.id,lines:routes,origin,choose:visit})
 }
 function curb(s,exit=false){
    const {x,z,tx,tz}=s.pose,[a,b]=s.pad;
    const forward=exit?.49:-1.08,out=exit?-.19:1.03;
    const tries=[[forward,out],[0,.13],[-.7,.12],[.24,.56],[.56,.25],[-1,.54]];
    for(const [u,w] of tries){
      const X=a+tx*u-tz*w,Z=b+tz*u+tx*w;
      const q=step.locate(X,Z,D.outdoorY(X,Z));
      if(!q||q.id||!clock.line.onPlatform(s,X,Z))continue;
      const target=exit?[x+tx*9.5-tz*2.56,z+tz*9.5+tx*2.56]:[x+tx*3.79,z+tz*3.79];
      arrive({...q,x:X,z:Z},target,s,exit);return true;
    }
    return false
 }
 function showWait(s){
    near=s;
    const key=s?.key;
    const ok=!!s&&!riding;
    hud.classList.toggle('atPlatform',ok);wait.hidden=!ok;
    if(!ok)return;
    const available=clock.current.key===key && clock.inBay;
    flag(wait,key[0]);wait.querySelector('span').textContent=displayName(s);
    $('bayPlan').hidden=!planned;
    if(planned)set($('bayPlan'),choose('To ','前往 ')+displayName(planned));
    board.disabled=available&&!clock.open;
    board.textContent=available?(clock.open?choose('Board','上车'):choose('Doors moving…','车门开合中…')):choose('Call bus','叫车到站');
    board.title=available&&clock.open?choose('Board here or tap the open front door','点此上车，也可直接点敞开的前门'):board.textContent;
    $('pickBus').textContent=choose('Plan ride','选站');
 }
 function visit(line,id,to=0,now=false){
    const s=routes[line]?.stops.find(p=>p.id===id);
    if(!s)return false;
    prepare();clearRide();
    if(!curb(s)){note(choose('No clear space at this stop. Try another stop.','此站台暂时没有落脚位置，请选择另一个站。'));return false}
    chosen=line;clock.arrive(routes[line],s.index,72);booked=s.key;
    planned=routes[line].stops.find(p=>p.id===to&&p!==s)||null;
    showWait(s);
    if(now)boardHere(false);
    return true
 }
 function locate(id){
    const q=ui.parseRide(id);
    if(!q)return false;
    if(id==='bus'){if(visit('I',1)){pick();return true}return false}
    return visit(q.line,q.stop,q.to,q.board)
 }
 function clearNote(){clearTimeout(notify);$('busNote').hidden=true}
 function clearRide(){
    clearNote();
    if(booked&&clock.open)clock.departIn(5.3);
    if(riding){
      riding=false;ribbon.hidden=true;hud.classList.remove('aboard','rideFolded');
      cameras(false);reset();
      const map=$('map');map.setAttribute('role','img');map.removeAttribute('tabindex');map.removeAttribute('title');
      map.ariaLabel=choose('Campus map. Click to visit an area.','校园鸟瞰图，点击可前往该区域')
    }
    bell=planned=null;paused=folded=atOrigin=signalled=false;showWait(null);booked=null;
 }
 function stand(){
    if(!riding||!clock.open)return;
    const s=clock.current;
    dissolve?.();
    if(!curb(s,true)){
      bell=null;note(choose('No clear landing. Choose the next stop.','此处没有安全落脚位置，请选择下一站。'));return;
    }
    clearRide();clock.departIn(6.3);showWait(s);
    note(choose('Off at ','已下车 · ')+displayName(s));
 }
 function look(i,blend=true){
   if(blend&&view!==i)dissolve?.();
   view=i;initial=true;
   goalYaw=yaw=[-.079,1.19,0,-1.18,.092][i];
   goalPitch=pitch=[-.036,-.025,0,-.025,-.062][i];
   goalScale=scale=1;outer=1;mark='';
   cameras(false)
 }
 function boardHere(blend=true){
    if(!near||riding||!clock.line.onPlatform(near,camera.position.x,camera.position.z))return;
    if(clock.current.key!==near.key||!clock.inBay)return visit(near.key[0],near.id,planned?.id);
    if(!clock.open)return;
    if(blend)dissolve?.();
    prepare();reset();clearNote();booked=null;
    riding=true;bell=planned;planned=null;rate=1;paused=false;folded=false;signalled=false;atOrigin=true;
    clock.departIn(ShuttleClock.boardTime);
    showWait(null);hud.classList.add('aboard');ribbon.hidden=false;
    flag(ribbon,clock.line.id);ribbon.style.setProperty('--ride',clock.line.id==='I'?'#f3c45b':'#65dab0');
    look(view,false);texts(true);
 }
 function cameras(open){
    views.hidden=!open;
    viewBtn.setAttribute('aria-expanded',String(open))
 }
 function foldPanel(state){
    folded=state;cameras(false);hud.classList.toggle('rideFolded',folded);
    texts(true)
 }
 function setPause(value){
    paused=value;cameras(false);texts(true)
 }
 function updatePlan(stop){
    bell=stop||null;signalled=false;clearNote();texts(true)
 }
 function texts(force){
    const open=clock.open,here=clock.inBay,opening=here&&!open&&clock.hold>1.12;
    const ready=here&&!atOrigin&&(open||opening);
    const stop=here&&!atOrigin?clock.current:clock.next;
    const key=stop.key+'-'+[view,bell?.key,rate,open,here,opening,paused,atOrigin,folded].join();
    const changed=force||key!==mark;
    if(changed){
      mark=key;
      const state=paused?choose('Paused','已暂停'):
        atOrigin?choose('Next','下一站'):ready?choose('At stop','已到站'):
        here?choose('Departing','即将发车'):choose('Next','下一站');
      set($('rideState'),ui.title(clock.line.id)+' · '+state);
      set($('rideStop'),displayName(stop));
      const names=viewNames();
      set(viewBtn.querySelector('span'),names[view]);
      viewBtn.title=viewBtn.ariaLabel=choose('Change view','切换视角')+' · '+names[view]+' (V)';
      for(let i=0;i<names.length;i++){
         const b=views.children[i];set(b,names[i]);b.setAttribute('aria-pressed',String(view===i))
      }
      set($('rideSpeed'),rate+'×');$('rideSpeed').title=$('rideSpeed').ariaLabel=choose('Speed','行车速度')+' '+rate+'×';
      pause.setAttribute('aria-pressed',String(paused));
      pause.title=pause.ariaLabel=(paused?choose('Resume ride','继续行驶'):choose('Pause ride','暂停行驶'))+' (P)';
      pause.innerHTML=paused?playIcon:pauseIcon;
      fold.title=fold.ariaLabel=folded?choose('Show controls','展开乘车面板'):choose('Minimize controls','收起乘车面板');
      fold.setAttribute('aria-expanded',String(!folded));
      set(plan,bell?choose('Change','改站'):choose('Get off at','选下车站'));
      const map=$('map');map.tabIndex=0;map.setAttribute('role','button');
      map.title=map.ariaLabel=choose('View route and choose your stop','查看线路并选择下车站');
      plan.title=plan.ariaLabel=bell?choose('Change destination · ','更改下车站 · ')+displayName(bell):choose('Choose where to get off','选择下车站');
      set(skip,bell?choose('Skip ahead','快进到站'):choose('Next stop','快进一站'));
      skip.title=skip.ariaLabel=choose('Fast-forward to ','快进至 ')+displayName(bell||clock.next)+' (N)';
      set(leave,open?choose('Step off','现在下车'):bell?choose('Cancel stop','取消预约'):opening?choose('Get off here','本站下车'):choose('Request stop','下站下车'));
      leave.setAttribute('aria-pressed',String(!!bell&&!open));leave.classList.toggle('canLeave',open);
    }
    const now=performance.now();
    if(changed||now-lastText>140){
      lastText=now;
      const caption=here&&!atOrigin?Math.ceil(clock.hold)+' s':ui.distance(clock.distance);
      set($('rideDistance'),caption);
      let detail;
      if(bell){
        const t=clock.line.travel(clock.current,bell,rate,clock);
        detail=bell===clock.current&&here?choose('Opening doors…','正在开门…'):
          choose('Off at ','下车 · ')+displayName(bell)+'  ·  '+t.count+choose(t.count===1?' stop':' stops',' 站')+'  ·  '+choose('~','约 ')+ui.duration(t.seconds)
      }else if(atOrigin)detail=choose('Leaving ','即将出发 · ')+displayName(clock.current);
      else if(here)detail=choose('Next · ','下一站 · ')+displayName(clock.next);
      else detail=choose('Then · ','再下一站 · ')+displayName(clock.line.stops[(clock.nextIndex+1)%clock.line.stops.length]);
      set($('rideHint'),detail);
    }
    meter.style.transform='scaleX('+(here&&!atOrigin?clock.hold/clock.total:clamp(clock.progress,0,1))+')';
 }
 function wantOff(){
    if(!riding)return;
    if(clock.open){stand();return}
    const request=bell?null:clock.inBay&&clock.hold>1.12?clock.current:clock.next;
    updatePlan(request);
    if(request)window.campusMusic?.busBell?.('request')
 }
 plan.onclick=()=>{
    if(!riding)return;
    cameras(false);prepare();ui.pick({line:clock.line.id,to:bell?.id,clock,rate,lines:routes,
      choose:(k,from,id)=>{
        if(!riding||k!==clock.line.id)return;
        updatePlan(clock.line.stops.find(s=>s.id===id));
        if(bell)window.campusMusic?.busBell?.('request')
      }})
 };
 board.onclick=()=>boardHere();$('pickBus').onclick=()=>pick();
 for(const [i,name] of viewNames().entries()){
    const b=document.createElement('button');
    b.dataset.camera=i;b.textContent=name;
    b.onclick=()=>{look(i);texts(true);viewBtn.focus({preventScroll:true})};views.append(b)
 }
 viewBtn.onclick=()=>cameras(views.hidden);
 pause.onclick=()=>setPause(!paused);fold.onclick=()=>foldPanel(!folded);
 $('rideSpeed').onclick=()=>{rate=rate===1?2:rate===2?4:1;cameras(false);texts(true)};
 skip.onclick=()=>{
    if(!riding||bell===clock.current&&clock.inBay)return;
    if(clock.inBay||bell&&bell!==clock.next||clock.distance>17)dissolve?.();
    paused=false;atOrigin=false;cameras(false);
    clock.skip(bell||clock.next);initial=true;texts(true)
 };
 leave.onclick=()=>{cameras(false);wantOff()};
 document.addEventListener('pointerdown',e=>{if(!views.hidden&&!ribbon.contains(e.target))cameras(false)});
 // Check the physical doorway in coach coordinates, including the road
 // slope. A tap on glass elsewhere, a drag or a pinch must never board.
 function doorHit(clientX,clientY){
    if(!near||riding||!clock.open||near!==clock.current||!model.bus.visible)return false;
    const rect=$('view').getBoundingClientRect(),{bus}=model;
    const inverse=bus.quaternion.clone().invert();
    const origin=v().copy(camera.position).sub(bus.position).applyQuaternion(inverse);
    const ray=v((clientX-rect.left)*2/rect.width-1,1-(clientY-rect.top)*2/rect.height,.5)
        .unproject(camera).sub(camera.position).normalize().applyQuaternion(inverse);
    if(origin.z<1.25||ray.z>-.01)return false;
    origin.addScaledVector(ray,(1.2-origin.z)/ray.z);
    return origin.x>=3.32&&origin.x<=4.6&&origin.y>=.53&&origin.y<=2.55
 }
 function tapDoor(x,y){
    if(!doorHit(x,y))return false;
    boardHere();return riding
 }
 function drag(x,y){
    const zoom=1/Math.max(1,scale);
    if(view===2){goalYaw-=x*.0045*zoom;goalPitch=clamp(goalPitch+y*.003*zoom,-.092,.54)}
    else{goalYaw-=x*.0041*zoom;goalPitch=clamp(goalPitch+y*.0034*zoom,-1.17,1.17)}
 }
 function zoom(amount){goalScale=clamp(goalScale+amount,.76,1.8)}
 function cameraSeat(dt){
    const {bus}=model;
    const mobile=camera.aspect<.81;
    model.sync(clock,night,true);
    // Exponential input filtering is independent of frame rate. The camera
    // anchor follows the coach exactly so it cannot slide through the glass.
    const ease=reduced?1:1-Math.exp(-dt*19);
    yaw+=(goalYaw-yaw)*ease;pitch+=(goalPitch-pitch)*ease;scale+=(goalScale-scale)*ease;
    if(Math.abs(goalScale-scale)<.00035)scale=goalScale;
    if(view===2){
      const behind=clock.line.at(clock.d-11),bx=bus.position.x,bz=bus.position.z;
      offset.set(bx-behind[0],0,bz-behind[1]).normalize();
      if(initial)tail.copy(offset);
      else tail.lerp(offset,1-Math.exp(-dt*8.4)).normalize();
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const u=tail.x*c-tail.z*s,w=tail.z*c+tail.x*s;
      const h=4.95+pitch*14;
      const full=mobile?15.65:13.85;
      let reach=full;
      for(;reach>7;reach-=.72){
        const a=bx-u*reach,b=bz-w*reach;
        if(D.walkData?.clearView?.(bx,bz,a,b,.87)!==false&&!D.walkData?.staticObstacle?.(a,b))break
      }
      // Pull in for obstructions straight away. Travel out more gradually to
      // keep the camera from pumping between closely spaced roadside trees.
      const ratio=reach/full;
      outer=Math.min(smooth(outer,ratio,dt,3.3),ratio);
      const length=full*outer;
      const x=bx-u*length,z=bz-w*length;
      aimHeight=smooth(aimHeight,bus.position.y,dt,9);
      camera.position.set(x,Math.max(aimHeight+h+(1-outer)*4,D.outdoorY(x,z)+3.7),z);
      aim.copy(bus.position).addScaledVector(tail,1.2);aim.y=aimHeight+1.65;
    }else{
      // Passenger eyepoints between the pillars. The front camera looks
      // through the right windscreen, clear of the farebox and centre post.
      if(view===0)local.set(3.88,1.936,.533);
      else if(view===1)local.set(.936,1.838,.795);
      else if(view===3)local.set(.753,1.823,-.763);
      else local.set(1.426,1.872,.09);
      camera.position.copy(local).applyQuaternion(bus.quaternion).add(bus.position);
      facing.set(1,0,0).applyQuaternion(bus.quaternion);
      const road=Math.atan2(facing.z,facing.x);
      let anticipate=0;
      if(!reduced&&clock.v>.1&&(view===0||view===4)){
        // A passenger looks a little way through a bend before the bus
        // turns. Ease out as the coach brakes, without leaning the horizon.
        const ahead=clock.line.pose(clock.d+Math.min(6,clock.v*.74));
        const bend=Math.atan2(facing.x*ahead.tz-facing.z*ahead.tx,facing.x*ahead.tx+facing.z*ahead.tz);
        anticipate=clamp(bend*.31,-.106,.106)
      }
      lead=smooth(lead,anticipate,dt,6.4);
      hill=smooth(hill,Math.asin(facing.y),dt,5.5);
      const pan=road+yaw+lead,tilt=pitch+hill*Math.cos(yaw)*.69;
      aim.set(Math.cos(pan)*Math.cos(tilt),Math.sin(tilt),Math.sin(pan)*Math.cos(tilt)).add(camera.position)
    }
    const base=[mobile?74:64,mobile?77:67,mobile?67:50,mobile?77:67,mobile?82:72][view];
    const fov=clamp(base/scale,32,96);
    if(camera.fov!==fov||camera.near!==.043){camera.near=.043;camera.fov=fov;camera.updateProjectionMatrix()}
    camera.lookAt(aim);initial=false
 }
 function update(dt,dx,dz,walker){
    const frozen=document.hidden||frame&&!frame.classList.contains('active')||$('loopPick')?.open||$('memories')?.open;
    const waiting=!riding&&walker&&!walker.id&&!clock.inBay&&sim.yieldsTo(walker.x,walker.z);
    if(!frozen&&!waiting&&!paused)clock.tick(dt,riding?rate:1);
    if(!riding)return;
    if(frozen){cameraSeat(0);return}
    if(!clock.inBay)atOrigin=false;
    if(bell===clock.current&&clock.open){stand();return}
    if(!paused&&!signalled&&bell===clock.next&&!clock.inBay&&clock.distance<44){
      signalled=true;
      note(choose('Arriving at ','即将到站 · ')+displayName(bell),2700);
      window.campusMusic?.busBell?.('arrival')
    }
    if(dx||dz)drag(-dx*dt*216,dz*dt*166);
    cameraSeat(dt);texts()
 }
 function scan(anchor){
    if(riding)return;
    let stop=null;
    if(anchor&&!anchor.id){
      const {x,z}=anchor;
      for(const p of platforms){
        if(Math.abs(x-p.pad[0])>9||Math.abs(z-p.pad[1])>9)continue;
        if(clock.line.onPlatform(p,x,z)){
          const k=p.id>=4&&p.id<=8?chosen:p.key[0];
          stop=routes[k].stops.find(s=>s.id===p.id);break;
        }
      }
    }
    if(booked&&booked!==stop?.key){if(clock.open)clock.departIn(5.3);booked=planned=null}
    if(!near&&!stop)return;
    const state=(stop?.key||'')+clock.open+clock.inBay+clock.current.key;
    if(state!==was||near!==stop){was=state;showWait(stop)}
 }
 function marker(c,x,z,s,q){
   if(!near&&!riding)return;
   const line=riding?clock.line:routes[near.key[0]],path=line.data.line;
   c.save();c.beginPath();c.strokeStyle=line.id==='I'?'#ffd04d':'#5ce1a4';c.lineWidth=3.8;
   for(let i=0;i<path.length;i+=10)c.lineTo((path[i]-x)*s,(path[i+1]-z)*q);
   c.closePath();c.stroke();c.fillStyle='#fffcf0';
   for(const p of line.stops){c.beginPath();c.arc((p.pad[0]-x)*s,(p.pad[1]-z)*q,3.9,0,Math.PI*2);c.fill()}
   const dest=bell||planned;
   if(dest){
     c.beginPath();c.arc((dest.pad[0]-x)*s,(dest.pad[1]-z)*q,10,0,Math.PI*2);
     c.fillStyle='#ffda84';c.fill();c.lineWidth=3;c.strokeStyle='#102839';c.stroke();
   }
   c.restore();
 }
 function key(k,e){
   if(!riding)return false;
   if(e.target===$('map')&&(k==='enter'||k===' ')){
     e.preventDefault();if(!e.repeat)plan.click();return true
   }
   if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d','h','l'].includes(k))return false;
   if(!e.repeat){
     if(k==='v')look((view+1)%5);
     if(['1','2','3','4','5'].includes(k))look(Number(k)-1);
     if(k==='n')skip.click();
     if(k==='p'||k===' '){e.preventDefault();setPause(!paused)}
     if(k==='m')plan.click();
     if(k==='f')wantOff();
     if(k==='escape'){if(!views.hidden)cameras(false);else foldPanel(!folded)}
   }
   return true
 }
 function labels(){links.labels();if(riding)texts(true);else showWait(near)}
 return {get riding(){return riding},get nearby(){return near},get view(){return view},get request(){return !!bell},get target(){return bell||planned},get rate(){return rate},get paused(){return paused},
    place,visit,pick,locate,labels,leave:clearRide,scan,update,drag,zoom,key,doorHit,tapDoor,restore:()=>look(view,false),marker};
}
