// Four local environmental captures. A finite-distance projection keeps the
// return of the opposite building registered while walking along the windows.
// Matching static UVs retain this scene context when exported to portable GLB.
function galleryReflections(T,panes,toWorld){
 const maps={
  'Theatre lobby':[30.5,.28,-50.35,0,1,49],
  'East reading room':[-21,6.12,4.6,1,0,60],
  'South reading room':[-74.1,6.1,65.17,0,1,40],
  'Arts studios':[43,5.27,-9,-1,0,56]
 };
 const wide=innerWidth<740?672:1536,high=Math.round(wide*.625);
 const out=new T.WebGLRenderTarget(wide,high,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace});
 const saved=renderer.getRenderTarget(),skyPosition=sky.position.clone(),time=lightState;
 const lens=106,Tan=Math.tan(lens*Math.PI/360);
 const cam=new T.PerspectiveCamera(lens,wide/high,.62,5500);
 const gl=new Uint8Array(wide*high*4),sheets=new Map(),view=new T.Vector3();
 const sizes=new T.Vector2(1/(2*Tan*wide/high),1/(2*Tan));
 const images=[];
 try{
  light(.27);
  shadows(93,-42,110);
  for(const [key,[u,y,v,du,dv,range]] of Object.entries(maps)){
   const [x,z]=toWorld(u,v),[dx,dz]=toWorld(u+du,v+dv);
   const origin=new T.Vector3(x,y,z),face=new T.Vector3(dx-x,0,dz-z).normalize();
   const side=new T.Vector3(-face.z,0,face.x);
   cam.position.copy(origin);cam.lookAt(origin.clone().add(face));sky.position.copy(origin);
   renderer.setRenderTarget(out);renderer.render(scene,cam);
   renderer.readRenderTargetPixels(out,0,0,wide,high,gl);
   const tex=canvas(wide,high,ctx=>{
    const frame=ctx.createImageData(wide,high);
    for(let j=0;j<high;j++){
     let start=(high-j-1)*wide*4;
     frame.data.set(gl.subarray(start,start+wide*4),j*wide*4)
    }
    for(let j=3;j<frame.data.length;j+=4)frame.data[j]=255;
    ctx.putImageData(frame,0,0)
   },false);
   tex.name='Survey reflection • '+key;
   sheets.set(key,{origin,face,side,range,tex});
  }
 }finally{
  renderer.setRenderTarget(saved);sky.position.copy(skyPosition);light(time);out.dispose()
 }
 for(let {key,obj,low}of panes){
  const {origin,face,side,range,tex}=sheets.get(key);
  const mat=obj.material=obj.material.clone();
  mat.name=key+(low?' • clear glazing':' • gallery glass');
  mat.map=tex;mat.roughness=.122;mat.metalness=.305;
  mat.opacity=low?(key==='Theatre lobby'?.467:.334):.605;
  mat.userData={environment:key};mat.needsUpdate=true;
  const {position,uv,color}=obj.geometry.attributes;
  for(let j=0;j<uv.count;j++){
   view.fromBufferAttribute(position,j).sub(origin);
   let factor=1/range+(1/(key==='Theatre lobby'?27:43));
   uv.setXY(j,.5+view.dot(side)*factor*sizes.x,.5+view.y*factor*sizes.y);
   color.setXYZ(j,.48+color.getX(j)*.76,.55+color.getY(j)*.74,.62+color.getZ(j)*.65)
  }
  uv.needsUpdate=color.needsUpdate=true;
  mat.customProgramCacheKey=()=>'gallery v2 '+key+low;
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{
    galleryOrigin:{value:origin},galleryFace:{value:face},gallerySide:{value:side},galleryFocal:{value:sizes},
    galleryRange:{value:range},galleryNight:skyU.night,galleryEntry:{value:low?1:0}
   });
   shader.vertexShader='varying vec3 galleryPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\ngalleryPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader=`
    varying vec3 galleryPosition;
    uniform vec3 galleryOrigin,galleryFace,gallerySide;
    uniform float galleryRange,galleryNight,galleryEntry;
    uniform vec2 galleryFocal;
   `+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 galleryIncident=normalize(galleryPosition-cameraPosition);
    vec3 reflectedRay=reflect(galleryIncident,galleryFace);
    float f=dot(reflectedRay,galleryFace);
    vec3 paneDelta=galleryPosition-galleryOrigin;
    vec3 hit=paneDelta+reflectedRay*((galleryRange-dot(paneDelta,galleryFace))/max(.18,f));
    vec2 mUV=.5+galleryFocal*vec2(dot(hit,gallerySide),hit.y)/galleryRange;
    // Small-scale roll in the glass between the metal restraints.
    float sector=floor(dot(paneDelta,gallerySide)*.66);
    mUV+=.0008*vec2(sin(2.2*paneDelta.y+.83*sector),sin(1.7*dot(paneDelta,gallerySide)-.56*sector));
    vec2 limit=vec2(1.)-smoothstep(vec2(.37),vec2(.5),abs(mUV-.5));
    float reflectWeight=smoothstep(.055,.32,f)*limit.x*limit.y;
    float fresnel=pow(1.-clamp(f,0.,1.),3.);
    vec3 site=texture2D(map,clamp(mUV,.001,.999)).rgb;
    site*=vec3(.84,.937,1.05)*(1.-.936*galleryNight);
    diffuseColor.rgb*=mix(vec3(.08,.14,.174),site*.52+.028,reflectWeight);
    diffuseColor.a*=mix(.47,1.+.47*fresnel,reflectWeight);
   `).replace('#include <opaque_fragment>',`
    vec3 environmental=site*(.924+.281*fresnel)+vec3(.017,.022,.025);
    outgoingLight=mix(outgoingLight,environmental,reflectWeight*(.68+.115*galleryEntry));
    #include <opaque_fragment>
   `);
  };
  images.push(tex);
 }
 return images;
}
