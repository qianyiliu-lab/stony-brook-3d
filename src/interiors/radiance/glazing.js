// BEGIN MELVILLE RADIANCE • built by interiors/radiance/build.cjs
// Camera-relative returns from the built site. Existing geometry,
// the calibrated exterior pane captures and the portable GLB stay unchanged.
// The nine compact HDR maps are rendered from resident geometry in one
// offline authoring pass. Runtime adds no render targets, captures or requests.
function melvilleGlazing(T,parent,D,room){
 const stage=D.galleryReflections;
 if(typeof stage!=='function'||typeof document==='undefined'||
    typeof location==='undefined'||location.search.includes('model')||location.search.includes('melvilleCapture'))return;
 const files=/*RADIANCE*/{};
 const mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
 const night=typeof skyU==='undefined'?{value:0}:skyU.night;
 async function decode(key){
   const image=new Image();
   const textureKey=mobile&&files[key+'Small']?key+'Small':key;
   image.src='data:image/webp;base64,'+files[textureKey];
   await image.decode();
   if(!image.naturalWidth)throw Error('Incomplete local probe '+key);
   const t=new T.Texture(image);
   t.name='Melville • local radiance • '+key;
   // The packed file's first row is the nadir. It holds the cubic root of
   // linear radiance, with eight units of headroom, in all three channels.
   t.flipY=false;t.colorSpace=T.NoColorSpace;
   t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;
   t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
   t.generateMipmaps=true;t.needsUpdate=true;return [key,t]
 }
 D.galleryReflections=async function(...args){
   const result=await stage.apply(this,args);
   const keys=mobile?['east','south','lobby','southhall','gallery','courtyard','learning']:Object.keys(files).filter(k=>!k.endsWith('Small'));
   if(!files.east)return result;
   try{
     const maps=Object.fromEntries(await Promise.all(keys.map(decode)));
     if(mobile)maps.seating=maps.gallery;
     const seen=new Set(),bound=[];
     parent.traverse(o=>{
       const m=o.material;
       if(!o.isMesh||!m?.isMeshStandardMaterial||seen.has(m))return;
       const n=m.name;
       let which='';
       if(/^(East|South) reading room • (gallery glass|clear glazing)$/.test(n)){
         which=n.startsWith('East')?'east':'south';
         if(n.endsWith('gallery glass'))which+='Upper'
       }
       if(n==='Melville • room partitions')which='partition';
       if(n==='Melville • opal roof diffuser')which='roof';
       if(n==='Melville • Blown glass globe')which='globe';
       if(n==='Melville • diffuser • prismatic grid')which='louver';
       if(n==='Melville • satin plaster')which='plaster';
       if(n==='Melville • Oxide red risers')which='riser';
       if(!mobile){
         if(n==='Melville • Waxed quarter-sawn oak')which='rail';
         if(n==='Melville • Crimson embossed treads')which='tread';
         if(n==='Melville • Brushed tubular rail')which='steel';
       }
       if(!which)return;
       seen.add(m);bound.push(n);bind(m,which,maps)
     });
     room.radiance={maps:keys.length,materials:bound.length,mode:mobile?'compact':'full'}
   }catch(error){
     // A browser without a WebP decoder retains the normal facade optics.
     room.radiance={maps:0,materials:0,mode:'standard'}
   }
   return result
 };
 function bind(mat,which,maps){
   const prev=mat.onBeforeCompile,code=mat.customProgramCacheKey();
   const entry=which==='east'||which==='south',upper=which.endsWith('Upper');
   const door=which.startsWith('east')?'east':'south';
   const names=entry?[door,door==='east'?'lobby':'southhall']:upper?[]:
      which==='roof'?['gallery','seating','courtyard']:
      which==='partition'?['east','south','lobby','southhall','gallery','seating','learning']:
      which==='globe'?['gallery','seating']:which==='louver'||which==='plaster'||which==='riser'?[]:['reading'];
   mat.customProgramCacheKey=()=>code+' • room radiance 1 '+which+(mobile?' m':' d');
   mat.onBeforeCompile=function(s,renderer){
     prev.call(this,s,renderer);
     s.uniforms.mgNight=night;
     for(const key of names)s.uniforms['mg_'+key]={value:maps[key]};
     const fields=names.map(k=>'uniform sampler2D mg_'+k+';').join('\n');
     s.vertexShader='varying vec3 mgPosition;\n'+s.vertexShader.replace('#include <project_vertex>',
       '#include <project_vertex>\nmgPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
     const hdr=`
       varying vec3 mgPosition;
       uniform float mgNight;
       ${fields}
       vec3 mgLocal(vec3 d){
          d.xz=mat2(.9877008,-.1563558,.1563558,.9877008)*d.xz;
          return d;
       }
       vec3 mgRad(sampler2D sheet,vec3 d,float lod){
         d=normalize(d);d.xz=mat2(.9877008,.1563558,-.1563558,.9877008)*d.xz;
         vec2 uv=vec2(atan(d.z,d.x)*.15915494309+.5,asin(clamp(d.y,-1.,1.))*.31830988618+.5);
         #if __VERSION__ >= 300
           vec3 a=textureLod(sheet,uv,lod).rgb;
         #else
           vec3 a=texture2D(sheet,uv,lod).rgb;
         #endif
         return a*a*a*8.;
       }
       // Intersect the reflected sightline with a local room shell, rather
       // than attaching its panorama to the eye. Use metre world positions.
       vec3 mgHit(vec3 p,vec3 d,vec3 ctr,vec3 span,vec3 eye){
         vec3 side=mix(vec3(-1.),vec3(1.),step(vec3(0.),d));
         vec3 q=(span-side*clamp(p-ctr,-span+.009,span-.009))/max(abs(d),vec3(.0004));
         return p+d*min(q.x,min(q.y,q.z))-eye;
       }
         vec3 mgRecess(vec3 p,vec3 d,float offset){
           float wide=offset<.5?3.745:4.172;
           float side=offset<.5?p.z-4.608:p.x+43.19;
           float lateral=offset<.5?d.z:d.x;
           float forward=max(.011,offset<.5?d.x:d.z);
           float tSeam=(wide-clamp(side,-wide,wide)*sign(lateral))/max(.009,abs(lateral));
           float tFloor=max(.0,p.y-.429)/max(.001,-d.y);
           float tSoffit=max(.0,3.602-p.y)/max(.001,d.y);
           float tBand=min(tSeam,tSoffit);
           float tOuter=max(.038,offset<.5?-23.921-p.x:61.748-p.z);
           float wall=1.-smoothstep(tOuter-.054,tOuter+.054,tBand*forward);
           float tFar=min(offset<.5?56.:72.,tFloor);
           float hit=mix(tFar,min(tBand,tFloor),wall);
           vec3 origin=offset<.5?vec3(-24.811,2.119,4.627):vec3(-43.141,2.119,61.148);
           return p+d*max(hit,.02)-origin;
         }
         vec3 mgInside(vec3 p,vec3 d,bool east){
           if(east)return mgHit(p,d,vec3(-32.336,1.973,4.61),vec3(6.973,1.501,3.253),vec3(-31.171,2.209,4.61));
           return mgHit(p,d,vec3(-43.137,2.018,53.912),vec3(3.782,1.567,6.789),vec3(-43.142,2.209,54.252));
         }
       `;
     const view=`
       vec3 mp=mgLocal(mgPosition-vec3(93.,0.,-46.));
       vec3 mv=mgLocal(normalize(cameraPosition-mgPosition));
       vec3 mn=mgLocal(inverseTransformDirection(normal,viewMatrix));
       vec3 mr=reflect(-mv,mn);
       float mo=clamp(abs(dot(mv,mn)),0.,1.);
       float mgEdge=pow(1.-mo,4.8);
       float mgSun=1.-.949*mgNight;
       `;
     let body='';
     if(entry||upper){
       const east=door==='east';
       body=`
        float md=${east?"mp.z-4.608":"mp.x+43.19"};
        float mf=${east?"mv.x":"mv.z"};
        float twist=.0031*sin(mp.y*2.242+.86*floor(md*.821))+.00143*sin(md*4.81);
        mr.y+=twist;
        ${east?"mr.z":"mr.x"}+=.00193*cos(md*1.93+.62*floor(mp.y));
        float mk=clamp(abs(mf),.0,1.);
        float edge=pow(1.-mk,4.51);
        vec3 old=outgoingLight;
        ${upper?`
          // Preserve fine branches in the original high resolution planar
          // capture, with a softer angle- and bay-dependent intensity.
          float bay=floor(md/1.518);
          float voltage=.905+.043*sin(bay*4.618+floor(mp.y*.231));
          vec3 climate=mix(vec3(.075,.112,.143),vec3(.021,.032,.051),mgNight);
          outgoingLight=old*voltage+climate*(.069+.584*edge);
          diffuseColor.a=clamp(diffuseColor.a*(.905+.21*edge),.212,.913);
        `:`
          // Two views of the same glass. The sheltered entrance returns
          // the gallery on the inside, and the Mall as seen from outdoors.
          float portal=1.-smoothstep(3.86,6.28,abs(md));
          vec3 probeDir=mgRecess(mp,mr,${east?"0.":"1."});
          vec3 sceneLight=mgRad(mg_${door},probeDir,.044);
          vec3 ext=sceneLight*vec3(.877,.963,1.024)*1.317*mgSun;
          vec3 hall=mgInside(mp,mr,${east?"true":"false"});
          vec3 inner=mgRad(mg_${east?"lobby":"southhall"},hall,.161)*vec3(.731,.829,.872);
          vec3 spread=mix(inner,ext,smoothstep(-.022,.022,mf));
          float dirt=.026+.017*sin(md*4.67+.027*mp.y)+.011*sin(md*8.349+.291*mp.y);
          dirt*=1.-smoothstep(.501,.903,mp.y);
          float cover=portal;
          float aOut=.314+edge*.522+dirt;
          float aIn=.125+.512*edge+mgNight*.073;
          float influence=mix(.048,.986,cover);
          vec3 tint=vec3(.011,.019,.023)+dirt*vec3(.236,.242,.244);
          outgoingLight=mix(old*.854,spread+tint,influence);
          diffuseColor.a=mix(diffuseColor.a*.877,mix(aIn,aOut,smoothstep(-.019,.019,mf)),influence);
        `}
       `;
     }else if(which==='partition'){
       body=`
         bool east=mp.x>-39.44&&abs(mp.z-4.61)<4.22;
         bool south=mp.z>49.6;
         vec3 glow;
         float pad=.093;
         if(east||south){
           vec3 wall=mgInside(mp,mr,east);
           vec3 interior=east?mgRad(mg_lobby,wall,.473):mgRad(mg_southhall,wall,.473);
           vec3 probe=mgRecess(mp,mr,east?0.:1.);
           vec3 exterior=east?mgRad(mg_east,probe,.174):mgRad(mg_south,probe,.174);
           float f=east?mr.x:mr.z;
           glow=mix(interior,exterior*mgSun,smoothstep(-.021,.017,f));
           pad=.074+.032*mgNight;
         }else if(mp.x< -47.98&&mp.z< -25.23){
           vec3 shell=mgHit(mp,mr,vec3(-64.42,4.35,-40.11),vec3(27.36,3.94,14.73),vec3(-83.685,2.344,-39.943));
           glow=mgRad(mg_learning,shell,.77);
         }else{
           vec3 g=mgRad(mg_gallery,mr,.521),h=mgRad(mg_seating,mr,.521);
           glow=mix(g,h,smoothstep(2.,11.,mp.z));
         }
         glow=glow/(1.+.46*glow);
         outgoingLight=glow*vec3(.768,.846,.927)+vec3(.013,.021,.023);
         diffuseColor.a=pad+.31*mgEdge;
       `;
     }else if(which==='roof'){
       body=`
         vec3 side=normalize(vec3(-.3696068,1.,0.));
         float face=dot(mv,side);
         vec2 lens=mp.xz*vec2(1.74,1.13);
         float cloud=.041*sin(lens.x+.97*lens.y)*sin(lens.x*.71-lens.y*1.58);
         float sill=1.-smoothstep(.0,.352,min(abs(mp.x+47.952),abs(mp.x+39.153)));
         vec3 reflected=mgRad(mg_courtyard,mr,1.713);
         vec3 interior=mix(mgRad(mg_gallery,mr,2.503),mgRad(mg_seating,mr,2.503),smoothstep(1.,12.,mp.z));
         float film=.703+cloud-.165*sill;
         vec3 back=vec3(.817,.931,1.031)*film*(.233+.767*mgSun)+interior*(.118+.17*mgEdge);
         vec3 top=mix(outgoingLight,vec3(.337,.389,.426)*mgSun*.69,.584)
                  +reflected*mgSun*(.21+.37*mgEdge);
         float viewSide=smoothstep(-.022,.022,face);
         outgoingLight=mix(back,top,viewSide);
         diffuseColor.a=.534+.17*mgEdge+.044*sill+.105*viewSide;
       `;
     }else if(which==='globe'){
       body=`
         vec3 returnA=mgRad(mg_gallery,mr,.463);
         vec3 returnB=mgRad(mg_seating,mr,.462);
         vec3 glass=mix(returnA,returnB,smoothstep(1.,11.,mp.z));
         float crown=.079+.739*mgEdge;
         outgoingLight=outgoingLight*.734+glass*crown;
       `;
     }else if(which==='riser'){
       body=`
         outgoingLight=outgoingLight*vec3(.773,1.011,.912)+vec3(.001,.009,.003);
       `;
     }else if(which==='louver'){
       body=`
         #ifdef USE_MAP
           vec2 lum=fract(vMapUv*5.)-.5;
           float gradient=smoothstep(.117,.693,length(lum));
           float spread=.043*sin(mp.x*.639+mp.z*.742)+.032*cos(mp.x*.35-mp.z*.622);
           outgoingLight*=vec3(.967,.985,1.049)*(1.115-.341*gradient+spread);
         #endif
       `;
     }else if(which==='plaster'){
       body=`
         float zone=(1.-smoothstep(-26.,-24.,mp.z))*smoothstep(-93.,-90.,mp.x);
         float windowGlow=exp(-.164*max(0.,mp.z+54.7));
         float shoulder=max(0.,dot(outgoingLight,vec3(.218,.714,.068))-.443);
         vec3 cool=vec3(.95,.989,1.054)*mix(vec3(1.),vec3(.917,.997,1.136),windowGlow);
         outgoingLight=mix(outgoingLight,cool*outgoingLight/(1.+shoulder*.198),zone);
       `;
     }else{
       const power={rail:.082,steel:.242,tread:.027}[which];
       const base={rail:'vec3(.464,.506,.305)',steel:'vec3(.907,.946,1.055)',tread:'vec3(.584,.824,.658)'}[which];
       body=`
         vec3 chamber=mgHit(mp,mr,vec3(-64.42,4.35,-40.11),vec3(27.36,3.94,14.73),vec3(-52.216,4.37,-38.773));
         vec3 actual=mgRad(mg_reading,normalize(chamber),.39+roughnessFactor*4.29);
         actual=actual/(1.+.717*actual);
         outgoingLight=outgoingLight*${base}+actual*${power.toFixed(4)}*(.597+mgEdge);
       `;
     }
     s.fragmentShader=hdr+s.fragmentShader.replace('#include <opaque_fragment>',
         '{\n'+view+body+'\n}\n#include <opaque_fragment>');
   };
   mat.needsUpdate=true
 }
}
// END MELVILLE RADIANCE
