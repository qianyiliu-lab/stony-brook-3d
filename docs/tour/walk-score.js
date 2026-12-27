// West Campus Suite. Only the two playing or upcoming media elements can hold audio.
// Script evaluation is silent. Selecting a place never interrupts the current piece.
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
  if(/concert|staller|main-stage|theatre|apron/.test(place))return 'concert';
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
  const preferred=theme(lastView?.place()||'');
  const last=history.at(-1);
  if(available.includes(preferred)&&(!last||lastView?.place()!==current?.place))return preferred;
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
  if(output&&output.state!=='running')output.resume().catch(()=>{})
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
  item.id=id;item.place=lastView?.place()||'';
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
function stop(error=false){
  token++;running=false;notice=error?'error':'';
  if(starting&&starting!==current)release(starting);
  starting=null;
  retire(null,0);
  if(error){release(queued);queued=null;release(current);current=null}
  if(current){
    clearTimeout(current.stall);
    level(current,0,.046);
    const item=current;
    clearTimeout(item.timer);
    item.timer=setTimeout(()=>{if(!running&&item===current)item.audio.pause()},58)
  }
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
    failed.add(item.id);
    if(item===current)current=null;
    release(item);
    if(e.name==='NotAllowedError'||++retries>=3)return stop(true);
    return advance(skip)
  }finally{clearTimeout(timeout)}
  if(stamp!==token)return;
  starting=null;current=item;retries=0;
  const fresh=item!==previous;
  if(fresh){
    record(item.id);
    if(previous)retire(previous,skip ? .42 : pieces[previous.id][2])
  }
  level(item,gain,skip ? .38 : fresh ? .14 : .07);
  announce(!fresh||!previous||skip)
}
function advance(skip){
  if(starting)return;
  if(retiring)retire(null,0);
  let item=queued;queued=null;
  if(!item)item=prepare(choose());
  if(reusing&&current&&item){
    const id=item.id,slot=current;current=null;
    release(item);slot.audio.pause();clearTimeout(slot.timer);
    item=prepare(id,slot)
  }
  start(item,skip)
}
function toggle(view){
  lastView=view;
  if(running)return stop();
  engage();running=true;retries=0;failed.clear();
  if(current&&!current.audio.ended&&!current.audio.error)start(current,false);
  else advance(false)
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
    if(!current&&!notice)return;
    dock.hidden=false;hideLater()
  }
  const view={place,paint(show=false){
    const cn=zh(),track=pieces[current?.id],title=track?.[cn?1:0]||'';
    const text=notice?(cn?'音频不可用':'No audio'):running?(cn?'配乐 开':'Music on'):(cn?'配乐 关':'Music off');
    const label=running?(cn?'暂停配乐':'Pause music'):(cn?'播放配乐':'Play music');
    button.setAttribute('aria-pressed',String(running));
    button.setAttribute('aria-label',label+(title?' · '+title:''));
    button.title=notice?text:button.getAttribute('aria-label');
    if(hd)button.textContent=text;
    name.textContent=notice?(cn?'再试一次':'Try again'):title;
    dock.title=notice?name.textContent:((cn?'下一首':'Next piece')+' · '+title);
    dock.setAttribute('aria-label',dock.title);
    dock.disabled=!!starting;
    if(!running&&!notice)dock.hidden=true;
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
  dock.onclick=()=>{if(notice)toggle(view);else skip(view)};
  dock.onpointerleave=dock.onblur=hideLater;
  views.add(view);lastView=view;view.paint();
  const observe=new win.MutationObserver(()=>view.paint());
  observe.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  win.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    clearTimeout(hold);clearTimeout(clock);observe.disconnect();views.delete(view);
    if(lastView===view)lastView=[...views].at(-1)||null
  });
  return {refresh:()=>view.paint()}
}
window.addEventListener('pagehide',()=>{stop();current?.audio.pause()});
window.campusMusic={bind,get pianoTime(){
  if(!running||current?.id!=='concert'||current.audio.paused||current.audio.currentTime>=70)return -1;
  return current.audio.currentTime
}};
})();
