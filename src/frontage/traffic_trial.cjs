const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const views=require('./traffic_views.cjs');
const args=process.argv.slice(2);
(async()=>{
 const live=args.includes('live');
 const file=path.resolve(live?'index.html':'frontage/parking/index_qa.html');
 if(!live){
   let v=fs.readFileSync('index.html','utf8').replace('<head>','<head><base href="../../">').replace('frontage/traffic.js','frontage/traffic_check.js');
   if(args.includes('garage'))v=v.replace('woodland/administration.js','frontage/parking/garage_qa.js');
   if(!v.includes('base href')||!v.includes('traffic_check.js'))throw Error('Scene header changed');
   fs.writeFileSync(file,v)
 }
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
  const p=await browser.newPage({viewport:{width:1160,height:726}});
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!m.text().startsWith('Canvas2D'))console.log(m.text().slice(0,442))});
  p.on('pageerror',e=>console.error('Page script',e.stack.slice(0,1132)));
  p.setDefaultTimeout(200000);
  await p.goto(pathToFileURL(file).href+'?render'+(args.includes('model')?'&model':''));
  await p.waitForFunction(()=>window.ready||!document.getElementById('hud')?.children?.length);
  if(!await p.evaluate(()=>window.ready))throw Error(await p.evaluate(()=>document.getElementById('hud').textContent));
  console.log('geometry',await p.evaluate(()=>D.traffic?.stats));
  if(!await p.evaluate(()=>!!D.traffic))throw Error('Missing street layer');
  let chosen=args.filter(v=>views[v]);if(!chosen.length)chosen=['car0','car1','car2','car3','car4','car5','car6','car7'];
  for(const key of chosen){
   const shot=await p.evaluate(([eye,at,f,k,rise,wide,absolute])=>{
    const W=1160,H=726;
    renderer.setSize(W,H,false);camera.aspect=W/H;camera.clearViewOffset();
    const cv=([x,y,z])=>[x,y+(absolute?0:g(x,z)),z];
    light(k);pose(cv(eye),cv(at),f,wide||56);
    if(rise)camera.setViewOffset(W,H,0,-H*rise,W,H);
    draw(3.61);
    return [canvas3.toDataURL('image/jpeg',.961),D.traffic.stats.submitted,renderer.info.render.triangles,renderer.info.render.calls]
   },views[key]);
   const prefix=args.includes('model')?'native-':'view-';
   fs.writeFileSync(path.join(__dirname,'parking',prefix+key+'.jpg'),Buffer.from(shot[0].split(',')[1],'base64'));
   console.log('capture',key,shot[1],shot[2],shot[3]);
  }
  if(args.includes('export-proof'))await require('./traffic_export.cjs')(p);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
