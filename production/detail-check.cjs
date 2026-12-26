const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{

 for(const phone of [true,false]){
   const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1350,height:810},deviceScaleFactor:phone?3:1,isMobile:phone,hasTouch:phone});
   const log=phone?'phone':'desktop';
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
   const id=process.env.PANO||'reading-break';
   await p.goto(base+'?lang=zh#'+id);
   const check=async i=>p.waitForFunction(i=>typeof detailMaps!=='undefined'&&detailMaps.get(i)?.image.width===2048,i);
   await check(0);
   const snap=name=>p.screenshot({path:path.join(out,log+'-'+id+'-'+name+'.jpg'),quality:94,scale:'css'});
   await snap('start');
   await p.evaluate(()=>{quiet();invalidate()});await snap('clean');
   const report=await p.evaluate(()=>({base:performance.getEntriesByType('resource').filter(e=>!e.name.includes('/detail/')).reduce((n,t)=>n+t.encodedBodySize,0),buffer:[c.width,c.height],details:performance.getEntriesByType('resource').filter(e=>e.name.includes('/detail/')).map(e=>e.encodedBodySize)}));
   console.log(log,id,report);
   for(const [n,x,y,z] of [[1,1,0,-1],[1,1,0,0],[2,0,0,1],[4,0,1,0],[5,0,-1,0],[3,-1,0,0],[0,0,0,-1]]){
     await p.evaluate(([x,y,z])=>{
       const d=new T.Vector3(x,y,z).normalize().applyQuaternion(skyScene.quaternion);
       yaw=Math.atan2(d.x,-d.z);pitch=Math.asin(d.y);render()
     },[x,y,z]);
     await check(n);
     if(x&&z)await snap('seam');
     assert(await p.evaluate(()=>detailMaps.size<=(mobile?2:3)));
   }
   await p.evaluate(async()=>{await openPlace('isc')});
   assert(await p.evaluate(()=>detailMaps.size===0&&!tex&&!fetching&&current===isc));
   await p.close()
 }
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1})
