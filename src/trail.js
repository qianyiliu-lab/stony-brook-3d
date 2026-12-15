// The camera faces dry, reachable ground. The regular landmark views remain independent.
function trail(views,toView,goWalk){
 const $=id=>document.getElementById(id);
 const checkpoints=[
  {id:1,from:[142,23],x:123.6,z:36.24,rise:.55,hint:'走近喷泉，看看水弧与落叶。'},
  {id:2,from:[37.309,29.319],x:40.703,z:7.879,rise:1.36,hint:'从南广场步入图书馆长廊。'},
  {id:3,from:[133.525,-32.609],x:137.726,z:-59.151,rise:-2.51,hint:'沿草坪阶梯走向艺术中心。'},
  {id:4,from:[267.2,-39],x:271,z:-61,rise:3.5,hint:'走近红色门廊，抬头看八角塔。'},
  {id:7,from:[-113,345.4],x:-91,z:342.5,rise:-1.8,hint:'到池边找一找加拿大雁。'}
 ];
 const total=checkpoints.length,radius=8;
 D.stops={checkpoints,radius};
 let done=new Set(),selected,timer;
 try{
  const saved=JSON.parse(localStorage.getItem('sbu-visited')||'[]');
  done=new Set(checkpoints.map(q=>q.id).filter(id=>saved.includes(id)));
 }catch{}
 $('hud').insertAdjacentHTML('beforeend','<section id="journey" aria-label="秋日五站" class="pane" hidden></section><div id="stamp" role="status" hidden></div><div id="guide" hidden></div>');
 const panel=$('journey'),button=$('trail'),tag=$('stamp'),guide=$('guide');
 button.setAttribute('aria-controls','journey');
 panel.innerHTML='<header><button class="close" aria-label="关闭打卡面板">×</button><div class="eyebrow">A WALK IN AUTUMN</div><h3>秋日五站</h3><p>选一站，向前走进目标 '+radius+' 米内即可盖章。</p></header><div class="stops">'+checkpoints.map(({id,hint})=>'<button data-stop="'+id+'"><b></b><span>'+views[id][0]+'<small>'+hint+'</small></span></button>').join('')+'</div><button id="postcard">保存当前视角的明信片 ↗</button>';
 function progress(){
  button.textContent='打卡 '+done.size+'/'+total;
  for(const el of panel.querySelectorAll('[data-stop]')){
   const ok=done.has(+el.dataset.stop);
   el.querySelector('b').textContent=ok?'✓':'○';
   el.classList.toggle('visited',ok);
   el.setAttribute('aria-label',views[el.dataset.stop][0]+(ok?' 已打卡':' 未打卡'));
  }
 }
 function notify(text){
  tag.textContent=text;tag.hidden=false;clearTimeout(timer);
  timer=setTimeout(()=>tag.hidden=true,3400);
 }
 progress();
 button.onclick=()=>{
  panel.hidden=!panel.hidden;
  $('helpbox').hidden=$('picker').hidden=true;
  tag.hidden=true;
 };
 panel.querySelector('.close').onclick=()=>panel.hidden=true;
 panel.querySelectorAll('[data-stop]').forEach((el,i)=>el.onclick=()=>{
  const q=checkpoints[i];toView(q.id);goWalk(q);selected=q;tag.hidden=true;
 });
 $('list').addEventListener('click',()=>panel.hidden=true);
 $('help').addEventListener('click',()=>panel.hidden=true);
 $('postcard').onclick=()=>{
  const cv=document.createElement('canvas'),ct=cv.getContext('2d');
  const ratio=renderer.getPixelRatio(),size=renderer.getSize(new T.Vector2());
  // Render at print-friendly resolution even if the phone renderer uses a lower DPR.
  const scale=Math.min(2560/Math.max(size.x,size.y),Math.max(ratio,1440/Math.max(size.x,size.y)));
  try{
   if(scale!==ratio)renderer.setPixelRatio(scale);
   draw(performance.now()/1000);cv.width=canvas3.width;cv.height=canvas3.height;
   ct.drawImage(canvas3,0,0);
  }finally{if(scale!==ratio)renderer.setPixelRatio(ratio)}
  const w=cv.width,h=cv.height,u=Math.min(w/900,h/540),pad=36*u,tall=w<h;
  const top=h-(tall?300:188)*u,gr=ct.createLinearGradient(0,top,0,h);
  gr.addColorStop(0,'rgba(10,20,29,0)');gr.addColorStop(1,'#081522fa');
  ct.fillStyle=gr;ct.fillRect(0,top,w,h-top);
  function line(txt,font,y,color='white'){
   ct.fillStyle=color;ct.font=font;ct.fillText(txt,pad,h-y*u,w-2*pad);
  }
  const title=done.size===total?'Autumn trail complete':done.size+' of '+total;
  const source='Independent 3D study    ·    © OpenStreetMap contributors';
  const data='openstreetmap.org/copyright    ·    NYS ITS / USGS 2024';
  if(tall){
   line('Stony Brook','italic '+70*u+'px Georgia',158);
   line(title,'italic '+36*u+'px Georgia',104,'#ffdab2');
   line(source,23*u+'px Arial',58);line(data,23*u+'px Arial',26);
  }else{
   line('Stony Brook   /   '+title,'italic '+36*u+'px Georgia',61);
   line(source+'    ·    '+data,14*u+'px Arial',25);
  }
  cv.toBlob(blob=>{
   if(!blob){notify('明信片生成失败，请重试');return}
   const link=document.createElement('a');link.href=URL.createObjectURL(blob);
   link.download='Courts-of-Light.jpg';document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  },'image/jpeg',.96);
 };
 let previous='';
 return function(walk,idx){
  if(!walk||selected?.id!==idx)selected=null;
  const pos=camera.position;
  guide.hidden=!selected||done.has(idx);
  if(!guide.hidden){
   const dx=selected.x-pos.x,dz=selected.z-pos.z;
   const direction=camera.getWorldDirection(V());
   const angle=atan2(direction.x*dz-direction.z*dx,direction.x*dx+direction.z*dz);
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/pi)+8)%8];
   const s=arrow+'  '+views[idx][0]+'  ·  距打卡区 '+Math.max(0,Math.ceil(hypot(dx,dz)-radius))+' 米';
   if(s!==previous)guide.textContent=previous=s;
  }
  if(!walk||done.size===total)return;
  for(const {id,x,z} of checkpoints)if(!done.has(id)&&hypot(pos.x-x,pos.z-z)<radius){
   done.add(id);try{localStorage.setItem('sbu-visited',JSON.stringify([...done]))}catch{}
   progress();if(selected?.id===id)guide.hidden=true;
   notify(done.size===total?'五站集齐 · 在打卡面板保存纪念明信片':'已抵达 '+views[id][0]+'  ·  '+done.size+' / '+total);
  }
 };
}
