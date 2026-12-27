/* Static hemispherical transport + view-dependent specular response. */
async function initDaylight(){
 const loader=new T.TextureLoader(),tex={};
 await Promise.all(Object.entries(SUNSET).map(async([name,url])=>{
  if(name==='autumn_park_2k'||SCANNED[name])return;
  let t=tex[name]=await loader.loadAsync(url);
  if(name.includes('-')){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6}
  if(name.endsWith('Diffuse'))t.colorSpace=T.SRGBColorSpace;
 }));
 const patina=await prepareMaterials(T,tex);D.physical=patina;
 const env=await new RGBELoader().loadAsync(SUNSET.autumn_park_2k);env.mapping=T.EquirectangularReflectionMapping;
 let pm=new T.PMREMGenerator(renderer);pm.compileEquirectangularShader();
 let litTarget=pm.fromEquirectangular(env),envLit=litTarget.texture;pm.dispose();
 const envTargets=[],skyPatch=sky.material;
 skyPatch.uniforms.cloudPlate={value:patina.dome};
 skyPatch.fragmentShader='uniform sampler2D cloudPlate;\n'+skyPatch.fragmentShader.replace('gl_FragColor=vec4(col,1.);',`

 // Reproject a pure sky. The solar disc sits at 0.6001 / 0.6064 in the HDRI.
 // Match its azimuth and altitude to the same directional light as the shadows.
 float az=atan(d.z,d.x)-atan(sun.z,sun.x);
 float alt=asin(clamp(d.y,-1.,1.)),elev=asin(clamp(sun.y,.07,.999));
 float skyAlt=alt<=elev?alt*.33441/elev:.33441+(alt-elev)*1.23638/(1.570796-elev);
 vec2 eqSky=vec2(az/6.2831853+.60009766,clamp(.5+skyAlt/3.14159265,.502,.9999));
 vec3 cloudSample=texture2D(cloudPlate,eqSky).rgb;
 float q=dot(cloudSample,vec3(.213,.715,.072));
 // Keep blue radiance away from the sun. Use the luminance structure of
 // the existing Qwantani HDRI to soften the distant bands of cirrus.
 float h=clamp(d.y,0.,1.);
 float uSun=pow(a,5.);
 float w=smoothstep(.19,.99,warm);
 vec3 zenith=mix(vec3(.034,.153,.422),vec3(.049,.171,.379),w);
 vec3 mid=mix(vec3(.115,.396,.832),vec3(.062,.248,.71),w);
 vec3 nearH=mix(vec3(.398,.763,1.087),vec3(.344,.599,.886),w);
 vec3 haze=mix(nearH,mid,1.-exp(-h*8.7));
 vec3 air=mix(haze,zenith,smoothstep(.17,.965,h));
 air+=w*mix(vec3(.026,.025,.009),vec3(.289,.16,.072),uSun)*exp(-h*5.94);
 float cloud=clamp(smoothstep(.36,1.376,q)*.47+smoothstep(.525,.705,n)*.57,0.,.94);
 cloud*=smoothstep(.026,.177,h)*(1.-.80*uSun);
 vec3 white=mix(vec3(.927,1.12,1.40),vec3(1.504,1.13,.92),w*(.5+.5*a));
 vec3 detail=white*(.703+.47*q/(q+.77))*(.76+.34*n);
 vec3 horizon=mix(air,detail,cloud);
 vec3 realSun=mix(vec3(1.,.91,.742),vec3(1.,.674,.353),w)*
    (.043*pow(a,21.)+.408*pow(a,158.)+7.8*pow(a,1120.)+40.*smoothstep(.99993,.999991,a));
 vec3 eveningSky=mix(vec3(.24,.188,.225),vec3(.018,.039,.112),1.-exp(-h*6.3));
 eveningSky+=vec3(.258,.121,.057)*uSun*exp(-h*5.)+cloud*vec3(.055,.067,.091);
 col=mix(horizon+realSun,eveningSky,smoothstep(.04,1.,night));
  gl_FragColor=vec4(col,1.);`);skyPatch.needsUpdate=true;
 function measured(m,kind,rep,s,tint){
 let d=tex[kind+'-Diffuse'],n=tex[kind+'-nor_gl'],r=tex[kind+'-Rough'];
 for(let t of [d,n,r]){t.repeat.set(...rep);t.needsUpdate=true}
 m.map=d;m.normalMap=n;m.roughnessMap=r;m.roughness=.94;m.normalScale.setScalar(s);m.color.set(tint);m.needsUpdate=true
 }
 const indirect={value:1};
 function bounce(m,ground=false){
  const previous=m.onBeforeCompile,oldKey=m.customProgramCacheKey();
  m.onBeforeCompile=function(s,r){
   previous.call(m,s,r);
   s.uniforms.bleed={value:tex.ambient};s.uniforms.influence=indirect;
   if(!ground){s.uniforms.layer5={value:tex.bounce5};s.uniforms.layer13={value:tex.bounce13};s.uniforms.layer25={value:tex.bounce25}}
   s.vertexShader='varying vec3 bWorld;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 place=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     place=instanceMatrix*place;
    #endif
    bWorld=(modelMatrix*place).xyz;`);
   s.fragmentShader='varying vec3 bWorld;uniform float influence;uniform sampler2D bleed;'+(ground?'':'uniform sampler2D layer5,layer13,layer25;')+'\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   vec3 wnormal=inverseTransformDirection(normal,viewMatrix);
   vec2 groundXY=(bWorld.xz+vec2(460.,535.)+wnormal.xz*1.04)/960.;
   groundXY.y=1.-groundXY.y;
   float msk=1.-smoothstep(.454,.496,max(abs(groundXY.x-.5),abs(groundXY.y-.5)));
   vec3 transfer=texture2D(bleed,groundXY).rgb;
   ${ground?'':`
   float alt=max(0.,bWorld.y);
   transfer=mix(transfer,texture2D(layer5,groundXY).rgb,smoothstep(.4,5.,alt));
   transfer=mix(transfer,texture2D(layer13,groundXY).rgb,smoothstep(5.,13.,alt));
   transfer=mix(transfer,texture2D(layer25,groundXY).rgb,smoothstep(13.,25.,alt));
   transfer=mix(transfer,vec3(1.),smoothstep(25.,44.,alt));
   if(wnormal.y>.7&&alt>3.)transfer=mix(transfer,vec3(1.),.47);
   `}
   vec3 gi=mix(vec3(1.),max(vec3(.15),transfer),msk*influence);
   reflectedLight.indirectDiffuse*=gi;
   reflectedLight.directDiffuse*=.76+.24*gi;
   ${m.name==="Brick bond"||m.name==="Precast panels"||m.name.includes("struck masonry")?`
    float distFromBase=abs(bWorld.y);
    vec2 pWeather=bWorld.xz*.024+vec2(bWorld.y*.0064,0.);
    float damp=texture2D(bleed,fract(pWeather)).r;
    float vertical=texture2D(bleed,fract(pWeather*7.6)).g;
    float rain=1.-(.23*(1.-damp)+.09*(1.-vertical)+.24*exp(-1.15*distFromBase));
    vec3 finish=vec3(1.);
    if(bWorld.x>206.&&bWorld.x<342.&&bWorld.z< -61.&&bWorld.z> -154.&&bWorld.y<8.1)finish=vec3(.61,.91,1.14);
    reflectedLight.indirectDiffuse*=rain*finish;
    reflectedLight.directDiffuse*=rain*finish;`:""}
   reflectedLight.indirectSpecular*=.69+.31*gi;
   `);
  };
  const masonry=m.name==='Brick bond'||m.name==='Precast panels'||m.name.includes('struck masonry');
  m.customProgramCacheKey=()=>oldKey+'-horizon-v4-'+Number(ground)+'-'+Number(masonry);m.needsUpdate=true
 }
 const processed=new Set();
 let reflectionGroup=new Set([glazing,...wm]);
 scene.traverse(o=>{
  const m=o.material;if(!m||!m.isMeshStandardMaterial||processed.has(m))return;
  processed.add(m);
  const nm=m.name;patina.furnish(m);
  if(nm==='Wang • struck masonry'){
   const wall=tex['red_brick_03-Diffuse'].clone(),relief=tex['red_brick_03-nor_gl'].clone();
   wall.repeat.set(29,9);wall.needsUpdate=true;relief.repeat.copy(wall.repeat);relief.needsUpdate=true;
   m.color.set(0xffffff);m.map=wall;m.normalMap=relief;m.normalScale.setScalar(.33)
  }
  if(nm==='Brick bond')measured(m,'red_brick_03',[4.4,4.4],.53,0xfffbf1);
  if(nm==='Precast panels')measured(m,'concrete_wall_004',[1.36,1.36],.29,0xffffff);
  if(nm==='Roof membrane')measured(m,'bitumen',[.83,.83],.36,0xffffff);
  if(nm==='Botanical bark'){
    const grain=m.map=tex['jolcham_oak_bark_01-Diffuse'].clone();
    grain.repeat.set(1.6,2.5);grain.needsUpdate=true;
    m.color.setRGB(3.91,3.18,2.86)
  }
  if(nm==='Trunks')measured(m,'jolcham_oak_bark_01',[1.14,3.9],.62,0xffffff);
  if(nm==='Campus • Detailed glazing'||/glazing|curtain|skylight|blinds|glass|atrium/i.test(nm))reflectionGroup.add(m);
  if(reflectionGroup.has(m)){
    m.envMap=envLit;m.metalness=.28;m.roughness=m.userData.rolledRoof?1.:.159;m.envMapIntensity=.79;envTargets.push([m,.79]);m.needsUpdate=true
  }
  if(m.userData.rolledRoof&&!m.envMap){
    const e=m.userData.rolledRoof==='Steel'?.468:.273;
    m.envMap=envLit;m.envMapIntensity=e;envTargets.push([m,e]);m.needsUpdate=true
  }
  if(/corneal gloss/i.test(nm)){m.envMap=envLit;m.envMapIntensity=1.24;m.needsUpdate=true}
  if(/feathers|plumage/i.test(nm)){m.envMap=envLit;m.envMapIntensity=.158;envTargets.push([m,.158]);m.needsUpdate=true}
  if(nm==='Roth • coated metal and fittings'){
    // The dark enamel is dielectric. A broad, dim sky reflection keeps
    // upward-facing rails and foot plates from clipping to pure white.
    m.envMap=envLit;m.envMapIntensity=.085;m.metalness=.16;m.roughness=.636;
    envTargets.push([m,.085]);m.needsUpdate=true
  }else if(/aluminium|silver|metal|brushed steel|stainless/i.test(nm)){m.envMap=envLit;m.envMapIntensity=.62;m.metalness=.57;m.roughness=m.userData.rolledRoof?1.:.32;envTargets.push([m,.62]);m.needsUpdate=true}
  if(o.parent===blocks||o.parent===detail||o.parent===street||o.parent===land||o.parent?.name.includes('Campus life')||/Terraced sod|Walk •|Plaza •|flamed face|Stone and timber/.test(nm)){
   if(m!==D.pond.material)bounce(m,m===D.earth)
  }
  if(nm==='Brick bond'||nm==='Precast panels')patina.masonry(m,nm==='Brick bond'?'red_brick_03':'concrete_wall_004');
 });
 // Preserve the scan's mortar contrast while varying cladding tints.
 const walls=blocks.children[0].geometry.attributes.color;
 for(let i=0;i<walls.count;i++){
 let c=C(0xffffff).fromBufferAttribute(walls,i);
 let r=clamp(.86+c.r*.57,.87,1.26),v=clamp(.58+(c.g/.24)*.43,.8,1.27);
 walls.setXYZ(i,r,v,.93+.87*c.b)
 }
 const panel=blocks.children[1].geometry.attributes.color;
 for(let i=0;i<panel.count;i++){let c=C(0xffffff).fromBufferAttribute(panel,i);panel.setXYZ(i,1.27*c.r+1.03,1.32*c.g+1.04,1.37*c.b+1.04)}
 const roofs=blocks.children[2].geometry.attributes.color;
 for(let i=0;i<roofs.count;i++){let t=C(0xffffff).fromBufferAttribute(roofs,i);roofs.setXYZ(i,t.r*10.,t.g*10.,t.b*10.7)}
 // Normal, roughness, and colour response are actuated independently.
 for(let [m]of envTargets)if(m.name==='Campus • Detailed glazing'&&!glows.includes(m))glows.push(m);
 const stored=await campusLight.environment;
 let probe,capture;
 function updateProbe(){
   const old=scene.onBeforeRender,saved=camera.clone(false);
   scene.onBeforeRender=function(r,world,cam){
     if(cam.isPerspectiveCamera&&cam!==camera)reflectionTrees(cam);
     old.apply(this,arguments)
   };
   try{capture.update(renderer,scene)}
   finally{scene.onBeforeRender=old;camera.copy(saved,false)}
 }
 if(!stored){
   shadows(96,26,155);
   probe=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
   // The sky shell has a radius of 3,950 m. Include it in the window
   // environment even when a device must capture the probe locally.
   capture=new T.CubeCamera(.9,5200,probe);capture.position.set(96,7,26);
   sky.position.copy(capture.position);
   await prelight(scene,capture,probe,'campus');
   globalThis.timing?.('capture');updateProbe();globalThis.timing?.('filled');
 }
 for(let m of reflectionGroup){if(m.name.includes('Washi'))continue;m.envMap=stored||probe.texture;m.envMapIntensity=.68;m.needsUpdate=true}
 function restore(){
   // Render targets are empty after WebGL context restoration. Rebuild
   // the environment from the same HDR input and recapture the probe.
   // A fresh generator needs its own ping-pong buffers and roughness
   // levels. Supplying the previous target skips that allocation in r160.
   const bake=new T.PMREMGenerator(renderer),prior=litTarget;
   try{litTarget=bake.fromEquirectangular(env)}finally{bake.dispose()}
   envLit=litTarget.texture;
   const bind=m=>{
     if(m?.envMap===prior.texture){m.envMap=envLit;m.needsUpdate=true}
   };
   for(const m of processed)bind(m);
   // Include material copies made after the original daylight pass.
   scene.traverse(o=>Array.isArray(o.material)?o.material.forEach(bind):bind(o.material));
   if(stored)return; // DataTexture reuploads from CPU memory.
   for(const m of reflectionGroup)if(m.envMap===probe.texture)m.envMap=envLit;
   const prev=sky.position.clone();
   try{sky.position.copy(capture.position);updateProbe()}
   finally{
     sky.position.copy(prev);
     for(const m of reflectionGroup)if(!m.name.includes('Washi'))m.envMap=probe.texture
   }
 }
 return {indirect,restore,lost(){litTarget.dispose()},update(n){for(let [m,k]of envTargets)m.envMapIntensity=k*(1-.93*n)}}
}
