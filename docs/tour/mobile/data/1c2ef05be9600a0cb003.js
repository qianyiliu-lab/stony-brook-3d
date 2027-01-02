phoneHD.horizon=function(tex){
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
return bounce
};
