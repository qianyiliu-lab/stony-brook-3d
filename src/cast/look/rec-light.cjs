/* Test the public WebGL display pipeline at both Rec Centre lighting presets.
   Uses the same calibrated framing as frontage/traffic_trial.cjs. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const views=require('../../frontage/traffic_views.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
  const p=await browser.newPage({viewport:{width:1160,height:726}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,1800))});
  await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render',{timeout:120000});
  await p.waitForFunction(()=>window.ready,{},{timeout:120000});
  for(const id of ['recNoon','recPhoto','recFriends','recFriends2','recFaces']){
   const report=await p.evaluate(([eye,at,f,k,rise,wide])=>{
    const W=1160,H=726;
    renderer.setSize(W,H,false);camera.aspect=W/H;camera.clearViewOffset();
    light(k);pose(eye,at,f,wide||56);
    if(rise)camera.setViewOffset(W,H,0,-H*rise,W,H);
    const old=renderer.setRenderTarget.bind(renderer);let dst;
    renderer.setRenderTarget=(t,...extra)=>{if(t?.texture.name==='Campus • scene linear')dst=t;return old(t,...extra)};
    try{draw(3.61)}finally{renderer.setRenderTarget=old}
    if(!dst)throw Error('Missing HDR stage');
    const d=new Uint16Array(W*H*4);
    renderer.readRenderTargetPixels(dst,0,0,W,H,d);
    let invalid=0,rec=0;
    for(let i=0;i<d.length;i++)if((d[i]&0x7c00)===0x7c00){
      invalid++;
      if(i/4%W<160&&(i/4/W|0)<300)rec++
    }
    return {invalid,rec,png:canvas3.toDataURL('image/png').split(',')[1]}
   },views[id]);
   if(errors.length)throw Error(errors.join(' ').slice(0,1200));
   const {png,...counts}=report;
   console.log(id,counts);
   fs.writeFileSync(path.join(__dirname,'cache','proof-'+id+'.png'),Buffer.from(png,'base64'));
   if((id==='recPhoto'||id==='recNoon')&&counts.rec)throw Error('Check non-finite HDR cells near Rec students')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
