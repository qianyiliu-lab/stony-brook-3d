'use strict';
const fs=require('fs'),path=require('path'),run=require('../browser.cjs');
async function open(b,out,base){
 // Reuse the same authoring pipeline as desktop. The tree list is only exposed to this local build.
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3});
 p.setDefaultTimeout(180000);
 p.on('pageerror',e=>console.error('Page error',e.stack?.slice(0,400)));
 p.on('console',c=>{if(c.type()==='error')console.error(c.text().slice(0,170))});
 await p.route('**/hd.html*',route=>route.fulfill({status:200,contentType:'text/html',body:fs.readFileSync('docs/hd.html','utf8').replace('if(i===69||i===72)continue;', "if(i===59){const src=await new Blob(slices).text();slices=[src.replace('return {original,woods,ready,replaceSurvey', 'globalThis.treeRecords=trees;return {original,woods,ready,replaceSurvey')]} if(i===69||i===72)continue;")}));
 await p.goto(base+'hd.html?walk=1&desktop=1&lang=zh&wild=16874023#staller',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.ready||document.querySelector('#splash>a'));
 if(!await p.evaluate(()=>window.ready))throw Error(await p.locator('#status').textContent());
 await p.evaluate(async()=>{await D.deer?.ready;draw=()=>{};scene.updateMatrixWorld(true)});
 return p
}

