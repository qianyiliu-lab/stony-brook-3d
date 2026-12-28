'use strict';
function campusRide({T,D,camera,step,choose,reset,arrive,prepare,photo,reduced}){
 const $=id=>document.getElementById(id),hud=$('hud'),ui=window.campusVisits,sim=D.shuttle;
 const place=()=>sim&&near?albumId(near):photo();
 const links=ui.links(hud,()=>pick(),()=>{prepare();ui.photos(place())});
 const albumId=s=>s.id===1?'sac':'bus-'+s.id;
 if(!sim){$('rideBus').hidden=true;return {place:photo,labels:links.labels,leave(){},scan(){},update(){},marker(){},locate(){}}}
 const {clock,routes,platforms,model}=sim;
 let riding=false,near=null,chosen='I',bell=false,view=0,rate=1,notify=0,booked=null;
 let yaw=0,pitch=0,scale=1,outer=1,initial=true,was=0,mark='';
 const v=(...args)=>new T.Vector3(...args),aim=v(),local=v(),offset=v();
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 hud.insertAdjacentHTML('beforeend',`
   <section id="atBus" hidden><div class="bayTitle"><b class="lineBadge"></b><span></span></div>
     <div><button id="boardBus"></button><button id="pickBus"></button></div>
   </section>
   <section id="onBus" hidden>
     <div class="rideInfo"><b class="lineBadge"></b><div aria-live="polite"><small id="rideState"></small><strong id="rideStop"></strong></div>
       <div class="planBox"><span id="rideDistance"></span><button id="ridePlan" aria-haspopup="dialog"></button></div></div>
     <div class="lineProgress"><i></i></div>
     <div class="rideActions"><button id="rideView"></button><button id="rideSpeed"></button>
       <button id="rideSkip"></button><button id="leaveBus"></button></div>
     <div id="rideHint"></div>
   </section>
   <span role="status" hidden id="busNote"></span>`);
 const wait=$('atBus'),ribbon=$('onBus'),board=$('boardBus'),leave=$('leaveBus'),meter=ribbon.querySelector('.lineProgress i');
 const note=s=>{const n=$('busNote');n.textContent=s;n.hidden=false;clearTimeout(notify);notify=setTimeout(()=>n.hidden=true,3300)};
 const flag=(el,line)=>{let b=el.querySelector('.lineBadge');b.textContent=line;b.className='lineBadge '+line};
 const displayName=s=>s.id===1?ui.stopName(s.key[0]):s.label;
 function pick(line=near?.key[0]||chosen,stop=near?.id||1){
    if(riding)return;
    prepare();
    ui.pick({line,stop,lines:routes,choose:visit})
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
    board.disabled=available&&!clock.open;
    board.textContent=available?(clock.open?choose('Board','上车'):choose('Doors moving…','车门开合中…')):choose('Call bus','叫车到站');
    $('pickBus').textContent=choose('Routes','换线路');
 }
 function visit(line,id){
    const s=routes[line]?.stops.find(p=>p.id===id);
    if(!s)return false;
    prepare();clearRide();
    if(!curb(s)){note(choose('No clear space at this stop. Try another stop.','此站台暂时没有落脚位置，请选择另一个站。'));return false}
    chosen=line;clock.arrive(routes[line],s.index,72);booked=s.key;
    showWait(s);return true
 }
 function locate(id){
    const m=/^bus-([IO])-(\d+)$/.exec(id);
    if(m)return visit(m[1],Number(m[2]));
    if(id==='bus'){if(visit('I',1)){pick();return true}}
    return false;
 }
 function clearNote(){clearTimeout(notify);$('busNote').hidden=true}
 function clearRide(){
    clearNote();
    if(booked&&clock.open)clock.departIn(5.3);
    if(riding){riding=false;ribbon.hidden=true;hud.classList.remove('aboard');reset()}
    bell=false;showWait(null);booked=null;
 }
 function stand(){
    if(!riding||!clock.open)return;
    const s=clock.current;
    if(!curb(s,true)){
      bell=false;note(choose('No clear landing. Choose the next stop.','此处没有安全落脚位置，请选择下一站。'));return;
    }
    clearRide();clock.departIn(6.3);showWait(s);
    note(choose('Off at ','已下车 · ')+displayName(s));
 }
 function look(i){
   view=i;initial=true;
   yaw=i===1?1.116:i===0?.197:0;
   pitch=i===0?-.055:i===1?-.04:.0;scale=1;outer=1;mark='';
 }
 function boardHere(){
    if(!near||riding||!clock.line.onPlatform(near,camera.position.x,camera.position.z))return;
    if(clock.current.key!==near.key||!clock.inBay)return visit(near.key[0],near.id);
    if(!clock.open)return;
    prepare();reset();clearNote();booked=null;
    riding=true;bell=false;rate=1;clock.departIn(2.75);
    showWait(null);hud.classList.add('aboard');ribbon.hidden=false;
    flag(ribbon,clock.line.id);ribbon.style.setProperty('--ride',clock.line.id==='I'?'#f3c45b':'#65dab0');
    look(0);texts(true);
 }
 function texts(force){
    const open=clock.open,here=clock.inBay,opening=here&&!open&&clock.hold>1.12,stop=here?clock.current:clock.next;
    const s=stop.key+'-'+[view,bell?.key,rate,open,here,opening].join();
    if(force||mark!==s){
      mark=s;
      $('rideState').textContent=ui.title(clock.line.id)+'   ·   '+(here?choose('At stop','已到站'):choose('Next','下一站'));
      $('rideStop').textContent=displayName(stop);
      $('rideView').textContent=[choose('Window','看侧窗'),choose('Chase','跟车视角'),choose('Front','回车内')][view];
      $('rideView').title=choose('Change view','切换视角');
      $('rideSpeed').textContent=rate+'×';$('rideSpeed').ariaLabel=choose('Speed','行车速度')+' '+rate+'×';
      $('ridePlan').textContent=bell?choose('Change ▾','更改站点 ▾'):choose('Get off at ▾','选下车站 ▾');
      $('rideSkip').textContent=bell?choose('Fast-forward','快进到站'):choose('Next stop ↠','快进到站');
      leave.textContent=open?choose('Step off','现在下车'):bell?choose('Cancel stop','取消预约'):opening?choose('Get off here','本站下车'):choose('Request stop','下站下车');
      leave.setAttribute('aria-pressed',String(!!bell&&!open));leave.classList.toggle('canLeave',open);
      $('rideHint').textContent=bell?choose('Getting off at ','将自动下车 · ')+displayName(bell):
        choose('Drag to look around · Double-tap to reset','拖动环顾 · 双击恢复视角');
    }
    const caption=here?Math.max(0,Math.ceil(clock.hold))+' s':Math.max(1,Math.round(clock.distance))+' m';
    if($('rideDistance').textContent!==caption)$('rideDistance').textContent=caption;
    meter.style.transform='scaleX('+(here?clock.hold/clock.total:clamp(clock.progress,0,1))+')';
 }
 function wantOff(){
    if(!riding)return;
    if(clock.open){stand();return}
    bell=bell?false:clock.inBay&&clock.hold>1.12?clock.current:clock.next;texts(true)
 }
 $('ridePlan').onclick=()=>{
    if(!riding)return;
    prepare();ui.pick({line:clock.line.id,stop:(bell||clock.next).id,lines:routes,onboard:true,
      choose:(k,id)=>{
        if(!riding||k!==clock.line.id)return;
        const dest=clock.line.stops.find(s=>s.id===id);if(!dest)return;
        if(dest===clock.current&&clock.open){stand();return}
        bell=dest;texts(true)
      }})
 };
 board.onclick=boardHere;$('pickBus').onclick=()=>pick();
 $('rideView').onclick=()=>look((view+1)%3);
 $('rideSpeed').onclick=()=>{rate=rate===1?2:rate===2?4:1;texts(true)};
 $('rideSkip').onclick=()=>{
    if(bell===clock.current&&clock.inBay&&clock.hold>1.12)return;
    clock.skip(bell||clock.next);initial=true;texts(true)
 };
 leave.onclick=wantOff;
 function drag(x,y){
    if(view===2){yaw-=x*.005;pitch=clamp(pitch+y*.003,-.125,.58)}
    else{yaw-=x*.0042;pitch=clamp(pitch+y*.0036,-1.24,1.24)}
 }
 function zoom(amount){scale=clamp(scale+amount,.73,1.84)}
 function cameraSeat(dt){
    const {bus}=model;
    const mobile=camera.aspect<.81;
    model.sync(clock,night,true);
    if(view===2){
      const behind=clock.line.at(clock.d-12);
      const f=offset.set(bus.position.x-behind[0],0,bus.position.z-behind[1]).normalize();
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const u=f.x*c-f.z*s,w=f.z*c+f.x*s;
      const h=4.65+pitch*14;
      let reach=mobile?15:13;
      // Trace the view through the same spatial bins as the walk. On a bend,
      // fall back towards the roof instead of placing the lens in a trunk.
      const bx=bus.position.x,bz=bus.position.z;
      for(;reach>6.6;reach-=1){
        const a=bx-u*reach,b=bz-w*reach;
        if(D.walkData?.clearView?.(bx,bz,a,b,.87)!==false && !D.walkData?.staticObstacle?.(a,b))break
      }
      const ratio=reach/(mobile?15:13);
      outer=initial?ratio:Math.min(outer+(ratio-outer)*(1-Math.exp(-dt*4)),ratio);
      const length=(mobile?15:13)*outer;
      const x=bx-u*length,z=bz-w*length;
      camera.position.set(x,Math.max(bus.position.y+h+(1-outer)*3,D.outdoorY(x,z)+3.62),z);
      aim.copy(bus.position).addScaledVector(f,1.66);aim.y+=1.8;
    }else{
      // Remain fixed to the vehicle, including road grade and crossfall.
      if(view===1)local.set(.883,1.814,.733);
      else local.set(1.432,1.865,.155);
      camera.position.copy(local).applyQuaternion(bus.quaternion).add(bus.position);
      aim.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch));
      aim.applyQuaternion(bus.quaternion).add(camera.position);
    }
    const fov=(view===2?(mobile?69:51):view===1?(mobile?77:69):(mobile?83:73))/scale;
    if(camera.fov!==fov||camera.near!==.043){camera.near=.043;camera.fov=fov;camera.updateProjectionMatrix()}
    camera.lookAt(aim);initial=false
 }
 const frame=window.frameElement?.id==='fullStage'?window.frameElement:null;
 function update(dt,dx,dz,walker){
    const frozen=document.hidden||frame&&!frame.classList.contains('active')||$('loopPick')?.open||$('memories')?.open;
    const waiting=!riding&&walker&&!walker.id&&!clock.inBay&&sim.yieldsTo(walker.x,walker.z);
    if(!frozen&&!waiting)clock.tick(dt*(riding&&!clock.inBay?rate:1));
    if(frozen&&riding){cameraSeat(0);return}
    if(!riding)return;
    if(bell===clock.current&&clock.open){stand();return}
    if(dx||dz)drag(dx*dt*216,-dz*dt*166);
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
    if(booked&&booked!==stop?.key){if(clock.open)clock.departIn(5.3);booked=null}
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
   c.restore();
 }
 function key(k,e){
   if(!riding)return false;
   if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d','h','l'].includes(k))return false;
   if(!e.repeat){
     if(k==='v')look((view+1)%3);
     if(k==='n')$('rideSkip').click();
     if(k==='escape'||k==='f')wantOff();
   }
   return true
 }
 function labels(){links.labels();if(riding)texts(true);else showWait(near)}
 return {get riding(){return riding},get nearby(){return near},get view(){return view},get request(){return !!bell},get target(){return bell||null},get rate(){return rate},
    place,visit,pick,locate,labels,leave:clearRide,scan,update,drag,zoom,key,restore:()=>look(view),marker};
}
