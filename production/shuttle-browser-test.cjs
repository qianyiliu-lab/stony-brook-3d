'use strict';
// Uses an isolated browser profile and an in-memory test card. Never submits a photo.
const assert=require('node:assert/strict'),path=require('node:path');
const run=require(path.resolve('production/browser.cjs'));
run(async({b,out,base,errors})=>{
 const touch=!!process.env.PHONE,lang=touch?'en':'zh';
 const page=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:764},isMobile:touch,hasTouch:touch});
 page.setDefaultTimeout(13800);
 const snap=async name=>{await page.waitForTimeout(300);await page.screenshot({path:path.join(out,name+'.jpg'),quality:89})};
 const clicks=(selector)=>touch?page.tap(selector):page.click(selector);
 const ready=async()=>{await page.waitForFunction(()=>window.ready||document.querySelector('#splash>a'),null,{timeout:178000});assert.ok(await page.evaluate(()=>!!window.ready))};
 page.on('request',r=>{if(r.method()!=='GET'&&r.method()!=='HEAD'&&r.url().startsWith('http'))errors.push(r.method()+' '+new URL(r.url()).origin)});
 page.on('pageerror',e=>errors.push(e.message.slice(0,180)));
 page.on('dialog',d=>d.accept());
 try{
   await page.goto(base+'?lang='+lang+'&v=loop3#isc');
   await page.waitForSelector('#photoAlbum');await snap('isc');await clicks('#act');
   await clicks('#noPin');await clicks('#iscPhotos');await page.waitForSelector('#memPlace');
   assert.equal(await page.inputValue('#memPlace'),'isc');
   await clicks('#memAdd');const buf=Buffer.from(await page.evaluate(()=>{
     const c=document.createElement('canvas');c.width=520;c.height=300;const ctx=c.getContext('2d');
     ctx.fillStyle='#0b5361';ctx.fillRect(0,0,c.width,c.height);
     ctx.fillStyle='white';ctx.font='42px Georgia';ctx.fillText('Campus test card',80,160);return c.toDataURL('image/png').split(',')[1]
   }),'base64');
   await page.setInputFiles('#memFile',{name:'PRIVATE.png',mimeType:'image/png',buffer:buf});
   await page.waitForSelector('#memSave:enabled');await page.fill('input[name=year]','1976');
   await page.fill('textarea[name=caption]','SBU · 1976');await clicks('#memSave');
   await page.waitForSelector('#editPhoto');await snap('saved');await clicks('#memClose');
   assert.ok(await page.locator('#sheet[open]').count());await clicks('#souvenir');await clicks('#memPostcard');
   await page.waitForSelector('#memSave:enabled');await snap('postcard');
   assert.ok(await page.evaluate(()=>document.querySelector('#memories .memPreview img').naturalWidth>100));
   await clicks('#memClose');await clicks('#close');
   await clicks('#language');await page.waitForFunction(lang=>document.documentElement.lang.startsWith(lang),lang==='zh'?'en':'zh');
   assert.equal(await page.locator('#rideBus').getAttribute('aria-label'),lang==='zh'?'Campus bus':'坐校巴');
   await clicks('#language');
   await page.goto(base+'hd.html?walk=1&lang='+lang+'&v=loop3#bus-O-1');
   await ready();await page.waitForSelector('#boardBus');await snap('O-1');
   const result=await page.evaluate(()=>{
     const {ride,shot}=D.journey,{clock,routes,stands,blocked,yieldsTo}=D.shuttle;
     const failed=[];
     for(const [k,line] of Object.entries(routes)){
       for(const s of line.stops){
         const [a,b]=s.pad,{x,z,tx,tz}=s.pose;
         const ok=ride.visit(k,s.id),q=shot().anchor;
         if(!ok||!q||!line.onPlatform(s,q.x,q.z)||ride.nearby!==s||clock.current!==s||
            !blocked(a+1.667*tx-.712*tz,b+1.667*tz+.712*tx)||!blocked(x,z)||blocked(q.x,q.z)||
            yieldsTo(q.x,q.z)||!yieldsTo(x+5.35*tx,z+5.35*tz))failed.push(s.key);
       }
     }
     ride.visit('O',1);return failed;
   });
   assert.deepEqual(result,[]);
   await clicks('#boardBus');await snap('seat');await clicks('#rideView');await snap('window');await clicks('#rideView');
   await page.waitForFunction(()=>D.shuttle.clock.v>0);
   await snap('chase');await clicks('#leaveBus');assert.equal(await page.locator('#leaveBus').getAttribute('aria-pressed'),'true');
   await clicks('#rideSkip');await page.waitForFunction(()=>!D.journey.ride.riding,null,{timeout:30000});
   assert.equal(await page.evaluate(()=>D.journey.ride.nearby?.key),'O-9');await snap('off');
   await clicks('#photoAlbum');assert.equal(await page.inputValue('#memPlace'),'bus-9');await clicks('#memClose');
   await clicks('#rideBus');await clicks('[data-route=I]');await clicks('[data-bay="3"]');await clicks('#gotoBay');
   await clicks('#boardBus');await clicks('#rideSpeed');await clicks('#rideSpeed');
   assert.equal(await page.evaluate(()=>D.journey.ride.rate),4);await clicks('#rideSkip');
   await page.waitForFunction(()=>D.shuttle.clock.open,null,{timeout:26000});
   await clicks('#leaveBus');assert.equal(await page.evaluate(()=>D.journey.ride.nearby?.key),'I-4');
   await clicks('#rideBus');await clicks('[data-route=O]');await clicks('[data-bay="24"]');await clicks('#gotoBay');
   await clicks('#boardBus');await clicks('#ridePlan');await page.waitForSelector('#loopPick[open]');await snap('pick');
   await clicks('[data-bay="1"]');await clicks('#gotoBay');
   assert.equal(await page.evaluate(()=>D.journey.ride.target?.key),'O-1');await snap('chosen');
   await clicks('#rideSkip');await page.waitForFunction(()=>!D.journey.ride.riding,null,{timeout:30000});
   assert.equal(await page.evaluate(()=>D.journey.ride.nearby?.key),'O-1');await snap('returned');
   await clicks('#trail');await page.waitForSelector('.trailAlbum');await snap('trail');
   await clicks('#keepShot');await page.waitForSelector('#memSave:enabled');await snap('snapshot');
   assert.equal(await page.evaluate(()=>!!document.querySelector('#memories .memPreview img')?.naturalHeight),true);
   await clicks('#memSave');await page.waitForSelector('#deletePhoto');await clicks('#deletePhoto');await page.waitForSelector('.memEmpty');
   assert.equal(await page.inputValue('#memPlace'),'sac');await clicks('#memClose');
   const places=await page.locator('.trailAlbum').evaluateAll(els=>els.map(e=>e.dataset.photos));
   assert.deepEqual(places,['academic-mall','melville','staller','wang-center','roth-pond']);
   for(const id of places){
     await clicks('.trailAlbum[data-photos="'+id+'"]');await page.waitForSelector('#memories[open]');
     assert.equal(await page.inputValue('#memPlace'),id);await clicks('#memClose');
   }
   await page.evaluate(()=>D.journey.door());await page.waitForFunction(()=>D.journey.shot().anchor?.id==='library');
   await clicks('#reachCenter');await page.waitForFunction(()=>document.querySelector('#reachCenter').textContent.includes('打卡')||document.querySelector('#reachCenter').textContent.includes('Check in'));
   await clicks('#reachCenter');await clicks('#noPin');await clicks('#iscPhotos');await page.waitForSelector('#memories .memTile');
   assert.equal(await page.inputValue('#memPlace'),'isc');await snap('ISC-hd');await clicks('.memTile');
   assert.equal(await page.locator('.storyText').textContent(),'SBU · 1976');
   await clicks('#deletePhoto');await page.waitForSelector('.memEmpty');
   assert.deepEqual(errors,[]);console.log('PASS · '+lang+' · 25 arrivals, three rides, five albums, ISC stamp, postcard, HD snapshot, shared local store and zero uploads');
 }finally{await snap('last').catch(()=>{});if(errors.length)console.log('errors',errors.slice(0,5))}
}).catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1})
