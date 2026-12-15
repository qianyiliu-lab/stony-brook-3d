
  // Seven surveyed banks give local, smoothly shaded floodlighting without
  // forcing the rest of the campus to render seven extra global spot lights.
  // This WebGL enhancement is independent of the portable PBR geometry.
  function floodlighting(){
     const dial={get value(){return clamp((lenses.m.emissiveIntensity-.128)/1.69)}};
     const vertex=[
       'varying float venueIllum;',
       'uniform float venueNight;',
       'float venueBank(vec3 P, vec3 N, vec3 lamp, vec3 focus) {',
       '  vec3 L=lamp-P;',
       '  float r2=max(45.,dot(L,L));',
       '  L*=inversesqrt(r2);',
       '  float beam=smoothstep(.587,.873,dot(L,normalize(lamp-focus)));',
       '  return beam*(.107+max(0.,dot(N,L)))*(2360./(1610.+r2));',
       '}',
     ].join('\n');
     const evaluate=[
       '#include <project_vertex>',
       'venueIllum=0.;',
       'if (venueNight>.001 && abs(transformed.x)<94. && abs(transformed.z)<102.) {',
       'vec3 P=transformed,N=normalize(objectNormal);',
       ...poles.map(([x,z,y,rows])=>{
          const direction=abs(z)>40?z*.447:z*.576;
          return 'venueIllum+='+ (rows.length===1?'.76':rows.length===2?'1.18':'1.25')+
           '*venueBank(P,N,vec3('+x.toFixed(3)+','+(y-(rows.length===1?1.05:4.12)).toFixed(3)+','+z.toFixed(3)+'),vec3(0.,0.,'+direction.toFixed(3)+'));'
       }),
       'float mask=1.-smoothstep(9.,25.,max(abs(P.x)-51.,abs(P.z)-61.));',
       'if (P.x>47.6 && abs(P.z)<40.) mask*=.18+.82*smoothstep(6.37,(P.x-47.6)*.591+7.42,P.y);',
       'venueIllum*=mask*smoothstep(.0,.73,venueNight)*.641;',
       '}'
     ].join('\n');
     const materials=new Set([stone.m,steel.m,satin.m,walk.m,darkGlass.m,meshWire.m,decals.m]);
     for(let o of stadium.children){
        const m=o.material;
        if(!materials.has(m)&&m.name!=='LaValle • Turf')continue;
        const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
        m.onBeforeCompile=function(s,r){
           previous.call(this,s,r);
           s.uniforms.venueNight=dial;
           s.vertexShader=vertex+'\n'+s.vertexShader.replace('#include <project_vertex>',evaluate);
           s.fragmentShader='varying float venueIllum;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',
             '#include <lights_fragment_end>\nreflectedLight.directDiffuse += diffuseColor.rgb*vec3(.891,.945,1.)*venueIllum;');
        };
        m.customProgramCacheKey=()=>key+'|LaValle floodlighting 1';
        m.needsUpdate=true
     }
  }
