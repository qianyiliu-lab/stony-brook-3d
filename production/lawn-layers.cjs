// The full reference and an isolated dome share the same camera, grading,
// and exposure. Difference two backgrounds to recover sky visibility. A
// single alpha read would include the alpha-tested leaves in front of glass.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const size=2048,pad=16,width=size+2*pad;
 const p=await b.newPage({viewport:{width,height:width},deviceScaleFactor:1});
 p.on('pageerror',e=>{console.log(e.message.slice(0,200));errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION/.test(m.text())){console.log(m.text().slice(0,200));errors.push(m.text().slice(-320))}});
 await p.goto(base+'hd.html?panorama&render&baked&lang=en&wild=16874023');
 await p.waitForFunction(()=>window.ready,null,{timeout:160000});
 await p.evaluate(require('./sampling-pass.cjs'),{w:width,h:width,layers:true});
 const meta=await p.evaluate(({size,width})=>{
   const eye=campusSeats.locationOf(D,campusSeats.list[1]).eye;
   const basis=new T.Quaternion().setFromEuler(new T.Euler(0,1.945,0,'YXZ'));
   const dirs=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]];
   const pos=V(...eye);
   // Measure a linear light transfer coefficient for each glass normal.
   // Black and unit illumination cancel the room and all opaque surfaces.
   const mode={value:0},seen=new Set(),normals=[];
   scene.traverse(o=>{
     const m=o.material;
     if(!m||seen.has(m)||!/ • (clear glazing|gallery glass)$/.test(m.name))return;
     seen.add(m);
     const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
     const probe={...T.ShaderLib.standard,uniforms:{}};prior.call(m,probe,renderer);
     if(!probe.uniforms.liveReflection?.value)throw Error('No live reflection on '+m.name);
     const n=probe.uniforms.galleryFace.value;
     let id=normals.findIndex(k=>Math.abs(k.dot(n))>.9999999);
     if(id<0){id=normals.length;normals.push(n.clone())}
     if(id>2)throw Error('Unsupported number of glass normals');
     m.customProgramCacheKey=()=>key+' / measured '+id;
     m.onBeforeCompile=function(s,r){
       prior.call(this,s,r);s.uniforms.solux=mode;
       const code='lin=mix(lin,glassSky,';
       if(!s.fragmentShader.includes(code))throw Error('Window pass unavailable');
       const signal=['vec3(1.,0.,0.)','vec3(0.,1.,0.)','vec3(0.,0.,1.)'][id];
       s.fragmentShader='uniform float solux;\n'+s.fragmentShader.replace(code,
         'lin=mix(lin,solux<.5?glassSky:(solux<1.5?vec3(0.):'+signal+'),')
     };
     m.needsUpdate=true
   });
   const out=document.createElement('canvas');out.width=out.height=size;
   const ctx=out.getContext('2d',{alpha:false});
   function png(){
     ctx.drawImage(canvas3,(size-width)/2,(size-width)/2);
     return out.toDataURL('image/png').split(',')[1]
   }
   window.shot=(face,p,kind)=>{
     const [x,y,z]=eye;
     light(p);mode.value=kind==='unit'?2:(kind==='quiet'||kind==='black')?1:0;
     camera.position.copy(pos);
     camera.up.set(0,face<4?1:0,face===4?1:face===5?-1:0).applyQuaternion(basis);
     camera.lookAt(pos.clone().add(V(...dirs[face]).applyQuaternion(basis)));
     camera.fov=Math.atan(width/size)*360/Math.PI;
     camera.near=.064;camera.updateProjectionMatrix();
     shadows(Math.round(x/13)*13,Math.round(z/13)*13,55);
     const separate=kind==='sky',mask=kind==='open'||kind==='closed';
     sky.visible=!mask;
     camera.layers.set(0);sky.layers.set(0);
     if(separate){camera.layers.set(31);sky.layers.set(31)}
     scene.background=null;renderer.setClearColor(0,kind==='open'?1:0);
     draw(6.3);captureFace(6.3);
     if(mask)readPass();
     if(kind==='unit'||kind==='black')readPass('linear');
     camera.layers.set(0);sky.layers.set(0);
     return [png()]
   };
   const plate=skyU.cloudPlate.value;
   // A small luminance map is enough to preserve the haze term. Copy the
   // HDR texture's orientation, then store luminance in the shader's 0–2 range.
   const {width:w,height:h,data}=plate.image;
   if(plate.type!==T.HalfFloatType||data.length!==w*h*4)throw Error('Missing HDR haze source');
   const lum=document.createElement('canvas');lum.width=w;lum.height=h;
   const ink=lum.getContext('2d'),frame=ink.createImageData(w,h);
   const unpack=T.DataUtils.fromHalfFloat;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const j=4*((plate.flipY?y:h-1-y)*w+x),k=4*(y*w+x);
     const l=.213*unpack(data[j])+.715*unpack(data[j+1])+.072*unpack(data[j+2]);
     frame.data[k]=frame.data[k+1]=frame.data[k+2]=l*127.5;frame.data[k+3]=255
   }
   ink.putImageData(frame,0,0);
   return {eye,normals:normals.map(k=>k.toArray()),msaa:displayView.samples,haze:lum.toDataURL('image/png').split(',')[1]}
 },{size,width});
 await sharp(Buffer.from(meta.haze,'base64')).resize(640,320).greyscale().png().toFile(path.join(out,'high-haze.png'));
 console.log(meta.eye,meta.msaa,meta.normals);
 fs.writeFileSync(path.join(out,'normals.json'),JSON.stringify(meta.normals));
 async function data(i,v,k){
   const shots=await p.evaluate(args=>window.shot(...args),[i,v,k]);
   if(errors.length)throw Error(errors[0]);
   return shots.map(b=>Buffer.from(b,'base64'))
 }
 const frames={day:.12,four:.54,warm:.83,late:1.048,rose:1.28,blue:1.514,dusk:1.72};
 for(const key of (process.env.TIMES||'warm,day,dusk,four,late,rose,blue').split(',')){
   const bright=frames[key];
   for(const face of (process.env.FACES||'0,1,2,3,5').split(',').map(Number)){
     const name=path.join(out,key+'-'+face);
     const save=async k=>{
       const [src]=await data(face,bright,k);
       fs.writeFileSync(name+'-'+k+'.png',src);return src
     };
     if(key==='warm'||process.env.REFERENCE)await save('ref');
     await save('quiet');await save('sky');
     if(key==='warm'){
       await save('black');await save('unit');
       const coverage=async k=>sharp(await save(k)).extractChannel(0).raw().toBuffer();
       const a=await coverage('open'),b=await coverage('closed');
       let empty=0,solid=0,inf=0;
       for(let i=0;i<a.length;i++){
         const v=255-a[i]+b[i];
         if(v>255)inf++;if(v>=255)solid++;if(!v)empty++;
         a[i]=Math.min(255,v)
       }
       await sharp(a,{raw:{width:size,height:size,channels:1}}).png().toFile(path.join(out,'coverage-'+face+'.png'));
       if(inf>10000||solid+empty<size*size*.65)throw Error('Check the coverage passes');
       console.log('mask',face,solid,empty,inf)
     }
     console.log(key,face)
   }
 }
 await p.close();
}).catch(e=>{console.error(e);process.exitCode=1})
