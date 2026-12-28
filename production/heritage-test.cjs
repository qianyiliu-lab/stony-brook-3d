'use strict';
// Read-only browser checks. No submissions or tracking of a user's state.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs'),root='docs/tour/heritage/';
const {images}=JSON.parse(fs.readFileSync(root+'index.json','utf8'));
const places=JSON.parse(fs.readFileSync('docs/tour/album-places.json','utf8'));
const links=fs.readFileSync(root+'CREDITS.md','utf8');
const pick=k=>images.filter(r=>r.place===k||r.also?.includes(k));
const keyList=[...new Set(images.flatMap(r=>[r.place,...r.also||[]]))];
const stops=['academic-mall','melville','staller','wang-center','roth-pond'];
const tour='https://qianyiliu-lab.github.io/stony-brook-3d/';
for(const field of ['id','slug','origin'])assert.equal(new Set(images.map(r=>r[field])).size,images.length);
for(const key of keyList)assert.ok(Object.hasOwn(places,key),key);
for(const k of stops)assert.ok(pick(k).length,k);
for(const [i,r] of images.entries()){
  assert.ok(!i||images[i-1].date<=r.date);
  assert.match(r.date,/^\d{4}(-\d{2}){0,2}$/);
  assert.ok(['camera','flight','record'].includes(r.method));
  for(const field of ['origin','license','credit','id','date','title'])assert.ok(links.includes(r[field]),r.slug+' '+field);
  for(const locale of ['zh','en'])assert.ok(r[locale].length===2&&r[locale].every(s=>s.trim()));
  for(const ext of ['.webp','-sm.webp'])assert.equal(fs.readFileSync(root+r.slug+ext).toString('ascii',8,12),'WEBP');
  for(const url of [r.origin,r.license,...r.flights||[],r.context,r.original].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
}
run(async({b,out,base,errors})=>{
 const local=base.startsWith('http://127.0.0.1:');
 assert.ok(local||base===tour);
 const urls=[];
 const audit=async(viewport,lang)=>{
   const mobile=viewport.width<640;
   const p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile});
   const label=lang+'-'+viewport.width;
   const shots=async name=>{await p.waitForTimeout(120);await p.screenshot({path:path.join(out,label+'-'+name+'.jpg'),quality:89})};
   const btn=async s=>mobile?p.tap(s):p.click(s);
   p.setDefaultTimeout(local?10500:45000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{urls.push(r.url());if(r.method()==='POST')errors.push('Unexpected upload')});
   p.on('response',r=>{if(r.url().includes('/heritage/')&&r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())});
   const baseUrl=base+'?lang='+lang+'&v=album5#';
   const grid=async()=>{
     await p.waitForSelector('.memGrid');
     for(let i=0;i<8&&await p.isVisible('#memMore');i++){
       await btn('#memMore');
       await p.waitForFunction(()=>!document.getElementById('memMore')?.disabled);
       assert.equal(await p.locator('.memNotice.bad:visible').count(),0)
     }
     return p.locator('.memHistory').evaluateAll(bs=>bs.map(e=>e.dataset.photo))
   };
   const detail=async r=>{
     await p.waitForFunction(x=>{
       const img=document.querySelector('#memExpand img');
       return img?.src.endsWith('/'+x.slug+'.webp')&&img.complete&&img.naturalWidth===x.width&&img.naturalHeight===x.height
     },r);
     const info=await p.evaluate(()=>{
       const q=s=>document.querySelector('#memories '+s),main=q('.memBody'),d=document.getElementById('memories');
       return {title:q('h3').textContent,date:q('.memBy time').dateTime,credit:q('.memBy span').textContent,
         links:[...main.querySelectorAll('a[target=_blank]')].map(a=>a.href),
         over:Math.max(main.scrollWidth-main.clientWidth,d.scrollWidth-d.clientWidth),
         scroll:main.scrollTop,caption:q('.storyText').textContent,
         clear:main.getBoundingClientRect().bottom<=q('.memActions').getBoundingClientRect().top+1};
     });
     assert.ok(info.over<3&&info.clear&&info.scroll===0,JSON.stringify(info));
     assert.deepEqual([info.title,info.caption],r[lang]);assert.equal(info.date,r.date);
     assert.equal(info.credit,r.credit);
     for(const url of [r.origin,r.license,...r.flights||[],r.original,r.context].filter(Boolean)){
       assert.ok(info.links.includes(new URL(url).href),url);
     }
     assert.ok(p.url().endsWith('#photos-'+r.place+'~'+r.id))
   };
   try{
     const initial=urls.length;
     await p.goto(baseUrl+'sac',{waitUntil:'domcontentloaded'});
     await p.waitForSelector('#photoAlbum');await p.waitForTimeout(180);
     assert.ok(!urls.slice(initial).some(url=>url.includes('/heritage/')),'Archive requested at startup');
     await btn('#photoAlbum');await p.waitForSelector('.memHistory');assert.equal(await p.inputValue('#memPlace'),'sac');
     await btn('#memAll');
     const ids=await grid();assert.deepEqual(ids,images.map(r=>r.id));
     const dimensions=await p.locator('.memHistory img').evaluateAll(async imgs=>Promise.all(imgs.map(async im=>{
       im.loading='eager';await im.decode();return im.naturalWidth
     })));
     assert.ok(dimensions.every(w=>w&&w<=512));
     assert.ok(!urls.slice(initial).some(url=>url.includes('/heritage/')&&url.endsWith('.webp')&&!url.endsWith('-sm.webp')));
     assert.equal(await p.locator('.memNotice:not([hidden])').count(),0);
     if(!local)assert.equal(await p.locator('#restoreReceipt').count(),1);
     await p.locator('#memories').evaluate(x=>x.scrollTop=0);await shots('all');
     await btn('.memHistory >> nth=0');
     for(const r of images){
       if(r!==images[0])await btn('#memNext');
       await detail(r);
       if(['campus-infrared','library-summer','melville-lawn','roth-regatta','mall-panorama','lirr-train','homecoming'].includes(r.slug))await shots(r.slug);
       if(['campus-infrared','mall-panorama'].includes(r.slug)){
         await btn('#memExpand');await p.waitForSelector('.memLoupe[open]');
         await btn('#memSize');await p.waitForSelector('.memLarge.atSize');
         assert.equal(await p.locator('.memLarge img').evaluate(i=>i.clientWidth),r.width);
         await shots(r.slug+'-zoom');
         if(mobile)await btn('#memDone');else await p.keyboard.press('Escape');
         await p.waitForSelector('.memLoupe',{state:'detached'})
       }
       await p.locator('#memories .memBody').evaluate(e=>e.scrollTop=e.scrollHeight)
     }
     await btn('#memBack');await p.waitForSelector('.memHistory');
     assert.equal(await p.evaluate(()=>document.activeElement?.dataset.photo),images.at(-1).id);
     for(const place of keyList){
       await p.selectOption('#memPlace',place);
       assert.deepEqual(await grid(),pick(place).map(r=>r.id),place);
       if(stops.includes(place)){await p.waitForTimeout(150);await shots(place)}
     }
     // A just-closed dialog may still be waiting for its close event.
     await p.evaluate(()=>document.getElementById('memClose').click());
     for(const r of images){
       await p.goto(baseUrl+'photos-'+r.place+'~'+r.id,{waitUntil:'domcontentloaded'});
       await detail(r)
     }
     console.log('PASS',label,images.length,'records, full images, credits, thumbnails & deep links,',keyList.length,'locations, 5 trail stops');
   }finally{await shots('last').catch(()=>{});await p.close()}
 };
 for(const [viewport,lang] of [[{width:390,height:844},'zh'],[{width:1366,height:768},'en']]){
   if(!process.env.ALBUM_LANG||process.env.ALBUM_LANG===lang)await audit(viewport,lang)
 }
 // Supply only test records, simulate an outage and forbid external requests.
 if(local){
   const p=await b.newPage({viewport:{width:375,height:730},hasTouch:true,isMobile:true});
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
   const script=fs.readFileSync('docs/tour/memories.js','utf8')
     .replace(/const base=location\.origin===.*\n.*:null;/,'const base="/local-test/";');
   assert.ok(!script.includes('.chatgpt.site'));
   const testRow=i=>({state:'public',id:'1acec985-4ce6-47e5-96b7-102678e2cd1'+i,caption:'Sample '+i,year:1998,place:'sac',
     byline:'A visitor',record:images[0],origin:images[0].origin,also:['melville']});
   let failed=false,offsets=[];
   await p.route('**/*',r=>{
     const u=new URL(r.request().url());
     if(u.origin!==new URL(base).origin||r.request().method()!=='GET'){errors.push('Unexpected test request');return r.abort()}
     if(u.pathname==='/tour/memories.js')return r.fulfill({contentType:'text/javascript',body:script});
     if(u.pathname.startsWith('/local-test/image/'))return r.fulfill({path:root+'library-summer-sm.webp',contentType:'image/webp'});
     if(u.pathname==='/local-test/gallery'){
       if(failed)return r.fulfill({status:503,body:'Unavailable'});
       const offset=Number(u.searchParams.get('offset'));offsets.push(offset);
       const rows=offset?[testRow(3)]:[testRow(1),{...testRow(2),state:'pending'}];
       return r.fulfill({json:{total:2,here:2,more:!offset,images:rows}})
     }
     return r.continue()
   });
   await p.goto(base+'?lang=en#photos-all',{waitUntil:'domcontentloaded'});
   await p.waitForSelector('.memHistory');
   while(await p.isVisible('#memMore')){
     await p.click('#memMore');await p.waitForFunction(()=>!document.querySelector('#memMore')?.disabled);
     assert.ok(offsets.length<4)
   }
   assert.deepEqual(offsets,[0,2]);assert.equal(await p.locator('.memHistory').count(),images.length);
   assert.equal(await p.locator('.memTile').count(),images.length+2);
   assert.equal(await p.locator('[data-photo="'+testRow(2).id+'"]').count(),0);
   await p.click('[data-photo="'+testRow(1).id+'"]');
   assert.equal(await p.locator('.memSource,.memBy').count(),0);
   assert.equal(await p.textContent('.storyText'),'Sample 1');
   failed=true;await p.click('#memBack');await p.waitForSelector('#memRetry');
   await p.waitForSelector('.memHistory');
   failed=false;await p.click('#memRetry');await p.waitForSelector('.memTile:not(.memHistory)');
   await p.close();
   console.log('PASS simulated moderated feed · isolated attribution, no pending items, offsets, fallback and retry')
 }
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
