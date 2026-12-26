// Sample composited browser frames rather than stale WebGL back buffers.
// Local only. Requires Playwright, Chrome or Edge and pngjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs'),{PNG}=require('pngjs');
run(async({b,out,base,errors})=>{
 const opts=process.env, width=Number(opts.WIDTH||1440),height=Number(opts.HEIGHT||864);
 const context=await b.newContext({viewport:{width,height},deviceScaleFactor:Number(opts.DPR||1.25)}),p=await context.newPage();
 const cdp=await p.context().newCDPSession(p),frames=[],events=[];
 let step='start';
 const mark=s=>{step=s;events.push({s,at:Date.now()})},file=k=>path.join(out,k);
 const pause=t=>p.waitForTimeout(t);
 const shot=async k=>p.screenshot({path:file(k+'.jpg'),quality:94,scale:'css'});
 p.on('pageerror',e=>errors.push(e.message.slice(0,250)));
 p.on('console',m=>{const s=m.text().slice(0,350);if(m.type()==='error')errors.push(s);if(/webgl|gpu|context|warn|framebuffer/i.test(s))events.push({s,at:Date.now()})});
 p.on('crash',()=>errors.push('Renderer crashed'));
 p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))events.push({s:r.url().slice(0,100),at:Date.now()})});
 await p.addInitScript(()=>{
   for(const e of ['visibilitychange','webglcontextlost','webglcontextrestored','pageshow','pagehide'])
    addEventListener(e,()=>console.debug('GPU '+e+' '+document.visibilityState+' '+location.pathname),true);
 });
 if(opts.BOOTLOSS)await p.addInitScript(()=>{
   if(location.pathname.endsWith('/hd.html')&&!new URL(location.href).searchParams.has('resume')){
     window.timing=step=>{
       if(step===3){
         const ext=renderer.getContext().getExtension('WEBGL_lose_context');
         if(!ext)throw Error('No simulation extension');
         ext.loseContext();setTimeout(()=>ext.restoreContext(),1200)
       }
     }
   }
 });
 const counters={};
 cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
   const buf=Buffer.from(data,'base64'),pic=PNG.sync.read(buf),{width:w,height:h}=pic;
   let n=0,total=0,sq=0,black=0;
   for(let j=Math.floor(h*.28);j<h*.68;j+=2)for(let i=Math.floor(w*.16);i<w*.84;i+=2){
     const k=4*(i+j*w),v=(pic.data[k]*54+pic.data[k+1]*183+pic.data[k+2]*19)/256;
     total+=v;sq+=v*v;black+=v<8;n++
   }
   const mean=total/n,sd=Math.sqrt(Math.max(0,sq/n-mean*mean)),frac=black/n;
   const dark=frac>.84||(mean<31&&sd<4);
   const obs={i:frames.length,step,at:Math.round(1000*metadata.timestamp),mean:+mean.toFixed(1),sd:+sd.toFixed(1),black:+frac.toFixed(3),dark};
   frames.push(obs);
   if((dark||mean<36)&&(counters[step]||0)<4){
      counters[step]=(counters[step]||0)+1;fs.writeFileSync(file('dim-'+step+'-'+obs.i+'.png'),buf)
   }
 });
 await cdp.send('Page.startScreencast',{format:'png',maxWidth:275,maxHeight:165,everyNthFrame:1});
 let f,device,elapsed,still;
 try{
   const id=opts.VIEW||'west-campus',begin=Date.now();
   if(opts.DIRECT){
     await p.goto(base+'hd.html?walk=1&lang=zh#'+id);f=p;
   }else{
     if(opts.SLOW)await p.route('**/tour/views/**',async r=>{await pause(1700);await r.continue()});
     await p.goto(base+'?lang=zh#'+id);
     await p.waitForFunction(()=>document.getElementById('loading').hidden);
     mark('quick');await pause(580);await shot('panorama');
     await p.locator('#act').click();mark('load');
     await p.locator('iframe').waitFor({state:'attached'});f=p.frames()[1];
   }
   await f.waitForFunction(()=>window.ready||document.querySelector('#splash > a'),undefined,{timeout:190000});
   mark('switch');
   if(f!==p)await p.locator('iframe.active').waitFor({timeout:12000});
   if(opts.BOOTLOSS)assert(await f.evaluate(()=>new URL(location.href).searchParams.has('resume')));
   device=await f.evaluate(()=>{
    const gl=renderer.getContext();
    return {screen:[innerWidth,innerHeight],render:[gl.drawingBufferWidth,gl.drawingBufferHeight],samples:gl.getParameter(gl.SAMPLES),post:displayView?.samples,reflections:typeof campusLight==='object'?campusLight.stats:null,textures:renderer.info.memory.textures,view:D.journey.items[D.journey.shot().idx].id}
   });
   elapsed=Date.now()-begin;
   console.log('active',elapsed,device);
   await pause(1050);mark('idle');await shot('arrival');
   await p.keyboard.down('w');mark('walk');await pause(2600);
   await p.mouse.move(width*.35,height*.5);await p.mouse.down();
   await p.mouse.move(width*.83,height*.57,{steps:40});await p.mouse.up();
   await pause(850);await p.keyboard.up('w');await shot('walking');
   if(!opts.SHORT){
     mark('resize');
     for(let i=1;i<=14;i++){
       await p.setViewportSize({width:width-16*i,height:height-9*i});await pause(55)
     }
     await p.setViewportSize({width,height});await pause(540);
     mark('background');
     const second=await context.newPage();await second.bringToFront();await pause(1100);
     await p.bringToFront();await second.close();await pause(800);await shot('return');
   }
   for(const slug of ['reading-break','melville','academic-mall','wang-center','east-walk','west-campus']){
     mark(slug);
     await f.evaluate(slug=>{D.journey.go(D.journey.items.find(x=>x.id===slug).i);D.journey.walk()},slug);
     await pause(1050);await shot(slug)
   }
   if(opts.SOAK){
     for(const [i,id]of ['academic-mall','east-walk','roth-pond','wang-center','melville','reading-break','west-campus','steps','library-east-doors','sac-lobby','west-campus'].entries()){
       mark('route-'+i);
       await f.evaluate(id=>{
          const dest=D.journey.items.find(x=>x.id===id);D.journey.go(dest.i);
          if(!D.journey.shot().walk)D.journey.walk();
          document.getElementById('light').click()
       },id);
       await pause(650);
       const key=['w','a','d','s'][i%4];
       await p.keyboard.down(key);await pause(1600);
       await p.mouse.move(width*.50,height*.53);await p.mouse.down();
       await p.mouse.move(width*(i%2?.19:.79),height*(i%2?.52:.58),{steps:42});await p.mouse.up();
       await pause(960);await p.keyboard.up(key);
       await shot('route-'+i+'-'+id);
       const ok=await f.evaluate(()=>window.ready&&!renderer.getContext().isContextLost()&&
         camera.position.toArray().every(Number.isFinite)&&renderer.info.render.calls>0);
       assert(ok,'No active scene at '+id)
     }
   }
   if(opts.LOSS){
     if(opts.VERIFY){
       // Compare the backing still to the current view before inducing
       // loss. Only inspect the small 2D copy outside the live renderer.
       still=await f.evaluate(()=>{
         const el=document.querySelector('#hdStill canvas');
         if(!el)return null;
         const px=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
         let sum=0;for(let i=0;i<px.length;i+=16)sum+=px[i]+px[i+1]+px[i+2];
         return {size:[el.width,el.height],mean:Math.round(sum*16/(px.length*3))}
       });
       assert(still?.mean>8&&Math.max(...still.size)<=960,'No usable fallback frame');
     }
     mark('lost');
     await f.evaluate(()=>{const ext=renderer.getContext().getExtension('WEBGL_lose_context');if(!ext)throw Error('No simulation extension');ext.loseContext();setTimeout(()=>ext.restoreContext(),1600)});
     await pause(960);await shot('lost');
     mark('recover');
     if(!opts.VERIFY)await pause(12000);
     if(opts.VERIFY)await f.waitForFunction(()=>window.ready&&!renderer.getContext().isContextLost(),undefined,{timeout:90000});
     await pause(1200);await shot('recovered');
     if(opts.VERIFY){
       mark('resumed');
       const before=await f.evaluate(()=>camera.quaternion.toArray());
       await p.mouse.move(width*.48,height*.48);await p.mouse.down();
       await p.mouse.move(width*.58,height*.48,{steps:16});await p.mouse.up();
       await pause(400);
       const moved=await f.evaluate(q=>camera.quaternion.angleTo(new T.Quaternion(...q)),before);
       assert(moved>.05,'Camera did not respond after graphics recovery');
       still.resumedDegrees=+(moved*180/Math.PI).toFixed(1);
       await shot('resumed')
     }
   }
 }finally{
   await cdp.send('Page.stopScreencast').catch(()=>{});
   const report={};for(const s of new Set(frames.map(v=>v.step))){
     const a=frames.filter(v=>v.step===s),dim=a.filter(v=>v.dark).length;
     report[s]=[a.length,dim,Math.min(...a.map(v=>v.mean)),Math.max(...a.map(v=>v.mean))]
   }
   fs.writeFileSync(file('frames.json'),JSON.stringify({device,elapsed,still,events,errors,report,frames},null,1));
   console.log('frames / dark / min / max',report,'errors',errors.slice(0,2));
   await context.close();
   if(opts.VERIFY){
     assert(!errors.length);assert(!frames.find(v=>v.dark&&v.step!=='start'));
     assert(report.walk?.[0]>0,'No walking samples');
     if(opts.LOSS)assert(report.lost?.[0]>0&&report.recover?.[0]>0,'Recovery was not sampled');
     if(opts.VERIFY_CACHED)assert(device?.reflections?.hdr&&device.reflections.faces===16,'Missing stored reflections')
   }
 }
}).catch(e=>{console.error(e);process.exitCode=1})
