const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const online=process.argv[2]==='live',label=online?'online':'file';
 const url=online?'https://qianyiliu-lab.github.io/stony-brook-3d/':pathToFileURL(path.resolve('English/site/index.html')).href;
 require('fs').mkdirSync('English',{recursive:true});const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--allow-file-access-from-files']});
 try{
  const p=await b.newPage({viewport:{width:1440,height:840},hasTouch:true}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(String(e.stack).slice(0,550))});
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,146))});
  const click=s=>p.locator(s).click({timeout:12000}),shot=async id=>{await p.waitForTimeout(640);await p.screenshot({path:'English/'+label+id+'.jpg',quality:92})};
  const viewport=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(420)};
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForFunction(()=>window.ready,{},{timeout:210000});
  await shot('Start');assert.equal(await p.locator('html').getAttribute('lang'),'en');
  assert.equal(await p.locator('.loc').count(),46);
  async function languageQA(){
   const labels=await p.evaluate(()=>[...document.querySelectorAll('#hud *')].flatMap(e=>[e.title,e.getAttribute('aria-label'),...[...e.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent)]).filter(s=>s&&/[\u4E00-\u9FA5]/.test(s)&&s!=='中文'));
   console.log('Unexpected Chinese strings',labels.slice(0,10));assert.deepEqual(labels,[]);
  }
  await languageQA();
  await click('#next');await click('#light');await click('#sound');
  await click('#shortcut');await click('[data-id="15"]');await shot('Bird');
  await click('#locale');assert.equal(await p.locator('#walk').textContent(),'上岸步行');
  assert((await p.url()).includes('lang=zh#mallard'));
  await click('#list');await click('[data-type="inside"]');await click('[data-id="19"]');
  const pose=()=>p.evaluate(()=>[...camera.position.toArray(),D.journey.shot().idx,D.journey.shot().walk]);
  await p.waitForTimeout(1100);const old=await pose();
  await click('#locale');assert.deepEqual(await pose(),old);await languageQA();
  assert.equal(await p.locator('#light').textContent(),'Dusk');
  assert.equal(await p.locator('#sound').textContent(),'Music on');
  await click('#sound');await shot('Room');
  await click('#list');await shot('List');await click('#list');
  for(const w of [1024,768,580,390,360,320]){
   await viewport(w,810);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('nav,aside,#place,.bottom .control,#mini,nav button,.bottom button')].filter(x=>x.offsetWidth>0&&(x.getBoundingClientRect().right>innerWidth+1||x.getBoundingClientRect().left< -1||x.scrollWidth>x.clientWidth+2)).map(x=>[x.tagName,x.id,innerWidth,x.scrollWidth,x.clientWidth]));
   console.log('overflow',w,bad);
   if([320,390,768].includes(w))await shot('Screen'+w)
  }
  await viewport(390,844);await click('#help');await shot('Help');
  await click('#trail');await shot('Trail');await click('[data-stop="7"]');await shot('Walk');
  await click('#locale');await shot('Chinese');await click('#locale');await languageQA();
  await click('#tour');await click('#tour');assert.deepEqual(errors,[]);
  console.log('Verified',url,await p.locator('#place').innerText(),await p.evaluate(()=>performance.getEntriesByType('navigation').length));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
