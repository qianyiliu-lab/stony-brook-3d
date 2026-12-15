// Small isolated QA. Match the campus colour management and midday lighting.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const args=process.argv.slice(2),dir=path.resolve('woodland/proof'),label=args.shift()||'tap',current=args.includes('--actual');
if(!/^[a-zA-Z0-9-]+$/.test(label))throw Error('choose a simple output label')
fs.mkdirSync(dir,{recursive:true});
const html=path.join(dir,label+'-stage.html');
const files=['three.min.js','data.js','relief/grade.js','world.js',current?'woodland/assets.js':'woodland/proof/assets-tap.js',current?'botany.js':'woodland/proof/botany-tap.js'];
const text='<head><meta charset="utf-8"><base href="../../"></head><body>'+files.map(s=>'<script src="'+s+'"></script>').join('')+'</body>';
fs.writeFileSync(html,text);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:960,height:600}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,960))});
  await page.goto(pathToFileURL(html).href+'?render');
  const report=await page.evaluate(async()=>{
   const test=[[-207.674,-53.652],[-215.574,-55.424],[-191.66,-20.57],[-188.03,-13.38],[124.206,59.068],[131.81,49.702],[123.457,48.154],[75.858,-37.301],[77.353,-29.335],[-82,348],[-114,376],[108,12],[109.664,68.799],[112.846,63.011],[120.475,69.186],[131.785,67.723],[133.434,42.777],[96.6,59.649]];
   const all=D.measuredGrove.concat(SBU_WOODLAND.season.surveyPatches);
   const best=(x,z)=>all.reduce((a,b)=>Math.hypot(x-b[0],z-b[1])<Math.hypot(x-a[0],z-a[1])?b:a);
   const cases=test.map(([x,z])=>best(x,z));
   D.measuredGrove=Array.from(new Set(cases));
   addWaterfront=()=>{};
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
   renderer.setSize(innerWidth,innerHeight,false);
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
   renderer.toneMappingExposure=1.05;
   const hemi=new T.HemisphereLight(0xddeafc,0xdec9ae,1.772),soft=new T.DirectionalLight(0xffc9b1,.29);
   window.sun=new T.DirectionalLight(0xffe9ce,3.609);
   soft.position.set(33,22,-72);
   scene.add(hemi,sun,soft,sun.target);
   sun.castShadow=true;
   Object.assign(sun.shadow.camera,{near:1,far:110,left:-8,right:8,top:8,bottom:-8});
   Object.assign(sun.shadow,{normalBias:.016,bias:-.00016});
   sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.updateProjectionMatrix();
   scene.background=C(0xa9c7e6);
   const canvas3=renderer.domElement;
   camera.near=.028;
   const floor=new T.Mesh(new T.PlaneGeometry(11,11,156,156),new T.MeshStandardMaterial({color:0x748542,roughness:.922}));
   floor.geometry.rotateX(-Math.PI/2);floor.receiveShadow=true;scene.add(floor);
   const branches=addCanopies(flora);
   await branches.ready;
   let n=0,total=0;
   const objects={};
   flora.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.geometry,idx=m.index.array,p=m.attributes.position,k=o.name;
    const a=V(),b=V(),c=V();
    if(!p.array.every(Number.isFinite)||m.attributes.normal&&!m.attributes.normal.array.every(Number.isFinite))throw Error('Invalid '+k);
    let zero=0;
    for(let i=0;i<idx.length;i+=3){
     a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);
     if(b.sub(a).cross(c.sub(a)).lengthSq()<=1e-25)zero++
    }
    objects[k]=[idx.length/3,zero];n+=zero;total+=idx.length/3;
   });
   window.test=(id,mode)=>{
    const [x,z,h]=cases[id],y=D.floorY(x,z);
    floor.position.set(x,y,z);
    const p=floor.geometry.attributes.position;
    for(let j=0;j<p.count;j++)p.setY(j,D.floorY(x+p.getX(j),z+p.getZ(j))-y);
    p.needsUpdate=true;floor.geometry.computeVertexNormals();floor.geometry.computeBoundingSphere();
    sun.target.position.set(x,y+.5,z);
    let dir=mode===1||mode===2?-1:1;
    sun.position.set(x-13*dir,y+29,z+19);
    if(mode===0){camera.position.set(x-.962,y+.882,z+1.019);camera.lookAt(x,y+.187,z);camera.fov=41}
    if(mode===1){camera.position.set(x+.924,y+.472,z-1.182);camera.lookAt(x,y+.225,z);camera.fov=38}
    if(mode===2){camera.position.set(x+1.98,y+1.63,z+2.554);camera.lookAt(x,y+.874,z);camera.fov=48}
    if(mode===3){camera.position.set(x+.289,y+h*.143,z+1.768);camera.lookAt(x,y+h*.24,z);camera.fov=56}
    if(mode===4){camera.position.set(x+.148,y+1.36,z-1.39);camera.lookAt(x,y+h*.185,z);camera.fov=43}
    camera.updateProjectionMatrix();
    branches.update(4.283);
    renderer.render(scene,camera);
    return {count:renderer.info.render.triangles,src:canvas3.toDataURL('image/jpeg',.972)}
   };
   return {cases,n,total,objects}
  });
  const ids=args.filter(o=>/^\d+$/.test(o)).map(Number);
  if(!ids.length)for(let i=0;i<report.cases.length;i++)ids.push(i);
  const captures={};
  console.log(label,report.total,report.n);
  for(const id of ids)for(let mode=0;mode<(args.includes('--full')?5:1);mode++){
   const {count,src}=await page.evaluate(([i,k])=>test(i,k),[id,mode]);
   const k=id+mode*20;
   captures[k]=count;
   fs.writeFileSync(path.join(dir,label+'-'+k+'.jpg'),Buffer.from(src.split(',')[1],'base64'))
  }
  fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify({...report,captures,errors},null,2));
  if(errors.length)throw Error(JSON.stringify(errors.slice(0,3)));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
