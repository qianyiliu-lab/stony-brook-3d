// One-off authoring tool. Optional offline lighting maps come from the
// reconstructed meshes. Do not send to the browser in deployed builds.
const fs=require('fs'),path=require('path');
async function capture(page,out,hd=false){
 const probes=[
   ['east',[-24.811,2.119,4.627],512],
   ['south',[-43.141,2.119,61.148],512],
   ['lobby',[-31.171,2.209,4.61],256],
   ['gallery',[-44.389,3.13,-12.621],384],
   ['seating',[-46.241,2.01,24.86],384],
   ['reading',[-52.216,4.37,-38.773],384],
   ['courtyard',[-44.598,16.717,3.4],256],
   ['learning',[-83.685,2.344,-39.943],512],
 ];
 if(hd){
   probes.splice(3);probes[0][2]=1536;probes[1][2]=1536;probes[2][2]=768;
   probes.push(['southhall',[-43.142,2.209,54.252],768]);
 }
 const folder=path.join(out,'radiance');fs.mkdirSync(folder,{recursive:true});
 const summary=[];
 const report=await page.evaluate(()=>{
   const lines=[];
   scene.updateMatrixWorld(true);
   scene.traverse(o=>{
     const m=o.material;
     if(!o.isMesh||!(o.name?.includes('Melville')||m?.name?.includes('East reading')||m?.name?.includes('South reading')))return;
     if(!m?.transparent||!o.geometry)return;
     const b=new THREE.Box3().setFromObject(o);
     lines.push([o.name,m.name,...b.min.toArray(),...b.max.toArray(),o.renderOrder]);
   });
   return lines
 });
 fs.writeFileSync(path.join(folder,'surfaces.json'),JSON.stringify(report,null,2));
 for(const [name,pos,w] of probes){
   const shot=await page.evaluate(({name,pos,w})=>{
     const t=performance.now(),T=THREE,H=w/2,room=D.rooms.registry.get('library');
     const P=room.world3(pos),Q=room.world3([pos[0]+1,pos[1],pos[2]]);
     light(.519);pose(P,Q,49);draw(2.34);
     const saved=renderer.getRenderTarget(),oldSky=sky.position.clone();
     const hidden=[];
     scene.traverse(o=>{
       if(!o.visible)return;
       if(o.isSkinnedMesh||/Campus life|Walkers|Students at|Traffic •|passengers/i.test(o.name)||
          (o.isMesh&&/(East|South) reading room|Gallery • entry glazing|Melville • room partitions/i.test(o.material?.name))){
          hidden.push(o);o.visible=false
       }
     });
     const capture=new T.WebGLCubeRenderTarget(w/2,{type:T.HalfFloatType,generateMipmaps:false,
       minFilter:T.LinearFilter,magFilter:T.LinearFilter,colorSpace:T.LinearSRGBColorSpace});
     const cube=new T.CubeCamera(.191,4970,capture);
     cube.position.set(...P);sky.position.copy(cube.position);
     const staging=new T.WebGLRenderTarget(w,H,{type:T.UnsignedByteType,minFilter:T.NearestFilter,
       magFilter:T.NearestFilter,depthBuffer:false,stencilBuffer:false});
     const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2),post=new T.Scene();
     const shader=new T.ShaderMaterial({
       uniforms:{probe:{value:capture.texture}},
       vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
       fragmentShader:`
         varying vec2 tex;
         uniform samplerCube probe;
         void main(){
           float lon=(tex.x-.5)*6.28318530718,lat=(tex.y-.5)*3.14159265359;
           vec3 d=vec3(cos(lon)*cos(lat),sin(lat),sin(lon)*cos(lat));
           vec3 rgb=textureCube(probe,d).rgb;
           gl_FragColor=vec4(pow(clamp(rgb/8.,.0,1.),vec3(1./3.)),1.);
         }`,depthWrite:false,depthTest:false,toneMapped:false
     });
     const shape=new T.PlaneGeometry(2,2);
     const quad=new T.Mesh(shape,shader);post.add(quad);quad.frustumCulled=false;
     const data=new Uint8Array(w*H*4);
     try{
       cube.update(renderer,scene);
       renderer.setRenderTarget(staging);renderer.render(post,ortho);
       renderer.readRenderTargetPixels(staging,0,0,w,H,data)
     }finally{
       hidden.forEach(o=>o.visible=true);
       renderer.setRenderTarget(saved);sky.position.copy(oldSky);
       staging.dispose();capture.dispose();shape.dispose();shader.dispose()
     }
     // Pack the cubic-root transfer function in RGB565. A deterministic ordered
     // perturbation decorrelates the shadow bands before 5/6 bit packing.
     const bytes=new Uint8Array(w*H*2);
     let peak=0,sum=0,p=0;
     for(let i=0;i<data.length;i+=4){
       const d=((Math.imul(i+23,15359271)>>>0)&255)/255-.493;
       const q=(a,n)=>Math.max(0,Math.min(n,Math.round(data[i+a]*n/255+d*.627)));
       const packed=(q(0,31)<<11)|(q(1,63)<<5)|q(2,31);
       bytes[p++]=packed>>>8;bytes[p++]=packed&255;
       sum+=data[i+1];peak=Math.max(data[i+1],peak)
     }
     let str='';for(let i=0;i<bytes.length;i+=32768)str+=String.fromCharCode(...bytes.subarray(i,i+32768));
     return {name,w,pos,P,peak,mean:sum/(w*H),seconds:(performance.now()-t)/1000,encoded:btoa(str)}
   },{name,pos,w});
   if(shot.peak<9||shot.mean<3)throw Error('Black capture: '+name);
   fs.writeFileSync(path.join(folder,name+'.rgb565'),Buffer.from(shot.encoded,'base64'));
   delete shot.encoded;summary.push(shot);
   console.log('Local radiance',name,w,shot.mean.toFixed(2),shot.seconds.toFixed(2)+' s')
 }
 fs.writeFileSync(path.join(folder,'probes.json'),JSON.stringify(summary,null,2));
}
async function main(){
 const {chromium}=require('playwright'),{pathToFileURL}=require('url');
 const base=path.resolve(__dirname,'../..');
 const cache=path.resolve(__dirname,'_work');
 const where=pathToFileURL(path.join(base,'index.html')).href+'?render&melvilleCapture';
 const browser=await chromium.launch({
   channel:'chrome',headless:true,args:[
    '--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--renderer-process-limit=1','--num-raster-threads=2','--allow-file-access-from-files'
   ]
 });
 try{
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    const faults=[];
    p.on('pageerror',error=>faults.push(error.message));
    p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,360))});
    await p.goto(where,{timeout:90000});
    await p.waitForFunction(()=>window.ready,{},{timeout:120000});
    const audit=await p.evaluate(()=>{
      const room=D.rooms.registry.get('library');
      return {ambient:room.ambient,previous:room.radiance??null}
    });
    if(audit.previous||audit.ambient?.total!==audit.ambient?.matched||!audit.ambient?.floors){
        throw Error('Require matching room occlusion and a clean reflection pass')
    }
    for(const hd of [false,true]){
       await capture(p,path.join(cache,hd?'entryHD':'entryA'),hd);
       if(faults.length)throw Error(faults.join('\n'));
    }
    console.log('Local probes are ready in',cache)
 }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={capture};
