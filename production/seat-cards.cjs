const fs=require('fs'),path=require('path'),sharp=require('sharp'),run=require('./browser.cjs');
run(async({b,out,base,errors})=>{
 const p=await b.newPage({viewport:{width:1480,height:870}});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,150));console.log('ERROR',m.text().slice(0,200))}});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,380))});
 await p.goto(base+"hd.html?render&lang=zh&baked");await p.waitForFunction(()=>window.ready,undefined,{timeout:180000});
 const seats=await p.evaluate(()=>campusSeats.list.map(v=>campusSeats.locationOf(D,v)));
 fs.mkdirSync(path.join(out,'seats'),{recursive:true});
 if(process.env.SUN)await p.evaluate(sun=>light(sun),Number(process.env.SUN));
 for(const v of seats){
   const raw=await p.evaluate(({eye,aim,fov})=>{
     camera.up.set(0,1,0);pose(eye,aim,fov);camera.near=.055;camera.updateProjectionMatrix();draw(6.3);draw(6.3);
     return canvas3.toDataURL('image/jpeg',.984).split(',')[1]},v);
   const buf=Buffer.from(raw,'base64');fs.writeFileSync(path.join(out,v.id+'.jpg'),buf)
   if(seats.indexOf(v)<4)await sharp(buf).resize(480,240).webp({quality:90}).toFile(path.join(out,'seats',v.id+'.webp'))
 }
 fs.writeFileSync(path.join(out,'targets.json'),JSON.stringify(seats,null,2));
 if(errors.length)throw new Error(errors.join(','))
}).catch(e=>{console.error(e);process.exitCode=1})
