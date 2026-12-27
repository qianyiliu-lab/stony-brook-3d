// A short, interactive view from the actual seated eye while HD downloads.
// The optional preview lives in its own document. It must be released before
// the splash is reparented or the browser would navigate the iframe again.
(()=>{
 const boot=document.getElementById('splash');
 if(!boot||window.ready||boot.classList.contains('handoff')||location.hash!=='#clouds')return;
 const query=new URLSearchParams(location.search);
 const frame=document.createElement('iframe'),tip=document.createElement('span');
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='tour/lawn-arrive.css?v=swift1';
 document.head.append(css);
 let active=false,closed=false,painter=null;
 const notice=()=>{
   const zh=document.documentElement.lang.startsWith('zh');
   tip.textContent=zh?'拖动环顾 · 正在载入高清校园':'Drag to look around · Loading the HD walk';
   frame.title=zh?'在图书馆草坪看云':'Look around the library lawn'
 };
 notice();
 const language=new MutationObserver(notice);
 language.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const stop=()=>{
    closed=true;
    language.disconnect();
    frame.remove();painter=null;
    window.lawnArrival=null
 };
 window.lawnArrival={
   get visible(){return active&&!closed},
   show(child,paint){
     if(closed||child!==frame.contentWindow||boot.classList.contains('handoff'))return;
     painter=paint;
     if(active)return;
     active=true;
     tip.id='arrivalTip';boot.appendChild(tip);
     boot.classList.add('onLawn');
     dispatchEvent(new Event('lawn-preview'));
     frame.tabIndex=0;
     frame.removeAttribute('aria-hidden');
   },
   fallback(child){
     if(closed||child!==frame.contentWindow)return;
     boot.classList.remove('onLawn');
     dispatchEvent(new Event('lawn-preview'));
     tip.remove();stop()
   },
   finish(){
     let shot;
     try{
       if(active&&painter&&location.hash==='#clouds'){
         const still=document.createElement('canvas');
         const pose=painter(still);
         if(pose){
           still.id='arrivalStill';still.setAttribute('aria-hidden','true');
           boot.prepend(still);shot=pose;
           tip.textContent=document.documentElement.lang.startsWith('zh')?'正在进入高清校园':'Entering the HD walk'
         }
       }
     }catch{/* The main view always has its own first-frame check. */}
     if(!shot){tip.remove();boot.classList.remove('onLawn')}
     stop();
     return shot
   }
 };
 frame.id='arrivalWindow';frame.tabIndex=-1;
 frame.setAttribute('aria-hidden','true');frame.style.visibility='hidden';
 const src=new URL('sky.html',location.href);
 src.searchParams.set('arrival','1');src.searchParams.set('v','swift1');
 src.searchParams.set('lang',document.documentElement.lang.startsWith('zh')?'zh':'en');
 const light=query.get('light');
 if(light==='day'||light==='dusk')src.searchParams.set('light',light);
 frame.src=src.href;
 boot.prepend(frame)
})();
