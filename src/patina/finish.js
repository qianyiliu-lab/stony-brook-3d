// Dry-laid exterior finishes, local rain and dirt, and natural interior materials.
async function prepareMaterials(T,legacy){
 const loader=new T.TextureLoader(),set={};
 await Promise.all(Object.entries(SCANNED).map(async ([key,url])=>{
   if(key==='pureSky')return;
   const t=set[key]=await loader.loadAsync(url);
   t.name=(key.startsWith('Deck')?'Metric roofing • ':'Poly Haven • ')+key;
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
   if(key.endsWith('Diffuse'))t.colorSpace=T.SRGBColorSpace;
   legacy[key]=t;
 }));
 const dome=await new RGBELoader().loadAsync(SCANNED.pureSky);
 dome.name='Qwantani • late afternoon';dome.mapping=T.EquirectangularReflectionMapping;dome.wrapS=T.RepeatWrapping;
 dome.magFilter=T.LinearFilter;dome.minFilter=T.LinearFilter;
 // World ground in a small texture for base courses. No dirt line fixed at global zero.
 const hi=512,pix=new Uint8Array(hi*hi);
 for(let j=0;j<hi;j++)for(let i=0;i<hi;i++){
   pix[i+hi*j]=Math.max(0,Math.min(255,Math.round((D.g(i-160,j-224)+14.)*9.1)));
 }
 const heights=new T.DataTexture(pix,hi,hi,T.RedFormat);
 heights.magFilter=heights.minFilter=T.LinearFilter;heights.needsUpdate=true;
 function masonry(m,id){
   const brick=id==='red_brick_03',old=m.onBeforeCompile,cache=m.customProgramCacheKey();
   const ao=set[id+'-AO'],disp=set[id+'-Displacement'];
   m.onBeforeCompile=function(s,r){
     old.call(this,s,r);
     Object.assign(s.uniforms,{patinaHeight:{value:disp},patinaAO:{value:ao},patinaGrade:{value:heights}});
     s.vertexShader='varying vec3 wallCoord;\n'+s.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 pc=vec4(transformed,1.);
       #ifdef USE_INSTANCING
          pc=instanceMatrix*pc;
       #endif
       wallCoord=(modelMatrix*pc).xyz;
     `);
     const mask=brick?'1.0':'0.0';
     s.fragmentShader=`
       uniform sampler2D patinaGrade,patinaHeight,patinaAO;
       varying vec3 wallCoord;
       float matRand(vec2 x){
          vec3 f=fract(vec3(x.xyx)*vec3(.1059,.1197,.1461));
          f+=dot(f,f.yzx+19.19);return fract((f.x+f.y)*f.z);
       }
       float matSoft(vec2 key){
          vec2 i=floor(key),f=fract(key);f=f*f*(3.-2.*f);
          return mix(mix(matRand(i),matRand(i+vec2(1.,0.)),f.x),mix(matRand(i+vec2(0.,1.)),matRand(i+vec2(1.)),f.x),f.y);
       }
     `+s.fragmentShader;
     s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
       const float brickFace=${mask};
       vec2 bond=vMapUv;
       vec3 dxP=dFdx(-vViewPosition),dyP=dFdy(-vViewPosition);
       vec2 dxT=dFdx(bond),dyT=dFdy(bond);
       vec3 flatN=normalize(cross(dxP,dyP)),crossX=cross(dyP,flatN),crossY=cross(flatN,dxP);
       vec3 aDir=crossX*dxT.x+crossY*dyT.x,bDir=crossX*dxT.y+crossY*dyT.y;
       aDir*=inversesqrt(max(1.e-21,dot(aDir,aDir)));bDir*=inversesqrt(max(1.e-21,dot(bDir,bDir)));
       float closeness=1.-smoothstep(6.,28.,length(vViewPosition));
       vec3 toward=normalize(vViewPosition);
       vec2 reliefShift=vec2(dot(aDir,toward),dot(bDir,toward))*mix(.0011,.0074,brickFace)*closeness/max(.31,abs(dot(flatN,toward)));
       if(closeness>.004){
         vec2 off=reliefShift*.42;
         for(int k=0;k<5;k++){
            float h=texture2D(patinaHeight,bond+off).r;
            off=mix(off,reliefShift*(h-.53),.85);
         }
         bond+=off;
       }
       vec3 mineral=texture2D(map,bond).rgb;
       float cavities=texture2D(patinaAO,bond).r;
       float baseLevel=texture2D(patinaGrade,(wallCoord.xz+vec2(160.5,224.5))/512.).r*28.02-14.;
       vec2 local=vec2(wallCoord.x*.932+wallCoord.z*.817,wallCoord.y);
       vec2 size=mix(vec2(2.8,2.13),vec2(.204,.074),brickFace);
       vec2 index=floor(vec2(local.x/size.x+.5*mod(floor(local.y/size.y),2.),local.y/size.y));
       float kiln=matRand(index)-.5;
       float dust=matSoft(local*vec2(.22,.36)+1.9);
       float streak=matSoft(local*vec2(4.1,.196))*.70+matSoft(local*vec2(14.73,.5))*.30;
       float wet=exp(-2.6*max(0.,wallCoord.y-baseLevel-.04))*smoothstep(-.55,.04,wallCoord.y-baseLevel);
       float erosion=max(0.,streak-.41)*(.26+.51*dust);
       float mud=wet*(.323+.31*streak);
       mineral*=mix(.70,1.07,min(1.,cavities*1.13));
       mineral*=1.+(.074+.066*brickFace)*kiln+.084*(dust-.5);
       mineral*=1.-vec3(.82,.86,.88)*(erosion*mix(.46,.29,brickFace)+mud*.81);
       mineral*=mix(vec3(1.,1.01,1.12),vec3(1.13,1.12,1.07),dust);
       diffuseColor.rgb*=mineral;
     `);
     // Move the fine normal and microsurface roughness along with the mortar.
     const rough=T.ShaderChunk.roughnessmap_fragment.replaceAll('vRoughnessMapUv','bond');
     s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',rough+'\nroughnessFactor=clamp(roughnessFactor+.065*(cavities-.6)-.14*wet,.29,.95);');
     s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','bond'));
   };
   m.customProgramCacheKey=()=>cache+'|weathered-masonry:'+id;
   m.needsUpdate=true
 }
 // Every texture retains physical scale. Balance each diffuse around its
 // native linear average before applying upholstered and timber swatches.
 const byFinish={
   'damp loam':['brown_mud_02',.775,1.242,[.0789,.0622,.0413],.697],
   'clover bank':['brown_mud_leaves_01',.775,1.167,[.1387,.0995,.0376],.925],
   'glacial erratics':['mossy_rock',.381,1.18,[.1655,.1584,.1032],.931],
   'maple stage boards':['oak_veneer_03',1,.427,[.76,.6,.456],.74],
   'oiled walnut':['natural_walnut_veneer',1,.38,[.251,.212,.172],.62],
   'glazed tile':['terracotta_floor_tiles',1,.386,[.076,.02,.01],.313],
   'site concrete':['concrete_floor_01',.92,.368,[.194,.159,.109],1.27],
   'weathered seat':['concrete_floor_01',.92,.371,[.194,.159,.109],1.29],
   'flamed cap':['concrete_floor_01',.92,.38,[.194,.159,.109],1.18],
   'retaining concrete':['concrete_floor_01',.92,.588,[.194,.159,.109],1.38],
   'honed stair stone':['concrete_floor_01',.92,.148,[.194,.159,.109],.76],
   upholstery:['velour_velvet',3.49,.32,[.422,.027,.064],.98],
   carpet:['dirty_carpet',1.46,.38,[.039,.032,.021],1.12],
   veneer:['american_walnut_veneer',1,.37,[.17,.157,.143],.80],
   oak:['oak_veneer_03',1,.38,[.76,.6,.456],.89],
   terrazzo:['terrazzo_tiles',.50,.41,[.256,.159,.101],.76],
   leather:['fabric_leather_02',2,.37,[.222,.078,.012],.89]
 };
 const bound={};
 function furnish(m){
   if(m.userData.rolledRoof){
     const kind='Deck'+m.userData.rolledRoof+'-';
     m.map=set[kind+'Diffuse'];m.normalMap=set[kind+'nor_gl'];m.roughnessMap=set[kind+'Rough'];
     m.roughness=1.;m.normalScale.setScalar(1.12);m.needsUpdate=true;
     return
   }
   const nm=m.name.toLowerCase(),suffix=nm.split(' • ').at(-1);
   let label=nm==='furniture • oiled oak'?'oak':suffix;
   if(!Object.hasOwn(byFinish,label)||m.userData.boundFinish)return;
   const [id,scale,ns,avg,rough]=byFinish[label];
   const get=k=>{const t=set[id+'-'+k];if(!t)return null;t.repeat.setScalar(scale);t.needsUpdate=true;return t};
   const orig=get('Diffuse');if(!orig)return;
   if(!bound[id]){
     // The texture is a local colour multiplier for vertex-coloured geometry.
     // Bake its neutral detail into an sRGB map so glTF keeps the finish, too.
     const c=document.createElement('canvas');c.width=orig.image.width;c.height=orig.image.height;
     const ctx=c.getContext('2d');ctx.drawImage(orig.image,0,0);
     const pixels=ctx.getImageData(0,0,c.width,c.height),a=pixels.data;
     const lin=Array.from({length:256},(_,i)=>Math.pow((i/255+.055)/1.055,2.4));
     for(let k=0;k<a.length;k+=4){
        let l=(lin[a[k]]/avg[0]+lin[a[k+1]]/avg[1]+lin[a[k+2]]/avg[2])/3;
        if(/^(damp loam|clover bank|glacial erratics)$/.test(label)){
           const gain=label==='damp loam'?.65:.69;
           for(let j=0;j<3;j++){
              const shade=.721*l+.279*lin[a[k+j]]/avg[j];
              const r=Math.max(.036,Math.min(1,Math.pow(shade,1.34)*gain));
              a[k+j]=255*(1.055*Math.pow(r,1/2.4)-.055);
           }
           continue
        }
        l=Math.max(.05,Math.min(1,.81+.19*Math.tanh((l-1.)*(label==='carpet'?1.25:2.94))));
        const norm=255*(1.055*Math.pow(l,1/2.4)-.055);a[k]=a[k+1]=a[k+2]=norm
     }
     ctx.putImageData(pixels,0,0);
     let map=bound[id]=new T.CanvasTexture(c);map.name='Surface variation • '+id;map.repeat.copy(orig.repeat);
     map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
   }
   m.map=bound[id];m.roughnessMap=get('Rough');m.roughness=rough;m.normalMap=get('nor_gl');m.normalScale.setScalar(ns);
   m.userData.boundFinish=label;m.needsUpdate=true
 }
 return {dome,masonry,furnish}
}
