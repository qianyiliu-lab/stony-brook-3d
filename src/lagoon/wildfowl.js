// Waterfowl at Roth Pond. Mesh sources and calibration in lagoon/README.md.
// Body +Z is the direction of travel. Shape keys use the same axes as Blender's glTF import.
// Surface following contour feathers. Every vane is grown from a sampled
// triangle and inherits the same UV colour, body normal and six shape keys.
function addContourFeathers(T,g,raw,goose){
 const n=goose?18742:24400,V=T.Vector3;
 const count=n*6,p=new Float32Array(count*3),norm=new Float32Array(p.length),col=new Float32Array(p.length),uv=new Float32Array(count*2);
 const tri=new Uint32Array(n*12),keys=g.morphAttributes.position.map(()=>new Float32Array(p.length));
 const P=g.attributes.position,N=g.attributes.normal,M=g.attributes.color,U=g.attributes.uv,I=g.index.array;
 const x=new V(),y=new V(),z=new V(),a=new V(),b=new V(),normal=new V(),up=new V(),lateral=new V(),tangent=new V(),dest=new V();
 const area=new Float64Array(I.length/3);
 let sum=0,seed=goose?36863:9167;
 const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const sat=f=>Math.min(1,Math.max(0,f));
 for(let i=0;i<I.length;i+=3){
   const j=I[i],k=I[i+1],l=I[i+2];
   x.fromBufferAttribute(P,j);y.fromBufferAttribute(P,k);z.fromBufferAttribute(P,l);
   let t=raw[j*3+1],s=raw[j*3+2],isBill=goose?(t>.57&&s>.742):
     (t>.39&&s>.63-.231*(.59-t));
   let eye=goose?Math.hypot((t-.858)/.022,(s-.669)/.024):Math.hypot((t-.749)/.029,(s-.535)/.033);
   isBill=isBill||eye<.956;
   if((x.y>-.002||y.y>-.002||z.y>-.002)&&!isBill){
      a.subVectors(y,x);b.subVectors(z,x);
      sum+=a.cross(b).length()*(1.+4.04*sat((t-.208)*6.))
   }
   area[i/3]=sum
 }
 let previous=0;
 for(let i=0;i<n;i++){
   const t=sum*(i+next())/n;
   while(area[previous]<=t&&previous<area.length-1)previous++;
   const j=I[previous*3],k=I[previous*3+1],l=I[previous*3+2];
   let v=next(),w=next();if(v+w>1){v=1-v;w=1-w}
   const u=1-v-w;
   const avg=(att,q)=>att.array[j*att.itemSize+q]*u+att.array[k*att.itemSize+q]*v+att.array[l*att.itemSize+q]*w;
   const h=raw[3*j+1]*u+raw[3*k+1]*v+raw[3*l+1]*w;
   const s=raw[3*j+2]*u+raw[3*k+2]*v+raw[3*l+2]*w;
   const head=sat((h-.21)*4.34),neck=sat((h-.24)*7.)*sat((.698-h)*7.)*sat((s-.134)*6.);
   normal.set(avg(N,0),avg(N,1),avg(N,2)).normalize();
   up.set(avg(P,0),avg(P,1),avg(P,2));
   // Sweep back over the crown and diagonally down the throat. On the
   // breast the natural grain wraps the body towards the waterline.
   const sweep=sat((s-.27)*5.)*sat((.72-h)*6.);
   tangent.set((next()-.5)*.262,-.13-.841*sweep-.19*normal.z-.74*neck+.18*normal.y+.32*(next()-.5),-1.+neck*.803);
   lateral.crossVectors(normal,tangent);
   if(lateral.lengthSq()<.00001)lateral.set(1,0,0).cross(normal);
   lateral.normalize();tangent.crossVectors(lateral,normal).normalize();
   const len=(.63+.74*next())*(.00891-.00483*head)*(goose?1.39:1.);
   const thick=len*(.098+.073*next())*(1.-.246*head);
   const loose=Math.pow(next(),9);
   const h0=(.00093+.00082*head+.00124*loose)*(goose?1.331:1)*(.57+.91*next());
   const gain=.693+next()*.578;
   const light=[.586,.552,.778,1.294,.873,1.158];
   const heights=[-.23,-.25,.348,.698,.437,.633+.502*loose];
   for(let m=0;m<6;m++){
      const id=i*6+m,A=[0,.071,.51,.578,.536,1.][m],L=[-.32,.36,-1.,0.,1.,.015][m];
      dest.copy(up).addScaledVector(tangent,len*(A-.34)).addScaledVector(lateral,L*thick).addScaledVector(normal,h0*heights[m]);
      dest.toArray(p,id*3);
      dest.copy(normal).addScaledVector(lateral,.214*L).addScaledVector(tangent,-.164+.238*A).normalize().toArray(norm,3*id);
      uv[id*2]=avg(U,0);uv[id*2+1]=avg(U,1);
      for(let q=0;q<3;q++){
        col[id*3+q]=avg(M,q)*light[m]*gain;
        for(let f=0;f<keys.length;f++)keys[f][id*3+q]=avg(g.morphAttributes.position[f],q)
      }
   }
   let id=i*6;
   for(let k=0;k<12;k++)tri[i*12+k]=id+[0,3,1,0,2,3,1,3,4,2,5,4][k]
 }
 const geo=new T.BufferGeometry();
 for(let [name,data,d] of [['position',p,3],['normal',norm,3],['color',col,3],['uv',uv,2]]){
   geo.setAttribute(name,new T.BufferAttribute(data,d));
 }
 geo.setIndex(new T.BufferAttribute(tri,1));
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=keys.map((v,j)=>{const a=new T.BufferAttribute(v,3);a.name=g.morphAttributes.position[j].name;return a});
 geo.computeBoundingSphere();
 return geo
}
async function createFlock(T,parent,D){
 const school=new T.Group();school.name='Roth Pond • waterfowl';parent.add(school);
 const loader=new T.TextureLoader(),V=T.Vector3,pi=Math.PI,tau=pi*2;
 const limit=t=>Math.max(0,Math.min(1,t)),smooth=(a,b,t)=>{t=limit((t-a)/(b-a));return t*t*(3.-2.*t)};
 const mode=location.search.includes('model');
 async function decode(src,goose){
   const raw=Uint8Array.from(atob(src),c=>c.charCodeAt(0)),n=new DataView(raw.buffer).getUint32(12,true);
   const asset=JSON.parse(new TextDecoder().decode(raw.subarray(20,20+n))),start=28+n;
   const arrays=asset.bufferViews.map(a=>raw.subarray(start+a.byteOffset,start+a.byteOffset+a.byteLength));
   const read=(i,Type=Float32Array)=>new Type(raw.buffer,arrays[i].byteOffset,arrays[i].byteLength/Type.BYTES_PER_ELEMENT);
   const p=read(0),nm=read(1),uv=read(2),faces=read(3,Uint32Array);
   const [diff,orm,normal]=await Promise.all(arrays.slice(4,7).map(async (data,i)=>{
     const uri=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));
     const tex=await loader.loadAsync(uri);URL.revokeObjectURL(uri);
     tex.name=(goose?'Branta':'Anas')+' / '+['plumage','roughness','quill direction'][i];
     tex.flipY=false;tex.anisotropy=8;if(!i)tex.colorSpace=T.SRGBColorSpace;return tex
   }));
   let m=new T.MeshStandardMaterial({map:diff,roughnessMap:orm,roughness:.989,metalness:.018,
     normalMap:normal,normalScale:new T.Vector2(.567,-.567),vertexColors:true});
   m.roughnessMap=null;m.roughness=goose?.811:.754;
   m.name=goose?'Canada goose • feathers':'Mallard drake • iridescent plumage';
   function rig(p,nm,uv,faces,paint=null){
   const base=new Float32Array(p.length),cols=new Float32Array(p.length);
   const shapeNames=['Turn to port','Turn to starboard','Drink','Left paddle','Right paddle','Breathe'];
   const targets=shapeNames.map(()=>new Float32Array(p.length));
   const scale=goose?.505:.3005;
   for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1],z=p[i+2];
     const neck=smooth(goose?.125:.129,goose?.567:.481,y)*smooth(.086,.327,z),foot=smooth(-.532,-.719,y);
     const hinge=goose?.526:.407;
     // Swimming posture. At rest the waterline reaches the lower chest.
     // The crown inclines to the bill, and the rump and central curls stay dry.
     const bill=smooth(goose?.68:.628,.933,z)*smooth(.346,.441,y);
     const head=smooth(.397,.666,y),rump=smooth(-.384,-.882,z);
     const billBase=smooth(.386,.461,y)*smooth(.565,.735,z);
     let R=x*scale*(goose?.818:.849-.057*head-.036*billBase);
     let Y=scale*(goose?
       .218+.795*y-.049*z-.068*neck+.12*foot-.039*bill+.034*rump:
       .185+.738*y-.098*z-.106*neck-.018*head+.122*foot-.039*bill+.071*rump
       +.007*head*smooth(.493,.83,z)*(1.-bill)
       -.049*Math.max(0.,y-.449)*billBase
       -.018*smooth(.595,.76,z)*smooth(.421,.709,y)*smooth(.879,.73,z));
     let Z=scale*(z+.062*y+neck*(goose?.138:.077)-foot*.211-(goose?.038:.04)*bill
         +(goose?0.:.078*head*(.66-z)+.035*neck*(y-.58))-.018*rump);
     if(!goose){
       const nape=smooth(.128,.37,y)*smooth(.789,.531,y)*smooth(.16,.271,z)*smooth(.456,.29,z);
       const mandible=smooth(.644,.771,z)*smooth(.38,.445,y);
       const face=smooth(.398,.686,y)*smooth(.239,.46,z);
       const billTip=smooth(.733,.96,z)*smooth(.361,.436,y);
       const arch=1.-smooth(.03,.378,Math.abs(y-.651));
       const shoulder=smooth(.281,.378,z)*smooth(.076,.33,y);
       Y+=scale*(.168*mandible*(y-.44)+.012*billTip-.0243*head+.024*rump-.008*shoulder);
       Z+=scale*(.029*nape+.018*neck*(1.-head)-.039*face-.025*neck
                    +.035*billTip+.011*mandible+.024*arch*smooth(.24,.53,z)*smooth(.739,.618,y));
       // Profile a keratin bill whose tomia are almost parallel near the nail.
       // Lift the crown with the upper beak. Leave the throat available to bend.
       let facePlane=smooth(.273,.783,y)*smooth(.124,.25,z);
       let front=smooth(.65,.96,z)*smooth(.35,.435,y);
       let hook=smooth(.921,.956,z)*smooth(.352,.445,y);
       Y+=.00974*facePlane+.00865*mandible+.00877*front-.00226*hook
           +.00146*front*smooth(.46,.5,y)
           +.01054*smooth(.413,.491,y)*smooth(.687,.544,y)*smooth(.461,.649,z)*smooth(.887,.665,z)
           +.00312*hook*smooth(.464,.485,y)+.00161*smooth(.539,.646,y)*smooth(.39,.512,z)*smooth(.665,.546,z);
       Z+=.00295*facePlane-.0096*front+.00283*smooth(.231,.472,y)*smooth(.375,.259,z);
       R*=1.+.062*mandible+.121*hook-.029*facePlane;
       // A shallow depression under the loral feathers keeps a moist eye flush.
       let orbit=Math.hypot((y-.749)/.049,(z-.535)/.061);
       R-=Math.sign(R)*smooth(1.16,.157,orbit)*.00054;
       // The neck is partly tucked while swimming. The lower throat rests
       // against the scapulars. The flat bill stays clear of the water.
       let tuck=smooth(.176,.577,y)*smooth(.132,.317,z);
       Y-=.0128*tuck-.0021*mandible-.00194*hook;
       Y-=.00318*smooth(.178,.561,Math.abs(x))*smooth(-.38,.033,y);
       Z-=.00215*tuck;
       R*=1.+.046*smooth(.398,.511,y)*smooth(.732,.586,y)*smooth(.605,.47,z);
     }
     base[i]=R;base[i+1]=Y;base[i+2]=Z;
     const wet=.625+.359*smooth(-.003,.032,Y),back=.91+.09*smooth(-.2,.72,y);
     cols[i]=wet*back;cols[i+1]=wet*back;cols[i+2]=wet*back;
     for(let s=0;s<2;s++){
        const a=(s?1:-1)*(goose?.634:.734)*neck,dx=Z-scale*(hinge+.092),c=Math.cos(a),sn=Math.sin(a);
        targets[s][i]=R*(c-1.)+dx*sn;
        targets[s][i+2]=-R*sn+dx*(c-1.);
     }
     const angle=neck*(goose?1.01:.987),dy=Y-scale*.201,dz=Z-scale*hinge;
     targets[2][i+1]=dy*(Math.cos(angle)-1.)-dz*Math.sin(angle)-neck*.037*scale;
     targets[2][i+2]=dy*Math.sin(angle)+dz*(Math.cos(angle)-1.)-.038*scale*neck;
     targets[3+(x>0)][i+1]=foot*.033;
     targets[3+(x>0)][i+2]=foot*(goose?-.201:-.105);
     targets[5][i+1]=smooth(.04,.22,Y)*scale*.028;
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(base,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('color',new T.BufferAttribute(paint||cols,3));geo.setIndex(new T.BufferAttribute(new Uint16Array(faces),1));
   // Merge normals at UV borders by using the scan's original normal directions.
   const norms=new Float32Array(nm.length);
   for(let i=0;i<nm.length;i+=3){
     const n=new V(nm[i]/(goose?.818:.854),nm[i+1]/(goose?.795:.741)-nm[i+2]*.065,nm[i+2]+nm[i+1]*(goose?.064:.151));
     n.normalize().toArray(norms,i);
   }
   geo.setAttribute('normal',new T.BufferAttribute(norms,3));
   geo.morphTargetsRelative=true;
   geo.morphAttributes.position=targets.map((a,i)=>{const b=new T.BufferAttribute(a,3);b.name=shapeNames[i];return b});
   geo.computeBoundingSphere();
   return geo;
   }
   // Real corneal domes, chestnut irises, dark pupils, orbital rings,
   // nostril depressions and sun catches, with the same neck weights.
   const eyes=[],ec=[],en=[],et=[],ef=[],sphere=new T.SphereGeometry(1,16,10);
   function dot(x,y,z,w,h,d,tint){
     const start=eyes.length/3,attr=sphere.attributes,c=new T.Color(tint);
     for(let i=0;i<attr.position.count;i++){
       const a=attr.position.getX(i),b=attr.position.getY(i),l=attr.position.getZ(i);
       eyes.push(x+a*w,y+b*h,z+l*d);
       const nn=new V(a/w,b/h,l/d).normalize();en.push(nn.x,nn.y,nn.z);
       et.push(attr.uv.getX(i),attr.uv.getY(i));ec.push(c.r,c.g,c.b);
     }
     for(const val of sphere.index.array)ef.push(start+val)
   }
   for(let side of [-1,1]){
     const x=goose?.094:.1227,y=goose?.858:.749,z=goose?.669:.535,h=goose?.019:.0261;
     dot(side*(x-.0025),y,z,h*.51,h*1.03,h*1.29,goose?0x392f27:0x211d19);
     dot(side*(x+.0028),y,z,h*.395,h*.955,h*1.189,0x361f17);
     dot(side*(x+.0076),y+.0014,z,h*.281,h*.681,h*.853,0x09080a);
     dot(side*(x+.554*h),y+.0046,z+.004,h*.051,h*.089,h*.082,0xb8b6b0);
     if(goose)dot(.034*side,.788,.822,.008,.008,.019,0x100f0d);
     else {
       dot(.0431*side,.583,.746,.0085,.008,.018,0x624727);
       dot(.0443*side,.5854,.7461,.0082,.0083,.013,0x170e08);
     }
   }
   sphere.dispose();
   const eyeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.346,metalness:.013});
   eyeMat.name='Roth • corneal gloss';
   function plumage(key){
     const item=FOLDED_WINGS[key],array=(k,kind=Float32Array)=>new kind(Uint8Array.from(atob(item[k]),c=>c.charCodeAt(0)).buffer);
     const p=array('p');
     return rig(p,array('n'),array('u'),array('i',Uint16Array),array('c'))
   }
   const body=rig(p,nm,uv,faces);
   const cover=addContourFeathers(T,body,p,goose);
   return [body,m,rig(eyes,en,et,ef,new Float32Array(ec)),eyeMat,plumage(goose?2:0),goose?null:plumage(1),cover];
 }
 const [mallard,goose,coat,barbs]=await Promise.all([decode(WILDFOWL[0],false),decode(WILDFOWL[1],true),Promise.all(PLUMAGE.map(uri=>loader.loadAsync(uri))),loader.loadAsync(BARBS)]);
 barbs.flipY=false;barbs.colorSpace=T.SRGBColorSpace;barbs.anisotropy=8;
 for(const tex of coat){tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=8}
 mallard[1].map=coat[0];goose[1].map=coat[2];
 const hen=mallard[1].clone();hen.map=coat[1];hen.name='Mallard hen • mottled contour feathers';hen.roughness=.991;
 const templates={drake:mallard,goose,hen:[mallard[0],hen,mallard[2],mallard[3],mallard[5],null,mallard[6]]};
 // Independent loops fitted to the surveyed two-lobed shoreline.
 const tracks=[
  ['drake',-77.65,337.4,4.85,2.6,55,.413,.27,.98],
  ['hen',-77.65,337.4,4.85,2.6,55,.324,.27,.934],
  ['hen',-84.2,330.65,3.8,2.73,63,.162,-.31,.91],
  ['drake',-71.2,330.8,4.56,2.17,66,.722,.21,1.05],
  ['goose',-71.25,345.63,6.39,3.27,72,.568,-.16,1.02],
  ['goose',-71.25,345.63,6.39,3.27,72,.671,-.16,.96],
  ['goose',-71.25,345.63,6.39,3.27,72,.463,-.16,.89],
  ['hen',-64,390.75,5.76,2.95,64,.24,.31,.931],
  ['drake',-64,390.75,5.76,2.95,64,.327,.31,1.06],
  ['goose',-61.88,401.3,8.16,4.25,78,.41,-.17,.985],
  ['goose',-61.88,401.3,8.16,4.25,78,.51,-.17,.902]
 ];
 const plumageMaterials={};
 for(const [kind,attr] of Object.entries(templates)){
   let mat=new T.MeshStandardMaterial({map:attr[1].map,roughness:kind==='drake'?.874:.869,metalness:.014,vertexColors:true,side:T.DoubleSide});
   mat.name='Contour plumage • '+kind;
   plumageMaterials[kind]=mat;
 }
 // The colour of a drake's head depends on the viewing angle. Use the
 // dark emerald dye as a mask so the bill and neck band remain unchanged.
 for(const mat of [mallard[1],plumageMaterials.drake]){
    mat.onBeforeCompile=function(s){
       s.vertexShader='varying vec3 plumep;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n plumep=position;');
       s.fragmentShader='varying vec3 plumep;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
         #include <roughnessmap_fragment>
         float greenPlume=smoothstep(.003,.039,diffuseColor.g-1.7*diffuseColor.r-.47*diffuseColor.b);
         float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
         vec3 nC=normalize(vNormal);
         vec3 dC=normalize(vViewPosition);
         vec3 flowC=normalize(vec3(.338*nC.x,1.,-.574)+nC*.667);
         float satin=pow(max(0.,1.-abs(dot(normalize(dC+nC),flowC))),1.574);
         float aP=abs(plumep.x);
         float uP=plumep.y+sin(plumep.z*46.78)*.0084-cos(45.54*aP)*.007;
         float vP=plumep.z+.125*plumep.y+.39*aP;
         float fadeP=(1.-smoothstep(.00048,.0025,length(fwidth(plumep))));
         float hP=dot(plumep,vec3(453.863,1307.558,613.7));
         // Vermiculation of the grey flank. Vary the phase with height and
         // use surface derivatives so the pattern fades below a pixel.
         float flankP=(1.-smoothstep(.04,.086,plumep.y))*smoothstep(.025,.065,aP)
                      *smoothstep(-.212,-.118,plumep.z)*(1.-smoothstep(.08,.129,plumep.z));
         float wP=plumep.z+.32*plumep.y+.202*aP+.0017*sin(159.*plumep.y+vP*111.);
         float dP=3044.21*wP+1.6*sin(356.*plumep.y+46.7*wP)+.41*sin(uP*597.-wP*287.);
         float pinP=.236*cos(dP)+.123*cos(dP*1.984+.682*hP);
         diffuseColor.rgb*=1.+flankP*pinP*(1.-smoothstep(1.55,4.71,fwidth(dP)));
         float featherP=.058*cos(uP*3250.+sin(316.*vP)*5.3+cos(uP*614.))+.052*sin(6297.*uP+hP);
         featherP+=.18*fract(4985.31*sin(dot(floor(vec2(uP,vP)*952.),vec2(1.071,3.63))))-.09;
         float gold=smoothstep(.656,.962,facing)*satin;
         vec3 colourShift=mix(vec3(.52,.64,1.392),vec3(.69,1.286,.772),smoothstep(.16,.741,facing));
         colourShift*=.541+1.47*satin+.316*gold;
         colourShift*=1.+fadeP*featherP;
         diffuseColor.rgb*=1.+.392*featherP*fadeP;
         diffuseColor.rgb*=mix(vec3(1.),colourShift,greenPlume);
         roughnessFactor=mix(roughnessFactor,.81+.27*featherP*fadeP,greenPlume);
       `)
    };
    mat.customProgramCacheKey=()=>'Roth iridescent crown'
 }
 const entries=[];
 for(let i=0;i<tracks.length;i++){
   let [kind,cx,cz,rx,rz,period,shift,spin,size]=tracks[i];
   const [geo,m,eyeShape,eyeMat]=templates[kind],mesh=new T.Mesh(geo,m);
   const eyes=new T.Mesh(eyeShape,eyeMat);eyes.name='Roth iris '+String(i+1).padStart(2,'0');mesh.add(eyes);
   eyes.morphTargetInfluences=mesh.morphTargetInfluences;
   const wingMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.786,map:barbs,bumpMap:barbs,bumpScale:.00029,side:T.DoubleSide});wingMat.name='Wing • overlapping vanes';
   const vane=new T.Mesh(templates[kind][4],wingMat);vane.name='Roth covert '+String(i+1).padStart(2,'0');
   vane.morphTargetInfluences=mesh.morphTargetInfluences;
   vane.castShadow=vane.receiveShadow=true;mesh.add(vane);
   const down=new T.Mesh(templates[kind][6],plumageMaterials[kind]);down.name='Roth down '+String(i+1).padStart(2,'0');
   down.morphTargetInfluences=mesh.morphTargetInfluences;
   down.castShadow=false;down.receiveShadow=true;mesh.add(down);
   mesh.name='Roth '+kind+' '+String(i+1).padStart(2,'0');
   mesh.castShadow=true;mesh.receiveShadow=true;mesh.scale.setScalar(size);
   mesh.rotation.order='YXZ';school.add(mesh);
   const co=Math.cos(spin),si=Math.sin(spin),big=kind==='goose';
   function xy(t){
     const b=t*tau/period+shift*tau;
     const a=b+.143*Math.sin(2*b+spin)+.063*Math.cos(3*b+cx*.58)+.015*Math.sin(t*1.04+i);
     const u=rx*Math.sin(a)+.18*Math.sin(3*a),v=rz*Math.cos(a)+.24*Math.cos(2*a);
     return [cx+co*u-si*v,cz+si*u+co*v]
   }
   // Sampling the tangent avoids a discontinuity where each route closes.
   function poseAt(t){
     const [x,z]=xy(t),a=xy(t-.071),b=xy(t+.071);
     const dx=(b[0]-a[0])/.142,dz=(b[1]-a[1])/.142;
     const speed=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
     const phase=t*(2.1+i*.076)+i*4.62;
     const interval=16.35+i*.79;
     const rest=(t+i*5.87+6.32+interval*110)%interval;
     const drink=smooth(.37,1.19,rest)*smooth(2.77,1.79,rest);
     const tilt=drink*(big?.207:.167)+.030*Math.sin(phase)+.014*Math.sin(phase*2.42);
     const yn=D.siteSurvey.pond+.008*Math.sin(x*3.72+z*1.49+t*3.65)+.0039*Math.cos(phase*1.29)-drink*.005;
     const swivel=(1.-drink)*(.45*Math.sin(phase*.53)+.55*Math.sin(t*.49+i*.397));
     const paddle=.5+.5*Math.sin(phase*1.76+.2*Math.sin(t*2.61));
     return {x,y:yn,z,dx,dz,speed,yaw,pitch:tilt,roll:.037*Math.sin(phase*.78)+.026*(paddle-.5),
       morph:[Math.max(0,-swivel),Math.max(0,swivel),drink,paddle,1.-paddle,.5+.5*Math.sin(phase*.86)],drink};
   }
   entries.push({mesh,down,big,xy,poseAt,info:null,kind,size});
 }
 const drips=typeof wetBills==="function"?wetBills(T,school,entries,D.siteSurvey.pond,mode):null;
 function update(t){
   for(let e of entries){
     let a=e.info=e.poseAt(t),m=e.mesh;
     e.down.visible=mode||Math.hypot(camera.position.x-a.x,camera.position.z-a.z)<19;
     m.position.set(a.x,a.y,a.z);m.rotation.set(a.pitch,a.yaw,a.roll,'YXZ');
     for(let j=0;j<a.morph.length;j++)m.morphTargetInfluences[j]=a.morph[j];
   }
   drips?.update(t);
 }
 update(0);
 // Native authoring receives the same independently evaluated pose channels.
 function trace(fps=8,seconds=60){
   const round=x=>Math.round(x*100000)/100000;
   return {fps,seconds,birds:entries.map(e=>{
     const values=[];let prev;
     for(let i=0;i<=fps*seconds;i++){
       const p=e.poseAt(i/fps);let q=new T.Quaternion().setFromEuler(new T.Euler(p.pitch,p.yaw,p.roll,'YXZ'));
       if(prev&&q.dot(prev)<0)q.set(-q.x,-q.y,-q.z,-q.w);prev=q.clone();
       values.push([p.x,-p.z,p.y,q.w,q.x,-q.z,q.y,...p.morph].map(round));
     }
     return {name:e.mesh.name,size:e.size,kind:e.kind,values};
   })}
 }
 return {school,entries,update,trace,tracks,drips};
}
