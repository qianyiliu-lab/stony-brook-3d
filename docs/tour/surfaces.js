// Poly Haven CC0 surface maps. See surfaces.md for physical sizes and sources.
// Run after optics() has installed the high-resolution campus plan.
async function upgradeSurfaces(THREE,land,civic,D){
  'use strict';
  if(D.surfaceSuite)return D.surfaceSuite;
  if(typeof SBU_SURFACES==='undefined')throw new Error('Load surfaces-data.js before upgradeSurfaces()');
  const loader=new THREE.TextureLoader(),sets={},active={value:1};
  await Promise.all(Object.entries(SBU_SURFACES).map(async ([name,item])=>{
    const [diffuse,physical]=await Promise.all([loader.loadAsync(item.diff),loader.loadAsync(item.physical)]);
    diffuse.colorSpace=THREE.SRGBColorSpace;physical.colorSpace=THREE.NoColorSpace;
    for(const t of [diffuse,physical]){
      t.name='Poly Haven • '+name+(t===diffuse?' diffuse':' normal XY + roughness');
      t.wrapS=t.wrapT=name==='stone'?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;
      t.anisotropy=8;
    }
    sets[name]={diffuse,physical,average:item.avg,decode:item.decode};
  }));
  const core=`
    varying vec3 sbuPosition;
    varying vec3 sbuShapeNormal;
    uniform float sbuShow;
    struct SbuSurface { vec3 color; vec2 slope; float rough; };
    float sbuNoise(vec2 p) {
      vec2 cell=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      vec4 a=vec4(cell.xyxy)+vec4(0.,0.,1.,1.);
      vec4 x=fract(a.xzxz*.1031),y=fract(a.yyww*.0973);
      vec4 z=fract((x+y+2.*x*y)*(33.3+x)*(10.7+y));
      return mix(mix(z.x,z.y,f.x),mix(z.z,z.w,f.x),f.y);
    }
    float sbuLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    // Orthogonal tangent frame from position/UV derivatives. This also
    // handles the rotated promenade and the vertical walls of the basins.
    vec3 sbuPerturb(vec3 n,vec2 uv,vec2 slope){
      vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);
      vec2 uv1=dFdx(uv),uv2=dFdy(uv);
      vec3 d1=cross(dp2,n),d2=cross(n,dp1);
      vec3 t=d1*uv1.x+d2*uv2.x,b=d1*uv1.y+d2*uv2.y;
      t*=inversesqrt(max(1.e-20,dot(t,t)));b*=inversesqrt(max(1.e-20,dot(b,b)));
      return normalize(n+slope.x*t+slope.y*b);
    }
    float sbuHex(vec2 pos){
      const float r=.156;
      vec2 stepSize=vec2(3.*r,1.73205081*r);
      vec2 h=mod(pos+.5*stepSize,stepSize)-.5*stepSize;
      vec2 j=mod(pos,stepSize)-.5*stepSize;
      vec2 m=abs(dot(h,h)<dot(j,j)?h:j);
      return .8660254*r-max(m.y,dot(m,vec2(.8660254,.5)));
    }
  `;
  const floatList=arr=>arr.map(v=>Number(v).toFixed(7)).join(',');
  function sample(name){
    const set=sets[name];
    return `
    uniform sampler2D sbuAlbedo${name};
    uniform sampler2D sbuData${name};
    SbuSurface sbu_${name}(vec2 uv){
      vec3 c=texture2D(sbuAlbedo${name},uv).rgb;
      vec3 packedValue=texture2D(sbuData${name},uv).rgb;
      const vec3 decode=vec3(${floatList(set.decode)});
      vec2 xy=(packedValue.xy-.5)*decode.x;
      return SbuSurface(c/vec3(${floatList(set.average)}),xy*inversesqrt(max(.29,1.-dot(xy,xy))),
        (packedValue.z-.5)*decode.y+decode.z);
    }
    `;
  }
  const setup=`
    vec2 sbuXZ=sbuPosition.xz*vec2(1.,-1.);
    vec2 sbuUV=sbuXZ;
    vec3 sbuBase=diffuseColor.rgb;
    vec3 sbuColor=sbuBase;
    vec2 sbuSlope=vec2(0.);
    float sbuRough=roughnessFactor;
    float sbuDistance=length(vViewPosition);
    float sbuDetail=1.-smoothstep(47.,151.,sbuDistance);
    float sbuLarge=sbuNoise(sbuXZ*.12)+.61*sbuNoise(sbuXZ*.31)-.805;
  `;
  const grass=`
    mat2 sbuRotate=mat2(.75471,.65606,-.65606,.75471);
    vec2 sbuGrassUV=sbuXZ*.5;
    float sbuPatch=smoothstep(.23,.77,sbuNoise(sbuXZ*.241));
    SbuSurface sbuGa=sbu_grass(sbuGrassUV);
    SbuSurface sbuGb=sbu_grass(sbuRotate*sbuGrassUV*.882+vec2(.12,.73));
    vec3 sbuGrassColor=mix(sbuGa.color,sbuGb.color,sbuPatch);
    vec2 sbuGrassNormal=mix(sbuGa.slope,sbuGb.slope*sbuRotate,sbuPatch);
    float sbuDry=smoothstep(.58,.95,sbuNoise(sbuXZ*.074)+.13*sbuLarge);
    vec3 sbuSeason=mix(vec3(.629,.819,.807),vec3(.961,.891,.695),sbuDry);
    vec3 sbuLawn=clamp(sbuGrassColor,vec3(.045),vec3(2.67))*sbuSeason*(1.+sbuLarge*.22);
  `;
  const terrain=grass+`
    // The plan stores cover classes as tinted RGB, including paths darkened
    // under trees. Ratios keep the masks stable in these patches of shade.
    float sbuHigh=max(max(sbuBase.r,sbuBase.g),sbuBase.b);
    vec3 sbuHue=sbuBase/max(.015,sbuHigh);
    float sbuBlade=sbuLum(sbuGrassColor)-1.;
    float sbuEdge=sbuHue.g-sbuHue.r+.09*sbuBlade*sbuDetail;
    float sbuTurf=smoothstep(-.103,.074,sbuEdge)*(1.-smoothstep(.50,.84,sbuHue.b));
    float sbuAsphalt=(1.-smoothstep(.19,.33,sbuHigh))*smoothstep(.60,.89,sbuHue.b)
        *(1.-smoothstep(.045,.24,abs(sbuHue.g-sbuHue.r)));
    float sbuPath=(1.-sbuTurf)*(1.-sbuAsphalt)*smoothstep(.19,.35,sbuHigh);
    SbuSurface sbuWalk=sbu_sidewalk(mat2(.9874,.1582,-.1582,.9874)*sbuXZ/1.8);
    SbuSurface sbuRoad=sbu_road(sbuXZ/3.+sbuLarge*.071);
    vec3 sbuPavers=mix(sbuBase,vec3(sbuLum(sbuBase)),.25)*.84;
    sbuPavers*=mix(vec3(1.),clamp(sbuWalk.color,vec3(.12),vec3(1.91)),.93);
    vec3 sbuStreet=sbuBase*mix(vec3(.97),sbuRoad.color,.74)*(1.+.104*sbuLarge);
    sbuColor=mix(sbuColor,sbuStreet,sbuAsphalt);
    sbuColor=mix(sbuColor,sbuPavers,sbuPath);
    vec3 sbuPlantColor=mix(sbuBase,vec3(sbuBase.g*.81,sbuBase.g,sbuBase.g*.22),
      .63*(1.-smoothstep(-.01,.24,sbuEdge)));
    sbuColor=mix(sbuColor,sbuPlantColor*sbuLawn,sbuTurf);
    vec2 rotP=sbuPosition.xz-vec2(93.,-46.);
    vec2 lounge=vec2(dot(rotP,vec2(.9877,.15636)),dot(rotP,vec2(-.15636,.9877)));
    float meadow=min(min(lounge.x+7.,40.67-lounge.x),min(lounge.y+42.,27.4-lounge.y));
    float gradeZone=smoothstep(-.4,1.12,meadow);
    // The generic regional path was much wider than the two flush strips
    // in the documented west berm. The local turf ends at the cheeking.
    float courtMask=min(min(lounge.x+5.,40.74-lounge.x),min(lounge.y+41.97,25.0-lounge.y));
    courtMask=min(courtMask,max(lounge.x+5.98-.812*(lounge.y-4.28),4.28-lounge.y));
    courtMask=min(courtMask,max(35.999-lounge.x,lounge.y+25.00));
    courtMask=min(courtMask,max(lounge.x-12.61,lounge.y+25.361));
    courtMask=min(courtMask,max(lounge.x+2.04,max(lounge.y-4.49,1.152-lounge.y)));
    float turfLimit=smoothstep(-.08,.12,courtMask);
    float cut=max(gradeZone*sbuTurf,turfLimit);
    float mown=.5+.5*sin(lounge.x*1.66+.62*sin(lounge.y*.042));
    float wax=sbuNoise(lounge*.315)+.35*sbuNoise(lounge*1.36)-.623;
    vec3 fescue=mix(vec3(.073,.148,.037),vec3(.18,.198,.076),clamp(.352+wax*.77,0.,1.))*(.971+.073*mown+.074*sbuLarge);
    vec2 aWear=(lounge-vec2(17.12,-38.73))/vec2(3.029,2.4);
    vec2 bWear=(lounge-vec2(14.73,-36.1))/vec2(1.7,2.11);
    vec2 cWear=(lounge-vec2(30.712,-36.11))/vec2(3.7,2.97);
    float scuff=exp(-dot(aWear,aWear))+.69*exp(-dot(bWear,bWear))+.38*exp(-dot(cWear,cWear));
    scuff=smoothstep(.18,1.12,scuff+wax*.38+.17*sbuBlade+.21*(sbuNoise(lounge*5.2)-.5));
    float edges=smoothstep(.016,.496,courtMask+.207*sbuBlade);
    vec3 senescent=vec3(.306,.228,.123)*mix(clamp(sbuWalk.color,.47,1.53),clamp(sbuGrassColor,.19,2.),.69);
    vec3 grown=1.025*fescue*sbuLawn*(1.+.143*wax+.027*mown);
    sbuColor=mix(sbuColor,mix(grown,senescent,.885*scuff)*(.82+.18*edges),cut);
    sbuTurf=max(sbuTurf,turfLimit);
    sbuPath*=1.-turfLimit;
    if(sbuPosition.z>304.&&sbuPosition.z<423.&&sbuPosition.x>-106.&&sbuPosition.x< -35.){
       float grassRim=1.-smoothstep(-.25,.07,sbuPosition.y);
       vec3 bank=mix(vec3(.121,.094,.057),vec3(.161,.239,.065),smoothstep(-.71,-.292,sbuPosition.y));
       sbuColor=mix(sbuColor,bank*sbuLawn,grassRim);
    }
    float sbuBorder=4.*sbuTurf*(1.-sbuTurf);
    sbuColor*=1.-.23*sbuBorder*sbuDetail;
    sbuSlope=mix(sbuSlope,sbuRoad.slope*.84,sbuAsphalt);
    sbuSlope=mix(sbuSlope,sbuWalk.slope*mat2(.9874,.1582,-.1582,.9874)*1.15,sbuPath);
    sbuSlope=mix(sbuSlope,sbuGrassNormal*.994,sbuTurf);
    sbuRough=mix(sbuRough,sbuRoad.rough,sbuAsphalt);
    sbuRough=mix(sbuRough,sbuWalk.rough-.076,sbuPath);
    sbuRough=mix(sbuRough,.102+mix(sbuGa.rough,sbuGb.rough,sbuPatch),sbuTurf);
  `;
  const sod=grass+`
    float lawnWear=smoothstep(.32,.92,sbuNoise(sbuXZ*.44+vec2(9.,2.))*.5+sbuNoise(sbuXZ*.128)*.5);
    float row=.5+.5*cos(dot(sbuXZ,vec2(1.64,.27)));
    sbuColor=sbuBase*sbuLawn*mix(vec3(.75,.88,.86), vec3(1.28,1.01,.89),lawnWear)*(.89+.095*row);
    sbuSlope=sbuGrassNormal*.76;
    sbuRough=.11+mix(sbuGa.rough,sbuGb.rough,sbuPatch);
  `;
  const plaza=`
    SbuSurface sbuFine=sbu_cement(sbuXZ/2.5);
    float sbuRed=smoothstep(.14,.41,(sbuBase.r-sbuBase.g)/max(.045,sbuBase.r));
    float sbuH=sbuHex(sbuXZ);
    float sbuFoot=length(fwidth(sbuXZ));
    float sbuSeams=(1.-sbuRed)*(1.-smoothstep(.013,.071,sbuFoot));
    float sbuRim=1.-smoothstep(.001,.009+sbuFoot*.21,sbuH);
    const vec2 sbuO=vec2(.001,0.);
    vec2 sbuBevel=vec2(sbuHex(sbuXZ+sbuO)-sbuHex(sbuXZ-sbuO),sbuHex(sbuXZ+sbuO.yx)-sbuHex(sbuXZ-sbuO.yx))/.002;
    sbuColor=sbuBase*mix(vec3(1.),clamp(sbuFine.color,vec3(.072),vec3(2.44)),.88)
      *(.89+.077*sbuLarge)*(1.-.37*sbuRim*sbuSeams);
    sbuSlope=sbuFine.slope*1.09-sbuBevel*sbuRim*sbuSeams*.45;
    sbuRough=sbuFine.rough+.104*sbuRim;
  `;
  // The cascade uses a local 6.22 m tile with 26 staggered columns
  // and 22 rows. Work in its own UVs so the bevel meets the printed joint.
  const promenade=`
    sbuUV=vMapUv*6.22;
    vec2 hexUV=vMapUv*vec2(1.5*.156*26.,1.73205081*.156*22.);
    SbuSurface mineral=sbu_cement(sbuUV/2.5);
    float footprint=length(fwidth(hexUV));
    float radius=sbuHex(hexUV);
    float resolve=1.-smoothstep(.011,.077,footprint);
    float rim=(1.-smoothstep(.0007,.008+footprint*.23,radius))*resolve;
    const vec2 e=vec2(.001,0.);
    vec2 grad=vec2(sbuHex(hexUV+e)-sbuHex(hexUV-e),sbuHex(hexUV+e.yx)-sbuHex(hexUV-e.yx))/.002;
    float occlusion=1.-.41*rim;
    float damp=1.-smoothstep(1.03,1.83,abs(sbuPosition.z));
    sbuColor=sbuBase*mix(vec3(1.),clamp(mineral.color,.10,2.42),.88)
      *(.923+.095*sbuLarge-.06*damp)*occlusion;
    sbuSlope=mineral.slope*1.12-grad*rim*.47;
    sbuRough=mineral.rough+.094*rim-.061*damp;
  `;
  const terracotta=`
    SbuSurface clay=sbu_cement(sbuXZ/.94);
    sbuColor=sbuBase*mix(vec3(1.),clamp(clay.color,.33,1.76),.62)*(.944+.088*sbuLarge);
    sbuSlope=clay.slope*.92;
    sbuRough=.45+.41*clay.rough;
  `;
  const walk=`
    SbuSurface sbuFine=sbu_cement(sbuXZ/2.5);
    vec2 sbuCell=fract(sbuXZ*vec2(3.35,5.75));
    sbuCell.y=fract(sbuCell.y-.5*mod(floor(sbuXZ.x*3.35),2.));
    vec2 sbuGap=min(sbuCell,1.-sbuCell);
    float sbuJoint=(1.-smoothstep(.0,.063,min(sbuGap.x,sbuGap.y)))*
      (1.-smoothstep(.012,.053,length(fwidth(sbuXZ))));
    sbuColor=sbuBase*mix(vec3(1.),sbuFine.color,.86)*(.89+.084*sbuLarge)*(1.-.31*sbuJoint);
    sbuSlope=sbuFine.slope*1.09;
    sbuRough=sbuFine.rough+.094*sbuJoint;
  `;
  const stone=`
    // Derive the geometric normal from positions. LatheGeometry has smoothed
    // normals, which otherwise switch projections in the middle of a polygon.
    vec3 sbuN=abs(normalize(cross(dFdx(sbuPosition),dFdy(sbuPosition))));
    float sbuRadius=length(sbuPosition.xz);
    sbuUV=sbuN.y>.69?sbuXZ:vec2(atan(sbuPosition.z,sbuPosition.x)*sbuRadius,sbuPosition.y);
    sbuUV/=vec2(.568,.865);
    SbuSurface sbuSlab=sbu_stone(sbuUV);
    float sbuWet=1.-smoothstep(.14,.64,sbuPosition.y);
    float sbuLichen=sbuNoise(sbuUV*7.16+.434)*.63+sbuNoise(sbuUV*28.3)*.37;
    float sbuNicks=sbuNoise(sbuUV*118.493)*.81+sbuNoise(sbuUV*57.856)*.19;
    vec3 sbuGraniteTint=mix(vec3(.798,.819,.854),vec3(.55,.635,.697),sbuWet);
    sbuColor=vColor.rgb*sbuGraniteTint*mix(vec3(1.),clamp(sbuSlab.color,vec3(.041),vec3(2.97)),.90);
    sbuSlope=sbuSlab.slope*(1.-2.*mod(floor(sbuUV),2.))*1.67;
    sbuColor*=.723+.392*sbuLichen+(.157+sbuDetail*.129)*sbuNicks;
    sbuColor*=1.-.271*smoothstep(.652,.938,sbuLichen)*smoothstep(.049,.71,sbuWet);
    sbuRough=.55+2.76*(sbuSlab.rough-.9)-.197*sbuWet+.124*(sbuNicks-.51);
  `;
  const stoneDetails=`
    vec3 sbuN=abs(sbuShapeNormal);
    sbuUV=sbuN.y>.66?sbuXZ:(sbuN.x>sbuN.z?sbuPosition.zy:sbuPosition.xy);
    vec2 sbuGraniteUV=sbuUV/vec2(.568,.865);
    SbuSurface sbuSlab=sbu_stone(sbuGraniteUV);
    SbuSurface sbuSand=sbu_cement(sbuUV/2.5);
    // Neutral granite coping, warm red clay inserts, and ochre or green
    // plantings share a draw call. Only the hardscape receives these maps.
    float sbuNeutral=smoothstep(.12,.27,sbuBase.b);
    float sbuClay=(1.-sbuNeutral)*smoothstep(.12,.20,sbuBase.r)*(1.-smoothstep(.10,.16,sbuBase.g));
    float sbuUsed=max(sbuNeutral,sbuClay);
    vec3 sbuMineral=mix(sbuSand.color,sbuSlab.color,sbuNeutral*.69);
    sbuColor=sbuBase*mix(vec3(1.),clamp(sbuMineral*.876,vec3(.1),vec3(2.25)),sbuUsed);
    vec2 sbuStoneSlope=sbuSlab.slope*(1.-2.*mod(floor(sbuGraniteUV),2.));
    sbuSlope=mix(sbuSand.slope,sbuStoneSlope*1.55,sbuNeutral*.68)*sbuUsed;
    sbuRough=mix(sbuRough,mix(sbuSand.rough,sbuSlab.rough-.22,sbuNeutral),sbuUsed);
  `;
  const ending=`
    diffuseColor.rgb=mix(sbuBase,sbuColor,sbuShow);
    roughnessFactor=mix(roughnessFactor,clamp(sbuRough,.20,.985),sbuShow);
    normal=sbuPerturb(normal,sbuUV,sbuSlope*sbuDetail*sbuShow);
  `;
  const changed=[];
  function attach(material,key,keys,code){
    const base=material.onBeforeCompile,programKey=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
      base.call(this,shader,renderer);
      shader.uniforms.sbuShow=active;
      for(const k of keys){
        shader.uniforms['sbuAlbedo'+k]={value:sets[k].diffuse};
        shader.uniforms['sbuData'+k]={value:sets[k].physical};
      }
      shader.vertexShader='varying vec3 sbuPosition; varying vec3 sbuShapeNormal;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsbuPosition=position; sbuShapeNormal=normal;');
      // Suppress the old generic grid when the metric slab maps are active.
      if(key==='campus')shader.fragmentShader=shader.fragmentShader.replace('-paving*.22','-(1.-sbuShow)*paving*.22');
      shader.fragmentShader=shader.fragmentShader.replace('void main() {',core+keys.map(sample).join('\n')+'\nvoid main() {').replace(
        '#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+setup+code+ending);
    };
    material.customProgramCacheKey=()=>programKey+'|SBU physical v1 '+key;
    material.needsUpdate=true;
    changed.push(material.name);
  }
  attach(D.earth,'campus',['grass','sidewalk','road'],terrain);
  const seen=new Set();
  civic.traverse(o=>{
    const m=o.material;
    if((m?.name==='Stone and timber'||m?.name?.startsWith('Dressed curb'))&&/^(The Brook|Staller Steps)/.test(o.parent?.name)){
      const unique=m.clone();unique.name=o.parent.name+' • hardscape';
      o.material=unique;
      attach(unique,'hardscape',['stone','cement'],stoneDetails);
      return;
    }
    if(!m||seen.has(m))return;
    seen.add(m);
    if(m.name==='Plaza • hexagonal pavers')attach(m,'plaza',['cement'],plaza);
    if(m.name==='Granite • flamed face')attach(m,'stone',['stone'],stone);
    if(m.name==='Walk • hex-set granite')attach(m,'promenade',['cement'],promenade);
    if(m.name==='Terracotta • paver soldier course')attach(m,'inlay',['cement'],terracotta);
    if(m.name==='Walk • concrete setts')attach(m,'brook',['cement'],walk);
    if(m.name==='Terraced sod')attach(m,'sod',['grass'],sod);
  });
  D.surfaceSuite={intensity:active,changed};return D.surfaceSuite;
}
