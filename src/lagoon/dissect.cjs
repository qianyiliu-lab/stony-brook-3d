// Compare the renderer's actual water components at the same instant and lens.
const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const [unit='lakeGloss',...flags]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
 const p=await browser.newPage({viewport:{width:1300,height:754}}),errors=[];
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,4100))});
 p.on('pageerror',e=>errors.push(e.stack?.slice(0,1024)||e.message));
 const dir='proof/'+unit;fs.mkdirSync(dir,{recursive:true});
 const t0=Date.now();
 await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render&lens&'+flags.join('&'),{timeout:160000});
 await p.waitForFunction(()=>window.ready,{},{timeout:160000});
 for(let k=0;k<11;k++){
   const report=await p.evaluate(stage=>{
      let [eye,aim,fov,l,t,follow]=[[1.30,.29,.21],[0,.085,.07],26,.41,1.74,0];
      const h=D.flock.entries[follow].poseAt(t),pt=([u,v,w])=>[h.x+u*Math.cos(h.yaw)+w*Math.sin(h.yaw),h.y+v,h.z-u*Math.sin(h.yaw)+w*Math.cos(h.yaw)];
      eye=pt(eye);aim=pt(aim);
      light(l);pose(eye,aim,fov);
      const m=D.roth.surface.material;
      if(stage===0){
         const original=m.onBeforeCompile;
         globalThis.lakeTest={value:0};
         m.onBeforeCompile=sh=>{
          original.call(m,sh,renderer);
          sh.uniforms.alter=globalThis.lakeTest;
          sh.fragmentShader='uniform float alter;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',[
           ' if(alter==1.)outgoingLight=scatter;',
           ' if(alter==2.)outgoingLight=reflected;',
           ' if(alter==3.)outgoingLight=reflectedLight.directSpecular;',
           ' if(alter==4.)outgoingLight=reflectedLight.indirectSpecular;',
           ' if(alter==5.)outgoingLight=vec3(pin);',
           ' if(alter==6.)outgoingLight=vec3(.5+3.*gradient,.5);',
           ' #include <opaque_fragment>'].join('\n'));
         };
         m.customProgramCacheKey=()=>'Ablated lake water';m.needsUpdate=true;
      }
      globalThis.lakeTest.value=stage;
      if(stage===7)soft.intensity=0;
      if(stage===8)sun.intensity=0;
      if(stage===9){soft.intensity=0;sun.intensity=0;}
      if(stage===10)m.roughness=.547;
      draw(t);draw(t);
      return {jpg:renderer.domElement.toDataURL('image/jpeg',.961).split(',')[1],eye,aim,h,sun:skyU.sun.value.toArray(),fill:soft.position.clone().normalize().toArray()};
   },k);
   fs.writeFileSync(dir+'/'+k+'.jpg',Buffer.from(report.jpg,'base64'));delete report.jpg;
   if(k===0)console.log(report,Date.now()-t0);
   if(errors.length)throw Error(errors[0]);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
