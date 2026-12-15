const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--allow-file-access-from-files']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:720}});
 p.on("console",m=>console.log(m.text().slice(0,400)));p.on("pageerror",e=>console.error(e.stack));
 if(process.argv.includes('new'))await p.route('**/people-data.js',route=>route.fulfill({path:path.resolve('cast/cache/cast-lod.js'),contentType:'text/javascript'}));
 await p.goto(pathToFileURL(path.resolve('cast/fitting.html')).href+(process.argv.includes('bake')?'?model':''));
 await p.waitForFunction(()=>window.ready,{},{timeout:30000});
 let shots=process.argv.filter(s=>s.startsWith('{')).map(s=>JSON.parse(s));
 if(!shots.length)shots=[{focus:0},{focus:4},{focus:8},{focus:0,angle:1.52,pose:'walk'},{focus:4,angle:-1.05,pose:'read'},{focus:8,face:true}];
 for(let i=0;i<shots.length;i++){
   const png=await p.evaluate(opt=>frame(opt),shots[i]);fs.writeFileSync(path.resolve('cast/'+(shots[i].name||'shot'+i)+'.png'),Buffer.from(png.split(',')[1],'base64'))
 }
 console.log(await p.evaluate(()=>{let start=performance.now();for(let j=0;j<55;j++)cast.update(.04*j);return {ms:(performance.now()-start)/55,triangles:renderer.info.render.triangles}}))
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
