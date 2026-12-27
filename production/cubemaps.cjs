// Re-render the fast tour from the same HD renderer that runs on the website.
// Run from repository root: node production/cubemaps.cjs [output directory] [id,id,...]
// Preserve places.json, including the authored eye poses for the animated birds.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{

 const size=2048,guard=16,edge=size+2*guard;
 for(const d of ['detail','views'])fs.mkdirSync(path.join(out,d),{recursive:true});
 const p=await b.newPage({viewport:{width:edge,height:edge}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,360));console.error(errors.at(-1))}});
 const choices=process.argv[3]?.split(',');
 const seated=require('../docs/tour/seats.js').featured.filter(v=>!choices||choices.includes(v.id));
 const places=JSON.parse(fs.readFileSync('docs/tour/places.json')).filter(v=>v.zone!=='library'&&(!choices||choices.includes(v.id)));
 assert(places.length+seated.length);
 await p.goto(base+'hd.html?render&panorama&baked&lang=en');
 await p.waitForFunction(()=>window.ready,undefined,{timeout:180000});
 assert(await p.evaluate(()=>campusLight.stats.hdr&&campusLight.stats.faces===16),
   'Bake the complete reflection set before exporting panoramas');
 if(seated.length){
   const shots=await p.evaluate(seated=>seated.map(v=>campusSeats.locationOf(D,v)),seated);
   places.push(...shots)
 }
 // Offline only. A rotated four-point pixel footprint also changes the AO
 // sample sequence. Resolve radiance *before* the display transform so that
 // bright water and foliage keep their colour at subpixel edges.
 await p.evaluate(require('./sampling-pass.cjs'),{w:edge,h:edge,single:!!process.env.SINGLE});
 const start=Date.now();
 for(const v of places){
  const data=await p.evaluate(async({v,size,guard})=>{
   const sheet=document.createElement('canvas'),half=size/2;
   sheet.width=3*half;sheet.height=2*half;
   const ctx=sheet.getContext('2d',{alpha:false});
   ctx.imageSmoothingQuality='high';
   const full=document.createElement('canvas');full.width=full.height=size;
   const copy=full.getContext('2d',{alpha:false});
   const encode=(c,q)=>new Promise((ok,no)=>c.toBlob(blob=>{
     if(!blob||blob.type!=='image/webp')return no(Error('WebP encoder unavailable'));
     const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)
   },'image/webp',q));
   // Aim the middle of tile 0 at the point of interest to keep faces and
   // landmarks away from cube seams. Crop the AO filter's support region.
   const basis=new T.Quaternion().setFromEuler(new T.Euler(v.pitch,-v.yaw,0,'YXZ'));
   camera.up.set(0,1,0);pose(v.eye,v.aim,Math.atan((size+2*guard)/size)*360/Math.PI);
   camera.near=v.indoor?.04:.06;camera.updateProjectionMatrix();
   if(canvas3.width!==size+guard*2||canvas3.height!==canvas3.width)throw Error('Render size mismatch');
   const faces=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]],pending=[];
   for(const [k,dir] of faces.entries()){
     camera.up.set(0,k<4?1:0,k===4?1:k===5?-1:0).applyQuaternion(basis);
     camera.lookAt(camera.position.clone().add(V(...dir).applyQuaternion(basis)));
     window.captureFace(6.3);
     copy.drawImage(canvas3,guard,guard,size,size,0,0,size,size);
     ctx.drawImage(full,k%3*half,Math.floor(k/3)*half,half,half);
     pending.push(encode(full,.89));
   }
   pending.push(encode(sheet,.83));
   return Promise.all(pending)
  },{v,size,guard});
  assert.deepEqual(errors,[]);
  const bytes=data.map((s,i)=>{
    const file=i<6?'detail/'+v.id+'-'+i+'.webp':'views/'+v.id+'.webp';
    const buf=Buffer.from(s,'base64');assert(buf.length>1000);
    fs.writeFileSync(path.join(out,file),buf);return buf.length
  });
  console.log(v.id,Math.round((Date.now()-start)/1000)+'s',bytes[6],bytes[0],bytes.reduce((a,b)=>a+b));
 }
},{bake:true}).catch(e=>{console.error(e);process.exitCode=1})
