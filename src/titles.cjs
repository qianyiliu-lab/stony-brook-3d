// Rasterize the same type treatment over the separately rendered Cycles shot.
const fs=require('fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage();
 await p.addScriptTag({content:`
 let portrait=false,ctx,W,H;
 const smooth=x=>Math.max(0,Math.min(1,x))**2*(3-2*Math.max(0,Math.min(1,x)));
 `+fs.readFileSync('direction.js','utf8')});
 for(const [folder,w,h] of [['typeWide',3840,2160],['typeTall',1080,1920]]){
  fs.mkdirSync(folder,{recursive:true});
  await p.evaluate(([w,h])=>{let cv=document.createElement('canvas');W=cv.width=w;H=cv.height=h;portrait=h>w;ctx=cv.getContext('2d',{willReadFrequently:true})},[w,h]);
  for(let i=0;i<60;i++){
   let raw=await p.evaluate(i=>{ctx.clearRect(0,0,W,H);titles(i/24);return ctx.canvas.toDataURL().split(',')[1]},i);
   fs.writeFileSync(folder+'/'+String(i+1).padStart(4,'0')+'.png',Buffer.from(raw,'base64'));
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
