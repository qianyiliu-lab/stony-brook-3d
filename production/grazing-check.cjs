// Check legal positions and clear viewpoints on the actual walk terrain.
// LAYOUTS=... controls the sample size. This test does not mutate the scene.
const run=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
run(async({b,base,out,errors})=>{
 const p=await b.newPage();
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,250))});
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,170));errors.push(m.text().slice(0,170))}});
 await p.goto(base+'hd.html?v=grove3&render&baked');
 await p.waitForFunction(()=>window.ready||document.querySelector('#splash>a'),null,{timeout:140000});
 const result=await p.evaluate(n=>{
   if(!D.deer?.loaded)throw Error(D.deer?.error||'Empty deer group');
   const step=campusWalk(D.walkData);
   const counts=Array.from({length:4},()=>[0,0,0]),angles={},samples={},bad=[];
   let eyes=0,near=Infinity,walkers=Infinity,largest=0,maxWidth=0,missing=0;
   for(let i=0;i<n;i++){
     const seed=i===0?16874023:Math.imul(i,2654435761)>>>0;
     const {entries,rows}=grazingLayout(D,seed);
     if(entries.length!==8){missing++;if(bad.length<5)bad.push({seed,k:rows.map(r=>r.k)})}
     for(const row of rows){
       const {k,x,z,index,pair}=row;
       counts[k][index]++;
       for(const a of pair){
         for(const person of people.actors){
           const f=person.path;
           if(f.indoors||!person.sit)continue;
           walkers=Math.min(walkers,Math.hypot(a.x-f.x,a.z-f.z))
         }
       }
       near=Math.min(near,Math.hypot(pair[0].x-pair[1].x,pair[0].z-pair[1].z));
       for(const phone of [false,true]){
         const q=meadowLookout(D,row,step,phone);
         if(!q){if(bad.length<5)bad.push({k,index,seed,phone});continue}
         const detail={k,index,seed,phone,x,z,delta:q.delta,eye:[q.x,q.floor+1.65,q.z],aim:[x,D.outdoorY(x,z)+.68,z],width:q.width,dist:q.dist};
         const key=[k,index,+phone].join('-');
         if(!samples[key]||Math.abs(samples[key].delta)<Math.abs(q.delta))samples[key]=detail;
         const angle=+(Math.abs(q.delta)*57.296).toFixed(1);
         angles[angle]=(angles[angle]||0)+1;
         maxWidth=Math.max(maxWidth,q.width);eyes++;largest=Math.max(largest,angle)
       }
     }
   }
   return {n,counts,angles,samples,near,walkers,largest,maxWidth,missing,eyes,bad}
 },Number(process.env.LAYOUTS)||1024);
 const {samples,...meta}=result;
 fs.writeFileSync(path.join(out,'layouts.json'),JSON.stringify(result,null,2));
 console.log(JSON.stringify(meta));
 assert.deepEqual(errors,[]);assert.deepEqual(result.bad,[]);
 assert.equal(meta.eyes,8*meta.n);assert(meta.near>2.25);
 if(meta.n>100)assert(meta.counts.flat().every(i=>i>0))
},{bake:false}).catch(err=>{console.error(err);process.exitCode=1})
