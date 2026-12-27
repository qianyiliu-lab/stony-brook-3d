// Check the projection of both skinned readers at the HD lawn entrance.
// Small viewports use different control layouts in English and Chinese.
const run=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
run(async({b,base,out,errors})=>{
 const mobile=!!process.env.MOBILE;
 const sizes=mobile?[[390,844],[320,568],[360,800],[412,915],[768,1024],[844,390],[568,320],[740,360],[667,375],[812,375],[932,430]]:
   [[1336,768],[1920,1080],[1280,720],[1024,600],[970,612],[800,600],[1024,768],[1536,864]];
 const p=await b.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]},isMobile:mobile,hasTouch:mobile,
   deviceScaleFactor:1,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-154))});
 const records=[];
 const wait=sky=>p.waitForFunction(s=>window.ready&&D.journey?.shot().seat==='sit-lawn'&&
   D.journey.shot().sky===s&&!D.journey.shot().sitting,sky,{timeout:172000});
 try{
   await p.goto(base+'hd.html?walk=1&lang=zh&wild=16874023&v=lawn2#clouds');
   await wait(true);
   for(const [width,height] of sizes){
     await p.setViewportSize({width,height});await p.waitForTimeout(305);
     for(const lang of ['zh','en']){
       if(lang!==(await p.evaluate(()=>document.documentElement.lang.slice(0,2))))await p.locator('#locale').click();
       await p.keyboard.press('v');await wait(false);
       await p.keyboard.press('v');await wait(true);
       await p.waitForTimeout(230);
       const info=await p.evaluate(()=>{
         const kit=people.group.getObjectByName('Field notes and insulated flask');
         const pts=people.actors.filter(a=>a.path.grass&&
           Math.hypot(a.path.x-kit.position.x,a.path.z-kit.position.z)<1.9).map(a=>{
           const v=new T.Vector3(),t=new T.Vector3();
           const {joints,weights,g}=a.model,buffer=g.attributes.position;
           let x0=Infinity,x1=0,y0=Infinity,y1=0;
           a.mesh.updateWorldMatrix(true,false);
           for(let i=0;i<buffer.count;i+=3){
             v.set(0,0,0);
             for(let j=i*4;j<i*4+4&&weights[j];j++)
               v.addScaledVector(t.fromBufferAttribute(buffer,i).applyMatrix4(a.transforms[joints[j]]),weights[j]/255);
             v.applyMatrix4(a.mesh.matrixWorld).project(camera);
             const x=(1+v.x)*.5*innerWidth,y=(1-v.y)*.5*innerHeight;
             x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
           }
           return [x0,y0,x1,y1].map(Math.round)
         });
         const controls=[...document.querySelectorAll('#seatTools button,#restTitle,.bottom .control,#seatTools #species')];
         const rects=controls.map(e=>[e.id||'menu',e.getBoundingClientRect()]).filter(([,r])=>r.height>0);
         const obscured=rects.filter(([,r])=>pts.some(([x0,y0,x1,y1])=>r.left<x1&&r.right>x0&&r.top<y1+3&&r.bottom>y0)).map(([id])=>id);
         const clipped=pts.some(([x,y,r,b])=>x<0||y<0||r>innerWidth||b>innerHeight);
         const badButtons=[...document.querySelectorAll('.bottom button')].filter(e=>{
            const r=e.getBoundingClientRect();
            return r.width&&r.height&&(!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.x<-.1||r.right>innerWidth+1)
         }).map(e=>e.id);
         return {pts,obscured,clipped,badButtons,screen:[innerWidth,innerHeight],top:Math.round(Math.min(...rects.map(([,r])=>r.top))),lang:document.documentElement.lang}
       });
       const key=lang+width;
       await p.screenshot({path:path.join(out,key+'.jpg'),quality:93,scale:'css'});
       const ok=info.screen[0]===width&&info.pts.length===2&&!info.obscured.length&&!info.clipped&&!info.badButtons.length&&info.lang.startsWith(lang);
       records.push({key,ok,...info});
       if(!ok)console.log(key,JSON.stringify(info))
     }
   }
   console.log('Framing',records.filter(r=>r.ok).length,'/',records.length);
   assert.deepEqual(errors,[]);assert(records.every(r=>r.ok),'Occluded reader or control')
 }finally{
   fs.writeFileSync(path.join(out,'framing.json'),JSON.stringify({records,errors},null,2));await p.close()
 }
}).catch(e=>{console.error(e);process.exitCode=1})
