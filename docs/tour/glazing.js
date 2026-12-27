// North-facing studio windows at Staller. The archived roof is a single
// reflective mesh. Keep the metal window grids and replace its 18 covers.
// In the local Staller grid the 2024 returns on the slope fit y=15.14-.526v.
// The cap, folded edges and sheet joints are approximate construction details.
function finishStudioRoof(T,detail){
 const old=detail.getObjectByName('Staller • Gallery • roof glass');
 const rows=[-81.66,-77.09,-72.52,-67.95,-63.38,-54.24,-49.67,-35.95,-31.38,-22.24,-17.67,-13.1,-8.53,-3.96,.61,5.18,9.75,14.32];
 if(old?.geometry.attributes.position.count!==rows.length*52)return;
 const cover=new Surface(),windows=new Surface();
 const c=Math.cos(.157),s=Math.sin(.157),w=5.94,d=3.89;
 const top=v=>15.153-.526*v;
 const random=n=>.5+.5*Math.sin(7.83*n+Math.cos(n*8.1)*4.9);
 for(const [i,z] of rows.entries()){
   const world=([x,h,v])=>[93+c*(62.718+x)-s*(z+v),h,-46+s*(62.718+x)+c*(z+v)];
   function face(a,b,e,f,color,values,part=cover){
     const k=part.c.length;
     part.quad(world(a),world(b),world(e),world(f),
       Math.hypot(...a.map((q,j)=>q-b[j]))/2.842,Math.hypot(...b.map((q,j)=>q-e[j]))/2.842,
       color,i*.394+a[0]*.331,i*.181+a[2]*.281);
     if(values)for(let j=0;j<12;j++)part.c[k+j]*=values[Math.floor(j/3)]
   }
   // Bottom seal and vertical folds at the ends. A dark return under
   // each sheet breaks the long silhouette even in shadow.
   const base=12.58,h=12.83,wall=0x777978;
   const rowTint=.89+.14*random(i*5);
   for(const sign of [-1,1]){
     const x=sign*w;
     for(let j=0;j<4;j++){
       const a=d*j/4,b=d*(j+1)/4;
       const k=rowTint*(.93+.13*random(41*i+j));
       face([x,h,a],[x,h,b],[x,top(b),b],[x,top(a),a],wall,[.55*k,.58*k,.91*k,.95*k]);
       if(j)face([x+sign*.012,h,a-.018],[x+sign*.012,h,a+.018],[x+sign*.012,top(a),a+.018],[x+sign*.012,top(a),a-.018],0x555958)
     }
     face([x,base,0],[x,base,d],[x,h,d],[x,h,0],0x424649,[.34,.48,.9,.88]);
     face([x+sign*.03,top(0)-.116,-.055],[x+sign*.03,top(d)-.116,d+.065],
       [x+sign*.03,top(d)+.031,d+.065],[x+sign*.03,top(0)+.031,-.055],0x909595);
     face([x+sign*.03,h,-.012],[x+sign*.03,h,.112],[x+sign*.03,top(.112),.112],[x+sign*.03,top(0),-.012],0x666d71);
   }
   for(const v of [0,d]){
     face([-w,base,v],[w,base,v],[w,h,v],[-w,h,v],0x404244,[.39,.35,.95,.91]);
     const edge=v?top(d):12.992;
     face([-w,h,v],[w,h,v],[w,edge,v],[-w,edge,v],wall,[.59,.57,.94,.97])
   }
   face([-w,14.978,0],[w,14.978,0],[w,top(0),0],[-w,top(0),0],0x4c5053);
   // North glazing sits behind the pre-existing eight-bay aluminium frame.
   for(let j=0;j<8;j++){
     const x=(j-4)*1.435;
     const k=.76+.33*random(j*113+i);
     face([x,12.97,-.038],[x+1.435,12.97,-.038],[x+1.435,15.014,-.038],[x,15.014,-.038],
       0x436173,[.42*k,.38*k,.95*k,.98*k],windows)
   }
   for(const x of [-w,5.734])face([x,12.96,0],[x+.206,12.96,0],[x+.206,15.02,0],[x,15.02,0],wall);
   const at=(x,v,y=0)=>[x,top(v)+y,v];
   // Use the zinc texture already resident for the quadrangle roofs.
   const span=w+.043,n=12;
   for(let j=0;j<n;j++){
     const x=span*(2*j/n-1),b=x+2*span/n;
     const k=(.947+.104*random(i*21+j))*rowTint;
     const low=(i===rows.length-1||rows[i+1]-z>5)?.88:.49;
     face(at(x,0),at(x,d),at(b,d),at(b,0),0x878a8c,[k,low*k,low*k,k]);
     if(j){
       face(at(x-.026,0),at(x-.026,d),at(x,d,.059),at(x,0,.059),0xaeb0af,[1,.71,.88,1]);
       face(at(x,0,.059),at(x,d,.059),at(x+.026,d),at(x+.026,0),0x696e71,[.89,.64,.48,.72])
     }
   }
   face([-span,15.056,0],[span,15.056,0],[span,15.056,-.111],[-span,15.056,-.111],0x5e6464);
   face([-span,15.056,-.111],[span,15.056,-.111],[span,15.212,-.111],[-span,15.212,-.111],0x878784);
   face([-span,15.212,-.111],at(-span,.095,.067),at(span,.095,.067),[span,15.212,-.111],0xb6b7b0);
   face(at(-span,d+.074,-.047),at(span,d+.074,-.047),at(span,d+.074,.07),at(-span,d+.074,.07),0x585e5e);
   face(at(-span,d-.093,.065),at(-span,d+.074,.07),at(span,d+.074,.07),at(span,d-.093,.065),0x919493)
 }
 const finish=mat('Staller • studio metal panels',0xffffff,{side:T.DoubleSide,vertexColors:true,roughness:.52,metalness:.23});
 finish.userData.rolledRoof='Steel';
 mesh(old.parent,'Staller • studio skylight cladding',cover.geom(),finish);
 old.geometry.dispose();old.geometry=windows.geom();
}

