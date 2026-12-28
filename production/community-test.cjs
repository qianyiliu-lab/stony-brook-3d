'use strict';
// Isolated browser storage only. All photos and review actions are synthetic.
const path=require('node:path'),fs=require('node:fs'),run=require(path.resolve('production/browser.cjs')),assert=require('node:assert/strict');
run(async({b,out,base,errors})=>{
 assert.ok(base.startsWith('http://127.0.0.1:'),'Local tests only');
 const album=fs.readFileSync('docs/tour/album-places.json','utf8');
 const html=fs.readFileSync('production/photo-desk.html','utf8');
 for(const mobile of [false,true]){
  const label=mobile?'mobile':'desktop';
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile});
 p.setDefaultTimeout(9000);
 const snap=async name=>{await p.evaluate(()=>Promise.all([...document.querySelectorAll('#memories img')].map(x=>x.decode().catch(()=>{}))));await p.waitForTimeout(260);await p.screenshot({path:path.join(out,label+'-'+name+'.jpg'),quality:91})};
 p.on('pageerror',e=>{if(errors.length<6)errors.push(e.stack.slice(0,420))});
 let requests=[];
 p.on('request',r=>{if(r.method()!=='GET'||(r.url().startsWith('http')&&!r.url().startsWith(base)))requests.push(r.method())});
 const count=async()=>p.locator('#memories .memTile').count();
 p.on('dialog',d=>d.accept());
  try {
 await p.goto(base+'?v=loop2&lang='+(mobile?'en':'zh')+'#bus');
 await p.click('[data-route="O"]');await p.waitForTimeout(450);await snap('route');await p.click('.loopClose');
 await p.waitForTimeout(530);await snap('home');await p.click('#photoAlbum');await p.waitForSelector('#memories[open]');
 assert.equal(await p.locator('#memPlace').inputValue(),'sac');
 await p.selectOption('#memPlace','isc');await p.click('#memAdd');
 let preview=Buffer.from(await p.evaluate(()=>{
   let c=document.createElement('canvas');c.width=1430;c.height=930;
   let g=c.getContext('2d'),bg=g.createLinearGradient(10,10,1200,900);
   bg.addColorStop(0,'#34576a');bg.addColorStop(1,'#b57047');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
   g.fillStyle='white';g.font='bold 68px Georgia';g.fillText('SBU   /   LOCAL TEST',135,430);
   g.font='54px Georgia';g.fillText('1976',135,536);return c.toDataURL('image/jpeg').split(',')[1]
 }),'base64');
 await p.setInputFiles('#memFile',{name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('unreadable')});
 assert.ok(await p.isDisabled('#memSave'));
 await p.setInputFiles('#memFile',{name:'my-private-name.jpg',mimeType:'image/jpeg',buffer:preview});
 await p.waitForSelector('#memSave:enabled');await p.fill('input[name=year]','1976');
 await p.fill('textarea[name=caption]','<i>Test</i> · 老照片 & memory');
 await snap('preview');await p.click('#memSave');await p.waitForSelector('#offerPhoto');await snap('private');
 assert.equal(requests.length,0);assert.equal(await p.locator('.memStory i').count(),0);
 await p.click('#memClose');await p.goto(base+'?lang='+(mobile?'en':'zh')+'&v=loop2#photos-isc');
 await p.waitForSelector('#memories[open]');await p.waitForSelector('#memories .memTile');
 assert.equal(await count(),1);await p.selectOption('#memPlace','sac');await p.waitForSelector('.memEmpty');assert.equal(await count(),0);
 await p.selectOption('#memPlace','isc');await p.click('.memTile');await p.click('#editPhoto');
 await p.fill('textarea[name=caption]','Autumn 1976 · 那年秋天');await p.click('#memSave');
 await p.click('#offerPhoto');assert.ok(await p.isDisabled('#submitPhoto'));
 await p.fill('input[name=byline]','Only a local test');await snap('offer');assert.equal(requests.length,0);

 const submit=p.locator('#submitPhoto');await p.check('#memConsent');await submit.click();
 const event=p.waitForEvent('download');await p.click('#saveSubmission');
 const download=await event,source=await download.path(),buf=fs.readFileSync(source),packet=JSON.parse(buf);
 assert.equal(packet.format,'sbu-memory-v1');assert.equal(packet.place,'isc');
 assert.equal(packet.caption,'Autumn 1976 · 那年秋天');assert.equal(packet.year,1976);
 assert.equal(packet.byline,'Only a local test');assert.ok(!buf.includes('my-private-name'));assert.ok(!packet.receipt);assert.equal(requests.length,0);
 await snap('export');await p.click('#finishSubmission');await p.click('#memBack');await p.click('#memTabshared');
 await p.waitForSelector('.memEmpty');assert.equal(await count(),0);
 const desk=await b.newPage({viewport:{width:1240,height:860}});
 desk.on('dialog',d=>d.accept());desk.on('pageerror',e=>errors.push(e.message.slice(0,160)));
 await desk.route('**/photo-desk.html',r=>r.fulfill({contentType:'text/html',body:html}));
 await desk.goto(base+'photo-desk.html');
 desk.on('request',r=>{if(r.url().startsWith('http'))requests.push('desk '+r.method())});
 await desk.evaluate(async places=>{
    const root=await navigator.storage.getDirectory(),c=await root.getDirectoryHandle('community',{create:true});
    async function write(d,name,contents){
      const f=await d.getFileHandle(name,{create:true}),s=await f.createWritable();await s.write(contents);await s.close();
    }
    await write(root,'album-places.json',places);await write(c,'index.json',JSON.stringify({format:'sbu-curated-v1',images:[]}));
    await connect(root)
 },album);
 desk.setDefaultTimeout(5200);
 const readDesk=()=>desk.evaluate(async()=>{
   const d=await (await navigator.storage.getDirectory()).getDirectoryHandle('community'),files={};
   for await (const [n,f] of d.entries()){
     const contents=await f.getFile();
     if(n==='index.json')files[n]=JSON.parse(await contents.text());
     else files[n]=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(contents)})
   }return files
 });
 const choose=async(fields)=>{const f={name:'memory.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...packet,...fields}))};
    await desk.setInputFiles('#file',f);await desk.waitForFunction(()=>!working)};
 for(const bad of [{consent:''},{id:'../../file'},{place:'elsewhere'},{image:'data:image/svg+xml,invalid'},{image:'data:image/jpeg;base64,/9j/AABB'},{caption:'x'.repeat(400)}]){
   await choose(bad);assert.ok(await desk.isHidden('#card'));assert.ok(await desk.isDisabled('#approve'));
 }
 await choose({});if(await desk.isHidden('#card'))throw Error(await desk.textContent('#note'));
 assert.ok(await desk.isDisabled('#approve'));await desk.click('#reject');assert.equal(Object.keys(await readDesk()).length,1);
 await choose({});await desk.check('#verify');await desk.screenshot({path:path.join(out,label+'-desk.jpg'),quality:85});
 await desk.click('#approve');await desk.waitForSelector('article');await desk.waitForFunction(()=>!working);
 let files=await readDesk();assert.equal(Object.keys(files).length,3);
 assert.equal(files['index.json'].images.length,1);assert.equal(files['index.json'].images[0].place,'isc');
 assert.ok(!JSON.stringify(files['index.json']).includes('data:'));
 await choose({});assert.ok(await desk.isHidden('#card'));
 await p.route('**/tour/community/*',async r=>{
   const f=new URL(r.request().url()).pathname.split('/').pop();
   if(!files[f])return r.fulfill({status:404});
   if(f==='index.json')return r.fulfill({json:files[f]});
   return r.fulfill({contentType:'image/jpeg',body:Buffer.from(files[f].split(',')[1],'base64')})
 });
 await p.selectOption('#memPlace','sac');await p.waitForSelector('.memEmpty');assert.equal(await count(),0);
 await p.selectOption('#memPlace','isc');await p.waitForSelector('.memTile');await snap('public');
 await p.click('.memTile');await p.waitForFunction(()=>document.querySelector('.memCanvas img')?.naturalWidth===1430);
 await snap('story');assert.equal(await p.textContent('.storyText'),packet.caption);
 await desk.click('#listing button');await desk.waitForFunction(()=>!working&&!document.querySelector('article'));
 files=await readDesk();assert.equal(Object.keys(files).length,1);assert.equal(files['index.json'].images.length,0);await desk.close();
 await p.click('#memBack');await p.waitForSelector('.memEmpty');assert.equal(await count(),0);
 await p.click('#memTabmine');await p.click('.memTile');
 await p.click('#deletePhoto');await p.waitForSelector('.memEmpty');assert.equal(await count(),0);
 assert.equal(requests.length,0);assert.deepEqual(errors,[]);
 console.log(label,'PASS · export, consent, location, review, approval, no duplicates, gallery, removal and 0 uploads');
 }finally{await snap('last').catch(()=>{});console.log('errors',errors);await p.close()}
 }
}).catch(e=>{console.error(e.stack.slice(0,630));process.exitCode=1})
