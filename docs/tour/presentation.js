// Coordinate the HD renderer with the loading screen, the outer tour and
// WebGL resource loss. No readPixels, finish or client waits in the live loop.
const campusPresentation=(()=>{
 const canvas=document.getElementById('view'),label=(en,zh)=>document.documentElement.lang.startsWith('zh')?zh:en;
 let state='boot',generation=0,boot,drawFrame,restore,raf=0;
 let snapAt=0,lastEye,lastDir,lastLight,failed=0;
 const still=document.createElement('canvas');
 let freshSize=true,resizeTimer,photoTime=0,photoFov=0,photoAspect=0;
 // The browser can detach the GL layer one compositor frame before
 // webglcontextlost reaches JS. Keep a decoded image underneath at all times.
 const underlay=document.createElement('div');underlay.id='hdStill';underlay.setAttribute('aria-hidden','true');
 const hold=document.createElement('section');
 hold.id='hdRecovery';hold.hidden=true;
 hold.innerHTML='<div role="status"><strong></strong><span></span><nav><a target="_top"></a><a></a></nav></div>';
 const [quick,retry]=hold.querySelectorAll('a');
 let warning;
 function message(failure=false){
   const zh=document.documentElement.lang.startsWith('zh');
   canvas.style.visibility='hidden';
   hold.querySelector('strong').textContent=failure?label('HD walk paused','高清步行已暂停'):label('Restoring the scene…','正在恢复画面…');
   hold.querySelector('span').textContent=failure?
     label('Reload this view or return to the quick tour.','可以重新载入当前机位，或返回全景漫游。'):
     label('This is a still while graphics reload.','当前显示的是静帧，图形恢复后会自动继续。');
   quick.href='./?lang='+(zh?'zh':'en')+location.hash;quick.textContent=label('Quick tour','全景漫游');
   retry.href=location.href;retry.textContent=label('Reload HD','重载高清');
   retry.onclick=e=>{e.preventDefault();location.reload()};
   hold.hidden=false;
   window.hdNotice=hold.querySelector('strong').textContent;
   clearTimeout(warning);
   if(!failure)warning=setTimeout(()=>message(true),18000)
 }
 function fail(error){
   if(state==='lost')return;
   state='failed';window.ready=false;generation++;message(true);
   console.error('HD rendering paused',error)
 }
 function lost(e){
   e.preventDefault();state='lost';generation++;window.ready=false;
   cancelAnimationFrame(raf);raf=0;message();window.dispatchEvent(new Event('blur'))
 }
 function restored(){
   if(state!=='lost')return;
   const id=++generation;
   if(!restore){
     // Resource creation was interrupted during boot. The archive cache
     // survives navigation. Never automatically retry a second time.
     const url=new URL(location.href);
     if(!url.searchParams.has('resume')){url.searchParams.set('resume','1');location.replace(url)}
     else message(true);
     return
   }
   state='restoring';
   requestAnimationFrame(async()=>{
     if(id!==generation)return;
     try{
       await restore();
       if(id!==generation)return;
       state='warming';freshSize=true;schedule()
     }catch(error){if(id===generation)fail(error)}
   })
 }
 function schedule(){
   if(!raf&&drawFrame&&!document.hidden&&(state==='live'||state==='warming'))raf=requestAnimationFrame(tick)
 }
 function tick(time){
   raf=0;
   if(document.hidden||!(state==='live'||state==='warming'))return;
   try{
     if(freshSize){fit();freshSize=false}
     if(!canvas.width||!canvas.height){schedule();return}
     drawFrame(time);
     if(state==='warming')present();
     else if(state==='live'){remember(time);schedule()}
   }catch(err){
     if(renderer.getContext().isContextLost())return;
     if(displayView&&failed++===0){
       // If an offscreen attachment could not be created, keep the same
       // resolution and scene. Bypass only the unavailable display pass.
       console.warn('Switching to direct rendering',err);
       renderer.setRenderTarget(null);displayView.dispose();displayView=null;
       renderer.shadowMap.needsUpdate=true;state='warming';schedule()
     }else fail(err)
   }
 }
 function present(){
   // A posted rAF does not mean a picture has reached the GPU. Check an
   // asynchronous fence for the first full pose before revealing the frame.
   const gl=renderer.getContext(),id=generation;
   if(gl.isContextLost())return;
   const sync=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(sync)gl.flush();
   function reveal(){
     if(id!==generation||state!=='warming'||gl.isContextLost())return;
     if(sync){
       const result=gl.clientWaitSync(sync,0,0);
       if(result===gl.TIMEOUT_EXPIRED){requestAnimationFrame(reveal);return}
       gl.deleteSync(sync);
       if(result===gl.WAIT_FAILED){fail(Error('First frame unavailable'));return}
     }
     if(freshSize){schedule();return}
     state='live';window.ready=true;window.hdNotice='';
     clearTimeout(warning);hold.hidden=true;canvas.style.visibility='';
     // Only blend after a frame at the matched eye has actually arrived.
     // The optional arrival renderer has already released its context.
     const prior=boot;boot=null;
     if(prior?.classList.contains('onLawn')&&prior.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
       prior.inert=true;
       const remove=()=>prior.remove();
       prior.animate([{opacity:1},{opacity:0}],{duration:310,easing:'ease-out'}).finished.then(remove,remove)
     }else prior?.remove();
     snapAt=performance.now()+900;schedule()
   }
   requestAnimationFrame(reveal)
 }
 // Prefer the end of a turn or a step. Coalesce taps, key releases and
 // scroll bursts, and use a slower cadence for uninterrupted movement.
 function settled(delay=130){
   if(state==='live')snapAt=Math.min(photoTime+4500,Math.max(photoTime+820,performance.now()+delay))
 }
 function remember(time){
   if(time<snapAt||!canvas.width||!canvas.height||window.phoneHD?.stream?.covered)return;
   const p=camera.position,q=camera.quaternion;
   const changed=!lastEye||p.distanceToSquared(lastEye)>.49||Math.abs(lastDir.dot(q))<.994||
     lastLight!==lightState||Math.abs(photoFov-camera.fov)>3||Math.abs(photoAspect-camera.aspect)>.08;
   if(!changed){snapAt=time+1000;return}
   // Reuse one small CPU-backed still. Encoding a JPEG can wait for an idle
   // task for over a second and display the direction before the last turn.
   photoTime=time;snapAt=time+4500;
   if(renderer.getContext().isContextLost())return;
   const scale=Math.min(1,960/Math.max(canvas.width,canvas.height));
   const w=Math.max(1,Math.round(canvas.width*scale)),h=Math.max(1,Math.round(canvas.height*scale));
   try{
     if(still.width!==w||still.height!==h){still.width=w;still.height=h}
     const copy=still.getContext('2d',{alpha:false,willReadFrequently:true});
     if(!copy)return;
     if(copy.isContextLost?.())return;
     copy.drawImage(canvas,0,0,w,h);
     if(renderer.getContext().isContextLost()||copy.isContextLost?.()){still.remove();lastEye=null;return}
     if(!still.parentNode)underlay.appendChild(still);
     lastEye=p.clone();lastDir=q.clone();lastLight=lightState;
     photoFov=camera.fov;photoAspect=camera.aspect
   }catch{still.remove();lastEye=null}
 }
 function fit(){
   const w=innerWidth,h=innerHeight;if(w<2||h<2)return;
   const phone=matchMedia('(pointer:coarse)').matches;
   const cap=phone?Math.max(1.15,Math.min(1.65,Math.sqrt(770000/(w*h)))):1.45;
   const ratio=Math.min(devicePixelRatio,cap);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)||renderer.getPixelRatio()!==ratio)
     renderer.setDrawingBufferSize(w,h,ratio)
 }
 function resize(){
   // Changing canvas dimensions clears its backing store. Keep the old
   // picture stretched during a drag and resize once, inside a draw.
   clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{freshSize=true;schedule()},120)
 }
 if(!location.search.includes('render')){
   canvas.before(underlay);document.body.append(hold);
   still.addEventListener('contextlost',()=>{still.remove();lastEye=null});
   canvas.addEventListener('webglcontextlost',lost);
   canvas.addEventListener('webglcontextrestored',restored);
   addEventListener('resize',resize);
   for(const name of ['keyup','pointerup','pointercancel','wheel'])
     addEventListener(name,()=>settled(),{passive:true});
   const resume=()=>{
     if(document.hidden){cancelAnimationFrame(raf);raf=0;return}
     freshSize=true;schedule()
   };
   document.addEventListener('visibilitychange',resume);addEventListener('pageshow',resume)
 }
 return {
   cover(){
     boot=document.getElementById('splash');
     if(boot){boot.classList.add('handoff');document.body.append(boot)}
   },
   run(fn,restoreFn){
     drawFrame=fn;restore=restoreFn;
     if(state==='boot'){state='warming';schedule()}
   },
   changed(){settled(350)},
   get state(){return state}
 }
})();
