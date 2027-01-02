/* White-tailed deer. The source mesh and maps are from Mint (CC0).
 * https://mint.gg/free-3d-models/white-tailed-doe
 * New proportions, four-foot rig, ears, jaw, grazing and terrain solving.
 * The small binary is built by production/bake-deer.cjs.
 */
'use strict';
async function whiteTailGeometry(T,retry=false){
 const src=window.phoneHD?phoneHD.asset(mobileCatalogue.auxiliary.deer):'tour/fauna/whitetail.bin?v=grove1';
 const result=await fetch(src,retry?{cache:'reload'}:{});
 if(!result.ok)throw Error('White-tail '+result.status);
 const data=await result.arrayBuffer(),[signature,n,count,paint,bump]=new Uint32Array(data,0,5);
 const start=20+n*16+count*2;
 if(signature!==0x31425457||start+paint+bump!==data.byteLength)throw Error('Invalid white-tail mesh');
 async function texture(at,length,type,color){
   const link=URL.createObjectURL(new Blob([new Uint8Array(data,at,length)],{type}));
   try{
     const m=await new T.TextureLoader().loadAsync(link);
     m.flipY=false;if(color)m.colorSpace=T.SRGBColorSpace;
     m.anisotropy=4;return m
   }finally{URL.revokeObjectURL(link)}
 }
 const [map,normalMap]=await Promise.all([texture(start,paint,'image/jpeg',true),texture(start+paint,bump,'image/webp',false)]);
 const raw=new Int16Array(data,20,n*3),norm=new Int16Array(data,20+n*6,n*3);
 const uv=new Uint16Array(data,20+n*12,n*2),indices=new Uint16Array(data,20+n*16,count);
 const xyz=new Float32Array(n*3),bones=new Uint8Array(n*4),blend=new Float32Array(n*4);
 const clamp=v=>Math.max(0,Math.min(1,v));
 const curve=x=>{x=clamp(x);return x*x*(3-2*x)};
 const weights=(i,a,b,t)=>{
   bones[i*4]=a;bones[4*i+1]=b;
   blend[i*4]=1-t;blend[i*4+1]=t
 };
 const socks=[[],[],[],[]],iris=[[],[]],mouth=[];
 // Rest space is Y up, forward along +Z. Split the neck bend into
 // successive arcs to preserve volume when the muzzle reaches the lawn.
 for(let i=0;i<n;i++){
   let x=raw[3*i]/32767,y=raw[3*i+1]/32767,z=raw[3*i+2]/32767;
   const side=Number(x>0),r=Math.abs(x);
   const h=y<-.245?.455+(y+.245)*(.455/.70835):.7+y;
   const tip=curve((r-.094)/.062)*curve((y-.66)/.077);
   const rise=(.133-y)/.226,at=(z-.239)/.246,under=(y+.306)/.166;
   const chest=curve(at)*curve(rise)*curve(under);
   if(z<-.575&&y>.125){
     const q=curve((-z-.54+.33*(y-.26))/.17);
     // Shorten the raised flag, exposing the white underside only on a flick.
     z+=.288*(-.6-z)*q;
     y-=.286*(y-.237)*q;
     x*=1-.161*q;
     weights(i,0,10,q)
   }else if(z>.4&&y>.604&&tip>0){
     weights(i,6,7+side,tip)
   }else if(z>.74&&y<.58&&y>.35){
     const t=curve((z-.746)/.08)*curve((.58-y)/.037);
     weights(i,6,9,t);
     if(z>.827&&y<.559)mouth.push(i)
   }else if(z>.033&&y>-.042){
     // Oblique sections distribute the reach across the withers. The
     // underside of the throat rolls forward sooner than the mane does.
     const Y=h+.054*chest,Z=z-.075*chest;
     const chestLine=Y+1.055*(Z-.497),jawLine=Y+.556*(Z-.655);
     const along=chestLine+(jawLine-chestLine)*curve((Y+.422*(Z-.54)-.793)/.438)-.674;
     const w=Math.min(7,Math.max(-1,along/.089));
     const k=Math.floor(w),u=w-k,v=1-u,off=i*4;
     for(let j=0;j<4;j++)bones[off+j]=Math.max(0,Math.min(6,k+j-1));
     blend[off]=v*v*v/6;blend[off+1]=(4-6*u*u+3*u*u*u)/6;
     blend[off+2]=(4-6*v*v+3*v*v*v)/6;blend[off+3]=u*u*u/6;
     if(z>.648&&z<.746&&y>.649&&y<.716&&r>.055)iris[side].push(i)
   }else if(y<.075&&(z>.011||z<-.265)){
     const front=z>0,l=(front?0:2)+side,b=11+l*3;
     const socket=front?.668:.749,knee=front?.342:.353;
     const lateral=curve((r-.037)/.071);
     const under=front?curve((z-.004)/.118)*curve((.536-z)/.179):curve((-.269-z)/.125);
     const leg=Math.max(lateral*under,curve((-y-.18)/.10))*curve((.024-y)/.276);
     if(h<.145)weights(i,b+1,b+2,curve((.141-h)/.081));
     else if(h<knee+.105)weights(i,b,b+1,curve((knee+.094-h)/.172));
     else weights(i,0,b,leg);
     if(h<.026)socks[l].push(i)
   }else weights(i,0,0,0);
   // Blend the shin compression at the upper joint; don't shorten the toes.
   const foot=h<.119?.119+(h-.119)*(1+.183*curve(h/.12)):h;
   const u=z<-.59&&y>.137?.7+y:foot;
   // Tuck the lower breastbone into the chest, preserving both shoulder
   // sockets and the front knees. Fade through the shoulder to the neck.
   if(chest){
     // Inverse-transpose of the breast adjustment. Preserve the source
     // shading normals at UV boundaries instead of welding the seams.
     const slope=t=>t>0&&t<1?6*t*(1-t):0;
     const dy=curve(at)*(slope(under)*curve(rise)/.166-slope(rise)*curve(under)/.226);
     const dz=slope(at)*curve(rise)*curve(under)/.246;
     const a=norm[i*3],b=norm[i*3+1],c=norm[i*3+2];
     const gain=(.054*b-.075*c)/(1+.054*dy-.075*dz);
     const n1=b-gain*dy,n2=c-gain*dz,s=32767/Math.hypot(a,n1,n2);
     norm.set([a*s,n1*s,n2*s],i*3)
   }
   xyz.set([x,u+.054*chest,z-.075*chest],3*i)
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
 geometry.setAttribute('normal',new T.BufferAttribute(norm,3,true));
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2,true));
 geometry.setAttribute('skinIndex',new T.BufferAttribute(bones,4));
 geometry.setAttribute('skinWeight',new T.BufferAttribute(blend,4));
 geometry.setIndex(new T.BufferAttribute(indices,1));
 geometry.name='White-tail • autumn coat';
 geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.72,.1),1.65);
 return {map,normalMap,geometry,socks,iris,mouth}
}
function whiteTailCoat(T,g,youth){
 const coat=new T.MeshStandardMaterial({map:g.map,normalMap:g.normalMap,
   normalScale:new T.Vector2(.184,.184),roughness:.872,color:youth?0xffefdd:0xf5ede9});
 coat.name=youth?'White-tail • younger coat':'White-tail • doe';
 coat.onBeforeCompile=shader=>{
   shader.uniforms.coatAge={value:youth?1:0};
   shader.vertexShader='varying vec3 furP;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfurP=position;');
   shader.fragmentShader=`varying vec3 furP;\nuniform float coatAge;
     float coatFiber(vec2 p){
       vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
       h+=dot(h,h.yzx+33.33);
       return fract((h.x+h.y)*h.z)-.5;
     }
     float coatShade(vec2 p){
       vec2 u=fract(p),i=floor(p);
       u=u*u*(3.-2.*u);
       return mix(mix(coatFiber(i),coatFiber(i+vec2(1.,0.)),u.x),
                  mix(coatFiber(i+vec2(0.,1.)),coatFiber(i+vec2(1.)),u.x),u.y);
     }
     float coatTufts(vec2 st){
       vec2 p=st*vec2(94.,728.);
       float fade=1.-smoothstep(1.34,7.4,length(fwidth(p)));
       vec2 u=fract(p),i=floor(p);
       u=u*u*(3.-2.*u);
       float a=mix(coatFiber(i),coatFiber(i+vec2(1.,0.)),u.x);
       float b=mix(coatFiber(i+vec2(0.,1.)),coatFiber(i+vec2(1.)),u.x);
       float h=coatFiber(floor(st*vec2(139.,1377.)+vec2(47.1,93.2)));
       return fade*(.78*mix(a,b,u.y)+fade*.31*h);
     }
   `+shader.fragmentShader
     .replace('#include <map_fragment>', `
       vec4 hairs=texture2D(map,vMapUv,1.12);
       diffuseColor*=hairs;
     `)
     .replace('#include <color_fragment>',`
     #include <color_fragment>
     // Two interleaved lengths of hair. Along the flanks the guard hairs
     // run toward the tail. On the throat they lie down toward the chest.
     float shoulder=smoothstep(.03,.58,furP.z);
     float throat=shoulder*(1.-smoothstep(1.15,1.36,furP.y));
     float face=smoothstep(1.11,1.32,furP.y);
     float side=abs(furP.x);
     vec2 flank=vec2(furP.z+.12*furP.y,furP.y+side*.42+
       mix(.097,.534,face)*furP.z+.061*sin(furP.z*6.7+2.7*furP.y));
     vec2 neck=vec2(furP.y-.12*side,furP.z+side*.62-.46*furP.y);
     flank.y+=.0023*sin(73.*flank.x+163.*flank.y)+.0059*sin(28.*flank.x+7.*flank.y);
     neck.y+=.0026*sin(83.*neck.x+66.*neck.y)+.0048*sin(24.*neck.x+9.*neck.y);
     // Keep the undertones on the rest mesh as the neck turns. Larger
     // patches are distinct on each flank and between the two coats.
     vec2 patchID=vec2(furP.x*.81+coatAge*27.3,37.08*coatAge);
     vec2 under=flank+patchID;
     float tone=coatShade(under*vec2(6.3,12.7));
     float lead=coatShade((under+tone*.013)*vec2(18.,41.));
     float clump=coatShade((under+.005*lead)*vec2(39.,112.));
     float tufts=mix(.55*tone+.34*lead+.31*clump,coatShade((neck+patchID)*vec2(26.,54.))*.53,throat);
     float tails=coatTufts(flank);
     float hair=mix(tails,coatTufts(neck),throat);
     vec3 lightCoat=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.855,.875,.891));
     float mid=smoothstep(.002,.034,diffuseColor.r)*(1.-smoothstep(.37,.76,diffuseColor.r));
     diffuseColor.rgb=mix(diffuseColor.rgb,lightCoat*vec3(1.35,1.43,1.57),mid);
     float foot=smoothstep(.032,.36,furP.y);
     diffuseColor.rgb*=mix(.58,1.058,foot)+vec3(.071,.037,.034)*(.92-.51*shoulder);
     float belly=(1.-smoothstep(.52,.786,furP.y))*(1.-smoothstep(.016,.156,side));
     diffuseColor.rgb*=1.-.24*belly;
     float bib=smoothstep(.18,.31,furP.z)*(1.-smoothstep(.632,.778,furP.y));
     float seam=smoothstep(.032,.231,diffuseColor.g);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.218,.111,.067),bib*(.327+.642*seam));
     diffuseColor.rgb*=1.+hair*(.52+.157*face)*smoothstep(.006,.046,diffuseColor.r);
     // Broad shadows of the guard coat, a narrow darker ridge along
     // the spine and a warmer, shorter coat below the shoulder.
     float coarse=mid*smoothstep(.29,.64,furP.y)*(1.-.62*face);
     float ridge=smoothstep(.849,.986,furP.y)*(1.-smoothstep(.017,.124,side+tone*.036))*
       (1.-smoothstep(.14,.44,furP.z));
     float flanks=smoothstep(.45,.625,furP.y)*(1.-smoothstep(.721,1.026,furP.y))*
       smoothstep(.05,.138,side)*(1.-smoothstep(.19,.54,furP.z));
     vec3 tint=mix(vec3(1.022,1.026,1.034),vec3(1.115,1.018,.954),coatAge);
     tint+=vec3(.119,.034,-.034)*flanks+vec3(.079,.019,-.027)*tone;
     tint*=1.+.376*tufts-.258*ridge;
     diffuseColor.rgb*=mix(vec3(1.),tint,coarse);
     // Dark, tapering meeting line of the lips in bind space. Its position
     // therefore follows the lateral chewing motion and jaw opening.
     float lipU=smoothstep(.772,.801,furP.z)*(1.-smoothstep(.868,.884,furP.z));
     float lipY=1.2578+.007*smoothstep(.835,.88,furP.z)+.0014*(1.-smoothstep(.771,.811,furP.z));
     float lipD=abs(furP.y-lipY);
     float lip=lipU*(1.-smoothstep(.00035,.00258+fwidth(furP.y)*.43,lipD));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.006,.004),lip*.72);
     float muzzle=1.-smoothstep(.02,.092,length((furP-vec3(0.,1.30,.87))*vec3(.83,1.6,.86)));
     `)
      .replace('#include <opaque_fragment>',`
        // Soft, grazing reflection over fur. Keep polished eyes, nose and
        // hooves outside the lobe. Use incident light, so it falls at dusk.
        float rim=max(0.,1.-saturate(dot(normalize(vViewPosition),normal)));
        outgoingLight+=reflectedLight.indirectDiffuse*rim*rim*(.59+.39*hair)*coarse;
        #include <opaque_fragment>
      `)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.35,muzzle);')
 };
 return coat
}

