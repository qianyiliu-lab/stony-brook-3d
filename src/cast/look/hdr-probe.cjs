/* Inspect floating point multisample resolve *before* the grade pass. Older
   hardware and ANGLE implementations may extrapolate vertex attributes on
   tiny triangles beneath the edge of a pixel. No campus model export. */
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),cache=path.resolve(__dirname,'cache'),args=process.argv.slice(2);
const local=args.includes('local'),tag=local?'local':'source';
const fixture=JSON.parse(fs.readFileSync(path.join(cache,'scene-actors.json')));
const view=require('../../frontage/traffic_views.cjs').recNoon;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
  const p=await browser.newPage({viewport:{width:1160,height:726}});
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,1400))});
  await p.goto(pathToFileURL(path.join(__dirname,'stage.html')).href);
  for(const file of ['cast/people-data.js',local?'cast/look/people.js':'people.js','grade-view.js'])await p.addScriptTag({path:path.join(root,file)});
  const shots=await p.evaluate(async({fixture,view,settings})=>{
   const T=THREE,W=1160,H=726,scene=new T.Scene();
   const camera=new T.PerspectiveCamera(view[2],W/H,.19,2600);
   camera.position.set(...view[0]);camera.lookAt(...view[1]);
   camera.setViewOffset(W,H,0,-H*view[4],W,H);
   const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false});
   gl.setSize(W,H);gl.toneMapping=T.ACESFilmicToneMapping;
   document.body.appendChild(gl.domElement);
   const display=makeDisplay(T,gl,false);
   const prev=gl.setRenderTarget.bind(gl);let dst;
   gl.setRenderTarget=(t,...other)=>{if(t?.texture.name==='Campus • scene linear')dst=t;return prev(t,...other)};
   scene.background=new T.Color('#b9bdbc');
   const key=new T.DirectionalLight(0xffedd6,2.64),sky=new T.HemisphereLight(0xd4e6ff,0xffe9d6,1.61),rim=new T.DirectionalLight(0xffdeb7,1.24);
   key.position.set(3.2,4.1,4.3);rim.position.set(-1.5,2,-3);
   const model=new T.Group();
   D.interiorPeople=fixture.interiorPeople;D.shoreSeats=fixture.shoreSeats;
   const g=fixture.grade,lookup=new Map(g.corrections.map(([x,z,y])=>[x+' '+z,y]));
   const floor=D.floorY;D.floorY=(x,z,h)=>lookup.get(Math.round(x*g.scale)+' '+Math.round(z*g.scale))??floor(x,z,h);
   const events=addPeople(T,model,D);
   await events.ready;
   scene.add(key,sky,rim);
   for(const a of events.actors.slice(-2))scene.add(a.mesh);
   const mat=events.actors[165].mesh.children[0].levels[0].object.material;
   const old=mat.onBeforeCompile;
   let tests=[];
   for(const name of settings){
    mat.customProgramCacheKey=()=>'QA '+name;
    mat.onBeforeCompile=shader=>{
      if(name==='base')return;
      old(shader);
      if(name==='sqrt')shader.fragmentShader=shader.fragmentShader.replace('sqrt(material.diffuseColor)','sqrt(max(vec3(0.),material.diffuseColor))');
      if(name==='clamp')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor=clamp(diffuseColor,0.,2.);');
    };mat.needsUpdate=true;
    const check=[];
    for(let step=0;step<7;step++){
     let t=[3.61,1.24,.673,2.11,3.32,8,4.65][step];
     camera.position.x=view[0][0]-[0,.11,.13,3.37,9.35,26.48,74.41][step];
     if(step>2)camera.lookAt(-80,-2.5,-218);
     events.update(t,.05);display.draw(scene,camera,.05);
     const data=new Uint16Array(W*H*4);
     gl.readRenderTargetPixels(dst,0,0,W,H,data);
     let nan=0,inf=0,negative=0,high=0;
     for(let n=0;n<data.length;n++){
      const x=data[n]&32767;
      if(x>0x7c00)nan++;else if(x===0x7c00)inf++;
      if(x>0&&data[n]>32767)negative++;if(x>0x5000)high++
     }
     check.push([nan,inf,negative,high]);
     if(step===0)tests.push({name,png:gl.domElement.toDataURL('image/png').split(',')[1]})
    }
    tests[tests.length-1].check=check
   }
   return tests
  },{fixture,view,settings:local?['safe']:['source','sqrt','clamp','base']});
  if(errors.length)throw Error(errors.join(' ').slice(0,1600));
  for(const r of shots){
   fs.writeFileSync(path.join(cache,'hdr-'+r.name+'.png'),Buffer.from(r.png,'base64'));
   console.log(r.name,'[NaN, Inf, Negative, >32]',JSON.stringify(r.check))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
