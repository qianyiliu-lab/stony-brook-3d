// Render isolated, repeatable close-ups of the actual HD models without network access.
// Run from the web folder: node production/portrait-faces.cjs OUTPUT [DETAIL_JS]
// FACES=2,4,9 narrows the list. Full test includes a blink, profile and LOD switch.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const hd=fs.readFileSync('docs/hd.html','utf8'),entries=JSON.parse(hd.match(/const entries=(\[.+?\]\])/)[1]),slices=JSON.parse(hd.match(/const sizesJs=(\[.+?\]\])/)[1]);
const data=zlib.gunzipSync(Buffer.concat(entries.map(([n])=>fs.readFileSync(path.join('docs',n)))));
const castData=slices.find(([i,j])=>j-i>5e6&&data.toString('utf8',i,i+500).includes('window.SBU_CAST'));
assert(castData,'Missing campus cast in local HD bundle');
const out=path.resolve(process.argv[2]||'verify/faces');
const source=process.argv[3]||'docs/tour/people-detail.js';
const ids=process.env.FACES?.split(',').map(Number)||[0,1,2,3,4,5,6,7,8,9,10,11,12];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:process.env.TOUR_BROWSER||'chrome',args:process.env.NATIVE_GPU?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:768,height:700}}),errors=[];
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1200))});
 p.on('pageerror',e=>errors.push(e.stack));
 await p.setContent('<style>html,body{margin:0}</style><body/>');
 for(const f of ['src/three.min.js','src/people.js',source])await p.addScriptTag({path:f});
 await p.addScriptTag({content:data.toString('utf8',...castData)});
 const report=await p.evaluate(async()=>{
  const T=THREE,V=(...a)=>new T.Vector3(...a),scene=new T.Scene(),camera=new T.PerspectiveCamera(25,innerWidth/innerHeight,.04,140);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  const key=new T.DirectionalLight(0xffecd9,2.18),rim=new T.DirectionalLight(0xffe8cc,1.96);
  key.position.set(3,5,4);rim.position.set(-1,2,-3);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-2,right:2,top:2.5,bottom:-1,near:.1,far:13});key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.005;key.shadow.bias=-.00004;
  scene.background=new T.Color(0xc9d4d9);
  scene.add(new T.HemisphereLight(0xd6e6ff,0xffe1be,1.76),key,rim);
  const D={castPreview:true,interiorPeople:SBU_CAST.characters.map((_,avatar)=>({x:0,z:0,floor:0,yaw:0,avatar,activity:'stand'}))};
  const cast=addPeople(T,scene,D);await cast.ready;
  const start=performance.now(),stats=enrichPeople(T,D,scene,cast),ms=performance.now()-start;
  const portraits=cast.actors.map(a=>a.mesh.getObjectByName('Campus • fitted strands')).filter(Boolean);
  if(stats.portraitTriangles&&portraits.length!==cast.actors.length)throw Error('Missing portrait mesh');
  for(const part of portraits){
    const {attributes,index}=part.geometry;
    if(part.skeleton!==part.parent.parent.skeleton)throw Error('Unexpected skeleton');
    if(!Object.values(attributes).every(a=>a.array.every(Number.isFinite)))throw Error('Non-finite attribute');
    if(index.array.some(i=>i>=attributes.position.count))throw Error('Bad element index');
    const w=attributes.skinWeight.array;
    for(let i=0;i<w.length;i+=4)if(w[i]+w[i+1]+w[i+2]+w[i+3]!==255)throw Error('Unnormalized skin weight')
  }
  window.recover=async()=>{
    const ext=renderer.getContext().getExtension('WEBGL_lose_context');
    if(!ext)return 'unavailable';
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Context restore timeout')),8000);
      renderer.domElement.addEventListener('webglcontextlost',e=>{
        e.preventDefault();setTimeout(()=>ext.restoreContext(),180)
      },{once:true});
      renderer.domElement.addEventListener('webglcontextrestored',()=>{clearTimeout(timeout);resolve()},{once:true});
      ext.loseContext()
    });
    return 'restored'
  };
  window.shot=({id,yaw=.157,blink=0,z=.68,t=1.95,rise=-.003})=>{
    for(const p of cast.actors){p.mesh.visible=p.id===id;p.path.blink=blink}
    const a=cast.actors[id];cast.update(t,0);scene.updateMatrixWorld(true);
    const origin=a.mesh.localToWorld(a.joints[21].clone().lerp(a.joints[22],.5)).add(V(0,rise,0));
    const direction=V(Math.sin(yaw),.045,Math.cos(yaw)).applyQuaternion(a.mesh.quaternion);
    camera.position.copy(origin).addScaledVector(direction,z);
    camera.lookAt(origin);renderer.render(scene,camera);
    const result={draws:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    if(z<1)result.data=renderer.domElement.toDataURL('image/png').split(',')[1];
    return result
  };
  return {stats,ms,revision:T.REVISION}
 });
 const cases=ids.map(id=>['head-'+id,{id}]);
 for(const [name,data] of [['eye-9',{id:9,z:.259,rise:-.002}],['iris-5',{id:5,z:.201}],['blink-2',{id:2,blink:1}],['turn-1',{id:1,yaw:1.19}],['hair-4',{id:4,yaw:-.56}],['half-blink-4',{id:4,t:3.31,yaw:-.34,blink:.55}],['blink-9',{id:9,blink:1}],['reset-9',{id:9}]])if(ids.includes(data.id))cases.push([name,data]);
 for(const [name,params] of cases){
   const {data:png,...counts}=await p.evaluate(opts=>shot(opts),params);
   fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png,'base64'));
   report[name]=counts;
   assert.deepEqual(errors,[])
 }
 report.lod=await p.evaluate(()=>[7,31,90].map(z=>shot({id:9,z})));
  if(ids.includes(9)){
   const first=fs.readFileSync(path.join(out,'head-9.png'));
   assert(first.equals(fs.readFileSync(path.join(out,'reset-9.png'))),'Pose changed after animation reset');
   if(report.stats.portraitTriangles)assert.equal(report['head-9'].draws,report.lod[0].draws+1);
 }
 assert(report.lod[2].triangles<report.lod[1].triangles&&report.lod[1].triangles<report.lod[0].triangles);
 report.context=await p.evaluate(()=>recover());
 if(report.context==='restored'){
   const {data:png,...counts}=await p.evaluate(id=>shot({id}),ids[0]);
   assert.deepEqual(counts,report['head-'+ids[0]]);
   const restored=Buffer.from(png,'base64');
   report.reproduced=restored.equals(fs.readFileSync(path.join(out,'head-'+ids[0]+'.png')));
   fs.writeFileSync(path.join(out,'restored.png'),restored)
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
