// Verify that the short-lived lawn renderer yields its orientation to the walk.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),run=require('./browser.cjs');
const {MOBILE,MBPS,LANGUAGE,LIGHT,FAIL_ARRIVAL}=process.env;
run(async({b,out,base,errors})=>{
 const lang=LANGUAGE||'zh',phone=!!MOBILE,rate=Number(MBPS||0);
 const viewport=phone?{width:390,height:844}:{width:1390,height:810};
 const p=await b.newPage({viewport,hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?3:1});
 p.setDefaultTimeout(180000);
 const cdp=await p.context().newCDPSession(p);
 await cdp.send('Network.enable');
 if(rate)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:rate*125000,uploadThroughput:rate*25000});
 let bytes=0,extra=0;
 const seen=new Map();
 cdp.on('Network.responseReceived',e=>{if(/^https?:/.test(e.response.url))seen.set(e.requestId,e.response.url)});
 cdp.on('Network.loadingFinished',e=>{
   const url=seen.get(e.requestId);if(!url)return;
   bytes+=e.encodedDataLength;
   if(/\/lawn\/|\/lawn-|\/sky.html|three.min.js/.test(url))extra+=e.encodedDataLength
 });
 p.on('pageerror',e=>{console.log(e.message.slice(0,165));errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'&&!(FAIL_ARRIVAL&&m.text().includes('FAILED'))){errors.push(m.text().slice(0,185));console.log(m.text().slice(0,177))}});
 if(FAIL_ARRIVAL){
   assert(base.startsWith('http://127.0.0.1:'));
   await p.route('**/tour/lawn/lawn.webp*',r=>r.abort('failed'))
 }
 await p.addInitScript(()=>{
   window.openingClock={};
   new MutationObserver(()=>{
     if(document.getElementById('splash')?.classList.contains('onLawn')&&!openingClock.first)openingClock.first=performance.now()
   }).observe(document,{attributes:true,subtree:true,attributeFilter:['class']})
 });
 const shot=name=>p.screenshot({path:path.join(out,name+'.jpg'),scale:'css',quality:95});
 await p.goto(base+'hd.html?walk=1&lang='+lang+'&v=swift1'+(LIGHT?'&light='+LIGHT:'')+'#clouds',{waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{
   let preview;
   const watch=()=>{
     if(!window.lawnArrival){
       if(document.querySelector('#splash')&&!window.ready)requestAnimationFrame(watch);
       return
     }
     const finish=lawnArrival.finish;
     lawnArrival.finish=()=>{openingClock.finish=performance.now();return openingClock.pose=finish()}
   };
   watch()
 });
 try{
   if(!FAIL_ARRIVAL){
     await p.waitForSelector('#splash.onLawn #arrivalWindow',{timeout:rate?40000:10500});
     await p.waitForFunction(()=>document.getElementById('arrivalWindow')?.contentDocument?.documentElement?.dataset?.front==='loaded',{},{timeout:rate?24000:9000});
     await p.evaluate(()=>openingClock.front=performance.now());await p.waitForTimeout(400);await shot('arrival');
     console.log('Opening',await p.evaluate(()=>[openingClock.first,document.elementFromPoint(innerWidth*.5,innerHeight*.4)?.id]));
     const x=viewport.width*.6,y=viewport.height*.43;
     if(phone){
       const touch=async(type,v)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:v,y:y+25*(x-v)/68}]});
       await touch('touchStart',x);
       for(let i=1;i<=6;i++)await touch('touchMove',x-i*11);
       await touch('touchEnd',0)
     }else{
       await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-110,y+43,{steps:7});await p.mouse.up();await p.mouse.wheel(0,-119)
     }
     await p.waitForTimeout(602);await shot('aim');
     await p.locator('#langStart').click();
     await p.waitForTimeout(111);await shot('language');
     await p.locator('#langStart').click()
   }
   await p.waitForFunction(()=>window.ready&&D.journey.shot().sky&&!D.journey.shot().sitting);
   const info=await p.evaluate(()=>{
     const view=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');
     return {...openingClock,at:performance.now(),eye:camera.position.toArray(),pitch:view.x,heading:view.y,
         fov:camera.fov,light:lightState,skyTime:skyU.skyTime.value,remaining:document.querySelectorAll('iframe').length,
         survey:!!D.insetSurvey,play:campusPresentation.state,loaded:D.deer.loaded,match:D.deer.matchLawn,
         pair:D.deer.rows.find(x=>x.k===0).pair.map(a=>[a.x,a.z,a.yaw,a.size])}
   });
   info.extra=extra;info.bytes=bytes;
   console.log(JSON.stringify(info));
   await p.waitForTimeout(405);await shot('received');
   fs.writeFileSync(path.join(out,'arrival.json'),JSON.stringify(info,null,2));
   assert.equal(info.remaining,0);assert.equal(info.play,'live');
   assert.equal(info.light,LIGHT==='day'?.12:LIGHT==='dusk'?1.72:.83);
   if(!FAIL_ARRIVAL){
     assert(info.first&&info.pose);
     assert(Math.abs(info.pose.time-info.skyTime)<.65,'Sky skipped during first frame');assert(info.loaded&&info.match);
     const check=await p.evaluate(()=>{
       const locations=[new Set(),new Set(),new Set(),new Set()];
       const pose=({x,z,yaw,size})=>[x,z,yaw,size];
       const ref=grazingLayout(D,16874023).rows[0].pair.map(pose);
       for(let i=0;i<128;i++){
         const rows=grazingLayout(D,Math.imul(2654435761,i)>>>0,true).rows;
         if(rows.length!==4)throw Error('Missing deer pair');
         for(const row of rows)locations[row.k].add(JSON.stringify(row.pair.map(pose)))
       }
       return {ref,unique:locations.map(x=>x.size)}
     });
     console.log('Meadow variations',check.unique);
     assert.deepEqual(check.ref,info.pair);
     assert.equal(check.unique[0],1);assert(check.unique.slice(1).every(n=>n>=100));
     for(let key of ['heading','pitch','fov'])assert(Math.abs(info[key]-info.pose[key])<.00005,key);
     assert(Math.abs(info.heading-(phone?2.051:1.945))>.027,'drag ignored')
   }else assert(!info.pose&&!info.match);
   await p.keyboard.press('v');
   await p.waitForFunction(()=>!D.journey.shot().sky&&!D.journey.shot().sitting);
   await p.keyboard.press('r');
   await p.waitForFunction(()=>!D.journey.shot().seat);
   await shot('walk');assert.deepEqual(errors,[])
 }catch(e){await shot('issue');console.log('arrival check',await p.evaluate(()=>[document.querySelector('#status')?.textContent,window.ready,document.querySelector('#arrivalWindow')?.outerHTML.slice(0,110),openingClock]));throw e}
 finally{await p.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
