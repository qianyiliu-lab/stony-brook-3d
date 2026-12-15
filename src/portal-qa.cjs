/* Final V2 media, dependency, small and large screen checks. */
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});
 const page=await browser.newPage({viewport:{width:1420,height:844}});
 try{
  const errors=[],net=[],media=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await page.goto(pathToFileURL(path.resolve('Release/index.html')).href);
  await page.evaluate(()=>document.fonts.ready);
  for(let width of [1420,375]){
    await page.setViewportSize({width,height:width>1000?844:812});
    await page.waitForTimeout(450);
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await page.screenshot({path:'proof/delivered-'+width+'.jpg',quality:92});
  }
  await page.setViewportSize({width:1420,height:844});
  const links=await page.evaluate(()=>[...document.querySelectorAll('a[href],img[src],audio[src],video[src],[poster]')].flatMap(v=>['src','href','poster'].map(a=>v.getAttribute(a))).filter(Boolean));
  for(const url of links)if(!/^(https?:|#|data:)/.test(url))assert(fs.statSync(path.resolve('Release',decodeURIComponent(url))).size>30,url);
  for(const el of await page.locator('video,audio').all()){
    const v=await el.evaluate(async t=>{
      t.muted=true;
      await t.play();t.pause();
      await new Promise((ok,err)=>{const id=setTimeout(()=>err(Error("Seek")),15000);t.onseeked=()=>{clearTimeout(id);ok()};t.currentTime=42.5});
      return [t.getAttribute('src'),t.duration,t.videoWidth||0,t.videoHeight||0,t.currentTime,t.readyState];
    });media.push(v);console.log('Checked',v);assert(Math.abs(v[1]-90)<.02&&v[5]>=2);
  }
  assert.equal(media.length,4);
  assert.deepEqual(media[0].slice(2,4),[1920,1080]);assert.deepEqual(media[1].slice(2,4),[1080,1920]);
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  const report={media,errors,net,files:new Set(links).size};
  fs.writeFileSync('proof/distribution.json',JSON.stringify(report,null,2));
  console.log('Delivery verified',report.files,'references');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})