function whiteTailActor(T,D,asset,material,size,phase){
 const V=(x,y,z)=>new T.Vector3(x,y,z),m=asset.geometry;
 const root=new T.Group();root.name='White-tail • foraging';
 const mesh=new T.SkinnedMesh(m,material);
 const bones=Array.from({length:23},()=>new T.Bone());
 const skin=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));
 mesh.bindMode='detached';mesh.bind(skin,new T.Matrix4());
 mesh.boundingSphere=m.boundingSphere.clone();mesh.castShadow=mesh.receiveShadow=true;
 mesh.name='White-tail • articulated hide';
 const detail=deerFeatures(T);root.add(detail);
 root.add(mesh);root.scale.setScalar(size);
 const temp=V(),delta=V(),end=V(),q=new T.Quaternion(),r=new T.Quaternion(),u=new T.Quaternion(),headQ=new T.Quaternion();
 const angle=new T.Euler(0,0,0,'YXZ'),one=V(1,1,1),origin=V(0,.699,.331),poll=V(0,1.324,.608);
 const jaw=V(0,1.274,.719),tail=V(0,.944,-.588),ear=[V(-.092,1.398,.56),V(.092,1.398,.56)];
 // Polynomial fit to the neck frames from production/fit-neck.py.
 // Each row holds neutral Y, Z and pitch, followed by four joint corrections.
 const sections=[
   [0.85,0.46,0.0,-0.06341,0.02347,0.26912,0.02502,0.0205,0.06176,-0.10794,-0.0548,-0.347,0.04693,0.01458,0.28102],
   [0.9,0.496,0.0,-0.09273,0.15663,0.61805,-0.17545,-0.19693,0.34529,0.1301,0.11223,-0.64176,-0.04824,-0.03627,0.21647],
   [0.959,0.523,0.0,-0.16522,0.20186,1.0915,-0.00645,-0.08758,0.33527,-0.10408,-0.11478,-1.50397,0.02958,0.05404,0.82702],
   [1.044,0.538,0.0,-0.24748,0.53283,1.15863,-0.46121,-0.47375,0.61039,0.43776,-0.06977,-0.39164,-0.17573,0.07895,-0.3846],
   [1.123,0.56,0.0,-0.8162,0.60522,1.11866,0.60491,-0.44498,3.16514,-0.69255,-0.03021,-5.08621,0.2443,-0.04526,2.31209],
   [1.324,0.608,0.0,-0.69923,1.27059,1.209,-1.03599,-1.4689,0.0,1.01714,0.55461,-0.0,-0.31513,-0.14904,0.0]
 ];
 const curveAt=(row,k,g)=>row[k]+g*(row[3+k]+g*(row[6+k]+g*(row[9+k]+g*row[12+k])));
 const limbs=sections.map(([y,z])=>V(0,y,z));

 const skull=V(),body=V(),place=V(),hooves=Array.from({length:4},()=>V());
 const {min,max,hypot,sin,cos,atan2,sqrt,PI}=Math;
 const clamp=(x,a=0,b=1)=>min(b,max(a,x));
 const curve=t=>{t=clamp(t);return t*t*(3-2*t)};
 function set(i,from,to,rot){
   temp.copy(from).applyQuaternion(rot).negate().add(to);
   bones[i].matrixWorld.compose(temp,rot,one)
 }
 // Four two-link inverse-kinematic chains with independently timed steps.
 // The hoof follows the inclination of the ground under its toe and heel.
 const legs=hooves.map((_,i)=>{
   const sign=i%2?1:-1,front=i<2;
   const x=front?.119:.148;
   const A=V(sign*x,front?.668:.749,front?.21:-.426);
   const B=V(sign*x,front?.336:.353,front?.218:-.628);
   const C=V(sign*x,front?.067:.067,front?.254:-.557);
   return {A,B,C,sign,front,up:A.distanceTo(B),low:B.distanceTo(C),
     a0:atan2(B.z-A.z,B.y-A.y),a1:atan2(C.z-B.z,C.y-B.y),pa:V(),pb:V(),pc:V()}
 });
 const step=(x,start)=>curve((x-start)/.65)-curve((x-start-9.48)/.85);
 const soft=x=>{const u=clamp(x);return u*u*u*(10+u*(6*u-15))};
 const omega=new T.Quaternion();
 const floor=(x,z)=>D.outdoorY(x,z);
 const aim=V();
 function update(x,z,yaw,time,curious,mode){
   const tx=sin(yaw),tz=cos(yaw),t=time+phase;
   const cycle=19.67+1.64*sin(phase*1.68),seg=(t%cycle+cycle)%cycle;
   const bite=sin(t*5.7+.45*sin(t*2.1));
   // Blend a spontaneous glance with curiosity. Neither the start of an
   // approach nor the instant the two responses meet should snap the head.
   const glance=soft((seg-10.52)/1.69)*(1-soft((seg-15.47)/2.23));
   const see=mode??(1-(1-glance)*(1-curve(curious)));
   const forage=1-see;
   const advance=.183*(step(seg,4.05)+step(seg,4.79))*.5-.088;
   x+=tx*size*advance;z+=tz*size*advance;
   const y=floor(x,z);
   root.position.set(x,y,z);root.rotation.y=yaw;
   const terrain=(X,Z)=>(floor(x+size*(tz*X+tx*Z),z+size*(-tx*X+tz*Z))-y)/size;
   const grade=clamp((terrain(0,-.6)-terrain(0,.25))/.85,-.116,.116);
   const trunk=.003+.090*forage+grade;
   body.set(.008*sin(t*.97),.702-.003*forage+.0028*sin(t*2.8),-.138);
   omega.setFromEuler(angle.set(trunk,0,.009*sin(t*.8)));
   place.set(0,.7,-.138);set(0,place,body,omega);
   const spine=bones[0].matrixWorld;
   const gaze=t=>.154*sin(.72*t+1.17)+.072*cos(t*1.152)+see*(.345*sin(t*.862)+.186*cos(t*1.51));
   // The head leads a turn. The shoulder follows by a fraction, keeping
   // the poll and the throat directly behind the skull during a look.
   const pitch=1.209*forage+see*(.039*sin(t*2.84)-.02)+.027*bite*forage;
   const az=gaze(t),heading=.71*gaze(t-.115);
   headQ.setFromEuler(angle.set(pitch,az+.085*sin(t*1.93)*forage,.035*sin(t*1.45)+.017));
   const muzzle=delta.set(0,-.069,.268).applyQuaternion(headQ);
   const base=end.copy(origin).applyMatrix4(spine);
   const length=origin.distanceTo(poll),offset=atan2(poll.z-origin.z,poll.y-origin.y);
   const grazingY=terrain(muzzle.x+.59*sin(heading),base.z+muzzle.z+.59*cos(heading)-.094)+.016-.007*bite;
   const drop=Math.acos(clamp((grazingY-base.y-muzzle.y)/length,-.98,.95))-offset;
   const alertPitch=.026+.061*sin(t*.743);
   const angleNeck=drop*forage+alertPitch*see;
   r.setFromEuler(angle.set(angleNeck,heading,0));
   skull.copy(poll).sub(origin).applyQuaternion(r).add(base);
   skull.z-=forage*(.094+.060*see);
   const correctionY=skull.y-curveAt(sections[5],0,forage);
   const correctionZ=skull.z-curveAt(sections[5],1,forage);
   const neutral=.093*forage,ct=cos(neutral),sn=sin(neutral);
   for(let i=1;i<=5;i++){
     const f=i/6,weight=curve(f),row=sections[i-1];
     const ref=limbs[i-1],p=delta;
     place.copy(ref).applyMatrix4(spine);
     const offsetY=place.y-(.7-.003*forage+(ref.y-.7)*ct-(ref.z+.138)*sn);
     const offsetZ=place.z-(-.138+(ref.y-.7)*sn+(ref.z+.138)*ct);
     p.set(place.x*(1-weight)+skull.x*weight,
       curveAt(row,0,forage)+(1-weight)*offsetY+weight*correctionY,
       curveAt(row,1,forage)+(1-weight)*offsetZ+weight*correctionZ);
     const tilt=curveAt(row,2,forage)+(trunk-neutral)*(1-weight)+alertPitch*see*weight;
     q.setFromEuler(angle.set(tilt,heading*weight,.01*(1-f)*sin(t*.8)));
     set(i,ref,p,q)
   }
   set(6,poll,skull,headQ);
   for(let i=0;i<2;i++){
     const sign=i?1:-1,beat=sin(1.91*t+i*5.32);
     const flick=.39*Math.pow(max(0,beat),18)*sin(27*t+i);
     r.setFromEuler(angle.set(-.27+.186*beat+flick,(.27*sin(t*.837+i*1.93)-.244*forage)*sign,.16*forage*sign-.044*cos(t*2.19+i)));
     u.copy(headQ).multiply(r);
     place.copy(ear[i]).applyMatrix4(bones[6].matrixWorld);
     set(7+i,ear[i],place,u)
   }
   place.copy(jaw).applyMatrix4(bones[6].matrixWorld);
   const chew=.5+.5*sin(t*8.6+sin(2.43*t));
   r.setFromEuler(angle.set((.02+.074*chew)*(.36+.64*forage),.029*sin(t*8.6),0));
   set(9,jaw,place,u.copy(headQ).multiply(r));
   const wave=Math.pow(max(0,sin(.914*t+.42)),15);
   r.setFromEuler(angle.set(-1.79+.41*wave+.055*sin(t*3.06),wave*.62*sin(t*17),.054*cos(t*1.82)));
   place.copy(tail).applyMatrix4(spine);set(10,tail,place,u.copy(omega).multiply(r));
   for(let i=0;i<4;i++){
     const l=legs[i],{A,B,C,pa,pb,pc,sign,front}=l;
     const id=11+i*3;
     const shift=step(seg,3.61+[.52,1.53,1.06,.06][i]);
     const dz=.183*shift-.088-advance;
     const swing=sin(PI*shift);
     pa.copy(A).applyMatrix4(spine);
     const toe=C.z+(front?.077:-.031)*sign+dz;
     const xx=C.x+.019*sign;
     const toeY=terrain(xx,toe+.068),heelY=terrain(xx,toe-.035);
     const tilt=clamp(atan2(heelY-toeY,.103),-.18,.18);
     const h=.067+heelY+.001+.041*swing;
     pc.set(xx,h,toe);
     // The small lateral opening at the shoulder is solved before the knee.
     const gap=pa.distanceTo(pc),line=delta.copy(pc).sub(pa).normalize();
     const along=(l.up*l.up+gap*gap-l.low*l.low)/(2*gap);
     const lift=min(front?.039:.158,sqrt(max(.000001,l.up*l.up-along*along)));
     temp.set(sign*.091,0,front?1:-1);
     temp.addScaledVector(line,-temp.dot(line)).normalize();
     pb.copy(pa).addScaledVector(line,along).addScaledVector(temp,lift);
     r.setFromUnitVectors(delta.copy(B).sub(A).normalize(),end.copy(pb).sub(pa).normalize());set(id,A,pa,r);
     r.setFromUnitVectors(delta.copy(C).sub(B).normalize(),end.copy(pc).sub(pb).normalize());set(id+1,B,pb,r);
     r.setFromEuler(angle.set(tilt-.05*swing,.076*sign,0));set(id+2,C,pc,r);
     hooves[i].copy(pc)
   }
   aim.copy(skull).addScaledVector(temp.set(0,-.032,.112).applyQuaternion(headQ),1);
   const lid=(t+.371*sin(t*.39))%(4.69+1.18*sin(phase));
   detail.morphTargetInfluences[0]=curve((lid-.18)/.085)*(1-curve((lid-.291)/.118));
   detail.matrix.copy(bones[6].matrixWorld);detail.matrixWorldNeedsUpdate=true;
   root.updateMatrixWorld(true);
   aim.applyMatrix4(root.matrixWorld);
   return see
 }
 return {root,mesh,aim,bones,hooves,update,size,detail}
}


