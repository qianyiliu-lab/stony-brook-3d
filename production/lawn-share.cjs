// Round-trip the same camera, light and time through a shared URL. The
// QR images and cards can be decoded separately with check-postcards.py.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict');
require('./browser.cjs')(async({b,out,base,errors})=>{
 const results=[],release=!!process.env.CARDS;
 const proofs=release?[[390,844,3,'zh','warm'],[414,896,3,'en','warm']]:[[390,844,3,'zh','warm'],[1360,840,1,'en','day'],
     [320,568,1,'en','dusk'],[1500,900,1,'zh','warm'],[412,915,2,'zh','dusk'],[768,393,1,'en','warm']];
 for(const [w,h,ratio,lang,mode]of proofs){
   const mobile=w<800;
   const p=await b.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:ratio,acceptDownloads:true,reducedMotion:release?'reduce':'no-preference'});
   const requests=[];
   p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,150));errors.push(m.text().slice(0,200))}});
   const shot=id=>p.screenshot({path:path.join(out,w+'-'+id+'.jpg'),quality:95,scale:'css'});
   const tap=sel=>mobile?p.tap(sel):p.click(sel);
   const opening=async()=>{
     await p.waitForFunction(()=>document.getElementById('loading')?.hidden&&!document.querySelector('#play').disabled);
     await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/lawn/view')));
     await p.waitForTimeout(670)
   };
   await p.goto(base+'sky.html?lang='+lang+'&v=lawn2'+(release?'#s=2042,322,880,830,63':'&light='+mode));await opening();
   assert(!requests.some(u=>/qrcode\.js|lawn-card/.test(u)),'Sharing should load on demand');
   if(w===320||w===1500||w===412){
     await p.mouse.move(w*.61,h*.42);await p.mouse.down();
     await p.mouse.move(w*(w===412?.28:.41),h*.385,{steps:11});await p.mouse.up();
     if(w===320)await p.keyboard.press('+');
     if(w===412)await p.locator('#range').tap({position:{x:167,y:10}});
     await p.waitForTimeout(820)
   }
   const time=await p.locator('#range').inputValue();
   const before=await shot('before');
   const share=w===1360?()=>p.keyboard.press('p'):()=>tap('#share');
   await share();await p.waitForSelector('#postcard[open]',{timeout:3500});
   await p.waitForFunction(()=>!document.getElementById('cardPreview').disabled&&document.getElementById('keepsake').naturalWidth>0,null,{timeout:16000});
   const href=await p.locator('#address').inputValue(),dest=new URL(href);
   assert.equal(dest.protocol,'https:');assert.equal(dest.searchParams.get('lang'),lang);
   assert(dest.pathname.endsWith('/sky.html'));
   assert.match(dest.hash,/^#s=/);
   const positions=await p.evaluate(()=>[...document.querySelectorAll('#postcard button:not([hidden]),#saveCard')].filter(e=>{
     const {x,y,width,height}=e.getBoundingClientRect();
     return !e.contains(document.elementFromPoint(x+width*.5,y+height*.5))||y<0||x<0||x+width>innerWidth+1||y+height>innerHeight+1
   }).map(e=>e.id));
   assert.deepEqual(positions,[],'Postcard layout at '+w+' '+positions);
   await shot('card');
   const download=async(key,ext)=>{
     const saved=p.waitForEvent('download');await tap('#saveCard');const file=await saved;
     assert(file.suggestedFilename().endsWith(ext));
     const dest=release?(ext==='jpg'?'Lawn-':'QR-Lawn-')+lang.toUpperCase()+'.'+ext:w+'-'+key+'.'+ext;await file.saveAs(path.join(out,dest));
     return dest
   };
   const card=await download('postcard','jpg');
   await tap('#flipCard');await p.waitForFunction(()=>{const e=document.querySelector('#keepsake');return e.naturalWidth>500&&e.naturalWidth===e.naturalHeight});
   await shot('qr');const qr=await download('qr','png');
   await tap('#cardPreview');
   await tap('#postClose');
   assert(await p.isHidden('#postcard'));
   await p.goto(base+'sky.html'+dest.search+dest.hash);await opening();
   assert.equal(await p.locator('#range').inputValue(),time);
   const after=await shot('reopened');
   const luminance=img=>sharp(img).greyscale().resize(180,180).raw().toBuffer();
   const [a,z]=await Promise.all([luminance(before),luminance(after)]);
   const mae=a.reduce((v,x,k)=>v+Math.abs(x-z[k]),0)/a.length;
   console.log(w,mode,dest.hash,mae.toFixed(3));
   assert(mae<5,'View changed after sharing');
   results.push({card,qr,href});
   await p.evaluate(()=>location.hash='#s=3031,220,790,488,240');
   await p.waitForFunction(()=>document.getElementById('range').value==='368',null,{timeout:3000});
   await p.close();
   fs.writeFileSync(path.join(out,'links.json'),JSON.stringify(results,null,2));
   if(errors.length)throw Error(errors[0])
 }
}).catch(e=>{console.error(e);process.exitCode=1})
