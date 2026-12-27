// Check the animated sight lines against the actual two curved page meshes.
// Include page changes and the beginning and end of the shared-reading window.
const run=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path');
run(async({b,out,base,errors})=>{
 const p=await b.newPage({viewport:{width:1272,height:749}});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'hd.html?baked&render&lang=zh');
 await p.waitForFunction(()=>window.ready,null,{timeout:165000});
 const report=await p.evaluate(()=>{
   draw(6.3);
   const a=people.actors[35],b=people.actors[36],leaves=[],r=new T.Raycaster();
   a.book.traverse(o=>{if(o.geometry?.attributes.position.count===42)leaves.push(o)});
   if(leaves.length!==2)throw Error('Expected a two-page spread');
   const issues=[],separations=[],gaps=[],spreads=[0,0];
   const f=x=>+x.toFixed(3);
   function look(P,t){
     P.mesh.updateWorldMatrix(true,false);
     const hits=[21,22].map(i=>{
       const eye=P.joints[i].clone().applyMatrix4(P.mesh.matrixWorld);
       const axis=new T.Vector3(0,0,1).applyQuaternion(P.rot[i]).transformDirection(P.mesh.matrixWorld);
       r.set(eye,axis);
       const hit=r.intersectObjects(leaves,false)[0];
       if(!hit){
         const o=a.book.worldToLocal(eye.clone()),d=a.book.worldToLocal(eye.add(axis)).sub(o);
         const x=o.addScaledVector(d,(.018-o.y)/d.y);
         issues.push({actor:P.id,t,eye:i,near:x.toArray().map(f)});
         return null
       }
       return a.book.worldToLocal(hit.point)
     });
     if(!hits.every(Boolean))return null;
     separations.push(hits[0].distanceTo(hits[1])*1000);
     return hits[0].lerp(hits[1],.5)
   }
   let count=0;
   for(let frame=0;frame<=660;frame++){
     const t=frame/30;
     people.update(t,0);a.book.updateWorldMatrix(true,true);
     const aim=look(a,t);
     if(aim)spreads[+(aim.x>0)]++;
     if(Math.cos((t+.117-6.3)*Math.PI*2/10.7)>=.75){
       count++;
       const target=look(b,t);
       if(aim&&target)gaps.push(target.distanceTo(aim)*1000)
     }
   }
   const stats=values=>{values.sort((a,b)=>a-b);return {n:values.length,median:f(values[values.length>>1]??1e6),max:f(values.at(-1)??1e6)}};
   return {spreads,count,off:issues.length,examples:issues.slice(0,6),binocularMM:stats(separations),sharedMM:stats(gaps)}
 });
 console.log(JSON.stringify(report));
 fs.writeFileSync(path.join(out,'reading.json'),JSON.stringify({report,errors},null,2));
 await p.close();
 if(errors.length||report.off||Math.min(...report.spreads)<200||report.binocularMM.max>2||report.sharedMM.max>4)
   throw Error('Reading: check the eyes and page positions')
}).catch(e=>{console.error(e);process.exitCode=1})
