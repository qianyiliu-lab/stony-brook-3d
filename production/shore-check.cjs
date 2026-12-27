// Compare crossings in the same 3D scene using the real bird controls.
// The test-only second draw excludes foreground birds to detect occlusion.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),run=require('./browser.cjs');
run(async({b,out,base,errors})=>{
 const mobile=!!process.env.MOBILE;
 const p=await b.newPage({viewport:process.env.W?{width:Number(process.env.W),height:Number(process.env.H)}:mobile?{width:390,height:844}:{width:1176,height:665},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||/INVALID_(VALUE|OPERATION)/.test(m.text()))errors.push(m.text().slice(0,170))});
 await p.route('**/hd-ui.js*',async route=>{
   const r=await route.fetch(),s=await r.text();
   await route.fulfill({response:r,body:s.replace('const direct=()=>{','D.testSeatCamera=resting;const direct=()=>{')})
 });
 await p.goto(base+'hd.html?walk=1&lang='+(process.env.LANG_EN?'en':'zh')+'&v=grove3#geese');
 await p.waitForFunction(()=>window.ready&&D.journey.shot().bird==='g3',null,{timeout:172000});
 await p.waitForTimeout(925);
 const tap=selector=>mobile?p.locator(selector).tap():p.locator(selector).click();
 const start=await p.evaluate(()=>camera.position.toArray());
 const results=[],ground=[];
 for(let [i,key] of ['g3','g4','g0','g1','g2'].entries()){
   if(i){await tap('#seatNext');await p.waitForTimeout(894)}
   assert.equal(await p.evaluate(()=>D.journey.shot().bird),key);
   await p.screenshot({path:path.join(out,key+'.jpg'),quality:95});
   if(i<2){
     const frame=await p.evaluate(key=>{
       const a=D.geese.entries[Number(key.slice(1))],lens=D.testSeatCamera;
       const panels=[...document.querySelectorAll('#seatTools strong,#species,#seatTools button,.bottom .control')]
          .map(el=>el.getBoundingClientRect()).filter(r=>r.height>0);
       let low=0,worst=1e4,visible=0,clips=0,at=0;
       const count=720;
       const project=(x,y,z)=>{
         const point=new T.Vector3(x,y,z).project(camera);
         return [(point.x+1)*innerWidth/2,(1-point.y)*innerHeight/2]
       };
       for(let j=0;j<count;j++){
         const t=60+j*.179;
         for(let k=0;k<14;k++)lens.update(t*1e3,.064,0,0);
         camera.updateMatrixWorld();
         const b=a.poseAt(t);
         for(const foot of b.feet){
           const [x,y]=project(foot.x,D.groundAt(foot.x,foot.z)+foot.lift,foot.z);
           if(x>=0&&x<=innerWidth&&y>=0&&y<=innerHeight)visible++;
           low=Math.max(low,y);
           for(const r of panels){
             const d=Math.max(r.left-x,x-r.right,r.top-y,y-r.bottom);
             if(d<worst){worst=d;at=t}
             if(d<=0)clips++
           }
         }
       }
       return {key,points:count*2,visible,clips,low,worst,at}
     },key);
     ground.push(frame);console.log(JSON.stringify(frame));
     continue
   }
   if(process.env.SHORE_ONLY)break;
   const result=await p.evaluate(key=>{
     const {floor,abs,min,max}=Math;
     const lens=D.testSeatCamera,gl=renderer.getContext(),w=canvas3.width,h=canvas3.height;
     const lands=D.geese.entries.filter(a=>a.ashore),flyer=D.geese.entries[Number(key.slice(1))];
     let worst=0,hidden=0,glError=0,at=0,xerr=0,yerr=0;
     const times=[105.8,236.2,401.6,402.8,572.4,781.6,914.2,1044.2,1232.4,1390.8,1672,1942,2176.8,2365.4,2444.8,2855.8,3047.4,3188.6,3423.8,3566];
     const read=(t,visible)=>{
       for(const a of lands)a.mesh.visible=visible;
       displayView.invalidate();draw(t);
       const side=floor(min(w,h)*.60),buf=new Uint8Array(side*side*4);
       gl.readPixels(floor((w-side)*.5),floor((h-side)*.5),side,side,gl.RGBA,gl.UNSIGNED_BYTE,buf);
       glError=glError||gl.getError();return buf
     };
     try{
       for(const t of times){
         // Finish the focus change at a fixed scene time, independent of GPU speed.
         for(let j=0;j<30;j++)lens.update(t*1e3,.064,0,0);
         read(t,true);
         const x=read(t,true),y=read(t,false),p=new T.Vector3(...flyer.info.aim).project(camera);
         xerr=max(xerr,abs(p.x));yerr=max(yerr,abs(p.y));
         let changed=0;
         for(let k=0;k<x.length;k+=4){
            const d=max(abs(x[k]-y[k]),abs(x[k+1]-y[k+1]),abs(x[k+2]-y[k+2]));
            if(d>28)changed++
         }
         if(changed>worst){at=t;worst=changed}
         hidden+=changed
       }
     }finally{for(const a of lands)a.mesh.visible=true}
     return {key,frames:times.length,hidden,worst,at,xerr,yerr,glError}
   },key);
   results.push(result);console.log(JSON.stringify(result))
 }
 await tap('#seatFocus');
 await p.waitForFunction(()=>!D.journey.shot().sitting&&!D.journey.shot().bird);
 const end=await p.evaluate(()=>[camera.position.toArray(),location.hash]);
 assert.equal(end[1],'#sit-pond');assert(Math.hypot(...end[0].map((x,i)=>x-start[i]))<.001);
 fs.writeFileSync(path.join(out,'crossings.json'),JSON.stringify({results,ground},null,2));
 for(const r of ground){
   assert.equal(r.points,r.visible);
   assert(r.worst>12,'Foot too close to the toolbar on '+r.key+' at '+r.at+' s')
 }
 for(const r of results){
   assert(!r.glError&&r.xerr<.005&&r.yerr<.005);
   assert(r.worst<12,'Foreground crossed '+r.key+' at '+r.at+' s')
 }
 assert.deepEqual(errors,[]);await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