// Head stays rigid while the neck bends. Place the cornea and the bare
// edges of the tearduct and nostril on the local facial tangents.
function deerFeatures(T){
 const p=[],t=[],c=[],lids=[],v=new T.Vector3(),base=new T.Vector3(),out=new T.Vector3();
 const across=new T.Vector3(),up=new T.Vector3(),col=new T.Color();
 const {sin,cos,PI}=Math;
 for(let side of [-1,1]){
   for(let piece of [0,1]){
     if(!piece){
       base.set(.0907*side,1.391,.698);out.set(.827*side,.131,.547)
     }else{
       base.set(.031*side,1.303,.8792);out.set(.655*side,.061,.754)
     }
     out.normalize();across.set(-out.z*side,0,out.x*side).normalize();
     up.crossVectors(across,out).normalize().multiplyScalar(side);
     const cols=36;
     const rings=!piece?[
       [0,.0098,0x0e0907],[.264,.0096,0x0d0907],[.322,.0091,0x241913],[.56,.0082,0x472b19],
       [.741,.0069,0x27170e],[.836,.0057,0x100c0b],[.949,.0036,0x130b07],
       [1.007,.003,0x20130e],[1.073,.0033,0x513928],[1.187,.0011,0x78543c],[1.53,-.0082,0x957253]
     ]:[[0,.0012,0x0b0707],[.65,.0017,0x090605],[.755,.0037,0x190f0f],[.93,.004,0x2c2523],[1.383,-.004,0x2a2220]];
     for(let j=0;j<rings.length;j++){
       const [r,d,color]=rings[j];
       for(let i=0;i<=cols;i++){
         const a=i*2*PI/cols,x=cos(a)*r,y=sin(a)*r;
         const h=piece?.0073:.0127;
         const height=y*h*(1-.27*Math.abs(x))*(j<=2&&piece===0?.56:1);
         const dx=x*(piece?.0107:.021);
         v.copy(base).addScaledVector(out,d-.0028*x*x)
           .addScaledVector(across,dx).addScaledVector(up,height-dx*(piece?.351:.107));
         col.set(color);
         if(!piece&&j<7){
           const sky=(.5+.5*Math.tanh(11*(y+.22*x-.23)))*(.5+.5*sin(8*x+1.3));
           col.r+=sky*.034;col.g+=sky*.069;col.b+=sky*.101;
           const point=Math.exp(-((x-.214)**2+(y-.214)**2)*83);
           col.r+=point*.68;col.g+=point*.78;col.b+=point*.89
         }
         const k=p.length/3;p.push(v.x,v.y,v.z);c.push(col.r,col.g,col.b);
         if(i&&j){const a=k-cols-2;t.push(a,a+1,k,a,k,k-1)}
       }
     }
     if(!piece){
       // The upper lid follows the corneal curve. Only the seam is visible
       // at rest. One blend shape uncovers the coloured lid as the eye shuts.
       const rows=9,N=24,hinge=p.length/3;
       for(let j=0;j<=rows;j++)for(let i=0;i<=N;i++){
         const k=hinge+j*(N+1)+i,x=(i/N*2-1)*1.037;
         const arc=Math.sqrt(Math.max(0,1.08-x*x))*(1-.267*Math.abs(x)),dx=x*.021;
         const skin=(y,raise)=>{
           const d=.0117-.0059*x*x-.00586*y*y+raise;
           v.copy(base).addScaledVector(out,d).addScaledVector(across,dx)
             .addScaledVector(up,y*.0127-dx*.107);
           return [v.x,v.y,v.z]
         };
         const start=skin(arc*(1.15-.148*j/rows),-.0006*(1-j/rows));
         const stop=skin(arc*(1.15-2.19*j/rows),.00084);
         p.push(...start);lids.push([k,...stop]);
         col.set(j===rows?0x211409:j===rows-1?0x361c11:0x54392d).multiplyScalar(.75+.20*sin(i*2.051+1.17*j)+.36*Math.sin(j*.3));
         c.push(col.r,col.g,col.b);
         if(i&&j)t.push(k-N-2,k,k-N-1,k-N-2,k-1,k)
       }
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(t);
 const close=g.attributes.position.clone();
 for(const [i,x,y,z] of lids)close.setXYZ(i,x,y,z);
 g.morphAttributes.position=[close];
 g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.37});
 const obj=new T.Mesh(g,m);obj.matrixAutoUpdate=false;obj.name='White-tail • eye and muzzle';
 return obj
}


// Small clumps beneath the muzzle, on the measured ground. A darker
// footprint under each hoof fades when that hoof is off the ground.
function browseVerge(T,D,row,group){
 let state=1246423+1857*row.k;
 const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const {sin,cos,min,max,sqrt,PI}=Math,tau=2*PI;
 const material=new T.MeshStandardMaterial({name:'Autumn • pasture',side:T.DoubleSide,roughness:.91,vertexColors:true});
 const g=new T.BufferGeometry(),P=[],C=[],N=[],c=new T.Color(),m=new T.Matrix4();
 for(let n=0;n<11;n++){
   const a=n*2.39996+rand()*.86,o=sin(a),v=cos(a),r=.012+rand()*.04;
   const length=.019+rand()*.043,bend=.012+.024*rand(),w=.00173+rand()*.00231;
   c.set([0x606722,0x848137,0x839240,0x697534,0x97934a][n%5]);
   for(const [e,d,f] of [[0,-1,.53],[0,1,.53],[.57,.65,.82],[0,-1,.53],[.57,.65,.82],[.57,-.65,.82],[.57,-.65,.82],[.57,.65,.82],[1,0,1.18]]){
     P.push((r+bend*e*e)*o+w*v*d,length*e,(r+bend*e*e)*v-w*o*d);
     C.push(c.r*f,c.g*f,c.b*f);N.push(.31*o,.949,.31*v)
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 // Same transmitted sky on both sides of a thin blade.
 material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal*=faceDirection;')};
 const n=row.k?2900:477;
 const grass=new T.InstancedMesh(g,material,n);
 let used=0;
 for(let j=0;j<n;j++){
   const a=tau*rand(),r=(rand()+rand())*1.7;
   const dx=r*cos(a)*1.31,dz=.746*r*sin(a);
   const x=row.x+dx*cos(row.a)+dz*sin(row.a),z=row.z+dz*cos(row.a)-dx*sin(row.a);
   const y=D.outdoorY(x,z);
   if(Math.abs(y-D.outdoorY(row.x,row.z))>.196||D.traffic?.blocked?.(x,z))continue;
   const width=.64+rand()*.58;
   const patch=.79+.22*sin(3.22*x+3.13*z)*cos(1.31*x-5.23*z)+.142*cos(9.37*z+1.63*x);
   const size=(.59+rand()*.81)*patch*(1.-.33*r/3.4);
   m.makeRotationY(rand()*tau);
   const ar=m.elements;ar[0]*=width;ar[2]*=width;ar[5]*=size;ar[8]*=width;ar[10]*=width;
   m.setPosition(x,y-.0024,z);grass.setMatrixAt(used,m);
   c.set(rand()<.059?0xffd292:0xf9ffef).multiplyScalar(.65+.58*rand());
   grass.setColorAt(used++,c)
 }
 grass.name='Autumn • browsed fescue';
 grass.count=used;grass.receiveShadow=true;group.add(grass);
 const coeff=[0,.35,.64,1],K=14,count=12*K*coeff.length;
 const points=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
 const col=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
 const index=[];
 for(let k=0;k<12;k++)for(let j=1;j<coeff.length;j++)for(let i=0;i<K;i++){
   const start=k*K*coeff.length+(j-1)*K,a=start+i,b=start+(i+1)%K;
   index.push(a,b,b+K,a,b+K,a+K)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',points);geo.setAttribute('color',col);geo.setIndex(index);
 const shade=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
 shade.frustumCulled=false;shade.name='Deer • ambient contact';group.add(shade);
 const v=new T.Vector3();
 function shadow(k,X,Y,Z,A,w,h,power){
   for(let j=0;j<coeff.length;j++){
     const r=coeff[j],alpha=power*[1,.754,.311,0][j];
     for(let i=0;i<K;i++){
       const a=i*tau/K,dx=w*r*cos(a),dz=h*r*sin(a),id=(k*coeff.length+j)*K+i;
       const xx=X+dx*cos(A)+dz*sin(A),zz=Z-dx*sin(A)+dz*cos(A);
       const dh=k%6===4?D.outdoorY(xx,zz):Y;
       points.setXYZ(id,xx,dh+.009,zz);
       col.setXYZW(id,.009,.008,.004,alpha)
     }
   }
 }
 let next=-1;
 return function(camera,t){
   const e=camera.position,d=Math.hypot(e.x-row.x,e.z-row.z,e.y-D.outdoorY(row.x,row.z));
   shade.visible=grass.visible=d<34;
   if(!shade.visible||t>=next-.039&&t<next)return;
   next=t+.036;
   for(let i=0;i<2;i++){
     const a=row.pair[i],{rig}=a,scale=a.size;
     for(let j=0;j<4;j++){
       const hoof=rig.hooves[j];
       v.copy(hoof);v.z+=.044;v.applyMatrix4(rig.root.matrixWorld);
       const y=D.outdoorY(v.x,v.z);
       const touch=min(1,max(0,1-18*(v.y-y-.067*scale)));
       shadow(i*6+j,v.x,y,v.z,a.yaw,.106*scale,.168*scale,.735*touch)
     }
     const p=rig.root.position;
     shadow(i*6+4,p.x,p.y,p.z,a.yaw,.579*scale,.961*scale,.327);
     v.copy(rig.aim);
     const y=D.outdoorY(v.x,v.z);
     shadow(i*6+5,v.x,y,v.z,a.yaw,.147,.296,.34*(1-a.raised))
   }
   points.needsUpdate=col.needsUpdate=true
 }
}

// Quiet patches visited by pairs. Position, angle toward a legal viewing
// spot, separation, and nearest existing tour stop. On a live visit one
// patch per neighbourhood is used. Export visits use a fixed seed so every
// cube face, reflection and photographic plate agrees.
function meadowLookout(D,row,step,portrait){
 const {x,z,a,pair}=row,level=D.outdoorY(x,z);
 const {sin,cos,abs}=Math;
 // Look around obstacles, rather than placing the observer behind a trunk.
 // Leave enough clear ground for either animal to lower its head.
 for(const delta of [0,.146,-.146,.279,-.279,.42,-.42,.606,-.606,.79,-.79,1.01,-1.01]){
   for(const dist of portrait?[7.39,8.21,6.82,6.35,5.81]:[5.53,5.94,5.12,6.56]){
     const X=x+dist*sin(a+delta),Z=z+dist*cos(a+delta);
     const spot=step.locate(X,Z,level);
     if(!spot||spot.id||abs(spot.floor-level)>1.14)continue;
     if(!D.walkData.clearView(X,Z,x,z,1.77))continue;
     if(pair.some(p=>!D.walkData.clearView(X,Z,p.x,p.z,.69)))continue;
     let clear=true;
     for(let n=1;n<=8;n++){
       const w=n/9;
       const y=D.outdoorY(X+(x-X)*w,Z+(z-Z)*w);
       if(y>(spot.floor+1.39)*(1-w)+(level+.063)*w){clear=false;break}
     }
     if(clear){
       // Include the full reach of both heads when feeding side by side.
       const sx=sin(a+delta),sz=cos(a+delta);
       let width=2.64;
       for(const p of pair)for(const extent of [-.91,1.29]){
         const dx=p.x-x+p.size*extent*sin(p.yaw),dz=p.z-z+p.size*extent*cos(p.yaw);
         width=Math.max(width,(abs(dx*sz-dz*sx)+.358)*dist/(dist-dx*sx-dz*sz))
       }
       return {...spot,x:X,z:Z,dist,delta,width}
     }
   }
 }
 return null
}
function grazingLayout(D,seed,matchLawn=false){
 const zones=[
   [[96.45,-38.89,-.03,2.77,'melville'],[121.42,-31.99,-1.37,2.74,'steps'],[96.52,-34.57,1.79,2.85,'reading-break']],
   [[88.08,-6.82,.758,2.72,'academic-mall'],[95.45,1.11,-.208,2.89,'academic-mall'],[114.7,-5.13,-.08,2.7,'academic-mall']],
   [[221.94,-63.87,1.48,2.89,'wang-center'],[186.18,-58.69,1.67,2.94,'wang-center'],[251.17,-36.52,1.48,2.84,'wang-center']],
   [[-119.35,305.92,1.38,2.85,'roth-pond'],[-132.6,321.29,1.56,2.79,'roth-pond'],[-112.83,348.54,2.18,2.83,'roth-pond']]
 ];
 // The first pair is visible in the seated preview, which was captured
 // with seed 16874023. Resume the visitor's seed at the next meadow.
 let rng=matchLawn?16874023:seed;
 const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const {sin,cos,abs,hypot,min,max}=Math;
 const entries=[],rows=[],step=campusWalk(D.walkData);
 const [ox,oz]=D.fromLawn(13.6,10.3);
 const blocked=D.walkData.staticObstacle;
 function safe(x,z,yaw,size){
   const floor=D.outdoorY(x,z);
   if(!Number.isFinite(floor)||hypot(x-ox,z-oz)<3)return false;
   if(D.rooms?.at(x,z,floor)||blocked(x,z))return false;
   if(!D.walkData.clearView(x,z,x,z+.01,.892))return false;
   for(const u of [-.32,.32])for(const v of [-.81,-.22,.33,1.23]){
     const X=x+size*(u*cos(yaw)+v*sin(yaw)),Z=z+size*(v*cos(yaw)-u*sin(yaw));
     const h=D.outdoorY(X,Z);
     if(!Number.isFinite(h)||abs(h-floor)>.129||blocked(X,Z))return false
   }
   return true
 }
 for(let k=0;k<zones.length;k++){
   if(matchLawn&&k===1)rng=seed;
   const list=zones[k],start=Math.floor(rand()*list.length);
   for(let n=0;n<list.length*7;n++){
     const index=(start+Math.floor(n/7))%list.length;
     const [x0,z0,a0,spacing,at]=list[index],a=a0+(rand()-.5)*.161;
     const x=x0+(rand()-.5)*.619,z=z0+(rand()-.5)*.619;
     const row={index,k,x,z,a,at,pair:[]};
     for(let side of [-1,1]){
       const size=side<0?.883+.032*rand():.746+.08*rand();
       // Mix grazing side by side and nose to nose, with a slight stagger.
       const face=(k===1&&side>0)||(k===3&&side<0)?-side:side;
       const yaw=a-face*(face===side?.82+rand()*.428:1.21+rand()*.49),u=side*(spacing*.5+(rand()-.5)*.22),v=side*(.302+rand()*.305);
       const px=x+u*cos(a)+v*sin(a),pz=z-u*sin(a)+v*cos(a);
       if(!safe(px,pz,yaw,size))break;
       row.pair.push({x:px,z:pz,yaw,size,phase:(side<0?2.71:10.72)+rand()*1.31+3.9*k,alert:0,interest:0})
     }
     if(row.pair.length!==2)continue;
     if(!meadowLookout(D,row,step,false)||!meadowLookout(D,row,step,true))continue;
     rows.push(row);entries.push(...row.pair);break
   }
 }
 return {entries,rows}
}
function campusDeer(T,D,scene){
 const options=new URLSearchParams(location.search);
 const baking=options.has('render'),seed=options.has('wild')?Number(options.get('wild'))>>>0:baking?16874023:Math.floor(Math.random()*4294967296);
 const matchLawn=!baking&&!options.has('wild')&&!!window.lawnArrival?.visible;
 const {entries,rows}=grazingLayout(D,seed,matchLawn);
 const opening=matchLawn?rows.find(row=>row.k===0)?.pair:null;
 const {sin,cos,hypot,min,max}=Math;
 const clockScale=matchMedia('(prefers-reduced-motion: reduce)').matches?.76:1;
 const group=new T.Group();group.name='Deer • meadow visitors';scene.add(group);
 let last=-1;
 const registry=D.deer={entries,rows,seed,matchLawn,loaded:false,at:-1,group};
 registry.ready=whiteTailGeometry(T).catch(()=>whiteTailGeometry(T,true)).then(asset=>{
   const coats=[whiteTailCoat(T,asset,false),whiteTailCoat(T,asset,true)];
   for(const row of rows)for(let i=0;i<2;i++){
     const a=row.pair[i];a.rig=whiteTailActor(T,D,asset,coats[i],a.size,a.phase);
     group.add(a.rig.root)
   }
   for(const row of rows)row.shade=browseVerge(T,D,row,group);
   registry.loaded=true;return true
 }).catch(err=>{registry.error=err.message;console.warn('Wildlife',err.message);return false});
 registry.blocked=(x,z)=>entries.some(a=>{
    const dx=x-a.x,dz=z-a.z;
    if(Math.abs(dx)+Math.abs(dz)>2.2)return false;
    const c=cos(a.yaw),s=sin(a.yaw),u=dx*c-dz*s;
    const v=max(0,Math.abs(dx*s+dz*c-.093)-.674*a.size);
    return u*u+v*v<.232
 });
 // Distances, moving ears, jaw and curiosity are evaluated independently.
 // Foot targets remain planted in world space as weight shifts between legs.
 return function herd(cam,t){
   if(!registry.loaded)return;
   const p=cam.position,dt=last<0?0:min(.12,max(0,t-last));last=t;
   for(const a of entries){
     const d=hypot(p.x-a.x,p.z-a.z,p.y-D.outdoorY(a.x,a.z));
     const {rig}=a;
     rig.root.visible=d<101;
     if(!rig.root.visible)continue;
     rig.detail.visible=d<12;
     const attention=baking?0:Math.min(1,Math.max(0,(4.19-d)/1.36));
     const follow=attention>a.alert?4.33:2.39;
     a.interest+=(attention-a.interest)*(1-Math.exp(-dt*follow));
     a.alert+=(a.interest-a.alert)*(1-Math.exp(-dt*follow));
     let phase=t*clockScale;
     if(opening?.includes(a)&&D.lawnTime)phase=6.3+(D.lawnTime(t)-6.3)*clockScale;
     a.raised=rig.update(a.x,a.z,a.yaw,phase,a.alert)
   }
   for(const row of rows)row.shade(cam,t)
 }
}
