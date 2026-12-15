const {chromium}=require('playwright'), fs=require('fs'), path=require('path'),{pathToFileURL}=require('url'), {spawn}=require('child_process');
(async()=>{let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']})
try{
let p=await browser.newPage({viewport:{width:1600,height:900}});p.on("console",m=>{if(!/Merged metalnessMap|Multiple readback|normalized normal|build.*deprecated/.test(m.text()))console.log(m.text().slice(0,1300))});p.on("pageerror",e=>console.error(e.stack));
console.log(await p.evaluate(()=>{let g=document.createElement('canvas').getContext('webgl2');return g?g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):'NO GL'}));
if(fs.existsSync('index.html')){
await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render'+(process.argv[2]==='export'?'&model':''));
await p.waitForFunction(()=>window.ready,{},{timeout:195000});
await require('./run.cjs')(p,process.argv.slice(2));
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})
