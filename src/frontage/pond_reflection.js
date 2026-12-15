// A pond-side panorama projected onto glass. Recompute the reflected ray
// while walking. A static UV is written as well for non-WebGL viewers.
const previous=D.galleryReflections;
D.galleryReflections=async()=>{
 await previous?.();
 const W=innerWidth<820?384:832,H=W,save=renderer.getRenderTarget(),skyPos=sky.position.clone(),moment=lightState;
 const out=new T.WebGLRenderTarget(W,H,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace});
 // The physical sky in light.js is centred on the view at radius 3950 m.
 const cam=new T.PerspectiveCamera(93.46,1,.68,4870);
 const rgba=new Uint8Array(W*H*4),center=new T.Vector3(-77.481,4.756,333.628);
 let map;
 try{
  light(.339);cam.position.copy(center);
  sky.position.copy(center);
  map=canvas(W*2,H*2,(ctx,w,h)=>{
   for(let i=0;i<4;i++){
    const a=i*PI*.5;
    cam.lookAt(center.x+sin(a),center.y,center.z+cos(a));
    renderer.setRenderTarget(out);renderer.render(scene,cam);
    renderer.readRenderTargetPixels(out,0,0,W,H,rgba);
    const tile=ctx.createImageData(W,H);
    for(let j=0;j<H;j++){
     const offset=(H-1-j)*W*4;
     tile.data.set(rgba.subarray(offset,offset+W*4),j*W*4)
    }
    for(let j=3;j<tile.data.length;j+=4)tile.data[j]=255;
    ctx.putImageData(tile,i%2*W,i<2?H:0)
   }
  },false)
 }finally{
  renderer.setRenderTarget(save);sky.position.copy(skyPos);light(moment);out.dispose()
 }
 map.name='Roth • reflected lake and garden';
 const F=.472;
 root.traverse(o=>{
  if(!o.isMesh||o.material!==glass&&o.material!==wallglass)return;
  const {position,normal,uv}=o.geometry.attributes;
  for(let j=0;j<uv.count;j++){
   let nx=normal.getX(j),nz=normal.getZ(j);
   let i=(4+round(atan2(nx,nz)*2/PI))%4,d=PI*i*.5;
   let x=position.getX(j),z=position.getZ(j),v=position.getY(j);
   let across=max(-.79,min(.79,(x+65)*(-cos(d))*.011+(z-381.7)*sin(d)*.011));
   let u=.5+F*(across*.74+(-nx*cos(d)+nz*sin(d))*.65);
   uv.setXY(j,(u+i%2)*.5,(floor(i/2)+.5+F*(v-2.623)*.021)*.5)
  }
  uv.needsUpdate=true
 });
 for(const m of [glass,wallglass]){
  m.map=map;m.needsUpdate=true;
  m.customProgramCacheKey=()=>m===glass?'pondBronze4':'pondAtrium4';
  m.onBeforeCompile=s=>{
   s.uniforms.pondNight=skyU.night;
   const h='varying vec3 rPosition,rFace;\n';
   s.vertexShader=h+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nrPosition=(modelMatrix*vec4(transformed,1.)).xyz;rFace=normalize(mat3(modelMatrix)*objectNormal);');
   s.fragmentShader=h+'uniform float pondNight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 glassRay=reflect(normalize(rPosition-cameraPosition),normalize(rFace));
    vec2 proj;vec2 tile;
    if(abs(glassRay.z)>abs(glassRay.x)){
      proj=vec2(-glassRay.x*sign(glassRay.z),glassRay.y)/max(.08,abs(glassRay.z));
      tile=vec2(0.,glassRay.z>0.?0.:1.);
    }else{
      proj=vec2(glassRay.z*sign(glassRay.x),glassRay.y)/max(.08,abs(glassRay.x));
      tile=vec2(1.,glassRay.x>0.?0.:1.);
    }
    float distort=.0023*sin(3.2*rPosition.y+dot(rPosition.xz,vec2(.84,.31)));
    vec2 lookup=.5*(tile+vec2(.5)+.471*clamp(proj+distort,-1.,1.));
    vec3 cReflection=texture2D(map,lookup).rgb;
    vec3 skyAbove=vec3(.37,.555,.748);
    cReflection=mix(cReflection,skyAbove,smoothstep(.912,1.5,proj.y))*(1.-.952*pondNight);
    cReflection=mix(cReflection,vec3(dot(cReflection,vec3(.258,.611,.131))),.53)*vec3(.617,.837,1.19);
    cReflection+=vec3(.011,.032,.049)*(1.-pondNight);
    float grazing=1.-abs(dot(glassRay,normalize(rFace)));
    diffuseColor.a*=.79+.381*grazing;
    diffuseColor.rgb*=.273;
   `).replace('#include <opaque_fragment>',`
    outgoingLight=mix(outgoingLight,cReflection,.707+.193*grazing);
    #include <opaque_fragment>
   `)
  }
 }
};
