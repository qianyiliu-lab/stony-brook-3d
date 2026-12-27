// Test each material family, then compare a fixed pane with and without
// accelerated wind. The terrain, light and camera stay still.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict');
require('./browser.cjs')(async({b,out,base,errors})=>{
 const w=1440,h=930,p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION/.test(m.text())){errors.push(m.text().slice(-360));console.log(m.text().slice(0,490))}});
 await p.goto(base+'hd.html?render&baked&panorama&lang=zh&wild=16874023');
 await p.waitForFunction(()=>window.ready,null,{timeout:175000});
 if(errors.length)throw Error(errors[0]);
 await p.evaluate(()=>gallerySkyHoles.then(()=>true));
 const meta=await p.evaluate(()=>{
   const seen=new Set(),list=[];
   let toggle,panes=0;
   scene.traverse(o=>{
     const m=o.material;
     if(!m||seen.has(m)||!/ • (gallery glass|clear glazing)$/.test(m.name))return;
     seen.add(m);
     const s={...T.ShaderLib.standard,uniforms:{}};
     m.onBeforeCompile(s,renderer);
     const u=s.uniforms;
     if(!u.liveReflection?.value||u.weather!==skyU.weather||u.sun!==skyU.sun||u.skyTime!==skyU.skyTime||
        !s.fragmentShader.includes('vec3 litSky=campusRadiance(ray)'))throw Error('Missing live glass on '+m.name);
     const g=o.geometry,{glassFinish:q,position:v}=g.attributes;
     if(!q||v.count%4||q.count!==v.count||!s.fragmentShader.includes('float sector=10.*paneFinish.x'))
       throw Error('Unfitted window grid on '+m.name);
     const order=[0,1,2,2,3,0];
     for(let j=0;j<v.count;j+=4){
       for(let k=0;k<6;k++)if(g.index.getX(j/4*6+k)!==j+order[k])throw Error('Window topology');
       for(let k=0;k<4;k++)if(q.getX(j+k)!==q.getX(j)||q.getY(j+k)!==Number(k>=2))
         throw Error('Split glass finish in '+m.name);
       if(v.getY(j)>=v.getY(j+2))throw Error('Inverted window');
       panes++
     }
     list.push([m.name,u.facadeCell.value.toArray()]);toggle=u.liveReflection
   });
   const eye=campusSeats.locationOf(D,campusSeats.list[1]).eye;
   camera.position.set(...eye);camera.near=.064;
   window.still=(angle,day,live,wind)=>{
     light(day);shadows(Math.round(eye[0]/13)*13,Math.round(eye[2]/13)*13,55);
     toggle.value=live;campusClouds.advance(wind);
     if(angle===1){camera.rotation.set(.229,1.945,0,'YXZ');camera.fov=67}
     else if(angle===0){camera.lookAt(68.25,11.17,-46.118);camera.fov=18.7}
     else{camera.lookAt(68.2,12.94,-45.132);camera.fov=4.2}
     camera.updateProjectionMatrix();draw(6.3);draw(6.3);
     if(renderer.getContext().isContextLost())throw Error('Lost graphics');
     return canvas3.toDataURL('image/png').split(',')[1]
   };
   return {list,panes,units:renderer.capabilities.maxTextures}
 });
 assert.equal(meta.panes,662);
 console.log(meta.panes,'panes',meta.units,meta.list.length,[...new Set(meta.list.map(x=>x[1].join(',')))]);
 assert.equal(new Set(meta.list.map(x=>x[1].join(','))).size,4);
 const get=async(name,a,t,live=true,wind=0)=>{
    const img=Buffer.from(await p.evaluate(args=>still(...args),[a,t,live,wind]),'base64');
    const ref=sharp(img).removeAlpha();
    await ref.clone().jpeg({quality:96}).toFile(path.join(out,name+'.jpg'));
    if(errors.length)throw Error(errors[0]);
    return ref.raw().toBuffer()
 };
 const compare=(x,y)=>{
    let sum=0,high=0,drift=0;
    for(let i=0;i<x.length;i++){
      const d=Math.abs(x[i]-y[i]);sum+=d;
      if(d>=4)drift++;
      high=Math.max(d,high)
    }
    return {mean:+(sum/x.length).toFixed(3),high,drift}
 };
 for(const [key,v] of [['day',.12],['warm',.83],['dusk',1.72]]){
   await get(key+'wide',1,v);
   const orig=await get(key+'A',0,v,false);
   const now=await get(key+'B',0,v);
   console.log(key,compare(orig,now))
 }
 const a=await get('paneA',2,.83);
 const c=await get('paneB',2,.83,true,180);
 const l=await get('paneC',2,.83,true,-180);
 const motion=compare(a,c),rest=compare(a,l);
 console.log('wind',motion,'repeat',rest);
 assert(motion.drift>20000,'The sky is static in the reading room glass');
 assert(rest.mean<.1&&rest.drift<500,'Non-repeating glass response');
 await p.close();
 if(errors.length)throw Error(errors[0])
}).catch(e=>{console.error(e);process.exitCode=1})
