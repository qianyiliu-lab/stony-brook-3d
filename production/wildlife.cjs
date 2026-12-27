// Exercises the public wildlife controls. WILD_SEED fixes a layout.
// Set MOBILE=1 for the coarse pointer route and WILDLIFE_ALL=1 to inspect every bird.
const run=require('./browser.cjs'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),opts=process.env;
run(async({b,out,base,errors})=>{
 const mobile=!!opts.MOBILE,seed=opts.WILD_SEED;
 const w=mobile?390:1440,h=mobile?844:810;
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
 const keys=[],events=[];
 p.on('pageerror',e=>{errors.push(e.message.slice(0,200));console.log(errors.at(-1))});
 p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|INVALID_VALUE|INCOMPLETE_FRAMEBUFFER|^Wildlife/.test(m.text()))errors.push(m.text().slice(0,220))});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-85))});
 const wait=n=>p.waitForTimeout(n),tap=s=>mobile?p.locator(s).tap():p.locator(s).click();
 const image=async(name,ms=330)=>{await wait(ms);await p.screenshot({path:path.join(out,name+'.jpg'),quality:94,scale:'css'})};
 const url=base+'hd.html?v=grove3&walk=1&lang=zh'+(seed?'&wild='+seed:'')+'#deer';
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 await p.waitForFunction(()=>window.ready||document.querySelector('#splash>a'),null,{timeout:195000});
 await p.waitForFunction(()=>D.deer?.loaded||D.deer?.error,null,{timeout:30000});
 const meta=await p.evaluate(()=>({seed:D.deer.seed,loaded:D.deer.loaded,count:D.deer.entries.length,spots:D.deer.rows.map(r=>r.index),water:D.geese?.entries.length}));
 console.log(JSON.stringify(meta));assert(meta.loaded&&meta.count>=6&&meta.water===5);
 for(let i=0;i<meta.count/2;i++){
   if(i===1){await tap('#rest');await image('find');await tap('#findDeer')}
   if(i>=2)await p.keyboard.press('g');
   await image('glade'+i,685);
   const result=await p.evaluate(()=>{
     const {rows,at}=D.deer,shot=D.journey.shot(),row=rows[at],V=T.Vector3;
     const animals=row?.pair?.map(a=>{
       const point=new V(a.x,D.outdoorY(a.x,a.z)+.655,a.z).project(camera);
       return {center:point.toArray(),head:a.rig.aim.clone().project(camera).toArray(),
         floor:D.outdoorY(a.x,a.z),yaw:a.yaw,raised:a.raised,visible:a.rig.root.visible}
     });
     return {at,deer:shot.deer,walk:shot.walk,eye:camera.position.toArray(),id:location.hash,animals}
   });
   keys.push(result);
   if(result.at!==i||result.deer==null||!result.walk)errors.push('Bad view '+i);
   if(!result.animals?.every(a=>a.visible&&Math.abs(a.center[0])<.98&&Math.abs(a.center[1])<.97))errors.push('Outside view '+i);
   if(i===0||opts.CLOSE_ALL){
     await tap('#deerLens');await image('close'+i+'a',940);
     assert.equal(await p.evaluate(()=>D.journey.shot().deerLens),0);
     if(i===0){
       const download=p.waitForEvent('download',{timeout:18000});
       await tap('#deerPhoto');const file=await download;
       await file.saveAs(path.join(out,'deer-print.jpg'));
       assert.match(file.suggestedFilename(),/deer-1\.jpg$/);
       assert(fs.statSync(path.join(out,'deer-print.jpg')).size>12000)
     }
     if(mobile)await tap('#shortcut');else await p.keyboard.press('n');
     await image('close'+i+'b',1000);
     assert.equal(await p.evaluate(()=>D.journey.shot().deerLens),1);
     if(mobile)await tap('#deerLens');else await p.keyboard.press('Escape');
     await wait(300);assert.equal(await p.evaluate(()=>D.journey.shot().deerLens),null)
   }
   if(i===0){
     await tap('#light');await image('dusk');await tap('#light');await image('sun');await tap('#light');
     await p.keyboard.down('w');await wait(520);await p.keyboard.up('w');await image('approach',920)
   }
 }
 await tap('#rest');await tap('[data-seat="sit-pond"]');
 await p.waitForFunction(()=>D.journey.shot().seat==='sit-pond'&&!D.journey.shot().sitting);
 await image('geese');const prev=await p.evaluate(()=>D.roth.tap.total);
 await tap('#ripple');await image('pulse',1220);
 const where=await p.evaluate(()=>{
   const a=D.roth.tap,v=a.last.clone().project(camera);return [a.total,innerWidth*(1+v.x)*.5,innerHeight*(1-v.y)*.5]
 });
 assert.equal(where[0],prev+1);
 if(mobile)await p.touchscreen.tap(where[1],where[2]);else await p.mouse.click(where[1],where[2]);
 await wait(155);assert.equal(await p.evaluate(()=>D.roth.tap.total),prev+2,'Pond point');
 await tap('#seatFocus');
 for(let i=0;i<(opts.WILDLIFE_ALL?9:7);i++){
   if(i)await tap('#seatNext');
   await image('bird'+i,i===0?1250:890);
   const v=await p.evaluate(()=>[D.journey.shot().bird,camera.fov,document.getElementById('species').textContent]);
   events.push(v);if(v[0]!==['g3','g4','g0','g1','g2',0,1,2,4][i])errors.push('Missing bird '+i)
 }
 await tap('#seatFocus');await p.waitForFunction(()=>!D.journey.shot().sitting);
 assert.equal(await p.evaluate(()=>renderer.getContext().getError()),0);
 fs.writeFileSync(path.join(out,'wildlife.json'),JSON.stringify({meta,keys,events,errors},null,2));
 console.log(events.map(a=>a[0]).join(' '),errors);
 assert(!errors.length)
}).catch(e=>{console.error(e);process.exitCode=1})
