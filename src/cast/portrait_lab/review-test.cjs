/* Offline viewer QA. Opens only review.html, using no graphics adapter and
   no page servers. Checks every local pair at two viewport sizes. */
const fs=require('fs'), path=require('path'), {pathToFileURL}=require('url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:820}});
  const failures=[];
  p.on('pageerror',err=>failures.push(err.message));
  p.on('requestfailed',req=>failures.push(req.url()));
  const target=pathToFileURL(path.join(__dirname,'review.html')).href;
  await p.goto(target);
  const count=await p.locator('#tabs button').count();
  if(count<5)throw Error('Shot list missing');
  for(let i=0;i<count;i++){
   await p.locator('#tabs button').nth(i).click();
   await p.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
   const values=await p.evaluate(()=>Array.from(document.images,img=>[img.naturalWidth,img.naturalHeight]));
   if(values[0][0]<600||values[0][0]!==values[1][0]||values[0][1]!==values[1][1])throw Error('Unmatched size '+values);
  }
  const report={pairs:count,panels:[]};
  for(const [width,height,shot] of [[1280,820,4],[390,844,0]]){
   await p.setViewportSize({width,height});
   await p.locator('#tabs button').nth(shot).click();
   await p.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
   const before=p.locator('#a'),stage=p.locator('#stage');
   await before.click();
   if(await stage.getAttribute('aria-valuenow')!=='100')throw Error('Broken original switch');
   await p.locator('#b').click();
   if(await stage.getAttribute('aria-valuenow')!=='0')throw Error('Broken overlay switch');
   await stage.focus();
   const box=await stage.boundingBox();
   await p.mouse.move(box.x+box.width*.18,box.y+box.height*.6);
   await p.mouse.down();
   await p.mouse.move(box.x+box.width*.485,box.y+box.height*.6,{steps:3});
   await p.mouse.up();
   await stage.press('ArrowRight');
   const value=Number(await stage.getAttribute('aria-valuenow'));
   if(Math.abs(value-52.5)>1.4)throw Error('Drag mismatch '+value);
   const shotName=await p.locator('#title').textContent();
   await stage.press('ArrowDown');
   await p.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
   if(await p.locator('#title').textContent()===shotName)throw Error('Next shot unavailable by keyboard');
   await stage.press('ArrowUp');
   await p.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
   if(await p.locator('#title').textContent()!==shotName)throw Error('Previous shot unavailable by keyboard');
   const bodyWidth=await p.evaluate(()=>document.documentElement.scrollWidth);
   if(bodyWidth>width+1)throw Error('Viewport overflow at '+width+' by '+(bodyWidth-width));
   await p.screenshot({path:path.join(__dirname,'cache','review-'+width+'.png'),fullPage:true});
   report.panels.push({width,height,slider:value,bodyWidth});
  }
  if(failures.length)throw Error(failures.join(', '));
  console.log(report);
  fs.writeFileSync(path.join(__dirname,'cache','review.json'),JSON.stringify(report,null,2));
 } finally { await browser.close() }
})().catch(e=>{console.error(e.stack);process.exitCode=1});
