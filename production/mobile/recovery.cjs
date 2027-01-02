'use strict';
// Test failures by intercepting the local server only. No production writes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const run=require('../browser.cjs'),{webkit,devices}=require('playwright');
const manifest=JSON.parse(fs.readFileSync('docs/tour/mobile/catalogue.js','utf8').split('window.mobileCatalogue=')[1].trim().slice(0,-1));
const area=zlib.gunzipSync(fs.readFileSync('docs/tour/mobile/data/'+manifest.site.name));
const library=JSON.parse(area.toString('utf8',4,area.readUInt32LE()+4)).tiles.find(t=>t.room==='library').name;
run(async({b,out,base})=>{
 assert(base.startsWith('http://127.0.0.1:'));
 const browser=process.env.ENGINE==='webkit'?await webkit.launch():b;
 const profile=devices['iPhone 14'],page=await browser.newPage({...profile,locale:'zh-CN'});
 const marker='sbu-mobile-hd-boot',url=base+'hd.html?walk=1&v=album5&lang=zh#staller';
 let launches=0,site=0,room=0,archive=0,crash=0;
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('crash',()=>++crash);
 page.on('request',r=>{
    if(r.isNavigationRequest()&&r.url().includes('hd.html'))launches++;
    if(/\/chunks\/|walk-pack|walk-parts|lanes\.dat/.test(r.url()))archive++
 });
 page.setDefaultTimeout(70000);
 const shot=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:92,scale:'css'});
 const wait=async()=>{
   await page.waitForFunction(()=>window.ready||document.querySelector('#splash>a')||window.hdNotice);
   assert(await page.evaluate(()=>!!window.ready&&!renderer.getContext().isContextLost()),await page.evaluate(()=>document.getElementById('status')?.textContent||window.hdNotice));
   await page.waitForTimeout(600)
 };
 const seen=()=>page.evaluate(()=>({compact:phoneHD.compact,previous:phoneHD.stats.previous,path:location.hash,px:[canvas3.width,canvas3.height]}));
 try{
   // First packet is damaged. The second request must bypass the cache.
   await page.route('**/'+manifest.site.name,r=>++site===1?r.fulfill({body:'partial site'}):r.continue());
   await page.goto(url);await wait();const normal=await seen();
   assert.equal(site,2);assert.equal(launches,1);assert(!normal.compact);
   // Interrupt both attempts at the selected room. Retrying must stay on
   // the same view, also when the graphics process is slow to submit it.
   await page.route('**/'+library,r=>++room<=2?r.fulfill({status:503,body:''}):r.continue());
   await page.evaluate(()=>location.hash='melville-library-galleria');
   await page.waitForSelector('#localProgress button:visible');
   assert(await page.evaluate(()=>phoneHD.stream.covered));
   await shot('waiting');
   await page.tap('#localProgress button');
   await page.waitForFunction(()=>!phoneHD.stream.covered&&phoneHD.stats.pending===0&&document.getElementById('localProgress').hidden);
   await page.waitForTimeout(550);await shot('resumed');
   assert.equal(room,3);assert.equal(launches,1);
   assert(await page.evaluate(()=>[...phoneHD.stream.tiles].some(([q,t])=>q.room==='library'&&t.root.visible&&t.root.parent.visible)));
   console.log('Corrupt packet and interrupted room recovered',site,room);
   // A previous hard stop leaves a tab-local boot marker.
   await page.evaluate(k=>sessionStorage.setItem(k,JSON.stringify({count:1,at:Date.now(),hash:'#staller'})),marker);
   await page.goto(url.replace('v=album5','v=interrupted'));await wait();
   const compact=await seen();assert.equal(compact.previous,1);assert(compact.compact);
   assert.deepEqual(compact.px,normal.px);
   console.log('Recovered',compact);
   // Simulate another hard stop. A normal history navigation after the
   // first completed frame now clears only its own launch marker.
   await page.evaluate(k=>sessionStorage.setItem(k,JSON.stringify({count:2,at:Date.now(),hash:'#staller'})),marker);
   await page.reload();await page.waitForSelector('#splash>a:visible');await page.waitForTimeout(800);
   assert.equal(launches,3);assert.equal(site,3);
   assert.equal(await page.locator('#splash>a').count(),2);await shot('no-loop');
   await Promise.all([page.waitForEvent('domcontentloaded'),page.tap('#splash>a:first-of-type')]);await wait();assert.equal((await seen()).previous,0);
   await page.waitForFunction(k=>!sessionStorage.getItem(k),marker);
   assert.equal(launches,4);
   await page.route('**/'+manifest.site.name,r=>r.fulfill({status:503,body:''}));
   await page.reload();await page.waitForSelector('#splash>a:visible');await shot('network');
   assert.equal(launches,5);
   await page.tap('#splash>a:last-of-type');await page.waitForSelector('#act:visible');
   assert.equal(new URL(page.url()).hash,'#staller');
   assert(!archive&&!crash&&!errors.length,JSON.stringify({archive,crash,errors}));
   console.log('No reload loop, manual retry and panorama exit passed',normal);
   await page.unroute('**/'+manifest.site.name);
   for(let i=0;i<3;i++){
     await page.tap('#act');
     await page.waitForURL(/hd\.html/,{waitUntil:'domcontentloaded'});
     await wait();assert.equal((await seen()).previous,0);
     await page.goBack({waitUntil:'commit'});
     await page.waitForSelector('#act:visible');
     assert(await page.evaluate(k=>!sessionStorage.getItem(k),marker))
   }
   assert.equal(launches,8);assert(!archive&&!crash&&!errors.length);
   console.log('Three early exits and re-entries passed')
 }finally{
    await page.close().catch(()=>{});if(browser!==b)await browser.close()
 }
}).catch(e=>{console.error(e.stack);process.exitCode=1})
