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
 const log=phone?'phone':'desktop';p.setDefaultTimeout(30000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,420))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,110));console.log('ERROR',m.text().slice(0,165))}});
 const click=s=>p.locator(s).click(),shot=async n=>{await p.screenshot({path:path.join(out,log+n+'.jpg'),quality:90,scale:'css'})};
 const wait=async id=>{await p.waitForFunction(id=>typeof current!=='undefined'&&current?.id===id&&document.querySelector('#loading').hidden,id)};
 async function noDuplicates(){const urls=await p.evaluate(()=>performance.getEntriesByType('resource').map(t=>t.name));assert.equal(urls.length,new Set(urls).size,'duplicate startup loads')}
 async function start(key){
 const url=base+'?lang=en#'+key;
 await p.goto(url);await wait(key);await p.waitForFunction(()=>room.root.children.every(o=>!o.material.map||o.material.map.image));
 console.log(log,key,await p.evaluate(()=>({bytes:performance.getEntriesByType('resource').reduce((n,t)=>n+t.encodedBodySize,0),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,dom:Math.round(performance.timing.domContentLoadedEventEnd-performance.timeOrigin),buffer:[c.width,c.height]})));
 await noDuplicates();await shot(key)
 }
 await start('isc');
 if(!phone&&process.env.EXPORT&&!process.argv[3]){
   const jpeg=await p.evaluate(()=>{render();return c.toDataURL('image/jpeg',.97).split(',')[1]});
   fs.writeFileSync(path.join(out,'interior.jpg'),Buffer.from(jpeg,'base64'));
   const source=fs.readFileSync('src/GLTFExporter.js','utf8').replace('import {','const {').replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'').replace('export { GLTFExporter };','window.Converter=GLTFExporter;');
   await p.addScriptTag({content:'(function(){'+source+'})()'});
   const data=await p.evaluate(async()=>{
      let loaded;
      const ready=new Promise(ok=>loaded=ok),r=studentCenter(new THREE.Scene(),loaded,true);await ready;
      const file=await new Converter().parseAsync(r.root,{binary:true,maxTextureSize:2048});
      return await new Promise(ok=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(new Blob([file]))})
   });
   fs.mkdirSync('model',{recursive:true});fs.writeFileSync('model/S1450.glb',Buffer.from(data,'base64'));
 }
 const blocked=await p.evaluate(()=>{let bad=[];for(let i=0;i<spots.length;i++){goSpot(i);let {x,z}=cam.position;if(room.solids.some(([l,r,b,t])=>x>l-.177&&x<r+.177&&z>b-.177&&z<t+.177))bad.push(i)}goSpot(0);return bad});
 console.log('obstructed starts',blocked);
 await click('#next');await shot('chairs');await click('#next');await shot('counter');
 await click('#act');await shot('pin');await p.locator('#board').click({position:{x:119,y:82}});await click('#stamp');await click('#souvenir');await shot('card');
 const down=p.waitForEvent('download');await click('.save');await(await down).saveAs(path.join(out,log+'-card.jpg'));
 await click('#close');await shot('map');await click('#language');await click('#places');await click('[data-spot="4"]');await shot('back');
 await p.keyboard.down('w');await p.waitForTimeout(350);await p.keyboard.up('w');
 await click('#visit');await wait('melville-library-galleria');await shot('gallery');console.log('door',await p.evaluate(()=>[cam.position.toArray(),renderer.info.render.calls,renderer.info.render.triangles]));
 await p.keyboard.down('w');await p.waitForFunction(()=>current===isc);await p.waitForTimeout(440);await p.keyboard.up('w');await wait('isc');await shot('entered');await p.keyboard.down('s');await p.waitForFunction(()=>current!==isc);await p.waitForTimeout(360);await p.keyboard.up('s');await wait('melville-library-galleria');await shot('return');
 await click('#visit');await wait('isc');await p.waitForTimeout(1100);await p.reload();await wait('isc');assert((await p.locator('#act').innerText()).includes('✓'));
 await click('#act');await click('#noPin');await click('#back');await p.reload();await wait('isc');assert((await p.locator('#act').innerText()).includes('✓'));
 await p.goto(base+'?lang=en');await wait('west-campus');await noDuplicates();await shot('home');
 console.log('home',log,await p.evaluate(()=>performance.getEntriesByType('resource').reduce((n,t)=>n+t.encodedBodySize,0)));
 await click('#places');await click('[data-open="roth-pond"]');await wait('roth-pond');await shot('pond');
 if(!phone&&process.env.TEST_ALL){
   await p.evaluate(async()=>{for(let v of catalogue){await openPlace(v.id);if(current?.id!==v.id)throw Error(v.id)}});console.log('loaded all 46')
 }
 if(process.env.TEST_HD){
   await p.goto(base+'?lang=en');await wait('west-campus');await click('#act');
   await p.locator('iframe.active').waitFor({timeout:180000});
   const f=p.frames()[1];
   console.log('native walk',await f.evaluate(()=>D.journey.shot().walk));
   assert(await f.evaluate(()=>D.journey.shot().walk));
   await shot('native');
   await f.locator('#list').click();await f.locator('#picker #roomLinks a').first().click();await shot('HD');
   await f.click('#reachCenter');await f.waitForFunction(()=>document.getElementById('reachCenter').innerText.includes('Check in'));
   await f.waitForTimeout(1200);await f.click('#reachCenter');await f.click('#roomPass #board');await f.click('#stampISC');
   await f.click('#roomPass #souvenir');await f.waitForSelector('#roomPass #preview');await shot('stamped');
   console.log('HD to ISC ok')
 }
 await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
