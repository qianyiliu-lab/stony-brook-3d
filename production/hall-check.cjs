// Exercise the default soundtrack, a muted visit and Staller's special cue.
const assert=require('node:assert/strict'),run=require('./browser.cjs');
const path=require('node:path');
run(async({b,out,base,errors})=>{
 const long=process.env.CHECK_HD==='1',mobile=process.env.PHONE==='1';
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1336,height:822},isMobile:mobile,hasTouch:mobile});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,200));console.log(errors.at(-1))}});
 const files=[];
 p.on('request',r=>{if(r.url().includes('.mp3'))files.push(r.url().split('/').pop())});
 await p.addInitScript(()=>{
   window.clocks=[];window.starts=[];window.outputs=[];
   const Orig=Audio;
   window.Audio=class extends Orig{
    constructor(...args){
      super(...args);clocks.push(this);
      this.addEventListener('playing',()=>starts.push([this.src.split('/').pop(),this.currentTime]))
    }
   };
   const AC=AudioContext;
   window.AudioContext=class extends AC{
    createGain(){
      const g=super.createGain(),meter=this.createAnalyser();g.connect(meter);
      outputs.push(meter);return g
    }
   };
   window.loud=()=>outputs.some(meter=>{
      const out=new Float32Array(2048);meter.getFloatTimeDomainData(out);
      return out.some(v=>Math.abs(v)>.001)
   })
 });
 const go=async(route)=>{
   await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:66000});
   await p.waitForSelector('#sound:visible',{timeout:160000});
   if(!route.includes('html'))await p.waitForSelector('#stage.painted');
   if(route.startsWith('sky'))await p.waitForSelector('#loading',{state:'hidden'});
   await p.waitForTimeout(330)
 };
 const hear=async song=>{
   await p.waitForFunction(s=>clocks.some(a=>!a.paused&&a.src.endsWith('/'+s+'.mp3')&&a.currentTime>.31)&&loud(),song,{timeout:16500});
 };
 const sound=p.locator('#sound');
 const unlock=async()=>{
   assert.equal(await sound.getAttribute('aria-pressed'),'true');
   const pending=await p.evaluate(()=>!starts.length);
   if(pending){
    if(mobile)await p.touchscreen.tap(187,337);else await p.mouse.click(464,380)
   }
   console.log(pending?'Activated on first input':'Automatic sound',p.url().split('/').pop())
 };
 const shot=async name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:90});
 const scene=async id=>{
   await p.evaluate(id=>{location.hash=id},id);
   await p.waitForFunction(id=>document.documentElement.dataset.view===id,id,{timeout:18000})
 };
 const time=async id=>p.evaluate(id=>clocks.find(a=>a.src.endsWith('/'+id+'.mp3'))?.currentTime,id);
 await go('?lang=zh&v=hall1#roth-pond');
 await shot('first');await unlock();await hear('pond');
 await scene('main-stage');await hear('recital');await p.waitForTimeout(720);
 const parked=await time('pond');assert(parked>.23);
 await scene('concert-shell');await scene('concert-grand');await scene('from-the-apron');
 await p.waitForTimeout(320);await shot('recital');
 assert.equal(await time('pond'),parked);
 assert.equal(await p.evaluate(()=>starts.filter(a=>a[0]==='recital.mp3').length),1);
 assert(await p.evaluate(()=>campusMusic.pianoTime>.8&&campusMusic.recital));
 await scene('staller-lobby');await hear('pond');
 await p.waitForTimeout(850);assert(await time('pond')>parked);
 assert.equal(await p.evaluate(()=>clocks.filter(a=>!a.paused).length),1);
 assert.equal(await p.evaluate(()=>campusMusic.pianoTime),-1);
 await sound.click();await p.waitForTimeout(140);
 await scene('concert-grand');await p.waitForTimeout(300);
 assert.equal(await sound.getAttribute('aria-pressed'),'false');
 assert(await p.evaluate(()=>clocks.every(a=>a.paused)));
 const quiet=files.length;
 await go('sky.html?lang=en&v=hall1');
 assert.equal(await sound.getAttribute('aria-pressed'),'false');
 assert.equal(files.length,quiet);
 await sound.click();await hear('dusk');
 await go('?lang=en&v=hall1#concert-grand');
 await unlock();await hear('recital');await shot('direct');
 await p.locator('#language').click();await p.waitForTimeout(360);
 assert.equal(await p.evaluate(()=>starts.length),1);
 console.log('Round trip, mute, reload and direct entry passed',files);
 if(process.env.COMPLETE_SOLO){
   // A natural ending should crossfade back without restarting the recital.
   await p.waitForFunction(()=>!campusMusic.recital&&starts.length>1&&loud(),null,{timeout:101000});
   assert.equal(await p.evaluate(()=>starts.filter(a=>a[0]==='recital.mp3').length),1);
   console.log('Solo played through.',await p.evaluate(()=>starts));
 }
 if(long){
   await go('hd.html?walk=1&lang=zh&v=hall1#concert-grand');
   await unlock();await hear('recital');
   await p.waitForFunction(()=>!!D.playhead,null,{timeout:10000});
   const start=await p.evaluate(()=>[campusMusic.pianoTime,clocks.at(-1).currentTime,typeof stallerRecital,D.journey.shot().anchor?.id]);
   console.log('HD clock',start);assert(Math.abs(start[0]-start[1])<.03);assert.equal(start[2],'object');
   // Exercise late key attacks beyond the original suite's 70-second clock.
   const checked=await p.evaluate(()=>{
     const note=Object.keys(stallerRecital).find(key=>stallerRecital[key].some(([t])=>t>82));
     const [on]=stallerRecital[note].find(([t])=>t>82);
     const key=scene.getObjectByName('Staller • action '+note.padStart(3,'0'));
     const pedal=scene.getObjectByName('Staller • sustain lever');
     if(!key||!pedal)return null;
     D.playAction(-1,null);const rest=key.rotation.x;
     D.playAction(on+.01,stallerRecital);
     const pressure=Math.abs(key.rotation.x-rest);
     D.playAction(87.4,stallerRecital);const tail=pedal.rotation.x;
     D.playAction(89.82,stallerRecital);const end=pedal.rotation.x;
     D.playAction(campusMusic.pianoTime,stallerRecital);
     return {note,on,pressure,tail,end}
   });
   console.log('Cadenza',checked);
   assert(checked&&checked.pressure>.004&&checked.tail>.01&&checked.end===0);
   await shot('grand');
   await p.evaluate(()=>D.journey.go(D.journey.items.findIndex(i=>i.id==='main-stage')));
   await p.waitForTimeout(380);assert.equal(await p.evaluate(()=>starts.length),1);
   await p.evaluate(()=>D.journey.go(D.journey.items.findIndex(i=>i.id==='staller-lobby')));
   await p.waitForFunction(()=>!campusMusic.recital&&loud(),null,{timeout:12000});
   await p.evaluate(()=>D.journey.go(D.journey.items.findIndex(i=>i.id==='concert-shell')));
   await hear('recital');await shot('stage');
   console.log('HD cue restored',await p.evaluate(()=>starts));
   // Spawn on the upper landing, cross the doorway with real movement input,
   // then step back into the lobby. The selected viewpoint remains unchanged.
   const entrance=await p.evaluate(()=>{
     const u=30.58+11.464,v=-60.38,s=Math.sin(.157),c=Math.cos(.157);
     const x=93+u*c-v*s,z=-46+u*s+v*c;
     D.journey.walk({from:[x,z],x:x+s,z:z-c,rise:0});
     const a=D.journey.shot().anchor;
     return [a.id,...D.rooms.registry.get('theatre').local(a.x,a.z)]
   });
   console.log('Landing',entrance);
   assert.equal(entrance[0],'theatre');assert(Math.abs(entrance[2]+60.38)<.08);
   await p.waitForFunction(()=>!campusMusic.recital&&loud(),null,{timeout:12000});
   const cross=async(key,inside)=>{
     await p.keyboard.down(key);
     try{await p.waitForFunction(inside=>{
       const a=D.journey.shot().anchor,v=D.rooms.registry.get('theatre').local(a.x,a.z)[1];
       return inside?v< -61.87:v> -60.92
     },inside,{timeout:7300})}finally{await p.keyboard.up(key)}
     await p.waitForFunction(inside=>campusMusic.recital===inside&&loud(),inside,{timeout:12300})
   };
   await cross('w',true);await hear('recital');await shot('doorway');
   await cross('s',false);await p.waitForTimeout(1040);
   assert.equal(await p.evaluate(()=>clocks.filter(a=>!a.paused).length),1);
   console.log('Walked through the stage doors in both directions.');
 }
 if(process.env.EMBED){
   await go('?lang=zh&v=hall1#concert-grand');
   await unlock();await hear('recital');
   const early=await time('recital');
   await p.locator('#act').click();
   await p.waitForSelector('#fullStage.active',{timeout:174000});
   const frame=p.frameLocator('#fullStage');
   await frame.locator('#sound:visible').waitFor();
   const seamless=await p.evaluate(()=>{
     const view=document.getElementById('fullStage').contentWindow;
     return {shared:view.campusMusic===campusMusic,starts:starts.length,clock:view.campusMusic.pianoTime}
   });
   assert(seamless.shared&&seamless.starts===1&&seamless.clock>early);
   console.log('Embedded transition',seamless);
   await frame.locator('#sound').click();
   await p.waitForTimeout(180);
   assert(await p.evaluate(()=>clocks.every(a=>a.paused)));
   await frame.locator('#sound').click();await hear('recital');
 }
 await p.close();assert.deepEqual(errors,[])
}).catch(e=>{console.error(e.stack);process.exitCode=1})
