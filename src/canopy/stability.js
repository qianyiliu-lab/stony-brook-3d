// Controlled camera-roll and wind checks. Only one canopy is visible.
// A 90-degree camera roll lets the CPU align pixels by an index permutation,
// without any resampling. A tree in the same world pose should look unchanged.
function measureStability(large=false){
 const size=large?940:320,n=4*size*size;
 sky.visible=false;testFloor.visible=false;
 renderer.shadowMap.enabled=false;
 renderer.toneMapping=T.NoToneMapping;
 renderer.outputColorSpace=T.LinearSRGBColorSpace;
 renderer.setSize(size,size,false);
 const gl=renderer.getContext();
 camera.aspect=1;scene.fog.density=0;
 scene.background=C(0xdce3f7);
 const frame=()=>new Uint8Array(n);
 const base=frame(),other=frame(),records=[];
 function delta(roll=false){
  let area=0,sum=0,changed=0,edge=0,total=0;
  let x0=0,x1=0,y0=0,y1=0,w0=0,w1=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=4*(y*size+x),j=roll?4*((size-1-x)*size+y):i;
   const a=clamp((base[2]-base[i+2])/base[2],0,1),b=clamp((other[2]-other[j+2])/other[2],0,1);
   const error=Math.abs(base[i]-other[j])+Math.abs(base[i+1]-other[j+1])+Math.abs(base[i+2]-other[j+2]);
   if(error)changed++;
   sum+=error;
   if(a>.068||b>.068)area++;
   total+=Math.max(a,b);
   edge+=Math.abs(a-b);
   w0+=a;w1+=b;x0+=a*x;x1+=b*x;y0+=a*y;y1+=b*y;
  }
  if(!(area>20&&w0>0&&w1>0))throw Error('No foreground foliage');
  return {area,changed,mean:+(sum/(3*area)).toFixed(5),edge:+(edge/total).toFixed(5),
    centre:+Math.hypot(x0/w0-x1/w1,y0/w0-y1/w1).toFixed(5)}
 }
 for(const [version,branch] of Object.entries(variants)){
  branches=branch;
  for(const b of Object.values(variants))b.woods.visible=b===branch;
  for(let id=0;id<testRows.length;id++){
   const [name,,h]=testRows[id];
   for(const tier of large?['near']:testTiers){
    for(const [yaw,pitch] of [[.316,.073],[-1.167,.789],[1.93,1.393]]){
     const f=1.59*h,at=[0,h*.547,0],eye=[f*cos(pitch)*sin(yaw),at[1]+f*sin(pitch),f*cos(pitch)*cos(yaw)];
     const entry=[tier,eye,at,45,.472];
     function sample(data,t,roll=0){
      isolatedRender(0,t,true,{id,entry,roll});
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,data)
     }
     const record={version,name,tier,yaw,pitch,size};
     sample(base,2.141);
     for(const [key,t,angle] of [['roll',2.141,Math.PI/2],['adjacent',2.141+1/60,0],['half',2.641,0],['later',4.141,0],['repeat',2.141,0]]){
      sample(other,t,angle);
      record[key]=delta(!!angle)
     }
     records.push(record)
    }
   }
  }
 }
 return records
}

// Subpixel pan with a frozen tree and no camera rotation. For every pixel
// compare the accumulated path through colour space with the direct change
// between the first and last frames. The surplus is a measure of high
// frequencies and render noise, not a pure measurement of temporal aliasing.
function measurePan(){
 const records=[],size=436,n=size*size,frames=8;
 sky.visible=false;testFloor.visible=false;
 renderer.shadowMap.enabled=false;
 renderer.toneMapping=T.NoToneMapping;
 renderer.outputColorSpace=T.LinearSRGBColorSpace;
 renderer.setSize(size,size,false);
 const gl=renderer.getContext();
 camera.aspect=1;scene.fog.density=0;
 scene.background=C(0xdce3f7);
 const frame=()=>new Uint8Array(n*4);
 const first=frame(),cover=new Uint8Array(n);
 let prev=frame(),cur=frame();
 function diff(a,b){
  let total=0;
  for(let i=0;i<n*4;i+=4){
   total+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
   if(a[i+2]<a[2]-11)cover[i/4]=1
  }
  return total
 }
 for(const [version,branch]of Object.entries(variants)){
  branches=branch;
  for(const b of Object.values(variants))b.woods.visible=b===branch;
  for(let id=0;id<testRows.length;id++){
   const [name,,h]=testRows[id];
   for(const [tier,scale]of [['near',.78],['mid',.78],['mid',.37],['far',.37],['far',.174]]){
    for(const [yaw,pitch]of [[.27,-.093],[1.82,1.098]]){
     const f=h/(2*Math.tan(pi/8)*scale),at=[0,h*.541,0];
     const eye=[f*cos(pitch)*sin(yaw),at[1]+f*sin(pitch),f*cos(pitch)*cos(yaw)];
     const entry=[tier,eye,at,45,.453];
     cover.fill(0);
     let path=0;
     for(let k=0;k<=frames;k++){
      camera.setViewOffset(size,size,k/frames,0,size,size);
      isolatedRender(0,2,true,{id,entry});
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,cur);
      if(k)path+=diff(cur,prev);else first.set(cur);
      [prev,cur]=[cur,prev];
     }
     const direct=diff(first,prev),area=cover.reduce((a,b)=>a+b);
     if(!area||!direct)throw Error('Pan rendered no leaves');
     records.push({version,name,tier,yaw,pitch,size,scale,frames,area,direct:direct/(3*area),
       excess:(path-direct)/(frames*3*area),ratio:path/direct});
    }
   }
  }
 }
 camera.clearViewOffset();
 return records
}