// Keep the original object transforms, index/attribute sharing, UV transforms,
// per-instance colours and coordinates. This intermediate is never published.
function capture(){
 const buffers=new Map(),sources=new Map(),materials=new Map(),geos=new Map(),nodes=new Map();
 const geometry=[],images=[],textures=[],mats=[],objects=[],blobs=[],pixels=[];
 const pick=(o,s)=>Object.fromEntries(s.split(' ').map(k=>[k,o[k]]).filter(([k,v])=>v!==undefined));
 function bytes(a){
   if(!a)return;
   let i=buffers.get(a);
   if(i==null){i=blobs.length;buffers.set(a,i);blobs.push(a)}
   return {i,type:a.constructor.name,n:a.length}
 }
 function attr(a){
   if(!a)return;
   if(a.isInterleavedBufferAttribute)a=a.clone();
   return {...bytes(a.array),size:a.itemSize,norm:a.normalized}
 }
 function tex(t){
   if(!t?.image||!t.image.width||t.isRenderTargetTexture)return;
   let id=sources.get(t);
   if(id!=null)return id;
   id=textures.length;sources.set(t,id);
   t.updateMatrix();
   const {width:w,height:h}=t.image;
   const i=pixels.length;
   images[i]={w,h,kind:t.image.constructor.name};
   pixels.push(t.image);
   textures.push({...pick(t,'name wrapS wrapT flipY colorSpace format type'),w,h,i,matrix:t.matrix.toArray()});
   return id
 }
 function mat(m){
   if(!m)return;
   let id=materials.get(m);
   if(id!=null)return id;
   id=mats.length;materials.set(m,id);
   const row=pick(m,'name type alphaTest metalness roughness shininess reflectivity side transparent opacity depthWrite depthTest vertexColors flatShading polygonOffset polygonOffsetUnits polygonOffsetFactor blending toneMapped emissiveIntensity colorWrite premultipliedAlpha visible');
   for(const key of ['color','emissive','normalScale'])if(m[key])row[key]=m[key].toArray();
   for(const [key,t]of Object.entries(m))if(t?.isTexture&&key!=='envMap')row[key]=tex(t);
   row.shader=Object.keys(m.uniforms||{});
   if(glows.includes(m))row.glow=1;
   if(m===opal)row.glow=2;
   mats.push(row);
   return id
 }
 function geo(g){
   if(!g)return;
   let id=geos.get(g);
   if(id!=null)return id;
   id=geometry.length;geos.set(g,id);
   const a={};
   for(const [key,v]of Object.entries(g.attributes))a[key]=attr(v);
   geometry.push({name:g.name,attributes:a,index:attr(g.index),groups:g.groups,range:g.drawRange});
   return id
 }
 function visit(o,parent=-1){
   const i=objects.length;
   nodes.set(o,i);
   const row={...pick(o,'name type visible renderOrder castShadow receiveShadow count frustumCulled'),i,parent,
     matrix:o.matrixWorld.toArray(),g:geo(o.geometry),m:Array.isArray(o.material)?o.material.map(mat):mat(o.material),
     instances:attr(o.instanceMatrix),colors:attr(o.instanceColor)};
   if(o.isLight){row.light={...pick(o,'intensity distance decay angle penumbra'),color:o.color.toArray(),target:o.target?.getWorldPosition(V()).toArray()}}
   objects.push(row);
   for(const child of o.children)visit(child,i)
 }
 visit(scene);
 const rooms=D.rooms.entries.map(room=>({...pick(room,'id origin drawDistance walls views'),root:nodes.get(room.root),floor:room.floor.toString(),
   lights:room.lights.map(o=>nodes.get(o)),box:[...room.box.min.toArray(),...room.box.max.toArray()]}));
 const graph={objects,mats,geometry,textures,images,rooms,actors:people.actors.map(p=>({...pick(p,'id sit phone scale avatar phase bend tilt step speed idle talk read unpacked path'),root:nodes.get(p.mesh),host:p.host?.id}))};
 const env=pick(D,'R step offset b water ground measured relief siteSurvey measuredGrove lamps southBenches mallFittings shoreSeats');
 env.door=pick(D.library.door,'X Y Z approach aim');env.door.contains=D.library.door.inRoom.toString();
 const functions=Object.fromEntries('quadY quadWalk retainedBank gardenFloor garageBarrier'.split(' ').map(k=>[k,D[k]?.toString()]));
 const trees=treeRecords.map(t=>[t.name,t.x,t.y,t.z,t.h,t.spread,t.shape,t.col.getHex(),t.outer?1:0,...t.mat.elements]);
 const index={};
 for(const [k,v]of Object.entries({land,blocks,detail,civic,flora,street,build,sky,world:D.shuttle?.root,birds:D.flock.school,trees:branches.woods,people:people.group}))index[k]=nodes.get(v);
 window.__capture={graph,env,functions,trees,index,blobs,pixels};
 return [objects.length,blobs.length,pixels.length,trees.length]
}
async function send(){
 const {blobs,pixels,graph,env,functions,trees,index}=window.__capture;
 // Batched copies, no local server write endpoint.
 const chunk=new Uint8Array(3*1024*1024);let k=0,pos=0;
 async function flush(){if(!k)return;await pushData(chunk.subarray(0,k).toBase64());k=0}
 async function append(a){
   let start=pos,u=0;
   while(u<a.length){const n=Math.min(chunk.length-k,a.length-u);chunk.set(a.subarray(u,u+n),k);k+=n;pos+=n;u+=n;if(k===chunk.length)await flush()}
   return [start,a.length]
 }
 const layout=[];
 for(const a of blobs){
   if(pos%4)await append(new Uint8Array(4-pos%4));
   layout.push(await append(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))
 }
 await flush();
 await postJSON('graph',{...graph,layout,index});
 await postJSON('env',{env,functions,trees});
 const cvs=document.createElement('canvas'),ctx=cvs.getContext('2d',{willReadFrequently:true});
 const images=[];
 for(let i=0;i<pixels.length;i++){
   const p=pixels[i],{width:w,height:h}=p;
   if(p.data){
     images.push({type:p.data.constructor.name,range:await append(new Uint8Array(p.data.buffer,p.data.byteOffset,p.data.byteLength))});continue
   }
   if(!w||!h||p.complete===false){images.push(null);continue}
   cvs.width=w;cvs.height=h;ctx.drawImage(p,0,0);
   const buffer=await new Promise(done=>cvs.toBlob(done,'image/png'));
   if(!buffer)throw Error('Cannot snapshot texture '+i);
   images.push({range:await append(new Uint8Array(await buffer.arrayBuffer()))})
 }
 await flush();await postJSON('pictures',images)
}
module.exports=open;
if(require.main===module)run(async({b,out,base})=>{
 const p=await open(b,out,base);
 const counts=await p.evaluate(capture);
 console.log('Nodes, shared buffers, images, trees',counts);
 const fd=fs.openSync(path.join(out,'scene.bin'),'w');
 try{
   await p.exposeFunction('pushData',s=>{const buf=Buffer.from(s,'base64');fs.writeSync(fd,buf)});
   await p.exposeFunction('postJSON',(key,o)=>{
     if(!['graph','env','pictures'].includes(key))throw Error('Invalid output');
     fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(o))
   });
   await p.evaluate(send)
 }finally{fs.closeSync(fd);await p.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
