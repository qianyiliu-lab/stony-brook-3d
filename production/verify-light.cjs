// Check radiance *before* the display pass masks invalid HDR values.
// Use LIVE=1 to exercise a fresh local environment, including the sky.
// Set ALL_LIGHTS=1 for the three lighting presets on all 47 cameras.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),zlib=require('node:zlib'),run=require('./browser.cjs');
function verifyLightSet(){
 const folder='docs/tour/light',meta=require('../'+folder+'/manifest.json');
 const files=['env.bin'];
 for(let i=0;i<16;i++)files.push('small-'+i+'.webp','ref-'+i+'.webp');
 assert.equal(Object.keys(meta).length,files.length);
 for(const name of files){
   const block=fs.readFileSync(path.join(folder,name));
   assert.deepEqual([block.length,crypto.createHash('sha256').update(block).digest('hex')],meta[name],name);
   if(name!=='env.bin')continue;
   const hdr=zlib.gunzipSync(block);
   assert.equal(hdr.length,768*1024*8);
   let peak=0;
   for(let k=0;k<hdr.length;k+=2){
     const sample=hdr.readUInt16LE(k);
     if((sample&0x7c00)===0x7c00)throw Error('Invalid HDR component at '+k/2);
     // Reject an empty upper cube face. Skip the alpha channel.
     const x=(k>>3)%768;
     if(k<256*768*8&&x>=256&&x<512&&(k&7)!==6)peak=Math.max(peak,sample)
   }
   assert(peak>0x3000,'No sky in the upper face')
 }
}
run(async({b,base,out,errors})=>{
 if(!process.env.LIVE)verifyLightSet();
 const p=await b.newPage({viewport:{width:1280,height:768}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
 await p.goto(base+'hd.html?render&lang=en'+(process.env.LIVE?'&live':'&baked'));
 await p.waitForFunction(()=>window.ready,undefined,{timeout:180000});
 const places=require('../docs/tour/places.json');
 assert.equal(places.length,47);
 const info=await p.evaluate(()=>{
   const set=renderer.setRenderTarget;
   renderer.setRenderTarget=function(t,...a){
     if(t&&t.texture===displayView.config.lightRGB.value)window.hdrFrame=t;
     return set.call(this,t,...a)
   };
   const n=new T.Vector3();
   branches.woods.traverse(o=>{
     if(o.userData.woodPart!=='bole')return;
     const normal=o.geometry.attributes.normal;
     for(let i=0;i<normal.count;i++)if(!(n.fromBufferAttribute(normal,i).lengthSq()>1e-10))
       throw Error('Missing normal in '+o.name+' vertex '+i)
   });
   if(!scene.getObjectByName('Staller • studio skylight cladding'))throw Error('Missing studio roof');
   return {repaired:D.repairedTreeNormals,msaa:displayView.samples,light:campusLight.stats}
 });
 assert.equal(info.light.hdr,!process.env.LIVE);
 assert.equal(info.light.faces,process.env.LIVE?0:16);
 const report=[];
 for(const sun of process.env.ALL_LIGHTS?[.12,.83,1.72]:[.83]){
   await p.evaluate(n=>light(n),sun);
   for(const pose of places){
     const view=await p.evaluate(v=>{
       camera.up.set(0,1,0);pose(v.eye,v.aim,v.fov);camera.near=v.indoor?.04:.06;
       camera.updateProjectionMatrix();draw(6.3);draw(6.3);
       const rt=hdrFrame,count=rt.width*rt.height;
       const data=window.readback??=new Uint16Array(4*count);
       renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,data);
       let invalid=0,lit=0;
       for(let i=0;i<data.length;i+=4){
         if((data[i]&0x7c00)===0x7c00||(data[i+1]&0x7c00)===0x7c00||(data[i+2]&0x7c00)===0x7c00)invalid++;
         if(data[i]||data[i+1]||data[i+2])lit++
       }
       return {id:v.id,count,lit,invalid,error:renderer.getContext().getError()}
     },pose);
     report.push({sun,...view})
   }
 }
 fs.writeFileSync(path.join(out,'lighting.json'),JSON.stringify({info,report},null,1));
 console.log(info,report.length,'views',report.reduce((n,v)=>n+v.count,0),'pixels');
 assert.deepEqual(report.filter(r=>r.error||r.invalid||!r.lit),[],'Invalid view. See lighting.json');
 assert.deepEqual(errors,[]);await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
