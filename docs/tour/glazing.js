// Finish the captured planar reflections after the gallery's local lighting pass.
function refineGlazing(T,scene){
 const seen=new Set();
 scene.traverse(o=>{
   const m=o.material;
   if(!m||seen.has(m)||!m.name)return;
   seen.add(m);
   if(m.map&&/^Wang • (gray brick|banded brick|Washi facade glazing|Washi light boxes)$/.test(m.name)){
     const screen=m.name.includes('Washi'),compile=m.onBeforeCompile,base=m.customProgramCacheKey();
     m.customProgramCacheKey=()=>base+' / Wang finish '+screen;
     m.onBeforeCompile=function(s,r){
       compile.call(this,s,r);
       s.vertexShader='varying vec3 wcWorld;\n'+s.vertexShader.replace('#include <project_vertex>',
         '#include <project_vertex>\nwcWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
       s.fragmentShader='varying vec3 wcWorld;\n'+s.fragmentShader.replace('#include <map_fragment>',`
         #include <map_fragment>
         ${screen?`
           vec2 edgeDist=min(vMapUv,1.-vMapUv);
           float border=smoothstep(.0,.115,min(edgeDist.x*1.9,edgeDist.y));
           // Frosted light boxes with deeper edges against the aluminium rails.
           float pitch=fract(vMapUv.x*37.);
           float rib=(1.-smoothstep(.09,.36,abs(pitch-.5)))*(1.-smoothstep(.14,.58,fwidth(vMapUv.x)*37.));
           float sheen=.5+.5*sin((wcWorld.x+wcWorld.z)*3.91+wcWorld.y*.62);
           diffuseColor.rgb*=mix(vec3(.48,.59,.65),vec3(.70,.84,.92),border)*(.81+.22*vMapUv.y+.051*sheen+.034*rib);
         `:`
           // Preserve the authored running bond. Break up repeated panels
           // with local changes in absorption, strongest at the foot.
           vec2 fuv=vec2(wcWorld.x+wcWorld.z,wcWorld.y);
           float wick=sin(fuv.x*1.87+sin(fuv.x*.43)+fuv.y*.096)+.41*sin(fuv.x*5.31+fuv.y*.13);
           float damp=1.-smoothstep(-2.75,-.24,fuv.y+.12*wick);
           float value=dot(sampledDiffuseColor.rgb,vec3(.21,.72,.07));
           float grain=clamp((value-.722)*.54,-.16,.135);
           diffuseColor.rgb*=vec3(.80,.862,.946)*(.88+.043*wick-.206*damp+grain);
         `}
       `);
     };
     m.needsUpdate=true;return
   }
   const mirror=/^(East reading room|South reading room|Theatre lobby|Arts studios) • (gallery glass|clear glazing)$/.test(m.name);
   if(!mirror||!m.map)return;
   const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
   const upper=m.name.endsWith('gallery glass');
   m.customProgramCacheKey=()=>key+' / reflection falloff 3';
   m.onBeforeCompile=function(s,r){
     prior.call(this,s,r);
     if(!s.fragmentShader.includes('vec3 galleryIncident'))return;
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // Keep a view through the entrance. The upper stories reflect the
      // landscaped courtyard and a secondary, warm interior plane.
      vec2 facadeXY=vec2(dot(paneDelta,gallerySide),galleryPosition.y);
      float windowID=floor(facadeXY.x/1.524+.5)+17.*floor((facadeXY.y-.35)*.263);
      float varPane=fract(sin(windowID*1.334)*989.31);
      float shaded=1.-smoothstep(.35,.89,fract(facadeXY.y*.263+.04));
      float rGlow=smoothstep(.51,.72,varPane)*(.04+.34*galleryNight);
      vec3 lin=site*vec3(.752,.903,1.035);
      float skyPart=clamp((reflectedRay.y+.097)*3.6,0.,1.);
      vec3 tint=mix(vec3(.012,.023,.023),vec3(.027,.062,.10),skyPart);
      vec3 paneColor=lin*(.40+.18*varPane+.39*fresnel)+tint*(1.-galleryNight*.92);
      paneColor+=rGlow*(.22+.78*shaded)*vec3(.91,.654,.341)*(1.-fresnel);
      if(f>.0){
        vec3 margin=mix(vec3(.024,.047,.061),vec3(.086,.145,.219),skyPart)*(1.-galleryNight*.81);
        outgoingLight=mix(margin,paneColor,reflectWeight);
        diffuseColor.a=min(.937,${upper?'.815':'.374'}+.24*fresnel);
      }else{
        outgoingLight=clamp(outgoingLight,vec3(.0),vec3(.45));
        diffuseColor.a=min(diffuseColor.a,.24);
      }
      #include <opaque_fragment>`);
   };
   m.needsUpdate=true
 })
}
