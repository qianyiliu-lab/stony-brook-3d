// West Campus Suite. Only the two playing or upcoming media elements can hold audio.
// Start after the opening view is ready. The concert hall can interrupt the walk once per visit.
(()=>{
'use strict';
if(window.frameElement?.id==='arrivalWindow')return;
if(window.frameElement?.id==='fullStage'&&parent.campusMusic){
  // The panorama stays mounted behind HD. Keep its transport and media clock.
  window.campusMusic=parent.campusMusic;
  return
}
const pieces={
  arch:['Through the Arch','穿过拱门',2.25],
  pond:['Ripples on Roth Pond','罗斯池的涟漪',1.22],
  grove:['Under the Oaks','橡树下的圆舞曲',0.79],
  page:['An Open Book','读到这一页',1.77],
  plaza:['Between Lectures','下课以后',2.45],
  dusk:['Last Light on the Lawn','草坪上的余晖',1.92],
  bricks:['Sunlit Bricks','阳光下的砖路',1.42],
  concert:['Staller Recital','斯托勒音乐厅',1.42]
};
const ids=Object.keys(pieces),key='sbu-west-campus-music-1';
// The solo is a location cue, never part of the shuffled outdoor playlist.
pieces.recital=['At the Grand','舞台上的独奏',1.75];
const mainStage=new Set(['main-stage','concert-shell','concert-grand','from-the-apron']);
const muteKey='sbu-walk-muted';
let enabled=true,waiting=false,inHall=false,soloDue=false,visited=false;
try{enabled=localStorage.getItem(muteKey)!=='1'}catch{}
const base=new URL('music/',document.currentScript.src);
const gain=.48,failed=new Set(),views=new Set();
let lastView=null,output=null,current=null,queued=null,starting=null,retiring=null;
let running=false,notice='',reusing=false,token=0,retries=0;
const saved=(()=>{
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
})();
const valid=a=>Array.isArray(a)?a.filter(id=>ids.includes(id)):[];
const history=valid(saved.history).slice(-24);
let remaining=[...new Set(valid(saved.remaining))];
if(!remaining.length)remaining=ids.slice();
function record(id){
  history.push(id);
  if(history.length>24)history.shift();
  remaining=remaining.filter(k=>k!==id);
  if(!remaining.length)remaining=ids.slice();
  try{localStorage.setItem(key,JSON.stringify({history,remaining}))}catch{}
}
function theme(place){
  // Leave the principal melody for the piano when arriving from the lobby.
  if(/concert|staller|main-stage|theatre|apron/.test(place))return 'bricks';
  if(/pond|goose|geese|mallard|flock|duck|water|hen$|brook|shore|lake/.test(place))return 'pond';
  if(/cloud|lawn|dusk|steps|reading-break/.test(place))return 'dusk';
  if(/deer|grove|forest|trees|apartments|east-walk/.test(place))return 'grove';
  if(/library|melville|isc|reading|books|mezzanine|study|galleria|s-1450/.test(place))return 'page';
  if(/sac|dining|market|fountain|plaza/.test(place))return 'plaza';
  if(/wang|zodiac|tower|jasmine|administration|brick|mall/.test(place))return 'bricks';
  return 'arch'
}
function choose(){
  const recent=history.slice(-5);
  let available=remaining.filter(k=>!failed.has(k)&&!recent.includes(k));
  // Network failures can exhaust a round. Avoid the last selection even then.
  if(!available.length)available=ids.filter(k=>!failed.has(k)&&!recent.includes(k));
  if(!available.length)available=ids.filter(k=>!failed.has(k)&&k!==history.at(-1));
  if(!available.length)return null;
  const place=lastView?.place()||'';
  if((!current||current.id==='recital'||/staller|theatre/.test(place))&&available.length>1){
    available=available.filter(id=>id!=='concert')
  }
  const preferred=theme(place);
  const last=history.at(-1);
  if(available.includes(preferred)&&(!last||place!==current?.place))return preferred;
  const prior=history.lastIndexOf(last,history.length-2);
  const previousFollower=prior<0?'':history[prior+1];
  const alternatives=available.filter(k=>k!==previousFollower);
  if(alternatives.length)available=alternatives;
  return available[Math.floor(Math.random()*available.length)]
}
function announce(show=false){
  for(const view of views)view.paint(show&&view===lastView)
}
function engage(){
  if(!output&&location.protocol!=='file:'){
    try{output=new (window.AudioContext||window.webkitAudioContext)()}catch{}
  }
  if(output&&output.state!=='running')output.resume().then(()=>{if(waiting&&enabled&&output.state==='running')begin(true)}).catch(()=>{})
}
function level(item,target,seconds=0){
  if(!item)return;
  if(!item.fader){
    const a=item.audio,from=a.volume,t=performance.now();
    clearInterval(item.ramp);
    if(!seconds||from===target){a.volume=target;return}
    item.ramp=setInterval(()=>{
      const step=Math.min(1,(performance.now()-t)/(1000*seconds));
      a.volume=from+step*(target-from);
      if(step===1)clearInterval(item.ramp)
    },25);
    return
  }
  const value=item.fader.gain,now=output.currentTime;
  value.cancelScheduledValues(now);
  value.setValueAtTime(seconds?value.value:target,now);
  if(seconds)value.linearRampToValueAtTime(target,now+seconds)
}
function release(item){
  if(!item)return;
  clearTimeout(item.timer);clearInterval(item.ramp);clearTimeout(item.stall);
  const a=item.audio;
  a.onwaiting=a.onplaying=a.onended=a.ontimeupdate=a.onerror=null;
  a.pause();
  a.removeAttribute('src');a.load();
  item.source?.disconnect();item.fader?.disconnect()
}
function retire(item,seconds){
  if(retiring)release(retiring);
  retiring=item;
  if(!item)return;
  level(item,0,seconds);
  item.timer=setTimeout(()=>{
    if(retiring===item){retiring=null;release(item)}
  },seconds*1000+60)
}
function prepare(id,slot=null){
  if(!id)return null;
  const item=slot||{audio:new Audio()};
  const a=item.audio;
  if(!slot&&output){
    try{
      item.fader=output.createGain();
      item.source=output.createMediaElementSource(a);
      item.source.connect(item.fader);item.fader.connect(output.destination)
    }catch{item.fader=null}
  }
  item.id=id;item.logged=false;item.place=lastView?.place()||'';
  level(item,0);
  a.preload='auto';
  a.loop=false;
  a.onended=()=>{if(item===current&&running&&!starting)advance(false)};
  a.ontimeupdate=()=>tick(item);
  // Keep a stalled connection from leaving a silent player switched on.
  a.onplaying=()=>clearTimeout(item.stall);
  a.onwaiting=()=>{
    if(item!==current||starting||!running)return;
    clearTimeout(item.stall);
    item.stall=setTimeout(()=>{
      if(item===current&&running&&!starting&&a.readyState<3)a.onerror()
    },18000)
  };
  a.onerror=()=>{
    if(item===queued){failed.add(item.id);queued=null;release(item)}
    else if(item===current&&running&&!starting){failed.add(item.id);advance(false)}
  };
  a.src=new URL(id+'.mp3',base).href;
  return item
}
function tick(item){
  if(!running||item!==current||starting||!Number.isFinite(item.audio.duration))return;
  const left=item.audio.duration-item.audio.currentTime;
  if(!queued&&left<(navigator.connection?.saveData?5:12)){
    retire(null,0);
    queued=prepare(choose())
  }
  if(queued&&!reusing&&left<=pieces[item.id][2]&&queued.audio.readyState>=2)advance(false)
}
function pauseSoon(item,seconds){
  clearTimeout(item.timer);clearTimeout(item.stall);
  level(item,0,seconds);
  item.timer=setTimeout(()=>{
    if(item===queued||item===current&&!running)item.audio.pause()
  },seconds*1000+15)
}
// Short, soft glass tones use the existing audio session and mute preference.
// Never open a new context for a stop request or play over a muted score.
const signals=new Set();
function busBell(kind){
  if(!enabled||!running||inHall||document.hidden||output?.state!=='running')return;
  const tones=kind==='arrival'?[659.255,493.883]:[783.991];
  try{
    for(const [i,hz] of tones.entries()){
      const t=output.currentTime+.015+i*.185;
      const tone=output.createOscillator(),gain=output.createGain();
      tone.type='sine';tone.frequency.value=hz;
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(.038,t+.018);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.65);
      tone.connect(gain);gain.connect(output.destination);signals.add(gain);
      tone.onended=()=>{signals.delete(gain);tone.disconnect();gain.disconnect()};
      tone.start(t);tone.stop(t+.68)
    }
  }catch{}
}
function stop(error=false){
  for(const bus of signals)bus.disconnect();
  signals.clear();
  token++;running=false;waiting=false;notice=error?'error':'';
  if(starting&&starting!==current)release(starting);
  starting=null;
  retire(null,0);
  if(error){release(queued);queued=null;release(current);current=null}
  if(current)pauseSoon(current,.046);
  if(queued&&!queued.audio.paused)pauseSoon(queued,.046);
  announce(error)
}
async function start(item,skip){
  if(!item)return stop(true);
  const previous=current,stamp=++token;
  starting=item;notice='';
  clearTimeout(item.timer);
  announce();
  let timeout;
  try{
    await Promise.race([item.audio.play(),new Promise((_,reject)=>{
      timeout=setTimeout(()=>reject(new Error('Audio did not start')),18000)
    })])
  }catch(e){
    if(stamp!==token)return;
    starting=null;
    if(e.name==='NotAllowedError'&&previous&&item!==previous&&!reusing){
      // Some mobile browsers allow only the element the visitor activated.
      // Let it finish, then load the next piece into the same element.
      reusing=true;queued=item;announce();
      if(previous.audio.ended||skip)advance(skip);
      return
    }
    if(item===current)current=null;
    const blocked=e.name==='NotAllowedError';
    if(blocked&&item.id==='recital'&&inHall)soloDue=true;
    if(!blocked)failed.add(item.id);
    release(item);
    if(blocked){
      // A fresh browser may require an actual interaction. Keep the selection armed.
      running=false;waiting=true;announce(true);return
    }
    if(++retries>=3)return stop(true);
    return advance(skip)
  }finally{clearTimeout(timeout)}
  if(stamp!==token)return;
  starting=null;current=item;retries=0;
  const fresh=item!==previous;
  if(fresh){
    if(item.id!=='recital'&&!item.logged){record(item.id);item.logged=true}
    if(previous){
      if(item.id==='recital'&&previous.id!=='concert'&&!previous.audio.error&&
         previous.audio.duration-previous.audio.currentTime>6){
        // Reserve the other element for the interrupted piece. No second download on exit.
        queued=previous;
        pauseSoon(previous,.83)
      }else retire(previous,skip ? .52 : pieces[previous.id][2])
    }
  }
  level(item,gain,item.id==='recital'&&fresh ? .24 : skip ? .41 : fresh ? .14 : .07);
  announce(!fresh||!previous||skip)
}
function advance(skip){
  if(starting)return;
  if(retiring)retire(null,0);
  let item=queued;queued=null;
  if(soloDue&&inHall){
    soloDue=false;
    if(item?.id!=='recital'){release(item);item=prepare('recital')}
  }
  if(!item)item=prepare(choose());
  if(reusing&&current&&item){
    const id=item.id,slot=current;current=null;
    release(item);slot.audio.pause();clearTimeout(slot.timer);
    item=prepare(id,slot)
  }
  start(item,skip)
}
function begin(gesture=false){
  if(!enabled||!visited||running)return;
  engage();
  if(!gesture&&output&&output.state!=='running'){
    waiting=true;announce(true);return
  }
  waiting=false;running=true;retries=0;failed.clear();
  if(current&&!current.audio.ended&&!current.audio.error&&!soloDue&&
     (current.id!=='recital'||inHall))start(current,false);
  else advance(false)
}
function toggle(view){
  lastView=view;
  enabled=visited?!(running||waiting):!enabled;
  try{if(enabled)localStorage.removeItem(muteKey);else localStorage.setItem(muteKey,'1')}catch{}
  if(!enabled)return stop();
  if(visited)begin(true);
  else{engage();announce()}
}
function arrive(view,inside=mainStage.has(view.place())){
  lastView=view;
  const first=!visited;
  visited=true;
  if(inside!==inHall){
    inHall=inside;
    soloDue=inside;
    // A location change supersedes an in-flight play request. A series of
    // camera cuts inside one room must not repeatedly restart the pianist.
    if(starting&&(inside||starting.id==='recital')){
      token++;
      if(starting!==current)release(starting);
      starting=null;
    }
    if(running){
      if(inside&&current?.id==='recital')soloDue=false;
      else if(inside||current?.id==='recital'||!current)advance(true);
      else announce()
    }else if(current?.id==='recital'&&!inside){
      release(current);current=queued?.logged?queued:null;
      if(current){clearTimeout(current.timer);current.audio.pause()}
      else release(queued);
      queued=null;announce()
    }
  }
  if(first&&enabled)begin()
}
function skip(view){
  if(starting)return;
  lastView=view;engage();running=true;retries=0;
  if(!current)failed.clear();
  if(current)clearTimeout(current.timer);
  advance(true)
}
const noteIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M8 16.5V6l12-3v11M8 9l12-3"/><ellipse cx="5.3" cy="17.4" rx="2.9" ry="2.35"/><ellipse cx="17.3" cy="14.4" rx="2.9" ry="2.35"/></svg>';
const nextIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="none"><path d="M5 4v16l11-8zm12 0h2v16h-2z"/></svg>';
function bind(button,place){
  const doc=button.ownerDocument,win=doc.defaultView,hd=!!doc.querySelector('#hud');
  const dock=doc.createElement('button'),name=doc.createElement('span');
  const host=doc.querySelector('#hud')||doc.querySelector('.screen')||doc.body;
  let clock;
  button.hidden=false;
  if(!hd)button.innerHTML=noteIcon;
  dock.type='button';dock.id='scoreNext';dock.hidden=true;
  dock.innerHTML=nextIcon;dock.prepend(name);host.appendChild(dock);
  const zh=()=>doc.documentElement.lang.startsWith('zh');
  function hideLater(){
    clearTimeout(clock);
    clock=setTimeout(()=>{
      if(doc.activeElement!==dock&&!dock.matches(':hover'))dock.hidden=true
    },6500)
  }
  function reveal(){
    if(!current&&!notice&&!waiting)return;
    dock.hidden=false;hideLater()
  }
  const view={place,paint(show=false){
    const cn=zh(),track=pieces[current?.id],title=track?.[cn?1:0]||'';
    const on=visited?running||waiting:enabled;
    const text=notice?(cn?'音频不可用':'No audio'):on?(cn?'配乐 开':'Music on'):(cn?'配乐 关':'Music off');
    const label=on&&!running?(cn?'配乐已开启，点此静音':'Music enabled, tap to mute'):
      running?(cn?'暂停配乐':'Pause music'):(cn?'播放配乐':'Play music');
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',label+(title?' · '+title:''));
    button.title=notice?text:button.getAttribute('aria-label');
    if(hd)button.textContent=text;
    name.textContent=waiting?(cn?'轻触画面播放配乐':'Tap the scene for music'):
      notice?(cn?'再试一次':'Try again'):title;
    dock.classList.toggle('listen',waiting);
    dock.title=notice||waiting?name.textContent:((cn?'下一首':'Next piece')+' · '+title);
    dock.setAttribute('aria-label',dock.title);
    dock.disabled=!!starting;
    if(!running&&!notice&&!waiting||starting&&!current)dock.hidden=true;
    else if(show)reveal()
  }};
  // On touch screens the temporary title can disappear before someone wants to skip.
  let hold,longPressed=false;
  button.addEventListener('pointerdown',e=>{
    clearTimeout(hold);longPressed=false;
    if(!running||starting||e.button!==0||!e.isPrimary)return;
    hold=setTimeout(()=>{if(running&&!starting){longPressed=true;skip(view)}},550)
  });
  for(const event of ['pointerup','pointercancel','pointerleave']){
    button.addEventListener(event,()=>clearTimeout(hold))
  }
  button.addEventListener('contextmenu',e=>{if(running)e.preventDefault()});
  button.onclick=e=>{
    if(longPressed&&e.detail){longPressed=false;return}
    toggle(view)
  };
  button.addEventListener('pointerenter',e=>{if(running&&e.pointerType==='mouse')reveal()});
  button.addEventListener('focus',()=>{if(running)reveal()});
  dock.onclick=()=>{if(waiting)begin(true);else if(notice)toggle(view);else skip(view)};
  const gestures=['pointerdown','pointerup','touchend','click','keydown'];
  const unlock=e=>{
    if(!enabled||!e.isTrusted||e.target?.closest?.('#sound,#scoreNext'))return;
    if(e.type==='keydown'&&(e.metaKey||e.altKey||e.ctrlKey||e.repeat))return;
    if(waiting){lastView=view;begin(true)}
    else if(!visited||output&&output.state!=='running')engage()
  };
  for(const event of gestures)doc.addEventListener(event,unlock,{capture:true,passive:true});
  dock.onpointerleave=dock.onblur=hideLater;
  views.add(view);if(!lastView)lastView=view;view.paint();
  const observe=new win.MutationObserver(()=>view.paint());
  observe.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  win.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    for(const event of gestures)doc.removeEventListener(event,unlock,true);
    clearTimeout(hold);clearTimeout(clock);observe.disconnect();views.delete(view);
    if(lastView===view)lastView=[...views].at(-1)||null
  });
  return {refresh:()=>view.paint(),arrive:inside=>arrive(view,inside)}
}
window.addEventListener('pagehide',()=>{stop();current?.audio.pause()});
window.addEventListener('pageshow',e=>{if(e.persisted&&enabled)begin()});
window.campusMusic={bind,busBell,get recital(){return current?.id==='recital'},get pianoTime(){
  if(!running||!current||current.audio.paused)return -1;
  if(current.id==='recital')return current.audio.currentTime;
  if(current.id!=='concert'||current.audio.currentTime>=70)return -1;
  return current.audio.currentTime
}};
})();
