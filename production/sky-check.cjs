// Check the sky in the actual walk, including touch controls, glancing up
// from an arbitrary pose, colour changes and reduced-motion preferences.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {MOBILE,REDUCED,LOSS,FALLBACK,FROM_ALBUM,LAPSE}=process.env;
run(async({b,out,base,errors})=>{
 const mobile=!!MOBILE,viewport=mobile?{width:390,height:844}:{width:1336,height:768};
 const p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,
   acceptDownloads:true,reducedMotion:REDUCED?'reduce':'no-preference'});
 const outPath=n=>path.join(out,n+'.jpg');
 const traces={},levels={};let draws=0;
 p.on('pageerror',e=>errors.push(e.message.slice(0,197)));
 p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|INVALID_VALUE|INCOMPLETE_FRAMEBUFFER/.test(m.text())){
    if(FALLBACK&&m.text().includes('net::ERR_FAILED'))return;
    errors.push(m.text().slice(0,215))
 }});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-109))});
 if(FALLBACK)await p.route('**/sky/*.webp*',r=>r.abort('failed'));
 const tap=id=>mobile?p.locator(id).tap():p.locator(id).click();
 const pause=ms=>p.waitForTimeout(ms);
 const wait=(seat,sky)=>p.waitForFunction(([seat,sky])=>{
   const q=window.ready&&D.journey?.shot();
   return q&&q.seat===seat&&q.sky===sky&&!q.sitting
 },[seat,sky],{timeout:180000});
 async function shot(n){
   await pause(246);
   const file=outPath(n);
   const data=await p.screenshot({path:file,quality:95,scale:'css'});
   const im=await sharp(data).resize(72,48).greyscale().raw().toBuffer();
   assert(im.filter(v=>v>12).length>im.length*.34,'Dark frame '+n);
   levels[n]=Math.round(im.reduce((x,y)=>x+y,0)/im.length);
   const state=traces[n]=await p.evaluate(()=>{
     const u=sky.material.uniforms,b=document.querySelector('#lookUp'),box=b.getBoundingClientRect();
     return {eye:camera.position.toArray(),look:D.journey.shot().looking,zoom:camera.fov,
       address:location.hash,loaded:[u.weatherReady.value,u.iceReady.value],
       time:u.skyTime.value,light:lightState,visible:b.contains(document.elementFromPoint(box.x+.5*box.width,box.y+.5*box.height)),
       ok:renderer.getContext().getError()===0&&document.body.scrollWidth<=innerWidth+1,
       px:[canvas3.width,canvas3.height]}
   });
   assert(state.ok,n+' lost context or overflow');
   if(n!=='standing')assert(state.visible,n+' look-up control covered');
   draws++;return state
 }
 const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 function same(a,b){
   assert(distance(a.eye,b.eye)<.002);assert(distance(a.look,b.look)<.0005);assert(Math.abs(a.zoom-b.zoom)<.004)
 }
 try{
   if(FROM_ALBUM){
     await p.goto(base+'between-classes/?lang=zh&v=lawn2#sky');
     await p.waitForFunction(()=>document.getElementById('now').naturalWidth>0&&document.getElementById('now').src.includes('aboveb.webp'));
     await tap('[data-sun=dusk]');
     await p.waitForFunction(()=>document.getElementById('enter').href.endsWith('&light=dusk#clouds'));
     await tap('#enter')
   }else await p.goto(base+'hd.html?walk=1&lang=zh&v=swift1#clouds');
   await wait('sit-lawn',true);
   if(!FALLBACK)await p.waitForFunction(()=>skyU.weatherReady.value&&skyU.iceReady.value);
   if(FROM_ALBUM){
     const preset=await shot('arrival');
     assert.equal(preset.light,1.72);assert.equal(preset.address,'#clouds');
     await tap('#light');await pause(234);await tap('#light');await pause(234)
   }
   const golden=await shot('golden');
   assert.deepEqual(golden.loaded,[!FALLBACK,!FALLBACK]);
   assert(golden.look[1]>.10&&golden.zoom===(mobile?88:74)&&golden.address==='#clouds');
   await tap('#light');const dusk=await shot('dusk');same(golden,dusk);
   assert.equal(dusk.light,1.72);assert(levels.dusk<levels.golden);
   await p.keyboard.press('l');const noon=await shot('day');same(golden,noon);
   assert.equal(new URL(p.url()).searchParams.get('light'),'day');
   assert.equal(noon.light,.12);assert(levels.day>levels.dusk);
   assert(REDUCED?golden.time===noon.time:noon.time>golden.time);
   if(LOSS){
     await p.evaluate(()=>{
       const ext=renderer.getContext().getExtension('WEBGL_lose_context');
       ext.loseContext();setTimeout(()=>ext.restoreContext(),1480)
     });
     await p.waitForFunction(()=>!window.ready&&!document.getElementById('hdRecovery').hidden);
     await wait('sit-lawn',true);const restored=await shot('restored');
     same(noon,restored);assert.deepEqual(noon.loaded,restored.loaded);
     assert(Math.abs(levels.day-levels.restored)<14)
   }
   if(LAPSE){
     await p.evaluate(()=>{
       const rows=window.skyFrames=[];
       function frame(t){
         const u=skyU;
         if(rows.length<5000)rows.push([+t.toFixed(1),+lightState.toFixed(5),+u.skyTime.value.toFixed(3)]);
         requestAnimationFrame(frame)
       }
       requestAnimationFrame(frame)
     });
     const lit=q=>p.waitForFunction(q=>lightState>=q,q,{timeout:65000});
     const running=()=>p.locator('#duskRun').evaluate(el=>el.classList.contains('running'));
     await tap('#duskRun');await lit(.265);assert(await running());
     await p.keyboard.press('t');const stop=await shot('pause');assert(!await running());
     await pause(476);assert.equal(stop.light,await p.evaluate(()=>lightState));
     await tap('#duskRun');await lit(.80);const half=await shot('middle');
     assert(half.light>.79&&half.light<1.11);same(noon,half);
     await lit(1.71);await p.waitForFunction(()=>lightState===1.72);
     const last=await shot('finish');same(noon,last);assert(!await running());
     assert.equal(last.light,1.72);
     assert.equal(new URL(p.url()).searchParams.get('light'),'dusk');
     assert(REDUCED?last.time===noon.time:last.time>noon.time+242);
     assert(Math.abs(levels.finish-levels.dusk)<20);
     const run=await p.evaluate(()=>window.skyFrames);
     const gaps=run.slice(1).map(([time,value],i)=>[time-run[i][0],value-run[i][1]]);
     assert(gaps.every(([dt,d])=>d>=0&&d<.025),'Unexpected lighting jump');
     const f=gaps.map(([dt])=>dt).sort((a,b)=>a-b);
     console.log(JSON.stringify({frames:run.length,elapsed:(run.at(-1)[0]-run[0][0])/1000,medianInterval:f[Math.floor(f.length*.5)],p95:f[Math.floor(f.length*.95)]}));
     fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify(run));
     await tap('#duskRun');await lit(.141);assert(await running());
     await tap('#light');assert(!await running());
     assert.equal(await p.evaluate(()=>lightState),.83);
     await p.keyboard.press('t');await lit(.865)
   }
   await tap('#lookUp');await wait('sit-lawn',false);
   if(LAPSE){
     const level=await p.evaluate(()=>lightState);await pause(469);
     assert.equal(level,await p.evaluate(()=>lightState));
     assert(await p.locator('#duskRun').isHidden())
   }
   if(mobile){await p.keyboard.down('ArrowRight');await pause(316);await p.keyboard.up('ArrowRight')}
   else{
     await p.mouse.move(727,373);await p.mouse.down();
     await p.mouse.move(546,322,{steps:6});await p.mouse.up();await p.mouse.wheel(0,-105)
   }
   await pause(262);
   const manual=await shot('manual');assert.equal(manual.address,'#sit-lawn');
   await p.keyboard.press('v');await wait('sit-lawn',true);
   await tap('#locale');await shot('english');
   const photo=p.waitForEvent('download',{timeout:16000});await tap('#sitCard');
   const saved=await photo;
   const meta=await sharp(fs.readFileSync(await saved.path())).metadata();
   assert.equal(meta.width,manual.px[0]);assert(meta.height>manual.px[1]);
   await p.keyboard.press('Escape');await wait('sit-lawn',false);
   same(manual,await shot('returned'));
   for(const id of ['picnic','steps']){
     await p.evaluate(id=>location.hash='#clouds-'+id,id);
     await wait('sit-'+id,true);
     const current=await shot(id);
     assert.equal(current.address,'#clouds-'+id);
     await tap('#lookUp');await wait('sit-'+id,false)
   }
   await tap('#walk');await wait(null,false);await shot('standing');
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({draws,levels,loaded:golden.loaded,px:golden.px,clock:[golden.time,noon.time]}))
 }finally{
   fs.writeFileSync(path.join(out,'sky.json'),JSON.stringify({traces,levels,errors},null,2));
   await p.close()
 }
}).catch(e=>{console.error(e);process.exitCode=1})