// The four cells use the same orientation and projection as the local
// reflection sheets. Loading the optional mask never blocks a walk.
const gallerySkyHoles=(()=>{
 const image=new Image();
 image.decoding='async';image.src='tour/sky/open-sky.webp?v=lawn1';
 return image.decode().then(()=>image,()=>null)
})();

// Finish the captured planar reflections after the gallery's local lighting pass.
function refineGlazing(T,scene){
 const seen=new Set();
 const apertures={value:null},live={value:false};
 const names=['Theatre lobby','East reading room','South reading room','Arts studios'];
 const materialSky=typeof campusClouds!=='undefined'&&campusClouds.field&&
     typeof skyU!=='undefined'&&skyU.skyTime;
 if(materialSky)gallerySkyHoles.then(img=>{
   if(img?.width!==1536||img.height!==960)return;
   const t=new T.Texture(img);
   t.name='Campus • reflected sky visibility';t.needsUpdate=true;
   apertures.value=t;live.value=true
 })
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
   const index=names.indexOf(m.name.split(' • ')[0]);
   const dynamic=materialSky&&index>=0;
   // The survey mesh stores a quad per cut pane, including the narrower
   // end bays. Fit the dye, soft interior shade and reflected slope to each
   // pane. A fixed metre grid splits the image midway across some windows.
   const g=o.geometry,count=g.attributes.position.count;
   const finish=new Float32Array(count*2);
   let seed=0x73ad53+(index*2+Number(upper))*13033;
   for(let i=0;i<count;i+=4){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     for(let j=0;j<4;j++){
       finish[2*(i+j)]=seed/4294967296;
       finish[2*(i+j)+1]=j<2?0:1
     }
   }
   g.setAttribute('glassFinish',new T.BufferAttribute(finish,2));
   m.customProgramCacheKey=()=>key+' / fitted glass 5 '+!!dynamic;
   m.onBeforeCompile=function(s,r){
     prior.call(this,s,r);
     if(!s.fragmentShader.includes('vec3 galleryIncident'))return;
     s.vertexShader='attribute vec2 glassFinish; varying vec2 paneFinish;\n'+
       s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npaneFinish=glassFinish;');
     s.fragmentShader='varying vec2 paneFinish;\n'+
       s.fragmentShader.replace(/float sector\s*=\s*floor\([^;]+;/,'float sector=10.*paneFinish.x;');
     if(dynamic){
       for(const key of ['sun','warm','night','skyTime','weather','weatherReady','iceReady','crystals','cloudPlate'])
         s.uniforms[key]=skyU[key];
       s.uniforms.facadeMask=apertures;s.uniforms.liveReflection=live;
       s.uniforms.facadeCell={value:new T.Vector2(index%2,1-Math.floor(index/2))};
       s.fragmentShader=campusClouds.field+`
         uniform bool liveReflection;
         uniform sampler2D facadeMask;
         uniform vec2 facadeCell;
       `+s.fragmentShader
     }
     const skyReturn=dynamic?`
      if(liveReflection&&weatherReady&&f>.0&&reflectWeight>.001){
        vec2 paneUV=clamp(mUV,.002,.998);
        float openSky=texture2D(facadeMask,.5*(paneUV+facadeCell)).r;
        if(openSky>.004){
          // Buildings use their finite-distance parallax. The sky lies at
          // infinity, so the reflection follows the actual ray, with only
          // a slight change of slope between adjacent tempered panels.
          float roll=(varPane-.5)*.004;
          vec3 ray=reflectedRay+roll*gallerySide+vec3(0.,.00085*sin(facadeXY.x*2.09),0.);
          vec3 litSky=campusRadiance(ray);
          vec3 glassSky=campusGlass(litSky);
          lin=mix(lin,glassSky,smoothstep(.035,.968,openSky));
        }
      }
     `:'';
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // Keep a view through the entrance. The upper stories reflect the
      // landscaped courtyard and a secondary, warm interior plane.
      vec2 facadeXY=vec2(dot(paneDelta,gallerySide),galleryPosition.y);
      float varPane=paneFinish.x;
      float shaded=1.-smoothstep(.32,.91,paneFinish.y);
      float rGlow=smoothstep(.51,.72,varPane)*(.04+.34*galleryNight);
      vec3 lin=site*vec3(.752,.903,1.035);
      ${skyReturn}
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
