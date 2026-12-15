/* Assemble matching clothed portraits and two-person lawn vignettes in isolation.
   The preview never loads the rest of the campus or writes its deliverables. */
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),cache=path.resolve(__dirname,'cache');
fs.mkdirSync(cache,{recursive:true});
const source=process.argv[2]||'draft',shots=process.argv.slice(3),original=source==='before'||source==='release';
const names=shots.filter(x=>!['lite','legacy','high'].includes(x));
const roster=original||!fs.existsSync(path.join(cache,'scene-actors.json'))?path.resolve(root,'cast/cache/scene-actors.json'):path.join(cache,'scene-actors.json');
const fixture=JSON.parse(fs.readFileSync(roster));
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:750}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,1800))});
  await p.goto(pathToFileURL(path.join(__dirname,'stage.html')).href);
  const assets=original||shots.includes('legacy')?'cast/people-data.js':'cast/look/cache/'+(shots.includes('lite')?'cast-lod.js':'people-data.js');
  for(const file of [assets,original?'people.js':'cast/look/people.js'])await p.addScriptTag({path:path.join(root,file)});
  await p.evaluate(async({fixture,high,candidates})=>{
   const T=THREE,V=(...a)=>new T.Vector3(...a),scene=new T.Scene(),root=new T.Group(),mat=new T.MeshStandardMaterial({color:'#747867',roughness:.908});
   const floor=new T.Mesh(new T.PlaneGeometry(38,38),mat);floor.rotation.x=-Math.PI*.5;floor.receiveShadow=true;
   const camera=new T.PerspectiveCamera(44,16/10,.018,80);
   let gl;
   {
    gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false});
    gl.setSize(high?1664:1024,high?1040:640);gl.toneMapping=T.ACESFilmicToneMapping;
    gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
    document.body.appendChild(gl.domElement);
   }
   scene.background=new T.Color('#b9bdbc');scene.add(root);
   const key=new T.DirectionalLight(0xffedd6,2.64),skylight=new T.HemisphereLight(0xd4e6ff,0xffe9d6,1.61),rim=new T.DirectionalLight(0xffdeb7,1.24);
   key.castShadow=true;key.shadow.mapSize.set(2048,2048);
   Object.assign(key.shadow.camera,{left:-1.7,right:1.7,top:1.7,bottom:-1.7,near:.5,far:14});key.shadow.camera.updateProjectionMatrix();
   key.shadow.bias=-.000091;key.shadow.normalBias=.0013;key.position.set(3.2,4.1,4.3);rim.position.set(-1.5,2,-3);
   const model=new T.Group();
   D.interiorPeople=fixture.interiorPeople;D.shoreSeats=fixture.shoreSeats;
   if(fixture.grade){
    const g=fixture.grade,lookup=new Map(g.corrections.map(([x,z,y])=>[x+' '+z,y]));
    const floor=D.floorY;
    D.floorY=(x,z,h)=>lookup.get(Math.round(x*g.scale)+' '+Math.round(z*g.scale))??floor(x,z,h)
   }
   const events=addPeople(T,model,D);
   await events.ready;
   function coords(dx,h,dz){const [x,z]=D.fromLawn(dx,dz);return V(x,D.floorY(x,z)+h,z)}
   function look(name){
    const duo=name.startsWith('rec');
    const pair=name.startsWith('pair')||name.startsWith('wide');
    let id=Number(name.split('@')[0].match(/\d+/)?.[0]??67);
    const second=Number(name.split('@')[1]??(pair?2.1:1.68));
    const slot=name.match(/pick(\d+)/)?.[1];
    if(slot!=null){
      id=67;
      const actor=events.actors[67];
      actor.path.hinge=candidates[+slot].slice(-11);
      actor.seatAdjust=0;actor.contactFit=false;
    }
    events.update(second,0);
    const actor=events.actors[id],o=actor.mesh,pos=o.position.clone(),yaw=o.rotation.y;
    const stage=new T.Scene(),r=new T.Group();stage.add(r);
    if(duo){
     const a=events.actors.slice(-2);
     for(const p of a)r.add(p.mesh.clone());
     const center=a[0].mesh.position.clone().lerp(a[1].mesh.position,.5);
     r.position.copy(center).negate();
     camera.position.set(2.365,1.498,-1.547);camera.fov=42;
     camera.lookAt(.008,1.017,0.)
    }else if(pair){
     const picnic=o.parent;
     for(const ob of picnic.children)if(!/Student|Faculty/.test(ob.name)||ob===events.actors[67].mesh||ob===events.actors[68].mesh)r.add(ob.clone());
     const centre=coords(13.6,.03,10.31);
     r.position.copy(centre).negate();
     const angles=name.startsWith('wide')?[[15.52,.817,7.31],[13.617,.481,10.43],31.8]:
       name.includes('side')?[[14.891,.96,9.164],[13.633,.499,10.348],41.2]:
       [[13.591,.864,8.656],[13.614,.481,10.354],41];
     camera.position.copy(coords(...angles[0]).sub(centre));
     camera.fov=angles[2];camera.lookAt(coords(...angles[1]).sub(centre));
    }else{
     // Re-parent the actual skinned mesh only for the duration of this frame.
     const object=o;
     const direction=V(Math.sin(yaw),0,Math.cos(yaw));
     const angle=yaw+(name.includes('side')?.851:name.includes('back')?2.78:.188);
     const a=V(Math.sin(angle),0,Math.cos(angle));
     const scale=actor.scale;
     const slot=n=>actor.joints[n].clone().applyAxisAngle(V(0,1,0),yaw).multiplyScalar(scale);
     const head=slot(4).addScaledVector(direction,.044);head.y+=.034;
     const palms=slot(10).lerp(slot(16),.5).addScaledVector(direction,.044);
     const detail=name.includes('hands'),full=name.includes('body'),half=name.includes('coat');
     if(name.includes('eyes')){
       const right=slot(21),left=slot(22);
       const anchor=right.clone().lerp(left,.5).addScaledVector(direction,.012);
       camera.position.copy(anchor).addScaledVector(a,.272);
       camera.fov=24;camera.lookAt(anchor);
     }
     const target=full?V(0,actor.sit?.674:.923,0):detail?palms:half?head.clone().lerp(palms,.535):head;
     const dist=full?3.34:detail?.671:half?1.57:.686;
     if(!name.includes('eyes')){camera.position.copy(target).addScaledVector(a,dist);camera.position.y+=detail?.085:full?.44:half?.193:.025;
     camera.fov=full?35:detail?38:half?37:33.6;camera.lookAt(target);}
     if(name.includes('strap')){
       const side=actor.id%2,b=slot(side?16:10),dir=V(Math.sin(yaw+(.55+Number(name.includes('side'))*.65)*(side?1:-1)),0,Math.cos(yaw+(.55+Number(name.includes('side'))*.65)*(side?1:-1)));
       b.y+=.061;
       camera.position.copy(b).addScaledVector(dir,.477);
       camera.position.y+=.097;
       camera.fov=35;camera.lookAt(b);
     }
     if(name.includes('device')&&actor.mobile){
        const b=actor.mobile.position.clone().applyAxisAngle(V(0,1,0),yaw).multiplyScalar(scale);
        const back=name.includes('back');
        camera.position.copy(b).addScaledVector(a,back?.204:.347);camera.position.y+=back?.231:-.017;
        camera.fov=41;camera.lookAt(b)
      }
      if(name.includes('page')&&actor.book){
       const b=actor.book.position.clone().applyAxisAngle(V(0,1,0),yaw).multiplyScalar(scale);
       camera.position.copy(b).addScaledVector(direction,-.173);camera.position.y+=.296;
       camera.fov=38;camera.lookAt(b)
     }
     r.position.copy(pos).negate();
     r.add(object);r.userData.owner=id;
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    stage.updateMatrixWorld(true);
    const state={position:camera.position.toArray(),rotation:camera.quaternion.toArray(),fov:camera.fov,aspect:camera.aspect};
    
    stage.background=scene.background;
    floor.position.y=pair?-.0364:-.003;
    stage.add(floor,key,skylight,rim);
    gl.render(stage,camera);
    const value=gl.domElement.toDataURL('image/png').split(',')[1];
    if(!pair&&!duo)actor.batch.add(o);
    return {value,state,tri:gl.info.render.triangles}
   }
   window.renderFrame=async name=>{
     const {stage,...result}=look(name);
     return result
   }
  },{fixture,high:shots.includes('high'),candidates:fs.existsSync(path.join(cache,'cross-results.json'))?JSON.parse(fs.readFileSync(path.join(cache,'cross-results.json'))):[]});
  for(const name of names.length?names:['pair','face67','face68','hands67','body9']){
   const r=await p.evaluate(n=>window.renderFrame(n),name);
   if(errors.length)throw Error(errors.join(' ').slice(0,1700));
   const file=path.join(cache,source+'-'+name);
   fs.writeFileSync(file+'.json',JSON.stringify(r.state));
   fs.writeFileSync(file+'.png',Buffer.from(r.value,'base64'));
   console.log(name,r.tri)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
