'use strict';
// Cross-origin integration with the LOCAL review worker, isolated local D1/R2
// and a generated test card. Never contacts the hosted photo service.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const run=require(path.resolve('production/browser.cjs'));
run(async({b,out,base,errors})=>{
 assert.ok(base.startsWith('http://127.0.0.1:'));
 const desk='http://127.0.0.1:8842',js=fs.readFileSync('docs/tour/memories.js','utf8')
   .replace(/const base=location\.origin===.*\n.*:null;/,'const base="'+desk+'/api/";');
 assert.ok(!js.includes('.chatgpt.site'));
 const snap=async(p,name)=>{await p.waitForTimeout(170);await p.screenshot({path:path.join(out,name+'.jpg'),quality:90})};
 const participant=async(mobile=false,reviewer=false)=>{
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:844},hasTouch:mobile,isMobile:mobile});
   p.setDefaultTimeout(12600);
   p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message.slice(0,165)));
   await p.route('**/*',async r=>{
     const u=new URL(r.request().url());
     if(![desk,new URL(base).origin].includes(u.origin))return r.abort();
     if(u.origin===desk&&reviewer){
       return r.continue({headers:{...r.request().headers(),'oai-authenticated-user-id':'local-test-id','oai-authenticated-user-email':'moderator@example.test'}})
     }
     if(u.pathname==='/tour/memories.js')return r.fulfill({contentType:'text/javascript',body:js});
     return r.continue()
   });
   return p
 };
 const visitor=await participant(true),review=await participant(false,true),publicView=await participant();
 let sends=0;visitor.on('request',r=>{if(r.url()===desk+'/api/submit')sends++});
 try{
   await visitor.goto(base+'?lang=zh#photos-isc');await visitor.waitForSelector('#restoreReceipt');await snap(visitor,'gallery');
   await visitor.click('#memAdd');
   const picture=Buffer.from(await visitor.evaluate(()=>{
     const c=document.createElement('canvas');c.width=1600;c.height=1000;
     const ctx=c.getContext('2d'),bg=ctx.createLinearGradient(0,0,1600,850);
     bg.addColorStop(0,'#224864');bg.addColorStop(1,'#9a6557');
     ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#ffffff';ctx.font='bold 74px Georgia';ctx.fillText('Local classroom test',170,520);
     return c.toDataURL().split(',')[1]
   }),'base64');
   await visitor.setInputFiles('#memFile',{name:'not-for-upload.png',mimeType:'image/png',buffer:picture});
   await visitor.waitForSelector('#memories .memPreview img');await visitor.fill('[name=caption]','<b>Testing</b> · 国际学生中心');await visitor.fill('[name=year]','1998');
   assert.equal(sends,0);assert.equal(await visitor.isDisabled('#submitPhoto'),true);
   await visitor.check('#memConsent');await snap(visitor,'preview');await visitor.tap('#submitPhoto');
   await visitor.waitForSelector('#saveReceipt');await snap(visitor,'receipt');assert.equal(sends,1);
   assert.equal(await visitor.textContent('.receiptBody h3'),'已送审');
   const dl=visitor.waitForEvent('download');await visitor.click('#saveReceipt');const bytes=fs.readFileSync(await (await dl).path()),ticket=JSON.parse(bytes);
   assert.ok(bytes.length<=240&&!bytes.includes('photo')&&!bytes.includes('Testing'));
   const key={name:'receipt.json',mimeType:'application/json',buffer:bytes};
   await visitor.click('#finishSubmission');
   await publicView.goto(base+'?lang=en#photos-isc~'+ticket.id);await publicView.waitForSelector('#restoreReceipt');
   assert.equal(await publicView.locator('.storyText').count(),0);
   const http=async route=>fetch(desk+'/api/'+route);
   assert.equal((await http('preview/'+ticket.id)).status,403);
   assert.equal((await http('image/'+ticket.id)).status,404);
   assert.equal((await http('image/'+ticket.id+'?size=small')).status,404);
   assert.equal((await http('review')).status,403);
   assert.ok(!(await (await http('gallery?place=all&focus='+ticket.id)).text()).includes(ticket.id));
   await review.goto(desk);await review.locator('.tile').first().click();
   await review.waitForSelector('dialog button.action:enabled');
   assert.ok((await review.textContent('.story')).includes('Testing'));await snap(review,'review');
   await review.click('dialog button.action');await review.waitForSelector('dialog',{state:'hidden'});
   await review.waitForFunction(()=>document.body.innerText.includes('已在国际学生中心公开'));
   const rows=await (await http('gallery?place=isc&focus='+ticket.id)).json();
   assert.equal(rows.images[0]?.id,ticket.id);assert.ok(!JSON.stringify(rows).includes(ticket.receipt));
   assert.ok(!(await (await http('gallery?place=sac')).text()).includes(ticket.id));
   await publicView.goto(base+'?lang=en#photos-all');await publicView.waitForSelector('.memTile');
   await publicView.waitForFunction(()=>document.querySelector('.memTile img')?.naturalWidth===512);
   await publicView.waitForSelector('.memHistory');
   assert.equal(await publicView.locator('.memTile:not(.memHistory)').count(),1);
   await snap(publicView,'public');
   await publicView.goto(base+'?lang=zh#photos-isc~'+ticket.id);await publicView.waitForSelector('.storyText');
   assert.equal(await publicView.locator('.storyText b').count(),0);
   await publicView.waitForFunction(()=>document.querySelector('.memCanvas img')?.naturalWidth===1600);
   await snap(publicView,'public-copy');
   await visitor.click('#restoreReceipt');await visitor.setInputFiles('#memKeyFile',key);
   await visitor.waitForSelector('#withdrawPhoto');assert.equal(await visitor.textContent('.receiptBody h3'),'已公开');
   await snap(visitor,'status');await visitor.click('#withdrawPhoto');await visitor.waitForFunction(()=>document.querySelector('.receiptBody h3')?.textContent==='已撤回');
   await publicView.reload();await publicView.waitForSelector('#restoreReceipt');assert.equal(await publicView.locator('.storyText').count(),0);
   assert.equal((await http('image/'+ticket.id)).status,404);assert.equal((await http('image/'+ticket.id+'?size=small')).status,404);
   await publicView.goto(base+'?lang=en#photos-all');await publicView.waitForSelector('.memHistory');
   assert.equal(await publicView.locator('.memTile:not(.memHistory)').count(),0);
   await publicView.click('.memHistory >> nth=0');await publicView.waitForSelector('.memSource a');
   assert.deepEqual(errors,[]);
   console.log('PASS · 3 isolated profiles · single opt-in submission, gated original, approval, public locations, 512px preview, receipt check, withdrawal & unlinking');
 }finally{
   for(const [i,p] of [visitor,review,publicView].entries())await snap(p,'last'+i).catch(()=>{});
   if(errors.length)console.log(errors.slice(0,4))
 }
}).catch(e=>{console.error(e.stack.slice(0,510));process.exitCode=1})
