window.treeSurface=function(T,look,wind,multisample,lamina,sunDirection){
 const bends=`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
   #ifdef SBU_CLUSTER
    vec3 bud=sbuCluster.xyz;
   #elif defined(SBU_TERMINAL)
    vec3 bud=sbuCluster.xyz*(32767./24000.);
   #else
    vec3 bud=position;
   #endif
   transformed=bud;
   vec2 locationXZ=instanceMatrix[3].xz;
   float kind=floor(sbuForm*.25);
   float form=sbuForm-kind*4.;
   float pine=step(2.5,kind);
   float openForm=step(.6,form)*(1.-step(1.4,form));
   float seed=locationXZ.x*.87+locationXZ.y*.174;
   float h=clamp(bud.y,0.,1.);
   float q=kind*1.571+form*2.74+.72+.714*sin(seed);
   float a=.28*sin(q+3.52*h)*h;
   float co=cos(a),si=sin(a);
   vec2 xz=mat2(co,si,-si,co)*bud.xz;
   float rise=smoothstep(.122,.546,h);
   if(pine<.5){
    float young=step(.5,kind)*(1.-step(1.5,kind));
    float weight=(form<.5?1.009:(form<1.5?1.106:1.034));
    float xw=.127*sin(q+6.*xz.x+3.*h-2.*xz.y)+.048*sin(10.*xz.y+17.*xz.x);
    float zw=.124*cos(1.46*q+7.*xz.y-6.*xz.x)+.054*sin(11.*xz.x-11.*h);
    float trunk=mix(form<.5?.936:(form<1.5?.725:.84),form<.5?.975:(form<1.5?.89:.881),young);
    xz*=mix(trunk,weight,rise)+rise*vec2(xw,zw);
    float arch=form<.5?-.071:(form<1.5?.192:.046);
    transformed.y+=rise*(1.-h)*(.114*sin(4.*bud.x+3.18*bud.z+q)+.078*sin(11.*bud.z-5.*bud.x-q)+arch);
    transformed.y+=(kind<.5?.042:kind<1.5?0.:.013)*sin(3.14159*h);
   }else{
    float branch=1.29-.612*h+.051*sin(29.*h+q);
    xz.x*=branch;
    xz.y*=branch*(1.+.052*sin(3.*q+7.*xz.x+3.*h));
    transformed.y-=.136*sin(3.14159*pow(h,1.281));
   }
   if(h<.068){
    float foot=1.-clamp((h+.002)/.068,0.,1.);
    float phi=atan(bud.x,bud.z+.00001);
    float a0=foot*foot*(.057*sin(3.*phi+q)+.061*cos(phi*5.-.683*q));
    xz*=1.+a0;
    xz+=.108*foot*foot*sin(q+2.*phi)*vec2(-xz.y,xz.x);
   }
   transformed.xz=xz+mix(.036,.013,pine)*h*vec2(sin(q+3.1*h),cos(q-2.7*h));
   float gust=sin(.73*sbuWind+locationXZ.x*.117+locationXZ.y*.096);
   transformed.xz+=.0031*h*h*vec2(sin(sbuWind*1.34+seed)+.67*gust,cos(sbuWind*1.18+seed));
   #ifdef SBU_TERMINAL
    float flutter=sbuShoot.y*(.51+.36*gust);
    float phase=seed+57.*bud.z-24.*bud.x+6.3*sbuShoot.x+2.38*sbuShoot.y;
    vec2 drift=vec2(sin(4.13*sbuWind+phase),cos(5.18*sbuWind+phase));
    transformed.xz+=.00168*h*flutter*drift;
    float ow=length(instanceMatrix[0].xyz),oh=length(instanceMatrix[1].xyz),od=length(instanceMatrix[2].xyz);
    float breadth=sqrt(ow*od);
    #ifdef SBU_CLUSTER
     // Project a small ellipsoid around each measured branch tip. Deflect
     // its centre with the parent shoot, without shearing the entire patch.
     // The current view can be the main, reflected or shadow camera.
     mat3 basis=mat3(modelViewMatrix)*mat3(instanceMatrix);
     vec3 face=isOrthographic?vec3(0.,0.,1.):
       normalize(-(modelViewMatrix*(instanceMatrix*vec4(transformed,1.))).xyz);
     vec3 right=normalize(vec3(face.z+.000001,0.,-face.x));
     vec3 above=cross(face,right);
     vec3 diag=sbuAxis0*(32767./8192.),off=sbuAxis1*(32767./8192.);
     mat3 S=mat3(diag.x,off.x,off.y,off.x,diag.y,off.z,off.y,off.z,diag.z);
     float yScale=mix(.647,.48,pine);
     float xScale=mix(.989+.056*openForm,clamp(1.292-.61*h,.768,1.147),pine);
     mat3 spin=mat3(co,0.,si,0.,1.,0.,-si,0.,co);
     mat3 envelope=spin*mat3(xScale,0.,0.,0.,yScale,0.,0.,0.,xScale)*S;
     // Build the tangent frame in the tree, independent of camera roll.
     // Parallel transport from the crown's top is smooth all the way
     // around the horizon and does not spin in a near-vertical aerial.
     mat3 projection=basis*envelope;
     vec3 ray=normalize(cross(right*projection,above*projection));
     float k=1./max(.00001,1.+ray.y);
     vec3 xAxis=ray.y>-.9999?vec3(1.-ray.x*ray.x*k,-ray.x,-ray.x*ray.z*k):
         normalize(vec3(0.,ray.z,-ray.y));
     vec3 yAxis=cross(ray,xAxis);
     vec2 corner=position.xy-sbuCluster.xy;
     transformed+=envelope*(xAxis*corner.x+yAxis*corner.y);
     #ifndef SBU_ZPASS
      vec3 tangent=projection*(xAxis*cos(sbuCluster.w)+yAxis*sin(sbuCluster.w));
      sbuTangent=normalize(tangent-face*dot(face,tangent));
      vec3 span=vec3(ow,oh,od);
      vec3 shading=(spin*normal)/(span*span*vec3(1.,yScale,1.));
      vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*shading));
     #endif
    #else
     // Deform the shoot rather than stretching a whole blade across the
     // crown's twist field. Correct lengths on narrow or tall specimens.
     vec3 local=position-bud;
     local.xz=mat2(co,si,-si,co)*local.xz;
     vec3 span=vec3(ow,oh,od);
     vec3 dims=vec3(1.,mix(.647,.48,pine),1.);
     vec3 scale=clamp(breadth/(span*dims),vec3(.63),vec3(1.42));
     scale*=clamp(.75+1.976/breadth,.836,1.236);
     float roll=(.00094+.00031*gust)*flutter*sbuCluster.w;
     transformed+=local*scale;
     transformed.y+=h*(.00146*flutter*(.81*drift.x-.49*drift.y)+roll*drift.y);
     #ifndef SBU_ZPASS
      vec3 faceN=normal;
      faceN.xz=mat2(co,si,-si,co)*faceN.xz;
      faceN.x+=flutter*.088*drift.x;
      transformedNormal=normalMatrix*(mat3(instanceMatrix)*(faceN/(span*span*dims*scale)));
      vNormal=normalize(transformedNormal);
     #endif
    #endif
    if(openForm>.5&&sbuShoot.x>.819)transformed=vec3(0.);
    // A fine branch and its coarser replacement share a rank. Change the
    // two together, anchored to the wood, including in the depth pass.
    if(sbuFade!=0.){
     float rank=sbuFade>0.?sbuShoot.w:sbuShoot.z;
     float gate=fract(rank+.769*seed);
     if(sbuFade>0.?gate<sbuFade:gate>=-sbuFade)transformed=vec3(0.);
    }
    float age=.249*sin(10.*bud.x+8.3*bud.y+17.*bud.z+q)+.154*sin(29.*bud.x-15.*h+11.*bud.z-q);
    sbuSunlit=vec4(clamp(.52+.488*h+.34*sbuShoot.x,.49,1.38),pine,
      (age+.28*(sbuShoot.x-.49)+.29*(h-.51))*(1.-pine),sbuShoot.x);
   #endif
  #endif`;
 function sway(mat,leaf,depth=false,tier=''){
  const clustered=leaf&&tier!=='near';
  mat.onBeforeCompile=shader=>{
   shader.uniforms.sbuWind=wind;
   const varying='varying vec4 sbuSunlit;\n'+(clustered?'#define SBU_CLUSTER\nvarying vec3 sbuTangent;\n':'');
   shader.vertexShader='uniform float sbuWind;attribute float sbuForm;\n'+
    (leaf?'#define SBU_TERMINAL\nattribute vec4 sbuShoot;attribute float sbuFade;\n'+varying:'')+
    (leaf?'attribute vec4 sbuCluster;\n':'')+(clustered?'attribute vec3 sbuAxis0,sbuAxis1;\n':'')+
    (depth?'#define SBU_ZPASS\n':'')+
    shader.vertexShader.replace('#include <begin_vertex>',bends);
   if(!leaf&&!depth&&mat.isMeshStandardMaterial){
    // Project the repeating bark scans in tree space. This removes UV seams
    // at openings and forks without adding a geometry pass or extra materials.
    const local='varying vec3 sbuBarkP,sbuBarkN,sbuBarkTint;\n';
    shader.vertexShader=local+shader.vertexShader.replace('#include <project_vertex>',`
     vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vec3 local=position*dim;
     float cell=fract(sin(dot(locationXZ,vec2(19.17,17.73)))*3471.61);
     float tile=(kind<.5?.891:kind<1.5?.872:kind<2.5?.642:1.276)*(.881+.219*cell);
     float toe=1.-smoothstep(0.,.031,h);
     local.y+=.39*length(local.xz)*toe;
     sbuBarkP=local*tile+vec3(cell,fract(1.846*cell),fract(5.64*cell));
     sbuBarkP.y*=-1.;
     sbuBarkN=normal;
     float pore=.915+.086*sin(q+2.74*local.y+5.082*local.x)+.055*sin(5.7*local.z-7.18*local.y);
     float damp=mix(.184,1.,smoothstep(-.001,.017,h));
     sbuBarkTint=pore*damp*mix(vec3(1.027,.912,.791),vec3(.984,1.022,1.147),cell);
     #include <project_vertex>`);
    shader.fragmentShader=local+shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 wBark=sbuBarkN*sbuBarkN;
     wBark*=wBark;wBark/=max(dot(wBark,vec3(1.)),.0001);
     vec2 uB=sbuBarkP.zy,vB=sbuBarkP.xz,tB=sbuBarkP.xy;
     vec3 bark=wBark.x*texture2D(map,uB).rgb+wBark.y*texture2D(map,vB).rgb+wBark.z*texture2D(map,tB).rgb;
     float barkGrey=dot(bark,vec3(.27,.64,.09));
     diffuseColor.rgb*=mix(bark,vec3(barkGrey),.257)*sbuBarkTint;
    `).replace('#include <normal_fragment_maps>',`
     #ifdef USE_NORMALMAP_TANGENTSPACE
      vec3 nm=vec3(0.);
      vec3 mapA=texture2D(normalMap,uB).xyz*2.-1.;
      vec3 mapB=texture2D(normalMap,vB).xyz*2.-1.;
      vec3 mapC=texture2D(normalMap,tB).xyz*2.-1.;
      mapA.xy*=normalScale;mapB.xy*=normalScale;mapC.xy*=normalScale;
      nm+=getTangentFrame(-vViewPosition,normal,uB)*mapA*wBark.x;
      nm+=getTangentFrame(-vViewPosition,normal,vB)*mapB*wBark.y;
      nm+=getTangentFrame(-vViewPosition,normal,tB)*mapC*wBark.z;
      normal=normalize(nm);
     #endif
    `)
   }else if(!leaf&&!depth){
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\ndiffuseColor.rgb=diffuseColor.rgb*vec3(1.03,1.04,1.03)+vec3(.021,.019,.016);')
   }
   if(clustered&&depth){
    shader.fragmentShader='varying vec4 sbuSunlit;\n'+shader.fragmentShader.replace('#include <map_fragment>',
     'diffuseColor *= texture2D(map,vMapUv,(-.648+.137*step(.5,vMapUv.x))*sbuSunlit.y);');
   }
   if(leaf&&!depth){
    shader.uniforms.sbuFoliage=look;
    shader.uniforms.sbuCoverage=multisample;
    if(!clustered)shader.uniforms.sbuLamina={value:lamina};
    if(clustered){
     shader.uniforms.sbuSky={value:sunDirection};
     shader.vertexShader='uniform vec3 sbuSky;\n'+shader.vertexShader.replace('#include <shadowmap_vertex>',`
       #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
        // Evaluate incoming light on the shell facing the sun. The centre
        // plane would bisect its own perpendicular, light-facing shadow.
        float shell=length((sbuSky*mat3(modelMatrix)*mat3(instanceMatrix))*envelope);
        worldPosition.xyz+=.546*shell*length(corner)*sbuSky;
       #endif
       #include <shadowmap_vertex>`);
    }
    // Two-sided diffuse transmission with a forward lobe at grazing
    // angles. Keep directLight's shadow and avoid luminous unlit crowns.
    const scatter=T.ShaderChunk.lights_lambert_pars_fragment.replace(
     'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',`
      float nl=dot(geometryNormal,directLight.direction);
      float toward=clamp(dot(-directLight.direction,geometryViewDir),0.,1.);
      float back=toward*toward*toward;
      float density=.079+1.282*sbuBlade.y;
      float glow=sbuFoliage.y*density*(.803*max(0.,-nl)+back*(.375+.922*abs(nl))+.057);
      float dotNL=max(0.,nl)+glow*sbuSunlit.x*mix(1.,.365,sbuSunlit.y);
      vec3 hs=normalize(directLight.direction+geometryViewDir+vec3(0.,.00001,0.));
      float wax=(.021-.014*sbuBlade.z)*pow(abs(dot(geometryNormal,hs)),23.);
      reflectedLight.directSpecular+=wax*directLight.color*max(0.,nl);
      reflectedLight.directSpecular+=material.diffuseColor*directLight.color*vec3(.088,.046,.008)*glow*(1.-sbuSunlit.y);
     `);
    shader.fragmentShader=(clustered?'':'uniform sampler2D sbuLamina;\n')+
    'vec3 sbuBlade;uniform vec3 sbuFoliage;uniform float sbuCoverage;\n'+varying+shader.fragmentShader
    .replace('#include <lights_lambert_pars_fragment>',scatter)
    .replace('#include <map_fragment>',`
      #ifdef SBU_CLUSTER
       vec4 foliage=texture2D(map,vMapUv,(-.648+.137*step(.5,vMapUv.x))*sbuSunlit.y);
      #else
       vec4 foliage=texture2D(map,vMapUv);
      #endif
      #ifdef SBU_CLUSTER
       sbuBlade=vec3(.5,.712,.04);
      #else
       vec4 film=texture2D(sbuLamina,vec2(vMapUv.x,vMapUv.y*2.));
       sbuBlade=clamp(film.rgb/max(.065,film.a),vec3(0.),vec3(1.));
      #endif
      float band=mix(.312,.095,sbuSunlit.y);
      float coverage=sbuCoverage>.5?smoothstep(max(.032,alphaTest-band),alphaTest+band,foliage.a):step(alphaTest,foliage.a);
      if(coverage<.092)discard;
      vec3 info=foliage.rgb/max(.065,foliage.a);
      vec2 localNormal=info.xy*2.-1.;
      float localLight=clamp(info.z*1.588,.119,1.472);
      #ifdef SBU_CLUSTER
       // At grazing elevations several layers of overlapping horizontal
       // leaves obscure the lit tips. The near mesh accounts for this itself.
       float elevation=dot(normalize(vViewPosition),viewMatrix[1].xyz);
       localLight*=.882+.118*smoothstep(-.058,.947,elevation);
      #endif
    `)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float lum=dot(diffuseColor.rgb,vec3(.252,.66,.088));
      float shift=sbuSunlit.z+(.343*(localLight-.706)+1.39*(sbuBlade.x-.5))*(1.-sbuSunlit.y);
      float red=smoothstep(1.41,2.57,diffuseColor.r/max(lum,.002));
      vec3 amber=mix(vec3(.494,1.191,.201),vec3(2.483,1.53,.109),red);
      amber=mix(amber,vec3(.86,1.35,.237),.73*red*smoothstep(.49,.913,-shift));
      vec3 scarlet=mix(vec3(2.173,.798,.128),vec3(3.571,.229,.082),red);
      vec3 autumn=mix(amber,scarlet,step(0.,shift));
      diffuseColor.rgb=mix(diffuseColor.rgb,autumn*lum,min(.697,.925*abs(shift)));
      float amberVein=.506*max(0.,sbuBlade.z-.03)*(1.-sbuSunlit.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.765,1.473,.511)*lum,amberVein);
      vec3 needles=mix(vec3(.962,.967,1.018),vec3(1.441,1.23,.679),sbuBlade.x);
      diffuseColor.rgb*=mix(vec3(1.),needles,sbuSunlit.y);
      #ifndef SBU_CLUSTER
       float wood=1.-smoothstep(.055,.273,sbuBlade.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.03,.68,.351),wood);
       if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.049,1.081,.712),.147*(1.-sbuSunlit.y));
      #endif
      diffuseColor.rgb=mix(vec3(lum),diffuseColor.rgb,sbuFoliage.x)*localLight;
    `)
    .replace('#include <alphatest_fragment>','')
    .replace('#include <normal_fragment_maps>',`
      #ifdef SBU_CLUSTER
       vec3 lookDir=normalize(vViewPosition);
       vec3 across=cross(lookDir,sbuTangent);
       vec3 curl=sbuTangent*localNormal.x+across*localNormal.y;
       float z=sqrt(max(.077,1.-dot(localNormal,localNormal)));
       normal=normalize(.805*normalize(vNormal)+.898*curl+.259*z*lookDir);
      #else
       vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
       vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
       vec3 d0=cross(dy,normal),d1=cross(normal,dx);
       vec3 T=d0*du.x+d1*dv.x,B=-(d0*du.y+d1*dv.y);
       float k=inversesqrt(max(1.e-22,max(dot(T,T),dot(B,B))));
       normal=normalize(normal+.818*k*(T*localNormal.x+B*localNormal.y));
      #endif
    `)
    .replace('#include <opaque_fragment>',`
      outgoingLight+=sbuFoliage.z*diffuseColor.rgb+reflectedLight.directSpecular;
      gl_FragColor=vec4(outgoingLight,coverage);`);
   }
  };
  mat.customProgramCacheKey=()=>leaf?(depth?'SBU-LD9':'SBU-L9')+(clustered?'C':'B'):(depth?'SBU-BD8':mat.isMeshStandardMaterial?'SBU-BC8':'SBU-B8');return mat
 }
 return sway;
};
