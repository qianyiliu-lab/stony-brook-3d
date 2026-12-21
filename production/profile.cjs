const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
(async()=>{
 const root=path.resolve('docs'),out=path.resolve(process.argv[2]||'verify');fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{
  const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp',json:'application/json',jpg:'image/jpeg'})[path.extname(f).slice(1)]||'application/octet-stream');
  res.setHeader('Content-Length',fs.statSync(f).size);fs.createReadStream(f).pipe(res)
 });await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base=process.argv[3]?.startsWith('https:')?process.argv[3]:'http://127.0.0.1:'+server.address().port+'/';
 let b;
 try{
 b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
 const errors=[];
 for(const phone of [false,true]){
 const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1350,height:810},deviceScaleFactor:phone?3:1,isMobile:phone,hasTouch:phone});
 const log=phone?'phone':'desktop';p.setDefaultTimeout(32000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,420))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,110));console.log('ERROR',m.text().slice(0,165))}});
 await p.goto(base+('hd.html')+'?lang=en#west-campus');
 await p.waitForFunction(()=>window.ready,undefined,{timeout:180000});console.log('ready',log,await p.evaluate(()=>Math.round(performance.now())));
 const test=async slug=>{
  const r=await p.evaluate(async slug=>{
    D.journey.go(D.journey.items.findIndex(v=>v.id===slug));D.journey.walk();
    await new Promise(ok=>setTimeout(ok,1200));
    let measured=[],sizes={},dt=0;const prev=renderer.renderBufferDirect;
    renderer.renderBufferDirect=function(c,s,g,m,o,group){let k=o.name||m.name||o.parent?.name||'other';let count=(g.index?.count||g.attributes.position?.count||0)*(o.isInstancedMesh?o.count:1)/3;sizes[k]=(sizes[k]||0)+count;return prev.apply(this,arguments)};
    await new Promise(requestAnimationFrame);renderer.renderBufferDirect=prev;
    let start=performance.now();
    for(let i=0;i<48;i++){await new Promise(requestAnimationFrame);measured.push(performance.now()-start);start=performance.now()}
    return [slug,Math.round(48000/measured.reduce((a,b)=>a+b)),camera.position.toArray(),renderer.getPixelRatio(),Object.values(sizes).reduce((a,b)=>a+b,0),Object.entries(sizes).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([n,v])=>[n.slice(0,27),Math.round(v)])]
  },slug);console.log(JSON.stringify(r));fs.writeFileSync(path.join(out,log+slug+'.json'),JSON.stringify(r));await p.screenshot({path:path.join(out,log+slug+'.jpg'),quality:92,scale:'css'})
 };
 await test('west-campus');
 if(!phone)await test('melville');
 if(!process.env.BASELINE){
   await p.evaluate(()=>D.journey.door());await p.waitForTimeout(850);await p.screenshot({path:path.join(out,log+'HDdoor.jpg'),scale:'css'});
   await p.click('#reachCenter');await p.waitForTimeout(2850);
   const here=await p.evaluate(()=>D.library.local(camera.position.x,camera.position.z));console.log('inside',here);
   assert(here[0]>-39.5&&here[0]<-32);
   await p.click('#reachCenter');await p.click('#roomPass #board');await p.click('#stampISC');await p.click('#roomPass #souvenir');await p.waitForSelector('#roomPass #preview');await p.keyboard.press('Escape');
   await p.screenshot({path:path.join(out,log+'HDcenter.jpg'),scale:'css'})
 }
 await p.close();
 }
 assert.deepEqual(errors,[])
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
