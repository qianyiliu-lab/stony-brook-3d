/* Measure actual vertical clearance beneath seated flesh, trousers and shoes.
   Shoot a ray against delivered campus geometry. Never modify the model. */
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
  const p=await browser.newPage({viewport:{width:940,height:528}});
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,1400))});
  await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render',{timeout:140000});
  await p.waitForFunction(()=>window.ready,{},{timeout:140000});
  const report=await p.evaluate(()=>{
   const V=(...p)=>new T.Vector3(...p),down=V(0,-1,0);
   const n=v=>Math.round(v*1e4)/1e4,round=v=>v.toArray().map(n);
   people.update(2.1,0);
   scene.updateMatrixWorld(true);
   const list=[];
   for(const i of [32,33,34]){
    const actor=people.actors[i],m=actor.model,{x,z,floor,h}=actor.path;
    const point=k=>{
      const p=V().fromBufferAttribute(m.g.attributes.position,k);
      const a=V();
      for(let j=0;j<4;j++){
        const b=m.joints[k*4+j],w=m.weights[k*4+j];
        if(w>0)a.addScaledVector(p.clone().applyMatrix4(actor.transforms[b]),w/255)
      }
      return a;
    };
    let posed=[];
    for(let v of m.seated){
      const p=point(v);
      if(Math.abs(p.x)<.22&&p.z<.133)posed.push(p.applyMatrix4(actor.mesh.matrixWorld))
    }
    posed.sort((a,b)=>a.y-b.y);
    const lo=posed[0];
    const targets=[lo,posed.find(v=>Math.sign(v.x-x)!==Math.sign(lo.x-x))||lo,V(x,h,z)];
    const ray=new T.Raycaster(V(x,h+.293,z),down,0,1.526);
    const neighbourhood=[];
    scene.traverse(o=>{
      if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes?.position||o.material?.transparent&&o.material.opacity<.32)return;
      if(o.userData.woodPart||/autumn foliage|trunks|meadow|bough|tree|bark|blade|grasses|foliage|hedge/i.test(o.material?.name||''))return;
      for(let link=o;link;link=link.parent)if(link.name==='Campus life')return;
      const holder=o.isInstancedMesh?o:o.geometry;
      if(!holder.boundingSphere)holder.computeBoundingSphere();
      const ball=holder.boundingSphere?.clone().applyMatrix4(o.matrixWorld);
      if(ball&&ball.distanceToPoint(V(x,h,z))>1.6)return;
      neighbourhood.push(o)
    });
    const describe=o=>[o.parent?.name,o.name,o.material?.name].filter(Boolean).join(' / ');
    const closest=t=>{
      ray.ray.origin.set(t.x,h+.304,t.z);
      let hits=ray.intersectObjects(neighbourhood,false);
      if(!hits.length)return null;
      const a=hits[0];
      return {object:describe(a.object),point:round(a.point),gapMM:n(1000*(t.y-a.point.y)),samples:hits.length}
    };
    const metric=targets.map(t=>({origin:round(t),hit:closest(t)}));
    const accessory=new Map();
    for(const dx of [-.256,0,.257])for(const dz of [-.513,-.313,-.215,-.099,0,.111,.197,.313,.511]){
      const t=V(x+dx,h,z+dz),a=closest(t);
      if(!a)continue;
      const o=accessory.get(a.object)||{count:0,min:99,max:-99,rangeX:[99,-99],rangeZ:[99,-99]};
      o.count++;o.min=Math.min(o.min,a.point[1]);o.max=Math.max(o.max,a.point[1]);
      o.rangeX=[Math.min(o.rangeX[0],dx),Math.max(o.rangeX[1],dx)];
      o.rangeZ=[Math.min(o.rangeZ[0],dz),Math.max(o.rangeZ[1],dz)];
      accessory.set(a.object,o)
    }
    list.push({id:i,name:m.row.name,x,z,floor,h,objects:neighbourhood.length,metric,accessory:Object.fromEntries(accessory)})
   }
   return list
  });
  if(errors.length)throw Error(errors.join(' ').slice(0,780));
  console.log(JSON.stringify(report,null,1));
  fs.writeFileSync(path.join(__dirname,'cache','benches.json'),JSON.stringify(report,null,1));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
