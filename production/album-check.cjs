const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),run=require('./browser.cjs');
run(async({b,out,base,errors})=>{
 const local=process.env.ALBUM;
 const page=local?require('node:url').pathToFileURL(path.resolve(local,'index.html')).href:base+'between-classes/';
 for(const [w,h,lang] of [[1400,907,'zh'],[1152,720,'en'],[390,844,'zh'],[320,568,'en']]){
   const mobile=w<700;
   const p=await b.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&!/ERR_ABORTED/.test(m.text()))errors.push(m.text().slice(0,181))});
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
   const videos=[],tracks=[];
   p.on('request',r=>{if(r.url().includes('.mp4'))videos.push(r.url());if(r.url().includes('.mp3'))tracks.push(r.url())});
   const shot=tag=>p.screenshot({path:path.join(out,w+'-'+tag+'.jpg'),quality:93});
   const activate=async loc=>mobile?loc.tap():loc.click();
   await p.goto(page+'?lang='+lang+'&v=lawn2',{waitUntil:'load',timeout:55000});
   await p.waitForFunction(()=>document.querySelector('#now').naturalWidth>0&&document.querySelector('#detail').textContent.length>0);
   await shot('start');
   const metric=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.getElementById('tabs').getBoundingClientRect().height,document.querySelector('h1').clientHeight]);
   assert.equal(metric[0],metric[1]);
   assert(metric[2]<=45,'Wrapped tab row');
   assert(await p.evaluate(()=>[...document.querySelectorAll('header .mark, #language')].every(o=>o.getBoundingClientRect().height<42)),'Wrapped header');
   const range=p.locator('#blade');
   if(mobile)await range.tap({position:{x:64,y:49}});
   else {await range.focus();await range.press('ArrowRight');assert.equal(await range.inputValue(),'38')}
   const ratio=Number(await range.inputValue());if(mobile&&ratio>=32)throw Error('Touch slider '+ratio);
   assert.equal(await p.locator('#tabs button').count(),6);
   for(let i of [1,2,3,4,5,0]){
     await activate(p.locator('#tabs button').nth(i));
     await p.waitForFunction(i=>document.querySelectorAll('#tabs button')[i].getAttribute('aria-pressed')==='true'&&document.querySelector('#now').naturalWidth>0,i);
     assert.match(await p.locator('#enter').getAttribute('href'),/hd.html\?walk=1/);
     assert.equal(await p.locator('#panorama').isVisible(),i===5);
     if(i===1)await shot('read');
     if(i===5){
       assert.match(await p.locator('#enter').getAttribute('href'),/#clouds$/);
       assert.equal(await p.locator('#count').textContent(),'06 / 06');
       for(const [key,file] of [['poster','Sky-'],['code','QR-Sky-']]){
         const tag=lang==='zh'?'ZH':'EN',filename=file+tag+'.png';
         const loc=p.locator('#'+key);
         assert.equal(await loc.getAttribute('href'),'share/'+filename);
         if(!local&&(w===1152||w===390)){
           const filePromise=p.waitForEvent('download');await activate(loc);
           const downloaded=await filePromise;
           assert.equal(downloaded.suggestedFilename(),filename);
           assert(fs.readFileSync(await downloaded.path()).equals(fs.readFileSync('docs/between-classes/share/'+filename)))
         }
       }
       await p.locator('#tabs').scrollIntoViewIfNeeded();
       await shot('sky');
       for(const light of ['day','dusk','warm']){
         await activate(p.locator('[data-sun='+light+']'));
         await p.waitForFunction(l=>document.querySelector('#skyLight button[aria-pressed=true]').dataset.sun===l,light);
         const suffix=light==='warm'?'':'-'+light;
         assert((await p.locator('#now').getAttribute('src')).includes('above'+suffix+'b.webp'));
         const target=await p.locator('#enter').getAttribute('href');
         assert(target.endsWith((light==='warm'?'':'&light='+light)+'#clouds'));
         const watch=new URL(await p.locator('#panorama').getAttribute('href'),p.url());
         assert(watch.pathname.endsWith('/sky.html'));
         if(local)assert.equal(watch.origin,'https://qianyiliu-lab.github.io');
         assert.equal(watch.searchParams.get('lang'),lang);
         assert.equal(watch.searchParams.get('light')||'warm',light);
         if(light==='dusk'){
           await shot('blue');await p.locator('#panorama').scrollIntoViewIfNeeded();await shot('routes')
         }
       }
     }
   }
   await activate(p.locator('#language'));
   assert.equal(await p.locator('html').getAttribute('lang'),lang==='zh'?'en':'zh-Hans');
   const token=lang==='zh'?'EN':'ZH';
   for(const [id,key] of [['poster','Between-Classes-'],['code','QR-']]){
     const link=p.locator('#'+id);
     assert.equal(await link.getAttribute('href'),'share/'+key+token+'.png');
     assert.equal(await link.evaluate(a=>a.hasAttribute('download')),!local);
     if(w===1152||w===390){
       if(local){
         const tab=p.context().waitForEvent('page');await activate(link);
         const img=await tab;await img.waitForLoadState();
         assert(img.url().endsWith('/share/'+key+token+'.png'));
         assert(await img.evaluate(()=>document.images[0].naturalWidth>=1400));await img.close();
         continue
       }
       const download=p.waitForEvent('download');await activate(link);
       const file=await download;assert.equal(file.suggestedFilename(),key+token+'.png');
       assert(fs.readFileSync(await file.path()).equals(fs.readFileSync('docs/between-classes/share/'+key+token+'.png')))
     }
   }
   await p.locator('#play').scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>document.querySelector('#still').naturalWidth>100);
   assert.equal(videos.length,0,'MP4 was requested before playback');
   await shot('theater');
   for(let i=0;i<(w===1400||w===390?2:0);i++){
     if(i)await activate(p.locator(mobile?'#wide':'#tall'));
     await activate(p.locator('#play'));
     await p.waitForFunction(()=>document.querySelector('video').currentTime>.12,undefined,{timeout:55000});
     const m=await p.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration]);
     const tall=i?!mobile:mobile;
     assert.deepEqual(m.slice(0,2),tall?[1080,1920]:[1920,1080]);assert(Math.abs(m[2]-30)<.1);
     await shot('play'+i);
     await p.locator('video').evaluate(v=>v.pause())
   }
   const start=videos.length;
   await activate(p.locator('#skyFilm'));
   await p.waitForFunction(()=>document.getElementById('still').src.includes('window-sky.webp')&&
     document.getElementById('still').complete&&document.getElementById('still').naturalWidth>200);
   assert.equal(await p.locator('#runtime').textContent(),'00:20');
   assert.equal(videos.length,start);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&
     [...document.querySelectorAll('.formats button')].every(b=>b.scrollWidth<=b.clientWidth+1)));
   assert.equal(new URL(await p.locator('#filmLawn').getAttribute('href'),page).hash,'#s=2042,322,880,830,63');
   await p.locator('#film').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
   await p.waitForTimeout(242);await shot('sky-theater');
   if(!local){
     const address=p.url();
     assert.equal(new URL(address).searchParams.get('film'),'sky');
     await p.reload({waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>document.getElementById('skyFilm').getAttribute('aria-pressed')==='true');
     assert.equal(videos.length,start);
   }
   // The recording is an independent on-demand option. Listening must not load the film.
   assert.equal(tracks.length,0);
   assert(await p.locator('#listen').isVisible());
   assert(await p.locator('#soundtrack').isHidden());
   await activate(p.locator('#listen'));
   await p.waitForFunction(()=>document.getElementById('music').currentTime>.1,undefined,{timeout:30000});
   assert.equal(videos.length,start);
   assert(tracks.length>0);
   assert.equal(await p.locator('#listen').getAttribute('aria-expanded'),'true');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&Math.abs(document.getElementById('music').duration-20)<.09));
   assert.equal(await p.locator('#mp3').evaluate(a=>a.href===document.getElementById('music').currentSrc),true);
   await p.locator('#soundtrack').scrollIntoViewIfNeeded();
   await shot('music');
   if(w===390||w===1400){
     await activate(p.locator('#play'));
     await p.waitForFunction(()=>document.querySelector('video').currentTime>.12,undefined,{timeout:55000});
     assert(await p.locator('#music').evaluate(m=>m.paused));
     const clip=await p.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration]);
     assert.deepEqual(clip.slice(0,2),[1080,1920]);assert(Math.abs(clip[2]-20)<.05);
     // Reach the last shot by decoding the movie, including on servers
     // where the MP4 is a sequential response rather than a range stream.
     await p.locator('video').evaluate(v=>v.playbackRate=3);
     await p.waitForFunction(()=>document.querySelector('video').currentTime>17.28,null,{timeout:60000});
     const timeline=await p.locator('video').evaluate(v=>{v.pause();return [v.currentTime,v.getVideoPlaybackQuality().totalVideoFrames]});
     assert(timeline[0]>17&&timeline[1]>90);
     await p.waitForTimeout(190);await shot('sky-end')
   }
   await activate(p.locator('#wide'));
   assert(await p.locator('#listen').isHidden());
   assert(await p.locator('#soundtrack').isHidden());
   assert(await p.locator('#music').evaluate(m=>m.paused));
   assert(await p.locator('#filmLawn').isHidden());
   assert.equal(await p.locator('#runtime').textContent(),'00:30');
   console.log(w,metric[2],metric[3],ratio,videos.length,'ok');
   await p.close()
 }
 if(errors.length)throw Error(errors.slice(0,3).join(', '))
}).catch(e=>{console.error(e.message);process.exitCode=1})
