// Record complete loads, including materials, reflection textures, code and UI.
// Optional Mbps limit for the network only. This does not emulate mobile silicon.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),run=require('./browser.cjs');
const rate=Number(process.env.MBPS||0);
run(async({b,out,base,errors})=>{
 const results=[];
 for(const scenario of (process.env.RUNS||'desktop,phone').split(',')){
   const phone=scenario.includes('phone'),full=scenario.includes('full'),saver=scenario.includes('saver');
   const p=await b.newPage({isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?3:1,viewport:phone?{width:390,height:844}:{width:1412,height:824}});
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Network.enable');
   if(rate)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:rate*125000,uploadThroughput:rate*25000});
   await p.addInitScript(save=>{
     performance.setResourceTimingBufferSize(4000);
     window.steps=[];window.timing=key=>steps.push([key,Math.round(performance.now())]);
     if(save)Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',saveData:true}})
   },saver);
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,160))});
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-94))});
   const url=base+'hd.html?walk=1&lang=zh&v=swift1&noPreview'+(full?'&full':'')+'#clouds';
   const bytes={};let total=0;
   cdp.on('Network.responseReceived',e=>{if(/^https?:/.test(e.response.url))bytes[e.requestId]=e.response.url});
   cdp.on('Network.loadingFinished',e=>{if(bytes[e.requestId])total+=e.encodedDataLength});
   await p.goto(url,{timeout:90000});
   await p.waitForFunction(()=>window.ready&&D.journey.shot().sky&&skyU.weatherReady.value&&skyU.iceReady.value,null,{timeout:260000});
   const details=await p.evaluate(()=>{
     const resources=performance.getEntriesByType('resource').filter(t=>t.name.startsWith('http'));
     const chunks=resources.filter(t=>t.name.includes('/chunks/'));
     const size=list=>list.reduce((n,r)=>n+r.encodedBodySize,0);
     return {at:Math.round(performance.now()),chunks:chunks.length,body:size(resources),main:size(chunks),
       recipe:!!D.insetSurvey,px:[renderer.domElement.width,renderer.domElement.height],views:campusLight.stats.faces,
       chunkEnd:Math.round(Math.max(...chunks.map(t=>t.responseEnd))),step:steps}
   });
   const entry={scenario,rate,bytes:total,...details};results.push(entry);
   const {step,...summary}=entry;console.log(JSON.stringify(summary));
   fs.writeFileSync(path.join(out,'transfer.json'),JSON.stringify(results,null,1));
   assert.equal(details.recipe,!full);assert.equal(details.chunks,full?23:19);assert.deepEqual(errors,[]);
   await p.screenshot({path:path.join(out,scenario+'.jpg'),scale:'css',quality:94});
   await p.close()
 }
}).catch(e=>{console.error(e);process.exitCode=1})
