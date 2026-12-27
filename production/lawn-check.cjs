// Exercise the public 360° player without a debug API. Optional BASE
// accepts a deployed GitHub Pages root with a trailing slash.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const sharp=require('sharp');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const stats=[];
 const slow=process.env.THROTTLE==='1';
 const options=(width,height,scale)=>({viewport:{width,height},deviceScaleFactor:scale,
   hasTouch:width<700,isMobile:width<700,reducedMotion:'no-preference',acceptDownloads:true});
 async function visible(data,threshold=17){
   const s=await sharp(data).resize(120,90,{fit:'fill'}).greyscale().raw().toBuffer();
   const mean=s.reduce((a,b)=>a+b,0)/s.length;
   assert(mean>threshold&&mean<241,'Exposure '+mean);
   assert(Math.max(...s)-Math.min(...s)>49,'Low contrast');
   return Math.round(mean)
 }
 for(const [w,h,ratio,lang,start] of slow?[[390,844,3,'zh','warm']]:
    [[390,844,3,'zh','warm'],[1460,870,1,'en','warm'],[320,568,2,'en','dusk'],[768,1024,2,'zh','day']]){
   const mobile=w<700;
   const p=await b.newPage(options(w,h,ratio)),cdp=await p.context().newCDPSession(p);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|THREE.WebGLProgram: Shader Error/.test(m.text()))errors.push(m.text().slice(0,280))});
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
   const requests=[];p.on('request',r=>requests.push(r.url()));
   const press=k=>p.keyboard.press(k),activate=sel=>mobile?p.tap(sel):p.click(sel);
   const read=async()=>Number(await p.locator('#range').inputValue());
   const shot=async id=>{
     const img=await p.screenshot({path:path.join(out,w+'-'+id+'.jpg'),quality:95});
     return visible(img)
   };
   if(slow){
     await cdp.send('Network.enable');
     await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
     await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1e6,uploadThroughput:5e5,connectionType:'cellular4g'})
   }
   await p.goto(base+'sky.html?lang='+lang+'&v=lawn1'+(start==='warm'?'':'&light='+start),{waitUntil:'commit'});
   await p.locator('#loading').waitFor({state:'hidden',timeout:50000});
   await p.waitForFunction(()=>document.readyState!=='loading'&&document.querySelector('#loading')?.hidden);
   const ready=await p.evaluate(()=>Math.round(performance.now()));
   await p.waitForFunction(()=>!document.getElementById('play').disabled);
   assert.equal(await read(),{day:0,warm:710,dusk:1600}[start]);
   await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/view0.webp')));
   await p.waitForTimeout(680);
   const log=await p.evaluate(()=>{
     const r=performance.getEntriesByType('resource'),canvas=document.getElementById('view');
     return {pixels:[canvas.width,canvas.height],detail:Math.round(r.find(e=>e.name.includes('view0.webp')).responseEnd),
       tiles:r.filter(e=>e.name.includes('/lawn/view')).length,bytes:r.reduce((a,b)=>a+b.transferSize,0),
       body:r.reduce((a,b)=>a+b.encodedBodySize,0)}
   });
   if(mobile)assert.equal(log.tiles,1);
   assert(!requests.some(u=>/hd\.html|\.gz|\.bin|\.mp4|melville\.js|campus\.json/.test(u)),'Unexpected walk data');
   const measure={w,ready,...log,mean:await shot('opening')};stats.push(measure);console.log(JSON.stringify(measure));
   const check=async()=>{
     const failed=await p.evaluate(()=>{
       const controls=[...document.querySelectorAll('.screen a,.screen button,.screen input')];
       const box=e=>e.getBoundingClientRect();
       return controls.filter(e=>{
         const {left,right,top,bottom,width,height}=box(e);
         const centre=document.elementFromPoint(left+width*.5,top+height*.5);
         return left<-.5||right>innerWidth+.5||bottom>innerHeight+.5||top<0||width<5||height<6||
           !e.contains(centre)||e.scrollWidth>e.clientWidth+2
       }).map(e=>[e.id||e.dataset.sun,e.scrollWidth,e.clientWidth])
     });
     assert.deepEqual(failed,[],'Layout at '+JSON.stringify(p.viewportSize())+' '+JSON.stringify(failed))
   };
   await check();
   if(slow){await p.close();continue}
   await activate('#locale');await check();
   assert.equal(await p.locator('html').getAttribute('lang'),lang==='zh'?'en':'zh-CN');
   await activate('#locale');
   const list=[];
   for(const [mode,n]of [['day',0],['warm',710],['dusk',1600]]){
     await activate('[data-sun='+mode+']');
     assert.equal(await read(),n);await p.waitForTimeout(90);list.push(await shot(mode));
     const target=new URL(await p.locator('#walk').getAttribute('href'),base);
     assert.equal(target.searchParams.get('lang'),lang);assert.equal(target.searchParams.get('light')||'warm',mode);
     assert.equal(target.hash,'#clouds');assert.equal(target.searchParams.get('walk'),'1')
   }
   assert(list[0]>list[2]+15,'Daylight should be visibly brighter at '+w+'px');
   await activate('#play');
   await p.waitForFunction(()=>{let n=Number(document.querySelector('#range').value);return n>7&&n<705});
   await press('t');const paused=await read();await p.waitForTimeout(180);assert.equal(await read(),paused);
   await press('t');await p.waitForFunction(v=>Number(document.querySelector('#range').value)>v,paused);
   await activate('[data-sun=warm]');
   assert.equal(await p.locator('#play').getAttribute('aria-pressed'),'false');
   const seek=p.locator('#range');
   if(mobile)await seek.tap({position:{x:14,y:13}});
   else{await seek.focus();await seek.press('ArrowLeft')}
   assert((await read())<710);await activate('[data-sun=warm]');
   if(w===390||w===1460){
     const before=await shot('before');
     if(mobile){
       const move=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
       await move('touchStart',[[82,361]]);
       for(let j=1;j<=11;j++)await move('touchMove',[[82+24*j,361+10*j]]);
       await move('touchEnd',[]);
       await move('touchStart',[[147,280],[243,369]]);
       for(let j=1;j<11;j++)await move('touchMove',[[147-10*j,280-j*9],[243+j*10,369+9*j]]);
       await move('touchEnd',[])
     }else{
       await p.mouse.move(360,315);await p.mouse.down();await p.mouse.move(1214,468,{steps:18});await p.mouse.up();
       await p.mouse.wheel(0,-360);
       await p.keyboard.down('ArrowRight');await p.waitForTimeout(210);await p.keyboard.up('ArrowRight')
     }
     await p.waitForTimeout(680);assert(Math.abs(await shot('moved')-before)>3,'Camera stayed still');
     await activate('#centre');await p.waitForTimeout(240);await activate('#hide');
     assert(await p.isVisible('#show'));assert(!(await p.isVisible('#walk')));
     await shot('clean');await press('h');await check();
     const download=p.waitForEvent('download');await activate('#save');
     const file=await download;assert.match(file.suggestedFilename(),/lawn-warm\.jpg$/);
     const data=fs.readFileSync(await file.path()),info=await sharp(data).metadata();
     assert.deepEqual([info.width,info.height],log.pixels);await visible(data);
     fs.writeFileSync(path.join(out,w+'-photo.jpg'),data);
     if(mobile){
       await p.setViewportSize({width:844,height:390});await check();await shot('horizontal');
       await p.setViewportSize({width:568,height:320});await check();await shot('short');
       await p.setViewportSize({width:w,height:h})
     }
     await press('l');assert.equal(await read(),1600);
     await p.evaluate(()=>{
       const gl=document.querySelector('canvas').getContext('webgl2');
       const ext=gl.getExtension('WEBGL_lose_context');ext.loseContext();
       setTimeout(()=>ext.restoreContext(),520)
     });
     await p.waitForFunction(()=>document.body.classList.contains('recovering'));
     await p.waitForFunction(()=>!document.body.classList.contains('recovering')&&document.querySelector('#loading').hidden);
     assert.equal(await read(),1600);await shot('restored');
     if(w===1460){
       await press('l');assert.equal(await read(),0);await press('t');
       await p.waitForFunction(()=>document.querySelector('#range').value==='1600'&&document.querySelector('#play').getAttribute('aria-pressed')==='false',null,{timeout:41000});
       await shot('finish');assert.equal(new URL(p.url()).searchParams.get('light'),'dusk')
     }
   }
   await p.close();
   if(errors.length)throw Error(JSON.stringify(errors.slice(0,2)))
 }
 fs.writeFileSync(path.join(out,'measure.json'),JSON.stringify(stats,null,2));
 if(slow)return;
 // Open from the real seat menu, then navigate back to the instant tour.
 const q=await b.newPage(options(390,844,2));
 q.on('pageerror',e=>errors.push(e.message));
 await q.goto(base+'?lang=zh&v=lawn1#sit-lawn');
 await q.tap('#takeSeat');
 const action=q.locator('#watchClouds');await action.scrollIntoViewIfNeeded();
 await q.screenshot({path:path.join(out,'menu.jpg'),quality:94});
 assert(await q.isVisible('#watchWild'));
 await q.tap('#watchClouds');await q.waitForURL(/sky\.html\?lang=zh/);
 await q.waitForFunction(()=>document.getElementById('loading').hidden);
 await q.tap('#campus');await q.waitForURL(/#sit-lawn$/);await q.waitForSelector('#takeSeat');
 await q.close();
 assert.deepEqual(errors,[]);
 console.log('Lawn walk-through passed')
}).catch(e=>{console.error(e);process.exitCode=1})
