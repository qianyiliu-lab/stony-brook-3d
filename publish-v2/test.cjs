const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
(async()=>{
 const dir=path.resolve(__dirname,'web/docs');
 let server, url=process.argv[2],kind='online',failOnce=true;
 if(!url){
   kind='local';
   server=http.createServer((req,res)=>{
     const f=path.resolve(dir,req.url==='/'?'index.html':req.url.slice(1));
     if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)){res.writeHead(404).end();return}
     if(f.endsWith('.bin')&&failOnce){failOnce=false;res.writeHead(503).end();return}
     const types={'.css':'text/css','.html':'text/html; charset=utf-8','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
     res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)
   });
   await new Promise(ok=>server.listen(0,'127.0.0.1',ok));url='http://127.0.0.1:'+server.address().port+'/';
 }
 let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling']});
  const p=await browser.newPage({viewport:{width:1440,height:864}}), errors=[];
  p.on('pageerror',e=>{console.log(e.message.slice(0,300));errors.push(e.message.slice(0,160))});
  p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,190))});
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  const t=Date.now();
  let last='';
  while(Date.now()-t<300000){
   const state=await p.evaluate(()=>window.ready?'OK':document.querySelector('#status')?.textContent||'...');
   if(state==='OK')break;
   if(state!==last){console.log(state);last=state}
   if(state.includes('无法进入')||errors.length)throw Error(state);
   await p.waitForTimeout(2300)
  }
  assert(await p.evaluate(()=>!!window.ready));
  await p.waitForTimeout(1100);
  console.log('Loaded',url,(Date.now()-t)/1000,await p.locator('.loc').count());
  await p.screenshot({path:__dirname+'/'+kind+'.jpg',quality:94});
  await p.locator('#next').click();
  await p.waitForTimeout(1000);
  console.log('Changed view',p.url(),await p.evaluate(()=>D.journey.shot().idx));
  assert.equal(await p.evaluate(()=>D.journey.shot().idx),1);
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(900);
  await p.screenshot({path:__dirname+'/'+kind+'-mobile.jpg'});
  assert.deepEqual(errors,[]);console.log('OK')
 }finally{if(browser)await browser.close();if(server)server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})