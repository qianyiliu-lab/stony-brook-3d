// Check contacts and continuous neck motion against the actual relief and rig.
// The contact arrays show min, 10th percentile, median, 90th and max in mm.
const assert=require('node:assert/strict'),run=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path');
const w=960,h=540;
run(async({b,out,base,errors})=>{
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,locale:'en-US'});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,178))});
 p.on('console',m=>{if(m.type()==='error'||/INVALID_(VALUE|OPERATION)|FRAMEBUFFER_INCOMPLETE/.test(m.text())){errors.push(m.text().slice(0,260));console.error(m.text().slice(0,224))}});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-88))});
 await p.goto(base+'hd.html?v=hall1&render&baked&lang=en&wild=16874023');
 await p.waitForFunction(()=>window.ready||document.querySelector('#splash > a'),null,{timeout:155000});
 if(!await p.evaluate(()=>window.ready&&D.deer?.loaded&&D.geese?.entries.length===5))throw Error('Missing wildlife');
 const result=await p.evaluate(()=>{
   const {min,max,sin,cos}=Math;
   const stats=rows=>{
     const a=[...rows].sort((a,b)=>a-b);
     return [a[0],a[Math.floor(a.length*.10)],a[Math.floor(a.length*.50)],a[Math.floor(a.length*.90)],a.at(-1)].map(v=>Math.round(v*1000))
   };
   const pond=D.siteSurvey.pond,flock=D.flock.entries;
   const sips={goose:[],duck:[]},lifts={goose:[],duck:[]};
   // The actual lower lip used by the drop emitter, including heave and roll.
   for(const [i,e] of flock.entries()){
     const kind=e.big?'goose':'duck',period=16.35+i*.79;
     const tip=billAnchor(T,e);
     for(let j=0;j<=12;j++){
       const back=(j+4)*period-i*5.87-6.32;
       for(let k=0;k<=9;k++){
          const time=back+1.19+.06*k;
          sips[kind].push(tip.at(time).y-pond)
       }
       lifts[kind].push(tip.at(back+(e.big?2.189:2.337)).y-pond)
     }

   }
   // Re-evaluate the bank vertex shader at each bill vertex. Compare the
   // lowest point with the triangle under it, including the nibble motion.
   const ashore=[],dips=[],nose=[];
   const count=flock.find(v=>v.big).mesh.geometry.attributes.position.count;
   for(const e of D.geese.entries.slice(3)){
     const attrs=e.mesh.children.find(m=>m.geometry.attributes.bankReach&&m.geometry.attributes.position.count===count).geometry.attributes;
     const {position:p,bankReach:r,bankArc:b}=attrs;
     const tips=[];let forward=0;
     for(let i=0;i<p.count;i++)forward=max(forward,p.getZ(i));
     for(let i=0;i<p.count;i++)if(p.getZ(i)>forward-.023)tips.push(i);
     for(let j=0;j<1800;j++){
       const a=e.poseAt(0.106*j),[d,turn,tilt,bob]=a.posture;
       if(d<.948)continue;
       const c=cos(a.yaw),s=sin(a.yaw);
       let nearest=Infinity;
       for(const i of tips){
         const u=Math.min(1,Math.max(0,(p.getY(i)-.152)/.302));
         const neck=u*u*(3-2*u),q=turn*neck;
         const y=p.getY(i)+d*r.getX(i)+4*d*(1-d)*b.getX(i)+bob*neck;
         const axis=.347-.049*d;
         const z=p.getZ(i)+d*r.getY(i)+4*d*(1-d)*b.getY(i)-axis;
         const X=p.getX(i)*cos(q)-z*sin(q),v=p.getX(i)*sin(q)+z*cos(q)+axis;
         const Y=y*cos(tilt)-v*sin(tilt),Z=y*sin(tilt)+v*cos(tilt);
         const ground=D.groundAt(a.x+e.size*(c*X+s*Z),a.z+e.size*(-s*X+c*Z));
         nearest=min(nearest,a.y+Y*e.size-ground)
       }
       ashore.push(nearest);
       if(d>.999)dips.push(nearest)
     }
   }
   let shortest=Infinity,longest=0,edgeCount=0,fastest=0;
   for(const a of D.deer.entries){
     const {rig,x,z,yaw}=a,g=rig.mesh.geometry,raw=g.attributes.position,v=new T.Vector3(),ids=[];
     for(let i=0;i<raw.count;i++)if(raw.getZ(i)>.823&&raw.getY(i)>1.13)ids.push(i);
     for(let k=0;k<88;k++){
       rig.update(x,z,yaw,.185*k,0,0);
       let h=Infinity;
       for(const i of ids){
         rig.mesh.getVertexPosition(i,v).applyMatrix4(rig.mesh.matrixWorld);
         h=min(h,v.y-D.outdoorY(v.x,v.z))
       }
       nose.push(h)
     }
     // Check the shoulder, nape and throat, away from the hinged jaw.
     const ref=new Map(),edges=[],posed=new Map(),index=g.index.array;
     for(let i=0;i<raw.count;i++){
       const y=raw.getY(i),z=raw.getZ(i);
       if(y>.72&&z>.204&&z<.761&&y<1.35){
          ref.set(i,new T.Vector3().fromBufferAttribute(raw,i));
          posed.set(i,new T.Vector3())
       }
     }
     for(let j=0;j<index.length;j++){
       const i=index[j],k=index[j+(j%3===2?-2:1)];
       if(!ref.has(i)||!ref.has(k))continue;
       const length=ref.get(i).distanceTo(ref.get(k));
       if(length>.003)edges.push([i,k,length])
     }
     edgeCount+=edges.length;
     for(let j=0;j<=10;j++){
       rig.update(x,z,yaw,11.7-a.phase,0,j/10);
       for(const [i,v] of posed)rig.mesh.getVertexPosition(i,v);
       for(const [i,k,len] of edges){
         const ratio=posed.get(i).distanceTo(posed.get(k))/len;
         shortest=min(shortest,ratio);longest=max(longest,ratio)
       }
     }
     const prev=new T.Vector3();
     for(let k=0;k<22*30;k++){
       rig.update(x,z,yaw,k/30,0);
       if(k)fastest=max(fastest,prev.distanceTo(rig.aim)*30);
       prev.copy(rig.aim)
     }
   }
   return {edgeCount,shortest,longest,fastest,goose:stats(sips.goose),duck:stats(sips.duck),liftG:stats(lifts.goose),liftD:stats(lifts.duck),bank:stats(ashore),bite:stats(dips),deer:stats(nose)}
 });
 console.log(result);
 const {goose,duck,liftG,liftD,bank,bite,deer,shortest,longest,fastest,edgeCount}=result;
 assert(edgeCount>10000&&shortest>.22&&longest<3.25);
 assert(fastest>0&&fastest<4.5);
 for(const a of [goose,duck])assert(a[0]>-35&&a[4]<0);
 assert(liftG[0]>0&&liftD[0]>0);
 assert(bank[0]>-4&&bite[4]<14);
 assert(deer[0]>-6&&deer[4]<46);
 if(process.env.PROOF){
   await p.evaluate(require('./sampling-pass.cjs'),{w,h,single:true});
   await p.evaluate(()=>{
     const {sin,cos,PI}=Math;
     light(.72);
     window.showProfile=(kind,k)=>{
       const aim=(x,y,z,yaw,dist,h,fov)=>{
         pose([x+sin(yaw)*dist,y+h,z+cos(yaw)*dist],[x,y,z],fov);
         camera.near=.038;camera.updateProjectionMatrix();
         shadows(Math.round(x/8)*8,Math.round(z/8)*8,29)
       };
       let t;
       if(kind==='doe'){
         const cast=D.deer.rows[2],a=cast.pair[0],rig=a.rig;
         const cycle=19.67+1.64*sin(a.phase*1.68);
         t=cycle+[9.9,11.36,13.24,16.48][k]-a.phase;
         rig.update(a.x,a.z,a.yaw,t,0);
         const v=rig.root.position;
         aim(v.x+.34*sin(a.yaw),v.y+.84*a.size,v.z+.34*cos(a.yaw),a.yaw+1.315,3.86,.19,27.6)
       }else if(kind==='bank'){
         const a=D.geese.entries[3];
         t=[2.85,3.76,6.33,7.98][k];
         const g=a.poseAt(t);
         aim(g.x+.16*sin(g.yaw),g.y+.102,g.z+.16*cos(g.yaw),g.yaw+1.406,2.39,.15,27.8)
       }else{
         const i=D.flock.entries.findIndex(a=>a.big===(kind==='goose'));
         const a=D.flock.entries[i],period=16.35+i*.79;
         t=period*3-i*5.87-6.32+[.32,.78,1.49,2.29][k];
         const g=a.poseAt(t);
         aim(g.x+.13*sin(g.yaw)*a.size,D.siteSurvey.pond+(a.big?.184:.063)*a.size,g.z+.13*cos(g.yaw)*a.size,
           g.yaw-(k===3?1.03:1.52),a.big?2.36:1.51,a.big?.161:.114,a.big?22.3:18.1)
       }
       draw(t);captureFace(t);
       if(renderer.getContext().getError())throw Error('WebGL error');
       return canvas3.toDataURL('image/jpeg',.94).split(',')[1]
     }
   });
   for(const id of ['duck','goose','bank','doe']){
     for(let k=0;k<4;k++){
       const jpg=await p.evaluate(([id,k])=>showProfile(id,k),[id,k]);
       fs.writeFileSync(path.join(out,id+k+'.jpg'),Buffer.from(jpg,'base64'))
     }
     console.log(id)
   }
 }
 await p.close();
 if(errors.length)throw Error(errors.join(';').slice(0,250))
}).catch(e=>{console.error(e);process.exitCode=1});
