// Exercise compact and original caches, a broken response and retries on localhost.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),run=require('./browser.cjs');
run(async({b,out,base,errors})=>{
 assert(base.startsWith('http://127.0.0.1:'),'Fault injection is local only');
 const log=[];
 async function visit(p,mode,expected){
   const used=[],failed=[],manifest=[];
   const watch=r=>{
     if(r.url().includes('/chunks/'))used.push(r.url().split('/').at(-1));
     if(r.url().includes('/walk-pack.js'))manifest.push(r.url())
   };
   const handle=e=>failed.push(e.message);
   p.on('request',watch);p.on('pageerror',handle);
   await p.goto(base+'hd.html?walk=1&lang=zh&v=swift1&noPreview&test='+mode+'#clouds');
   await p.waitForFunction(()=>window.ready&&D.journey?.shot()?.sky===true,undefined,{timeout:150000});
   const details=await p.evaluate(async()=>{
      const keys=await (await caches.open('courts-hd-v1')).keys();
      const r=performance.getEntriesByType('resource').filter(r=>r.name.includes('/chunks/'));
      return {packed:!!D.insetSurvey,at:Math.round(performance.now()),cache:keys.filter(r=>r.url.includes('/chunks/')).length,
        bytes:r.reduce((n,x)=>n+x.encodedBodySize,0),width:D.surveyMaterial.map.image.width,light:campusLight.stats.faces}
   });
   p.off('request',watch);p.off('pageerror',handle);
   const item={mode,...details,requests:used.length,unique:new Set(used).size,manifest:manifest.length,failed};
   console.log(JSON.stringify(item));log.push(item);
   assert.deepEqual(failed,[]);assert.equal(details.packed,expected.packed);
   assert.equal(details.cache,expected.packed?19:23);assert.equal(used.length,expected.requests);
   assert.equal(item.unique,expected.unique??expected.requests);assert.equal(details.width,expected.packed?440:3072);
   if(expected.manifest!==undefined)assert.equal(manifest.length,expected.manifest);
   if(details.light!==16)throw Error('Reflection capture failed')
 }
 {
   const p=await b.newPage({viewport:{width:1066,height:718}});
   let drop=0;
   await p.route('**/chunks/*.bin',async r=>{
     const test=++drop;
     if(test===1)return r.abort('connectionreset');
     if(test===2)return r.fulfill({status:200,contentType:'application/octet-stream',body:Buffer.from([0,1,2])});
     await r.continue()
   });
   await visit(p,'interrupted',{packed:true,requests:21,unique:19});
   await visit(p,'warm',{packed:true,requests:0});
   await p.evaluate(async()=>{
     const c=await caches.open('courts-hd-v1');
     const key=(await c.keys()).find(x=>x.url.includes('/chunks/'));
     await c.put(key,new Response(Uint8Array.from([3,2,1])))
   });
   await visit(p,'badcache',{packed:true,requests:1});
   await p.close()
 }
 {
   const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
   await p.route('**/tour/walk-pack.js*',r=>r.abort('failed'));
   await visit(p,'recipe-unavailable',{packed:false,requests:23,manifest:1});
   await visit(p,'old-repeat',{packed:false,requests:0,manifest:0});
   await p.unrouteAll();
   await p.evaluate(async()=>{
     const c=await caches.open('courts-hd-v1');
     const key=(await c.keys()).find(x=>x.url.includes('/chunks/'));
     await c.delete(key)
   });
   await visit(p,'partial-original',{packed:false,requests:1,manifest:1});
   await p.close()
 }
 fs.writeFileSync(path.join(out,'cache.json'),JSON.stringify(log,null,1))
}).catch(e=>{console.error(e);process.exitCode=1})
