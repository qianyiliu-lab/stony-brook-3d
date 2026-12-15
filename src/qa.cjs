const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
module.exports=async(p,a)=>{
 const errors=[],fast=a.includes('fast');
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 const target=a[1]&&a[1]!=='fast'?a[1]:'index.html';
 await p.goto(pathToFileURL(path.resolve(target)).href);
 await p.waitForFunction(()=>window.ready,undefined,{timeout:90000});
 const wait=async(ms=620)=>p.waitForTimeout(ms);
 const shot=name=>p.screenshot({path:name+'.jpg',quality:91});
 const click=selector=>p.locator(selector).click({timeout:9000});
 const position=()=>p.evaluate(()=>camera.position.toArray());
 const step=async(ms=530)=>{await p.keyboard.down('w');try{await wait(ms)}finally{await p.keyboard.up('w')}};
 const checkFit=async selectors=>{
  const overlaps=await p.evaluate(list=>{
   const failed=[],rects=[];
   for(const key of list){
    const item=document.querySelector(key),r=item.getBoundingClientRect();if(!r.width||!r.height)continue;
    if(r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1||item.scrollWidth>item.clientWidth+1)failed.push(key+' clipped');
    for(const [other,s]of rects)if(s.x<r.right&&s.right>r.x&&s.y<r.bottom&&s.bottom>r.y)failed.push(key+' over '+other);
    rects.push([key,r]);
   }
   return failed;
  },selectors);
  assert.deepEqual(overlaps,[]);
 };
 const chrome=['aside','nav','#mini','.bottom','footer','.pad'];
 await wait();await shot('ui-home');
 const reached=[];
 for(let i=0;i<10;i++){
  if(i)await click('#next');
  if(!fast)await wait();
  reached.push(await p.locator('#place span').textContent());
  if(!fast)await shot('ui-place'+i);
 }
 assert.equal(new Set(reached).size,10);
 await click('#list');await click('.loc[data-id="1"]');await click('#walk');
 const before=await position();await step();
 const after=await position();await click('#light');await click('#sound');
 await wait();console.log(JSON.stringify({reached,before,after,sound:await p.locator('#sound').textContent(),sun:await p.evaluate(()=>lightState)}));
 assert.notEqual(before[0],after[0]);assert.equal(await p.locator('#sound').textContent(),'配乐 开');
 await shot('ui-night');await click('#sound');
 await click('#tour');await wait(760);await click('#tour');await click('#light');
 const counts=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sbu-visited')||'[]'));
 assert.deepEqual(await counts(),[]);
 const stops=[1,2,3,4,7],walked=[];
 for(const [i,id] of stops.entries()){
  await click('#trail');await click('[data-stop="'+id+'"]');
  await wait(570);
  const start=await position(),prev=stops.slice(0,i);
  assert.deepEqual(await counts(),prev,'Unexpected stamp on arrival at stop '+id);
  assert.equal(await p.isVisible('#guide'),true);
  await p.keyboard.down('Shift');await p.keyboard.down('w');
  try{
   await p.waitForFunction(id=>JSON.parse(localStorage.getItem('sbu-visited')||'[]').includes(id),id,{timeout:18000});
  }finally{await p.keyboard.up('w');await p.keyboard.up('Shift')}
  const end=await position(),dist=Math.hypot(end[0]-start[0],end[2]-start[2]);
  assert.ok(dist>10&&dist<21,'walk length '+dist);
  assert.deepEqual(await counts(),[...prev,id]);
  walked.push({id,start,end,dist});console.log('Walked',id,JSON.stringify(walked.at(-1)));
  if(!fast)await shot('ui-stop'+id);
 }
 assert.equal(await p.locator('#trail').textContent(),'打卡 5/5');
 const save=async(name)=>{
  await checkFit(['#postcard','.stops','#journey header']);
  const [download]=await Promise.all([p.waitForEvent('download',{timeout:12000}),click('#postcard')]);
  assert.equal(download.suggestedFilename(),'Courts-of-Light.jpg');
  assert.equal(await download.failure(),null);
  await download.saveAs(name+'.jpg');
  const bytes=fs.readFileSync(name+'.jpg');
  assert.equal(bytes.readUInt16BE(),0xffd8);assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
  const metrics=await p.evaluate(async uri=>{
   const img=new Image();img.src=uri;await img.decode();
   const cv=document.createElement('canvas');cv.width=80;cv.height=80;
   const c=cv.getContext('2d');c.drawImage(img,0,0,80,80);
   const rgb=c.getImageData(0,0,80,52).data,colors=new Set();
   for(let i=0;i<rgb.length;i+=4)colors.add((rgb[i]>>4)*256+(rgb[i+1]>>4)*16+(rgb[i+2]>>4));
   return [img.width,img.height,colors.size,innerWidth/innerHeight];
  },'data:image/jpeg;base64,'+bytes.toString('base64'));
  console.log(name,bytes.length,metrics);
  const [w,h,colors,aspect]=metrics;
  assert.ok(Math.max(w,h)>=1439&&Math.abs(w/h-aspect)<.005&&colors>25);
 };
 await click('#trail');await shot('ui-trail');await save('ui-postcard');
 await click('#trail');
 const touch=await p.context().newCDPSession(p);
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
 await p.setViewportSize({width:390,height:844});
 await click('#list');await click('.loc[data-id="4"]');await wait();await shot('ui-phone');await checkFit(chrome);
 await click('#list');await shot('ui-menu');await click('.loc[data-id="6"]');await wait();
 await click('#trail');await shot('ui-phone-trail');await save('ui-phone-postcard');await click('#trail');
 for(const [width,height]of [[320,568],[375,667],[844,390]]){
  await p.setViewportSize({width,height});await wait(150);await checkFit(chrome);
  await click('#trail');await checkFit(['#postcard','.stops','#journey header']);
  if(!fast)await shot('ui-trail-'+width);
  await click('[data-stop="7"]');await wait(170);
 }
 await p.setViewportSize({width:390,height:844});await wait(200);
 const forward=await p.locator('.pad [data-key="w"]').boundingBox();
 assert.ok(forward,'touch controls available');
 const origin=await position();
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:forward.x+15,y:forward.y+15}]});
 await wait(730);
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const next=await position();assert.ok(next[0]>origin[0]+.35,'touch walk');
 await wait(300);assert.ok(Math.abs((await position())[0]-next[0])<.35,'touch release');
 await p.keyboard.press('h');await wait(200);assert.ok(await p.isVisible('#restore'));
 await click('#restore');assert.ok(await p.isVisible('#trail'));
 await p.reload();await p.waitForFunction(()=>window.ready,undefined,{timeout:90000});
 assert.equal(await p.locator('#trail').textContent(),'打卡 5/5');
 console.log('QA',target,'five direct walks, JPEG postcards, layout, persistence and HUD. Errors',errors);
 assert.deepEqual(errors,[]);
};
