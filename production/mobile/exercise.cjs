'use strict';
// Headless smoke tests. The origin is a loopback server by default.
// Pass an HTTPS Pages URL as the third parameter for read-only release tests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),sharp=require('sharp');
const {devices,webkit}=require('playwright'),run=require('../browser.cjs');
const env=process.env,wk=env.ENGINE==='webkit',device=devices[env.DEVICE||'iPhone 14'];
const ua=env.UA||device.userAgent,mb=v=>Math.round(v/1048576);
run(async({b,out,base})=>{
 const browser=wk?await webkit.launch():b;
 const page=await browser.newPage({...device,userAgent:ua,locale:'zh-CN'});
 page.setDefaultTimeout(+env.TIMEOUT||70000);
 const log=[],errors=[],warnings=[],desktop=[],hist=[];
 const cd=wk?null:await page.context().newCDPSession(page);
 let started=Date.now(),busy=false,reloads=0,bytes=0,report;
 const sample=async()=>{
    if(!cd||busy)return;
    busy=true;
    try{const u=await cd.send('Runtime.getHeapUsage');hist.push([Date.now()-started,mb(u.usedSize),mb(u.backingStorageSize)])}catch{}finally{busy=false}
 };
 const timer=cd&&setInterval(sample,300);
 page.on('pageerror',e=>errors.push(e.message+' '+e.stack?.slice(0,256)));
 page.on('crash',()=>errors.push('Page crashed'));
 page.on('console',e=>{
   if(e.type()==='error'||/failed|delayed|program error|paused|context lost/i.test(e.text()))warnings.push(e.text().slice(0,250))
 });
 page.on('framenavigated',f=>{if(f===page.mainFrame()&&/hd\.html/.test(f.url()))repolled++});
 let repolled=0;
 page.on('response',r=>{
   if(!r.url().startsWith('http'))return;
   if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());
   if(/\/chunks\/|walk-pack|walk-parts|\/lanes\.dat/.test(r.url()))desktop.push(r.url());
   bytes+=+r.headers()['content-length']||0
 });
 await page.addInitScript(()=>{
    window._durations=[];window._start=performance.now();
    if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
       new PerformanceObserver(r=>{for(const e of r.getEntries())if(e.duration>300)_durations.push([e.startTime|0,e.duration|0])}).observe({type:'longtask',buffered:true})
    }
 });
 async function loaded(){
    await page.waitForFunction(()=>window.ready||window.hdNotice||document.querySelector('#splash>a'));
    const result=await page.evaluate(()=>[window.ready,window.hdNotice||document.querySelector('#status')?.textContent,window.phoneHD?.stats?.previous]);
    assert.equal(result[0],true,JSON.stringify(result));
    await page.waitForTimeout(770)
 }
 async function check(name,settle=true){
    if(settle){
       await page.waitForFunction(()=>window.ready&&phoneHD.stats.pending===0&&document.getElementById('localProgress').hidden,null,{timeout:Math.min(36000,+env.TIMEOUT||36000)});
       await page.waitForTimeout(350)
    }
    let row=await page.evaluate(name=>{
       const shot=D.journey.shot(),ride=D.journey.ride;
       return {name,place:location.hash,ready:window.ready,dom:document.visibilityState,lost:renderer.getContext().isContextLost(),px:[canvas3.width,canvas3.height],
       pos:camera.position.toArray().map(x=>+x.toFixed(2)),...renderer.info.memory,programs:renderer.info.programs.length,frame:renderer.info.render.frame,
       inside:shot.anchor?.id||null,seat:shot.seat,watch:shot.bird,ride:ride.riding,pause:ride.paused,stats:phoneHD.stats,stalls:window._durations.slice(-4)}
    },name);
    assert(row.ready&&!row.lost);
    assert(row.stats.geometry<=46*1048576&&row.stats.texture<=34*1048576);
    const img=await page.screenshot({type:'jpeg',quality:91,scale:'css'});
    fs.writeFileSync(path.join(out,name+'.jpg'),img);
    const {data,info}=await sharp(img).resize(80,100,{fit:'fill'}).raw().toBuffer({resolveWithObject:true});
    let s=0,d=0;
    for(let y=25;y<65;y++)for(let x=8;x<72;x++){
       const k=(y*80+x)*info.channels,v=(data[k]+data[k+1]+data[k+2])/3;s+=v;d+=v*v
    }
    const count=40*64;
    row.luma=Math.round(s/count);row.sigma=Math.round(Math.sqrt(d/count-(s/count)**2));
    row.heap=hist.at(-1);row.ms=Date.now()-started;
    log.push(row);
    console.log(name,row.place,row.frame,mb(row.stats.geometry),mb(row.stats.texture),row.heap?.slice(1).join('+')||'',row.luma,row.sigma);
    assert(row.luma>8&&row.luma<249&&row.sigma>1,'Possibly blank render');
    if(errors.length)throw Error(errors.at(-1));
    return row
 }
 async function visit(id,delay=1100){
    await page.evaluate(s=>location.hash=s,id);
    await page.waitForTimeout(delay)
 }
 async function walk(){
    const from=await page.evaluate(()=>camera.position.toArray());
    const button=page.locator('.pad [data-key=w]');const r=await button.boundingBox();
    assert(r);
    if(cd){
      const dispatch=type=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[{x:r.x+r.width*.5,y:r.y+r.height*.5}]:[]});
      await dispatch('touchStart');await page.waitForTimeout(850);await dispatch('touchEnd')
    }else{
      await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.waitForTimeout(850);await page.mouse.up()
    }
    await page.waitForTimeout(400);
    const delta=await page.evaluate(x=>camera.position.distanceTo(new T.Vector3(...x)),from);
    console.log('Walked',delta.toFixed(2),'m');assert(delta>.05)
 }
 try{
    await page.goto(base+'?lang=zh&v='+(env.RELEASE||'album5')+'#staller',{waitUntil:'domcontentloaded'});
    await page.tap('#act');await loaded();const arrived=Date.now()-started;
    assert(page.url().includes('hd.html?'));assert(!desktop.length);
    await check('01-arrived');await walk();await check('02-steps');
    await page.setViewportSize({width:790,height:360});await page.waitForTimeout(750);
    const turned=await check('03-horizontal',false);assert(turned.px[0]>turned.px[1]);
    await page.setViewportSize(device.viewport);await page.waitForTimeout(560);
    await visit('melville-library-galleria');let r=await check('04-library');
    assert.equal(r.inside,'library');
    await page.tap('#reachCenter');await page.waitForTimeout(410);await page.tap('#reachCenter');
    await page.waitForTimeout(3800);
    await check('05-isc');assert(await page.evaluate(()=>{
       const p=camera.position,h=D.library,[u,v]=h.local(p.x,p.z),d=h.door;return d.inRoom(u-d.X,v-d.Z)
    }),'Walk through the ISC door');
    await visit('bus-I-1-to-4-ride');r=await check('06-coach');assert(r.ride);
    await page.tap('#ridePause');await page.waitForTimeout(390);assert(await page.evaluate(()=>D.journey.ride.paused));await page.tap('#ridePause');
    await visit('sit-pond',1800);r=await check('07-pond');assert(r.seat&&r.stats.pond);
    await page.tap('#seatFocus');await page.waitForTimeout(2000);await check('08-bird');
    await visit('main-stage',1350);await check('09-hall');
    await visit('deer',1300);await check('10-deer');
    await visit('staller');await page.tap('#walk');await page.waitForTimeout(600);await check('11-return');
    if(!env.SHORT){
       const ext=await page.evaluate(()=>!!renderer.getContext().getExtension('WEBGL_lose_context'));
       if(ext){
          await page.evaluate(()=>renderer.forceContextLoss());
          await page.waitForFunction(()=>campusPresentation.state==='lost');
          await page.waitForTimeout(320);
          await page.evaluate(()=>renderer.forceContextRestore());
          await page.waitForFunction(()=>window.ready&&campusPresentation.state==='live');
          await check('12-restored')
       }
       await page.reload({waitUntil:'domcontentloaded'});reloads++;await loaded();
       r=await check('13-reloaded');assert.equal(r.place,'#staller')
    }
    for(let i=0;i<+(env.CYCLES||0);i++){
      for(const [index,id]of ['west-campus','roth-pond','melville-library-galleria','main-stage','staller'].entries()){
        await visit(id,1050);await check('tour-'+i+'-'+index)
      }
    }
    assert(!errors.length&&!desktop.length);report={arrived,mb:mb(bytes),peak:Math.max(0,...hist.map(x=>x[1]+x[2]))};
    console.log('Finished',JSON.stringify(report),'warnings',warnings.slice(-3))
 }finally{
   if(timer)clearInterval(timer);
   fs.writeFileSync(path.join(out,'exercise.json'),JSON.stringify({log,errors,warnings,desktop,hist,report},null,1));
   if(!report)console.log('Interrupted',errors.slice(-2),warnings.slice(-3));
   await page.close().catch(()=>{});if(browser!==b)await browser.close()
 }
}).catch(e=>{console.error(e.stack);process.exitCode=1});
