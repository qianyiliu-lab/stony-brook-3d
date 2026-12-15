// Quantify abrupt changes in the image as a camera moves across each LOD
// threshold. A stationary observer records a tree while the distance used
// for level selection changes continuously. No wind, trunk, shadow or sky
// movement contaminates the comparison. This file is only used by verify.cjs.
function measureMotion(){
 const size=272,n=4*size*size,frames=64;
 const records=[];
 sky.visible=false;testFloor.visible=false;
 renderer.shadowMap.enabled=false;
 renderer.toneMapping=T.NoToneMapping;
 renderer.outputColorSpace=T.LinearSRGBColorSpace;
 renderer.setSize(size,size,false);
 const gl=renderer.getContext();
 camera.aspect=1;scene.fog.density=0;
 scene.background=C(0xd7d8d9);
 const observer=camera.clone(),at=V(),dir=V(.741,.234,.803).normalize();
 light(.56);
 let current=new Uint8Array(n),previous=new Uint8Array(n);
 const quantile=(data,f)=>data.slice().sort((x,y)=>x-y)[Math.floor((data.length-1)*f)];
 for(const [version,branch] of Object.entries(variants)){
  branches=branch;
  for(const b of Object.values(variants))b.woods.visible=b===branch;
  for(const [name,x,h,w,d]of testRows){
   const spread=Math.max(w,d);
   const bands=[clamp(Math.min(h*2.08,spread*2.26),8.6,26),clamp(Math.min(h*8.6,spread*11),48,111),
    clamp(14.5*h,104,221),clamp(28*h,188,457)];
   at.set(x,.57*h,0);
   observer.position.copy(at).addScaledVector(dir,h*1.58);
   observer.fov=45;observer.zoom=1;observer.aspect=1;observer.updateProjectionMatrix();
   observer.lookAt(at);observer.updateMatrixWorld();
   const selected='Campus trees • '+name+' / ';
   for(let index=0;index<bands.length;index++){
    const changes=[],states=[];
    for(let f=0;f<=frames;f++){
     camera.position.copy(at).addScaledVector(dir,bands[index]*(.701+.595*f/frames));
     // Invalidate pose caching for each sample without a perceptible scale change.
     camera.fov=45;camera.zoom=1+(f%2)*1e-9;camera.updateProjectionMatrix();camera.lookAt(at);
     branches.update(2);
     const levels=[];
     for(const o of branches.woods.children){
      if(!o.isInstancedMesh)continue;
      o.visible=!!(o.count&&o.userData.woodPart==='leaf'&&o.name.startsWith(selected));
      if(o.visible)levels.push(o.name.split(' / ')[1])
     }
     if(!levels.length)throw Error('Missing tree '+name);
     const state=levels.join('+');
     if(states.at(-1)?.state!==state)states.push({f,state});
     renderer.render(scene,observer);
     gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,current);
     if(f){
      let sum=0,area=0;
      for(let i=0;i<n;i+=4){
       sum+=Math.abs(previous[i]-current[i])+Math.abs(previous[i+1]-current[i+1])+Math.abs(previous[i+2]-current[i+2]);
       if(previous[i+2]<current[2]-8||current[i+2]<current[2]-8)area++;
      }
      changes.push(+(sum/Math.max(1,area*3)).toFixed(5))
     }
     [previous,current]=[current,previous]
    }
    records.push({version,name,tier:testTiers[index],states,max:Math.max(...changes),
     p95:quantile(changes,.95),sum:changes.reduce((a,b)=>a+b,0),changes})
   }
  }
 }
 return records
}

