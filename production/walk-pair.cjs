// Frame comparison against the reference stream, with a fixed wildlife seed.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const places=require('../docs/tour/places.json');
run(async({b,base,out,errors})=>{
 const runs={};
 const browser=await b.newContext({viewport:{width:1152,height:648}});
 for(const mode of ['full','packed','baseline']){
   const p=await browser.newPage();
   const chunks=[];
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,148))});
   p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,160))}});
   p.on('request',r=>{if(r.url().includes('/chunks/'))chunks.push(r.url())});
   await p.addInitScript(()=>{
     let seed=98734521;
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     window.stages=[];window.timing=key=>stages.push([key,Math.round(performance.now())])
   });
   await p.addInitScript(run=>window.runId=run,mode);
   await p.goto(base+'hd.html?render&baked&wild=16874023&lang=en&'+mode);
   await p.waitForFunction(()=>window.ready,undefined,{timeout:150000});
   const report=await p.evaluate(()=>{
     const chunks=performance.getEntriesByType('resource').filter(t=>t.name.includes('/chunks/'));
     const bytes=chunks.reduce((a,b)=>a+b.encodedBodySize,0);
     const backup=!!D.insetSurvey;
     const c=document.createElement('canvas');c.width=440;c.height=362;
     const ctx=c.getContext('2d'),img=D.surveyMaterial.map.image;
     ctx.fillStyle='#132531';ctx.fillRect(0,0,440,362);
     if(backup)ctx.drawImage(img,0,0);
     else ctx.drawImage(img,(R-1260)*img.width/2880,(R-1140)*img.height/2880,
       2580*img.width/2880,2123*img.height/2880,0,0,440,362);
     function hash(buf){
       return crypto.subtle.digest('SHA-256',buf).then(v=>Array.from(new Uint8Array(v),x=>x.toString(16).padStart(2,'0')).join(''))
     }
     window.sampleView=async(v,n)=>{
       light(n);camera.up.set(0,1,0);pose(v.eye,v.aim,v.fov);camera.near=v.indoor?.04:.06;
       camera.updateProjectionMatrix();draw(6.3);draw(6.3);
       const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
       const frame=new Uint8Array(w*h*4);
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,frame);
       let lit=0;for(let k=0;k<frame.length;k+=4)if(frame[k]+frame[k+1]+frame[k+2]>18)lit++;
       if(gl.getError()||!lit)throw Error('Invalid '+v.id);
       const ref=await caches.open('pixel-check'),url='view-test/'+v.id+n;
       const digest=await hash(frame);
       if(runId==='full'){
         await ref.put(url,new Response(frame,{headers:{'X-sum':digest}}));
         return {hash:digest,lit,w,h,id:v.id,n}
       }
       const response=await ref.match(url);
       let count=0,worst=0,gain=0,over=0,examples=[];
       if(response.headers.get('X-sum')!==digest){
         const prior=new Uint8Array(await response.arrayBuffer());
         for(let k=0;k<frame.length;k+=4){
           let peak=0;
           for(let j=k;j<k+4;j++)peak=Math.max(peak,Math.abs(prior[j]-frame[j]));
           if(!peak)continue;
           count++;gain+=peak;
           if(peak>2)over++;
           if(peak>worst||examples.length<2){
             examples.push([k/4%w,h-1-Math.floor(k/(4*w)),peak,
               Array.from(prior.subarray(k,k+4)),Array.from(frame.subarray(k,k+4))])
           }
           worst=Math.max(worst,peak)
         }
       }
       return {hash:digest,lit,w,h,id:v.id,n,count,worst,gain,over,examples}
     };
     const at=Math.round(performance.now());
     return hash(ctx.getImageData(0,0,440,362).data).then(map=>({map,at,backup,bytes,stages,light:campusLight.stats}))
   });
   report.chunks=chunks.length;report.views=[];
   console.log(mode,report.at,report.bytes,report.chunks,report.backup,report.map.slice(0,8));
   assert.equal(report.backup,mode==='packed');assert.equal(report.chunks,mode==='packed'?19:mode==='full'?23:0);
   assert.equal(report.light.faces,16);assert(report.light.hdr);
   const lights=process.env.ALL_LIGHTS?[.12,.83,1.72]:[.83];
   for(const n of lights)for(const v of places){
     const result=await p.evaluate(([v,n])=>sampleView(v,n),[v,n]);
     report.views.push(result)
   }
   runs[mode]=report;
   fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(report,null,1));
   console.log(mode,'views',report.views.length,'rendered');await p.close()
 }
 assert.deepEqual(errors,[]);
 assert.equal(runs.full.map,runs.packed.map);
 const diffs=runs.full.views.filter((v,i)=>v.hash!==runs.packed.views[i].hash);
 console.log(diffs.length,'frame differences',diffs.slice(0,5).map(v=>v.id));
 for(const mode of ['packed','baseline']){
   const changed=runs[mode].views.filter(v=>v.count);
   const worst=Math.max(0,...changed.map(x=>x.worst)),count=changed.reduce((a,b)=>a+b.count,0);
   const total=runs[mode].views.reduce((n,v)=>n+v.w*v.h,0);
   console.log(mode,'vs full',changed.length,'frames',count,'of',total,'pixels',worst,'peak');
   // The baseline is a second render of the identical reference stream.
   assert(worst<=1&&count<.00001*total,'Unexpected image change in '+mode)
 }
 await browser.close();
}).catch(e=>{console.error(e);process.exitCode=1})
