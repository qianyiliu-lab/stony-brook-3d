const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const p=await b.newPage({viewport:{width:1280,height:768}});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,250))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,130));console.log('ERROR',m.text().slice(0,210))}});
 await p.goto(base+'hd.html?render&lang=en');await p.waitForFunction(()=>window.ready,undefined,{timeout:180000});
 console.log('ready',await p.evaluate(()=>Math.round(performance.now())));
 const catalog=JSON.parse(fs.readFileSync('docs/tour/places.json'));
 if(process.env.SUN)await p.evaluate(n=>light(n),Number(process.env.SUN));
 const cast=await p.evaluate(v=>{
   camera.up.set(0,1,0);pose(v.eye,v.aim,v.fov);draw(6.3);
   const actors=people.actors.map(P=>({id:P.id,kind:P.avatar,dist:P.mesh.position.distanceTo(camera.position),sit:P.sit,indoors:!!P.path.indoors,vis:P.mesh.visible,watch:P.mesh.getObjectByName('Campus • fitted wristwatch')!=null}));
   return {summary:people.group.userData.tailoring,actors:actors.filter(x=>x.vis&&!x.indoors).sort((a,b)=>a.dist-b.dist)}
 },catalog.find(x=>x.id==='steps'));
 console.log(cast.summary,cast.actors.length);
 const selected=cast.actors.slice(0,4).concat(cast.actors.filter(x=>x.watch).slice(0,3),cast.actors.filter(x=>!x.sit).slice(0,5));
 for(const id of new Set(selected.map(x=>x.id))){
   const result=await p.evaluate(id=>{
     const a=people.actors[id],h=a.mesh.localToWorld(a.joints[4].clone()).add(V(0,-.14,0));
     const dir=V(.42,.11,1.73).applyQuaternion(a.mesh.quaternion);
     const from=h.clone().add(dir);pose(from.toArray(),h.toArray(),34);camera.near=.05;camera.updateProjectionMatrix();
     draw(6.3);draw(6.3);
     return canvas3.toDataURL('image/jpeg',.97).split(',')[1]
   },id);
   console.log(id,cast.actors.find(x=>x.id===id).kind);
   fs.writeFileSync(path.join(out,'actor-'+id+'.jpg'),Buffer.from(result,'base64'))
 }
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e);process.exitCode=1})
