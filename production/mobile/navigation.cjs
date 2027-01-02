'use strict';
const run=require('../browser.cjs'),open=require('./capture.cjs');
const {pack,save,mb}=require('./source.cjs');
run(async({b,out,base})=>{
 const p=await open(b,out,base);
 const file=pack(),records=[];
 await p.exposeFunction('mask',(x,z,txt)=>{
   const buf=Buffer.from(txt,'base64');
   records.push([x,z,file.add(buf)])
 });
 const misc=await p.evaluate(async()=>{
   const tiles=new Set(),add=(x,z)=>tiles.add(Math.floor(x/20)+','+Math.floor(z/20));
   // Cache non-terrain walkable yards, podiums, and retaining walls at 10 cm.
   // The room floor functions and LiDAR relief remain analytic.
   const sample=(x,z)=>{
     const q=D.quadWalk?.(x,z),h=D.quadY?.(x,z);
     if(q==null&&h==null)return -32768;
     if(q===false)return -32767;
     if(h==null)return 32767;
     return Math.max(-32000,Math.min(32000,Math.round(h*1000)))
   };
   for(let z=-840;z<=800;z+=1.5)for(let x=-900;x<=900;x+=1.5){
     if(sample(x,z)!==-32768){
       for(const X of [x-1.5,x+1.5])for(const Z of [z-1.5,z+1.5])add(X,Z)
     }
   }
   const buf=new Int16Array(40000);
   for(const text of tiles){
     const [x,z]=text.split(',').map(Number);
     let live=false;
     for(let j=0,k=0;j<200;j++)for(let i=0;i<200;i++){
       const v=sample(x*20+.05+i*.1,z*20+.05+j*.1);buf[k++]=v;if(v!==-32768)live=true
     }
     if(live)await mask(x,z,new Uint8Array(buf.buffer).toBase64())
   }
   const curb=[];
   for(let z=-43;z<-24;z+=.1)for(let x=-15;x<11;x+=.1)if(D.retainedBank?.(x,z))curb.push([Math.round(x*10),Math.round(z*10)]);
   return {people:D.interiorPeople,curb,recorded:D.shoreSeats.map(q=>q.id),gallery:D.library.gallery}
 });
 const r=file.encode({records,...misc},true);
 console.log('Campus collision tiles',records.length,mb(r.bytes),mb(r.transfer),misc.people.length);
 save('nav',{...r,...misc});await p.close()
}).catch(e=>{console.error(e);process.exitCode=1});
