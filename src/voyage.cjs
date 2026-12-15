// Exercise the same UI the static visitor gets, including floor hand-off and URL views.
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
let [,,edition='site',...flags]=process.argv;
const artifact='proof/'+edition;
fs.mkdirSync(artifact,{recursive:true});
const wide={width:1392,height:786},mobile={width:385,height:821};
const web=flags.includes('published')?'Release/site/index.html':'index.html';
(async()=>{
 let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 let p=await browser.newPage({viewport:wide,hasTouch:flags.includes('touch'),acceptDownloads:true}),report={pages:[],errors:[],outside:[],size:[],times:[]};
 const start=Date.now(),log=msg=>console.log(typeof msg==='string'?msg:JSON.stringify(msg).slice(0,240));
 p.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,1750));log(m.text().slice(0,490))}});
 p.on('pageerror',e=>{log(String(e).slice(0,450));report.errors.push(e.stack?.slice(0,340))});
 p.on('request',r=>{if(r.url().startsWith('http'))report.outside.push(r.url().slice(0,121))});
 const save=()=>fs.writeFileSync(artifact+'/report.json',JSON.stringify(report,null,2));
 const wait=async(n=3)=>p.evaluate(n=>new Promise(ok=>{let t=performance.now(),i=0;const frame=()=>{if(++i<=n)requestAnimationFrame(frame);else ok(performance.now()-t)};requestAnimationFrame(frame)}),n);
 const shot=async(name,pause=0)=>{if(pause)await p.waitForTimeout(pause);await p.screenshot({path:artifact+'/'+name+'.jpg',quality:94,timeout:33000,animations:'disabled'})};
 const click=selector=>p.locator(selector).click({timeout:45000});
 const code=fn=>p.evaluate(fn);
 try{
   let url=pathToFileURL(path.resolve(web)).href;
   await p.goto(url+(flags.includes('direct')?'#melville-library-galleria':''),{timeout:100000,waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.ready||document.querySelector('#hud')?.childElementCount===0,{},{timeout:120000});
   if(!await code(()=>!!window.ready))throw Error(await code(()=>document.querySelector('#hud').innerText));
   report.startup=Date.now()-start;log('Startup '+report.startup);
   await wait(6);
   const items=report.items=await code(()=>D.journey.items);
   log('Count '+items.length);
   if(!flags.includes('trails')){
   await shot('home');await click('#list');await shot('picker');
   await click('[data-type=inside]');await shot('indoor');
   await click('.kinds button[data-type=water]');await shot('pond');
   await click('#picker .close');
   const selected=flags.includes('short')?items.filter(v=>v.i<6||[7,10,12,14,15,16].includes(v.i)||v.indoor&&items[v.i-1].zone!==v.zone):items;
   let i=0;
   for(const item of selected){
     await p.evaluate(i=>D.journey.go(i),item.i);
     let elapsed=await wait(4);
     let sample=await code(()=>{
       const s=D.journey.shot(),[x,y,z]=camera.position.toArray(),floor=y-1.65,h=D.rooms.at(x,z,floor);
       return {idx:s.idx,walk:s.walk,track:s.track,eye:[x,y,z],pos:D.journey.step.locate(x,z,floor)?.id,anchor:s.anchor?.id,ground:D.groundAt(x,z),free:D.rooms.clear(x,z,floor),hash:location.hash,draw:renderer.info.render.calls,tris:renderer.info.render.triangles}
     });
     if(item.indoor&&(!sample.walk||sample.pos!==item.zone||!sample.free))report.errors.push('Floor '+item.id+' '+JSON.stringify(sample));
     if(sample.hash!=='#'+item.id)report.errors.push('Hash '+item.id+' '+sample.hash);
     report.pages.push({item:item.id,elapsed,...sample});
     await shot(item.i,Number(i===0)*320);
     if(item.indoor)await code(()=>D.journey.walk());
     else if(!sample.track){await code(()=>D.journey.walk());await wait(2)}
     if(!(i++%5)){save();log([item.i,item.id,Math.round(elapsed),sample.walk,sample.pos,report.errors.length])}
   }
   await p.evaluate(()=>D.journey.go(0));
   await click('#shortcut');await click('.loc[data-id="'+items.find(x=>x.id==='melville-library-galleria').i+'"]');
   await wait(3);await shot('entry');
   await p.keyboard.down('w');await wait(11);await p.keyboard.up('w');
   await click('#sound');await wait(2);report.music=await p.locator('#sound').textContent();await click('#sound');
   await click('#light');await shot('evening',500);
   await click('#shortcut');await wait(2);
   await click('#tour');await wait(3);await click('#tour');
   for(const size of [mobile,{width:320,height:670},{width:864,height:412},{width:1280,height:720}]){
     await p.setViewportSize(size);await wait(3);
     await code(()=>D.journey.go(0));await shot('small'+size.width,555);
     const rects=await code(()=>Array.from(document.querySelectorAll('nav,aside,.bottom,.pad,#mini,footer')).map(x=>[x.id||x.className||x.tagName,x.getBoundingClientRect().toJSON()]));
     report.size.push([size.width,rects]);
     await click('#list');await click('[data-type=inside]');await shot('drawer'+size.width);
     await click('.loc[data-id="'+items.find(x=>x.id==='sac-dining').i+'"]');
     await shot('room'+size.width,588)
   }
   await code(()=>D.journey.go(7));await click('#shortcut');await wait(8);
   report.tracking=await code(()=>D.journey.shot());
   await click('#walk');await wait(2);report.shore=await code(()=>D.journey.shot());await shot('shore');
   }
   report.walks=[];
   for(const stop of await code(()=>D.stops.checkpoints)){
     await click('#trail');await click('[data-stop="'+stop.id+'"]');
     await wait(3);await shot('stamp'+stop.id,374);
     const route=await p.evaluate(stop=>{
       const s=D.journey.shot(),[x,y,z]=s.looking;
       let q=s.anchor,d=Math.hypot(x,z),best=Infinity,maxStep=0,err=null;
       if(!q||!s.walk||s.idx!==stop.id)return {id:stop.id,err:'spawn'};
       let start=[q.x,q.floor,q.z],finish=start;
       for(let i=0;i<600;i++){
          let dist=Math.hypot(q.x-stop.x,q.z-stop.z);
          if(dist<best){best=dist;finish=[q.x,q.floor,q.z,q.id]}
          if(dist<.1)break;
          let prev=q;q=D.journey.step.move(q,x*.06/d,z*.06/d);
          maxStep=Math.max(maxStep,Math.abs(q.floor-prev.floor));
          if(prev.x===q.x&&prev.z===q.z)break;
       }
       return {id:stop.id,start,finish,maxStep,best,err:best<D.stops.radius?null:'blocked'}
     },stop);
     report.walks.push(route);log(route);if(route.err)report.errors.push('Trail '+stop.id+' '+route.err);
   }
   log({errors:report.errors.length,outside:report.outside,music:report.music,landing:report.shore?.anchor?.id,pages:report.pages.length});
 }finally{save();await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,800));process.exitCode=1})
