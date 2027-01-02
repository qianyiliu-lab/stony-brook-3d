/* Reuse the existing walking controller, seating, shuttle, music, stamps,
 * camera catalogue, touch gestures and the first-frame WebGL fence. */
(function(hd){
 'use strict';
 function rooms(){
   localHeights();
   const ids=new Map(D.yards.map(([x,z,i,n])=>[x+z*2048,hd.view(Uint16Array,i,n)]));
   const curb=new Set(D.curbs.map(([x,z])=>x+z*2048));
   D.retainedBank=(u,v)=>curb.has(Math.round(10*u)+2048*Math.round(10*v));
   function yard(x,z){
      const u=Math.floor(x/20),v=Math.floor(z/20),a=ids.get(u+2048*v);
      if(!a)return -32768;
      const k=clamp(Math.floor((x-20*u)*10),0,199)+200*clamp(Math.floor((z-20*v)*10),0,199);
      let lo=0,hi=a.length/2;
      while(lo+1<hi){const mid=(lo+hi)>>>1;if(a[mid*2]<=k)lo=mid;else hi=mid}
      return a[lo*2+1]<<16>>16
   }
   D.quadWalk=(x,z)=>{const y=yard(x,z);return y===-32768?undefined:y!==-32767};
   D.quadY=(x,z)=>{const y=yard(x,z);return y<=-32767||y===32767?undefined:y*.001};
   D.traffic={blocked:(x,z)=>D.garageBarrier(x,z,.216)};
   const lamps=[];
   for(const opt of D.interior){
      const root=new T.Group();root.name=opt.id;detail.add(root);
      const room={...opt,root,lights:[],userData:{guarded:true}};
      room.floor=phoneFloor(room);D.rooms.add(room);
      room.box.set(V(...opt.box.slice(0,3)),V(...opt.box.slice(3)));
      if(opt.id==='library'){
         D.library=room;room.door=D.door;room.gallery=D.gallery;
         D.door.inRoom??=((x,z)=>x>=-3.79&&x<3.49&&z> -6.18&&z<6.48)
      }
      for(const light of opt.lamps)lamps.push({...light,p:V(...light.p),room})
   }
   // Keep the light count constant so crossing the threshold never
   // recompiles all the outdoor programs at once.
   const bank=Array.from({length:3},()=>{const l=new T.PointLight(0xffe9cb,0,12,2);scene.add(l);return l});
   let before=V(0,999,0),prev=-1;
   return ()=>{
      D.rooms.frame(camera,night,false);
      const p=camera.position;
      if(before.distanceToSquared(p)<.29&&prev===night)return;
      before.copy(p);prev=night;
      for(const l of lamps)l.distance2=l.p.distanceToSquared(p);
      lamps.sort((a,b)=>a.distance2-b.distance2);
      bank.forEach((source,i)=>{
         const l=lamps[i];
         source.position.copy(l.p);
         source.color.fromArray(l.color);source.distance=l.distance||15;source.decay=l.decay||2;
         source.intensity=l.room.box.distanceToPoint(p)<9?l.intensity*(1+.27*night):0
      })
   }
 }
 function display(){
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    sun.shadow.mapSize.setScalar(hd.compact?1280:1792);
    renderer.shadowMap.needsUpdate=true;
    if(!location.search.includes('plain')&&!hd.compact){
      try{displayView=makeDisplay(T,renderer,true)}catch{displayView=null}
    }
 }
 hd.restore=async()=>{
    renderer.setRenderTarget(null);display();hd.stream.plan()
 };
 hd.init=async()=>{
    const {mark}=hd;
    display();
    const indoors=rooms();
    mark(1.7,'Preparing the campus','正在铺设校园道路');
    const [ground,mini]=await Promise.all([
       hd.terrain(),hd.image(D.inset[0]),
       hd.image(D.sky['open-sky'][0]).then(img=>{
          const tex=new T.Texture(img);tex.needsUpdate=true;tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
          return campusClouds.attach(T,sky.material,tex)
       }).catch(e=>console.warn('Weather image unavailable',e.message))
    ]);
    await shuttleWorld.prepare(T,D,street,land);
    mark(2.1,'Lighting the campus','正在加载草坪与建筑光照');
    await hd.finish();
    D.surveyMaterial={map:{image:mini}};D.insetSurvey=true;
    D.meadow=addMeadow(T,land,D);
    mark(2.8,'Preparing the trail','正在准备步行路线');
    await hd.life();
    D.walkData=walkObstacles(T,D,branches);
    herd=campusDeer(T,D,scene);
    hd.stream=hd.streaming();
    light(.83);
    let shadowAt=-100;
    hd.draw=t=>{
       D.shuttle?.update(camera,night);indoors();
       const lawn=D.lawnTime?.(t)??t;
       D.meadow?.(camera,lawn,true);campusClouds.tick(skyU,lawn);
       sky.position.copy(camera.position);
       ground(camera.position);hd.stream.tick(t);
       branches?.update(lawn);people?.update(lawn,night);hd.water?.(camera,t,night);herd?.(camera,t,night);
       if(camera.position.y<42&&t-shadowAt>.13){
          renderer.shadowMap.needsUpdate=true;shadowAt=t
       }
       if(displayView)displayView.draw(scene,camera,night,null,0);
       else renderer.render(scene,camera);
       hd.stream.presented()
    };
    hd.enter=async(fn,restore)=>{
       mark(3.7,'Preparing your view','正在准备当前视角');
       camera.updateMatrixWorld(true);
       const back=ground(camera.position);
       await Promise.all([hd.stream.initial(),back,hd.onArrival?.()]);
       mark(7,'Lighting the first frame','正在绘制第一帧');
       await hd.pause();
       // Compile only the first visible materials while the loading screen
       // is still up. A full scene traversal also compiles all hidden LODs.
       // compileAsync needs the same lights, fog and render target as draw().
       if(renderer.compileAsync&&renderer.extensions.has('KHR_parallel_shader_compile')){
         try{
            const t=performance.now()*.001;
            D.shuttle?.update(camera,night);indoors();
            sky.position.copy(camera.position);branches?.update(t);
            D.meadow?.(camera,D.lawnTime?.(t)??t,true);people?.update(t,night);herd?.(camera,t,night);
            scene.updateMatrixWorld();camera.updateMatrixWorld();
            const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
            const sample=new T.Scene(),visible=[];
            sample.fog=scene.fog;sample.environment=scene.environment;
            scene.traverseVisible(obj=>{
              if(obj.isLight||(obj.material&&obj.layers.test(camera.layers)&&(!obj.frustumCulled||(obj.isSprite?frustum.intersectsSprite(obj):frustum.intersectsObject(obj)))))visible.push(obj)
            });
            // Borrow the flat draw list without changing any object's parent.
            sample.traverse=sample.traverseVisible=visit=>visible.forEach(visit);
            if(displayView)await displayView.warm(sample,camera);
            else await prelight(sample,camera,null,'view');
            mark(7.65,'Finishing your view','正在完成画面');
            await hd.pause()
         }catch(err){console.warn('Optional shader preparation skipped',err.message)}
       }
       campusPresentation.run(fn,restore);
       const check=()=>{
          if(!window.ready){
             if(campusPresentation.state!=='failed')requestAnimationFrame(check);
             return
          }
          setTimeout(hd.clear,5000)
       };
       requestAnimationFrame(check)
    };
    return startUI()
 };
})(phoneHD);
