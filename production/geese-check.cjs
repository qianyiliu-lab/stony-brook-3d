// From the project root: node production/geese-check.cjs
// Use the live HD shaders on localhost. No screenshots, bakes or files written.
const assert=require('node:assert/strict');
const run=require('./browser.cjs');
if(!process.argv[2])process.argv[2]='.';

run(async({b,base,errors})=>{
 const page=await b.newPage({viewport:{width:1192,height:713}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
 await page.goto(base+'hd.html?baked&lang=en#roth-pond');
 await page.waitForFunction(()=>window.exteriorTiles!==undefined,undefined,{timeout:180000});
 const report=await page.evaluate(()=>{
   const {min,max,hypot}=Math;
   const birds=D.geese.entries,original=D.flock.entries,outline=D.water[2];
   const west=campusSeats.locationOf(D,campusSeats.list.find(s=>s.bench===5));
   const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
   const waterSide=(x,z)=>{
     let inside=false,d=Infinity;
     for(let j=outline.length-1,i=0;i<outline.length;j=i++){
       const [x1,z1]=outline[i],[x0,z0]=outline[j];
       if((z<z1)!==(z<z0)&&x<x1+(x0-x1)*(z-z1)/(z0-z1))inside=!inside;
       const dx=x1-x0,dz=z1-z0;
       const f=max(0,min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz||1)));
       d=min(d,(x-x0-dx*f)**2+(z-z0-dz*f)**2)
     }
     return Math.sqrt(d)*(inside?1:-1)
   };

   // Test deterministic playback independently of elapsed browser time.
   const seconds=3600,hz=5,feet=[],seen=new Set();
   const result={seconds,hz,legacy:original.length,swimmers:birds.filter(o=>!o.ashore).length,
     grazers:birds.filter(o=>o.ashore).length,minToLegacy:Infinity,minSwimGap:Infinity,
     minBearing:Infinity,minLandGap:Infinity,minWaterMargin:Infinity,minLandMargin:Infinity,maxBob:0,maxSlip:0};
   for(let n=0;n<=seconds*hz;n++){
     const t=n/hz,other=original.map(o=>o.poseAt(t)),all=birds.map(o=>o.poseAt(t));
     all.forEach((a,i)=>{
       const bird=birds[i],margin=waterSide(a.x,a.z);
       if(![a.x,a.y,a.z,a.yaw,a.pitch,a.dx,a.dz,...a.aim].every(Number.isFinite))
         throw Error('Non-finite pose at '+t+' s, g'+i);
       if(n%100===0&&JSON.stringify(a)!==JSON.stringify(bird.poseAt(t)))
         throw Error('Non-repeatable pose at '+t+' s, g'+i);
       for(let j=0;j<i;j++)if(bird.ashore===birds[j].ashore){
         const key=bird.ashore?'minLandGap':'minSwimGap';
         result[key]=min(result[key],dist(a,all[j]));
         if(!bird.ashore){
           const bearing=p=>Math.atan2(p.x-west.eye[0],p.z-west.eye[2]);
           const d=bearing(a)-bearing(all[j]);
           result.minBearing=min(result.minBearing,Math.acos(Math.cos(d)))
         }
       }
       if(!bird.ashore){
         for(const p of other)result.minToLegacy=min(result.minToLegacy,dist(a,p));
         result.maxBob=max(result.maxBob,Math.abs(a.y-D.siteSurvey.pond));
         result.minWaterMargin=min(result.minWaterMargin,margin);
         return
       }
       result.minLandMargin=min(result.minLandMargin,-margin);
       if(a.posture[0]>.94)seen.add(i+' feed');
       if(a.posture[0]<.05)seen.add(i+' alert');
       if(!a.feet.some(f=>!f.lift))throw Error('No supporting foot at '+t+' s, g'+i);
       a.feet.forEach((f,k)=>{
         const slot=i*2+k,last=feet[slot];
         if(f.lift>.03)seen.add(i+' step '+k);
         if(last&&!last.lift&&!f.lift)result.maxSlip=max(result.maxSlip,dist(last,f));
         feet[slot]=f
       })
     })
   }
   result.actions=seen.size;
   // Sample the same fixed time used by the panorama baker, then trigger
   // the interactive splash and read the linked program after the draw.
   pose(west.eye,west.aim,west.fov);
   draw(6.3);
   const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(
     camera.projectionMatrix,camera.matrixWorldInverse));
   result.inView=birds.filter(o=>f.containsPoint(new T.Vector3(...o.info.aim))).length;
   if(!D.roth.tap.nearest())throw Error('No pond surface in reach at bench 5');
   draw(D.roth.tap.born+.48);
   const gl=renderer.getContext(),m=D.roth.surface.material;
   const program=renderer.properties.get(m).currentProgram.program;
   const read=name=>gl.getUniform(program,gl.getUniformLocation(program,name));
   result.splash=read('splashPoints[0]')[3];
   result.maxWakeError=0;
   birds.filter(o=>!o.ashore).forEach(({info:a,size},i)=>{
     const slot=original.length+i;
     const gpu=[...read('birdAt['+slot+']'),...read('hullAt['+slot+']')];
     const cpu=[a.x,a.z,a.dx,a.dz,size*1.422,a.morph[3]-.5,0];
     cpu.forEach((v,k)=>{result.maxWakeError=max(result.maxWakeError,Math.abs(v-gpu[k]))})
   });
   return result
 });
 await page.close();
 console.log(JSON.stringify(report,null,2));
 assert.deepEqual(errors,[]);
 const r=report;
 assert.deepEqual([r.legacy,r.swimmers,r.grazers,r.inView,r.actions],[11,3,2,5,8]);
 assert.ok(r.minWaterMargin>.75&&r.minLandMargin>.75&&r.maxBob<.025);
 assert.ok(r.minToLegacy>1.2&&r.minSwimGap>1.2&&r.minLandGap>1.2);
 assert.ok(r.minBearing>.14,'West bank swimmer sightlines');
 assert.ok(r.maxSlip<.001&&r.maxWakeError<.0001&&r.splash>0)
}).catch(e=>{console.error(e);process.exitCode=1});
