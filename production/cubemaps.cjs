// Offline render pass over the restored bilingual Three.js scene. Run at repo root.
const fs=require('fs'), path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const dir='docs/tour/views', size=1024;
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--allow-file-access-from-files']});
 try{
 const p=await browser.newPage({viewport:{width:size,height:size}});
 p.on('pageerror',e=>console.error(e.stack.slice(0,320)));
 p.on('console',e=>{if(e.type()==='error'||e.type()==='log')console.log(e.text().slice(0,140))});
 const file=path.resolve(process.argv[2]||'English/site/index.html');
 await p.goto(pathToFileURL(file).href+'?render&plain&lang=en',{timeout:120000});
 await p.waitForFunction(()=>window.ready,null,{timeout:180000});
 const catalogue=await p.evaluate(()=>{
  const t=6.3;
  return campusDestinations(D).items.map(({name,en,id,eye,aim,zone,indoor,swimmer,fov})=>{
   if(swimmer!=null){
    const o=D.flock.entries[swimmer].poseAt(t), a=o.yaw;
    const local=([x,y,z])=>[o.x+x*cos(a)+z*sin(a),o.y+y,o.z-x*sin(a)+z*cos(a)];
    eye=local(eye);aim=local(aim);
   }
   const d=V(...aim).sub(V(...eye)).normalize();
   return {id,name,en,zone,indoor,eye,aim,fov,yaw:Math.atan2(d.x,-d.z),pitch:Math.asin(d.y)};
  })
 });
 fs.writeFileSync('docs/tour/places.json',JSON.stringify(catalogue));
 for(const v of catalogue){
  if(process.argv[3]&&!process.argv[3].split(',').includes(v.id))continue;
  const dest=dir+'/'+v.id+'.webp';
  if(fs.existsSync(dest)&&!process.argv[3])continue;
  const img=await p.evaluate(({v,size})=>{
   const film=document.createElement('canvas'); film.width=3*size;film.height=2*size;
   const ctx=film.getContext('2d');
   camera.up.set(0,1,0);pose(v.eye,v.aim,90);
   camera.near=v.indoor?.04:.06;camera.updateProjectionMatrix();
   const faces=[[0,0,-1], [1,0,0], [0,0,1],[-1,0,0],[0,1,0],[0,-1,0]];
   for(const [k,dir] of faces.entries()){
     camera.up.set(0,k<4?1:0,k===4?1:k===5?-1:0);
     camera.lookAt(camera.position.clone().add(V(...dir)));
     draw(6.3);
     ctx.drawImage(canvas3,k%3*size,Math.floor(k/3)*size);
   }
   return film.toDataURL('image/webp',.84).split(',')[1]
  },{v,size});
  fs.writeFileSync(dest,Buffer.from(img,'base64'));console.log(v.id,img.length);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
