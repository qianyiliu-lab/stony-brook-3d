
  // The shared directional map covers hundreds of metres. The 8 mm
  // welded wires fall below one shadow texel there. On the apron only,
  // intersect the sun ray with the real railing planes and integrate the
  // wire pitch across a pixel and the angular width of the sun.
  function castGuardProjection(){
    const source=stadium.children.find(m=>m.material===meshWire.m);
    const state=new T.Vector4();
    const direction={get value(){
      const t=typeof skyU==='undefined'?null:skyU.sun.value;
      if(!source?.castShadow||!t)return state.set(0,1,0,0);
      return state.set(C*t.x+S*t.z,t.y,C*t.z-S*t.x,clamp((t.y-.091)*7.747))
    }};
    const receiver=[
       'varying vec3 guardPosition;',
       'uniform vec4 guardSun;',
       'vec2 guardIntegral(vec2 phase){',
       '  vec2 start=phase+vec2(.065625);',
       '  return floor(start)*.13125+min(fract(start),vec2(.13125));',
       '}',
       'float railProjection(vec3 p){',
       '  if(guardSun.w<=.001 || abs(p.y-4.342)>.018) return 0.;',
       '  float sx=abs(p.x)-37.24,sz=abs(p.z)-61.04;',
       '  bool side=sx>sz;',
       '  float dist=max(sx,sz);',
       '  if(dist<6.891||dist>11.025) return 0.;',
       '  float sg=side?sign(p.x):sign(p.z);',
       '  float along=(side?-p.z:p.x)*sg;',
       '  float lu=(side?-guardSun.z:guardSun.x)*sg;',
       '  float lv=(side?guardSun.x:guardSun.z)*sg;',
       '  float ray=(6.98-dist)/min(-.011,lv);',
       '  float h=p.y+ray*guardSun.y-4.342;',
       '  if(lv>=-.011||ray<=0.||h>1.045) return 0.;',
       '  float u=along+lu*ray;',
       '  float last=side?45.72:30.48,edge=(side?54.72:30.92)+3.247434-.081;',
       '  float a=floor(u/15.24)*15.24+.913,b=a+13.414;',
       '  if(u< -last){a=-edge;b=-last-.913;}',
       '  if(u>last){a=last+.913;b=edge;}',
       '  vec2 z=vec2((u-a)/.059125-.065625,(h-.122)*16.5848+.065625);',
       '  float pen=ray*.0051+.0016;',
       '  vec2 spread=max(.5*fwidth(z),vec2(.009))+vec2(pen/.059125);',
       '  vec2 coverage=clamp((guardIntegral(z+spread)-guardIntegral(z-spread))/(2.*spread),0.,1.);',
       '  float wire=coverage.x+coverage.y-coverage.x*coverage.y;',
       '  float gate=smoothstep(.115,.126,h)*(1.-smoothstep(.958,.968,h));',
       '  float postStep=(b-a)/ceil((b-a)/2.21);',
       '  float upright=abs(fract((u-a)/postStep+.5)-.5)*postStep;',
       '  float bar=min(upright,min(abs(h-.115),abs(h-.993)));',
       '  float blur=.006+pen+.5*fwidth(bar);',
       '  float rail=(1.-smoothstep(.025-blur,.025+blur,bar))*(1.-smoothstep(1.0,1.04,h));',
       '  float clipMask=smoothstep(-.033,-.021,min(u-a,b-u));',
       '  return guardSun.w*clipMask*max(.72*gate*wire,.59*rail);',
       '}'
    ].join('\n');
    for(const b of [walk,stone]){
       const m=b.m,previous=m.onBeforeCompile,key=m.customProgramCacheKey();
       m.onBeforeCompile=function(s,r){
          previous.call(this,s,r);
          s.uniforms.guardSun=direction;
          s.vertexShader='varying vec3 guardPosition;\n'+s.vertexShader.replace('#include <project_vertex>',
             '#include <project_vertex>\nguardPosition=transformed;');
          s.fragmentShader=receiver+'\n'+s.fragmentShader.replace('#include <lights_fragment_end>',
             '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.-railProjection(guardPosition);')
       };
       m.customProgramCacheKey=()=>key+'|LaValle guard projection 1';m.needsUpdate=true
    }
  }
