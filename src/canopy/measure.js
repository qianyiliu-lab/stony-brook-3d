// Measure screen-space foliage coverage, silhouette overlap and luminance steps
// across the four switch distances. The reference and candidate share the
// camera, stationary light and black/white backgrounds. Paired renders recover
// subpixel coverage even on opaque MSAA paths. The floor and wood are excluded.
function measureTiers(extra=false){
 const records=[];
 sky.visible=false;testFloor.visible=false;
 renderer.shadowMap.enabled=false;
 renderer.outputColorSpace=T.LinearSRGBColorSpace;
 renderer.toneMapping=T.NoToneMapping;
 renderer.setRenderTarget(null);
 // The optional gallery pass used a shadow-enabled render target. Force
 // Three.js to select an unshadowed variant for every already seen material.
 for(const tree of Object.values(variants))tree.woods.traverse(o=>{
  if(o.isInstancedMesh)o.material.needsUpdate=true
 });
 camera.aspect=1;
 scene.fog.density=0;
 const pixels=extra?[826,192,90,48]:[384,124,65,33];
 const angles=extra?[[.367,.12,.19],[-.602,.443,.71],[2.705,1.15,.55],[.935,-.375,.88],[2.34,-.11,.39]]:
   [[0,0,.381],[1.27,.615,.381],[-1.84,1.423,.381],[-2.151,-.221,.381]];
 for(let boundary=0;boundary<4;boundary++){
  const size=Math.ceil(pixels[boundary]*1.29);
  renderer.setSize(size,size,false);
  const n=size*size,gl=renderer.getContext(),black=new Uint8Array(n*4),white=new Uint8Array(n*4);
  function raster(id,entry){
    for(const [color,buf] of [[0x000000,black],[0xffffff,white]]){
     scene.background=C(color);
     isolatedRender(0,3,true,{id,entry});
     gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,buf)
    }
    const mask=new Float32Array(n);
    let area=0,energy=0,tv=0;
    for(let j=0,i=0;j<n;j++,i+=4){
     mask[j]=clamp(1-(white[i]-black[i]+white[i+1]-black[i+1]+white[i+2]-black[i+2])/765,0,1);
     area+=mask[j];
     if(j>=size&&j%size!==0){
      tv+=Math.abs(mask[j]-mask[j-1])+Math.abs(mask[j]-mask[j-size])
     }
     energy+=.213*black[i]+.715*black[i+1]+.072*black[i+2];
    }
    return {mask,area,brightness:energy/Math.max(area,.001),tv}
  }
  for(const [key,branch]of Object.entries(variants)){
   branches=branch;
   for(const b of Object.values(variants))b.woods.visible=b===branch;
   for(let id=0;id<testRows.length;id++){
    const [name,,h]=testRows[id],angle=extra?44:29.5;
    const f=h*size/pixels[boundary]/(2*Math.tan(angle*pi/360));
    for(const [yaw,pitch,sun]of angles){
     const at=[0,h*.54,0],eye=[f*sin(yaw)*cos(pitch),at[1]+f*sin(pitch),f*cos(yaw)*cos(pitch)];
     const before=testTiers[boundary],after=testTiers[boundary+1];
     const a=raster(id,[before,eye,at,angle,sun]);
     const b=raster(id,[after,eye,at,angle,sun]);
     if(!a.area||!b.area)throw Error('Missing geometry in '+name+' / '+key);
     let same=0,total=0;
     for(let i=0;i<n;i++){
       same+=Math.min(a.mask[i],b.mask[i]);total+=Math.max(a.mask[i],b.mask[i])
     }
     records.push({key,name,before,after,yaw,pitch,sun,px:pixels[boundary],from:a.area,to:b.area,
      area:b.area/a.area,light:b.brightness/a.brightness,iou:same/total,
      variation:b.tv/a.tv,tvFrom:a.tv,tvTo:b.tv});
    }
   }
  }
 }
 return records
}
