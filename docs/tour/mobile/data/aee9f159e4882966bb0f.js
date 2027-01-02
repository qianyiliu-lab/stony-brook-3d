window.phoneBirds=function({WILDFOWL,FOLDED_WINGS,PLUMAGE,BARBS}){
// The end of the bill moves with all six morph targets. During the lift,
// attached beads move with the tomium, then follow a short ballistic arc.
function billAnchor(T,e){
 const attr=e.mesh.geometry.attributes.position,morph=e.mesh.geometry.morphAttributes.position;
 const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),rot=new T.Euler();
 let depth=-Infinity;
 for(let i=0;i<attr.count;i++)depth=Math.max(depth,attr.getZ(i));
 const length=e.big?.146:.095;
 const candidates=[];
 for(let i=0;i<attr.count;i++)if(attr.getZ(i)>depth-length)candidates.push(i);
 const nodes=[0,.037,-.044,.186,-.193,.28,-.298,.387,-.406].map((h,k)=>{
   // Candidate depth along the bill and lateral offset. Use actual lower
   // profile vertices where water will hang by surface tension.
   let best=-1,err=Infinity;
   for(const i of candidates){
      const dz=depth-attr.getZ(i);
      const dx=attr.getX(i)-length*.21*Math.sign(h)*(k<3?.31:.74);
      let v=1.45*Math.abs(dz-length*(.038+Math.abs(h)))+1.613*Math.abs(dx)+attr.getY(i);
      if(v<err){err=v;best=i}
   }
   const off=morph.map(f=>new T.Vector3().fromBufferAttribute(f,best));
   return {i:best,base:new T.Vector3().fromBufferAttribute(attr,best),off};
 });
 function at(t,k=0){
   const pose=e.poseAt(t),q=nodes[k];
   a.copy(q.base);
   for(let j=0;j<q.off.length;j++)a.addScaledVector(q.off[j],pose.morph[j]);
   rot.set(pose.pitch,pose.yaw,pose.roll,'YXZ');
   return p.copy(a).multiplyScalar(e.size).applyEuler(rot).add(b.set(pose.x,pose.y,pose.z)).clone()
 }
 return {at,nodes,depth}
}

function wetBills(T,group,entries,water,model){
 const pitch=[.394,.226,.186,.151,.236,.117,.074,.083,.039];
 const scale=[.00248,.00155,.00136,.00207,.00113,.00142,.00112,.00134,.00116];
 const units=entries.map((e,id)=>{
   const tip=billAnchor(T,e),epoch=6.32+id*5.87,period=16.35+.79*id;
   function offset(t,k){
     const u=(t+epoch+110*period)%period;
     return u-(e.big?2.189:2.337)-pitch[k]*(.893+.176*Math.sin(id+.716*k));
   }
   function bead(t,k){
      const dt=offset(t,k),r=scale[k]*(e.big?1.451:1)*e.size;
      if(dt> .302||dt<-.528)return;
      const p=tip.at(Math.min(t,t-dt),k);
      const bulge=Math.max(0.,1.-Math.abs(dt+.004)/.056);
      const stretch=1.14+.73*bulge*bulge;
      const follow=Math.min(1.,Math.max(.0,1.+dt/.48));
      p.y-=r*(.82+.74*bulge+.28*follow);
      if(dt>0){
         // The released bead retains the velocity of the bill at break-off.
         const start=t-dt;
         let v=tip.at(start+.009,k).sub(tip.at(start-.009,k)).multiplyScalar(1/.018);
         v.y=Math.min(.27,Math.max(-.28,v.y*.774));
         p.addScaledVector(v,dt);p.y-=4.903325*dt*dt;
      }
      if(p.y<water-.009)return;
      let f=Math.min(1.,Math.max(0.,(p.y-water+.009)/.014));
      const pulse=(.714+.286*follow)*(1.+.036*Math.sin(t*51.+k*3.));
      const area=r*Math.sqrt(f/Math.sqrt(stretch))*pulse;
      return [p.x,p.y,p.z,area,area*stretch]
   }
   return {bead,offset,period,epoch}
 });
 const zeros=new T.Matrix4().makeScale(0.,0.,0.);
 const stamp=new T.Matrix4();
 let drops=null;
 if(!model){
   const lens=new T.MeshPhysicalMaterial({color:0xd2ebef,transparent:true,opacity:.708,roughness:.085,
         metalness:.14,clearcoat:.925,clearcoatRoughness:.031,ior:1.333,emissive:0x25383c});
   lens.name='Roth • clear bill beads';
   drops=new T.InstancedMesh(new T.SphereGeometry(1,11,8),lens,units.length*9);
   drops.name='Roth • wet bills';drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
   drops.frustumCulled=false;drops.renderOrder=16;group.add(drops)
 }
 function update(t){
   if(!drops)return;
   let n=0;
   for(let i=0;i<units.length;i++){
     const e=entries[i];
     if(!e.down.visible)continue;
     for(let k=0;k<9;k++){
        const q=units[i].bead(t,k);
        if(!q)continue;
        stamp.makeScale(q[3],q[4],q[3]);stamp.setPosition(...q.slice(0,3));
        drops.setMatrixAt(n++,stamp);
     }
   }
   if(n<drops.count)drops.setMatrixAt(n,zeros);
   drops.visible=!!n;drops.count=n;
   if(n)drops.instanceMatrix.needsUpdate=true
 }
 function trace(seconds=60){
   // Evaluate a pair of subframes per still. The compact representation
   // carries the exact source positions and radii in metres.
   const fps=48,digits=n=>Math.round(n*1000000)/1000000;
   return {seconds,fps,drops:units.map((unit,id)=>Array.from({length:9},(_,k)=>{
      const anim=[];
      for(let f=-1;f<=fps*seconds+1;f++){
         const b=unit.bead(f/fps,k);
         if(!b)continue;
         anim.push([f,...b.map(digits)]);
      }
      return anim;
   }))}
 }
 return {units,trace,update}
}

// Waterfowl at Roth Pond. Mesh sources and calibration in lagoon/README.md.
// Body +Z is the direction of travel. Shape keys use the same axes as Blender's glTF import.
// Surface following contour feathers. Every vane is grown from a sampled
// triangle and inherits the same UV colour, body normal and six shape keys.
function addContourFeathers(T,g,raw,goose){
 const n=goose?1280:1632,V=T.Vector3;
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
   const [p,nm,uv,faces]=src.geo;
   const normal=await loader.loadAsync(src.bump);normal.flipY=false;
   const m=new T.MeshStandardMaterial({normalMap:normal,normalScale:new T.Vector2(.567,-.567),vertexColors:true,metalness:.018});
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
const item=FOLDED_WINGS[key],array=k=>item[k];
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
articulatePond(T,entries,D.siteSurvey.pond);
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
// Staggered-time 2D wave equation, in metres. Sources are the current hull,
// intermittent feet and dipping bill; the precomputed edge band absorbs waves.
function makeWakeField(T,flock){
 const size=448,span=28,west=-89,south=325,m=size/span,dt=1/24;
 const lambda=(.677*m*dt)**2;
 const one=new Float32Array(size*size),two=new Float32Array(size*size),loss=new Float32Array(size*size);
 let current=one,older=two,last=-10000;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const k=Math.min(i,j,size-1-i,size-1-j);
   loss[j*size+i]=.968-.413*Math.max(0,1-k/21)**2
 }
 const texture=new T.DataTexture(one,size,size,T.RedFormat,T.FloatType);
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 const heel=new Float32Array(20*20);
 for(let z=0;z<20;z++)for(let x=0;x<20;x++){
   const q=((x-10)**2+(z-10)**2)*.73;
   heel[z*20+x]=Math.exp(-q)-.354*Math.exp(-q*.358);
 }
 function add(x,z,r,strength){
   const u=m*(x-west)-.5,v=m*(z-south)-.5;
   const inv=1/(m*r),k=4.2/inv;
   const i0=Math.max(1,Math.floor(u-k)),i1=Math.min(size-2,Math.ceil(u+k));
   const j0=Math.max(1,Math.floor(v-k)),j1=Math.min(size-2,Math.ceil(v+k));
   for(let j=j0;j<=j1;j++){
     let y=(j-v)*inv+10,dy=y%1,h=Math.floor(y)*20;
     for(let i=i0;i<=i1;i++){
       const X=(i-u)*inv+10,dx=X%1,l=Math.floor(X)+h;
       let p=heel[l]+dx*(heel[l+1]-heel[l]),q=heel[l+20]+dx*(heel[l+21]-heel[l+20]);
       current[j*size+i]+=strength*(p+dy*(q-p))
     }
   }
 }
 function step(t){
   let a=current,b=older;
   for(let j=1;j<size-1;j++)for(let k=j*size+1;k<(j+1)*size-1;k++){
     let h=a[k],lap=a[k-1]+a[k+1]+a[k-size]+a[k+size]-4*h;
     b[k]=h*.9992+loss[k]*(h-b[k]+lambda*lap);
   }
   older=a;current=b;
   for(let i=0;i<7;i++){
     const e=flock.entries[i],p=e.poseAt(t);
     const x=p.x,z=p.z,dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),big=e.big;
     const w=big?.174:.108,d=big?.373:.202;
     let amp=.00048+.00054*Math.min(p.speed,1);
     add(x+d*.71*dx,z+d*.71*dz,w,-amp);
     add(x-.47*d*dx,z-.47*d*dz,.82*w,amp*.62);
     const flap=Math.sin(t*(4.5+i*.31)+i*4.3);
     for(let wing=-1;wing<=1;wing+=2){
       let cx=x+dz*wing*w,cz=z-dx*wing*w;
       add(cx,cz,.76*w,amp*.32);
       add(cx-.89*d*dx,cz-.89*d*dz,.071,amp*(.6+.68*wing*flap));
     }
     if(p.drink>.62)add(x+1.64*d*dx,z+1.64*d*dz,.087,.00175*p.drink*Math.sin(18.35*t));
   }
 }
 function tick(t){
   const end=Math.floor(t*24+.00005);
   if(end<last||end-last>36){
     one.fill(0);two.fill(0);last=end-54;
   }
   if(last===end)return;
   while(last<end)step(++last*dt);
   texture.image.data=current;texture.needsUpdate=true;
 }
 return {tick,texture,get data(){return current},size,span,west,south,dt};
}

// Reflection across a horizontal plane. Work in homogeneous coordinates and
// clip the reflected world to the correct side of the physical water surface.
function makeWaterMirror(T,scene,renderer){
 const matrix=new T.Matrix4(),reflected=new T.PerspectiveCamera(),eye=new T.Vector3(),target=new T.Vector3();
 const plane=new T.Plane(),clip=new T.Vector4(),v=new T.Vector4(),upp=new T.Vector3(0,1,0);
 const tex=new T.WebGLRenderTarget(4,4,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
 tex.texture.name='Mirror • live incidence';tex.texture.minFilter=T.LinearFilter;
 const sheets=new Set();
 function capture(cam,h,hide){
   cam.updateMatrixWorld();eye.copy(cam.position);
   if(eye.y<=h+.008)return false;
   cam.getWorldDirection(target);target.add(eye);
   reflected.copy(cam);reflected.zoom=cam.zoom*.73;reflected.updateProjectionMatrix();reflected.position.y=h*2-eye.y;target.y=h*2-target.y;
   reflected.up.set(0,1,0).applyQuaternion(cam.quaternion);reflected.up.y*=-1;
   reflected.lookAt(target);reflected.updateMatrixWorld();
   plane.set(upp,-h+.019).applyMatrix4(reflected.matrixWorldInverse);
   const n=plane.normal;clip.set(n.x,n.y,n.z,plane.constant);
   const proj=reflected.projectionMatrix,ar=proj.elements;
   v.set(Math.sign(n.x),Math.sign(n.y),1,1).applyMatrix4(reflected.projectionMatrixInverse);
   clip.multiplyScalar(2/clip.dot(v));ar[2]=clip.x;ar[6]=clip.y;ar[10]=clip.z+1.-.00002;ar[14]=clip.w;
   reflected.projectionMatrixInverse.copy(proj).invert();
   matrix.multiplyMatrices(proj,reflected.matrixWorldInverse);
   const last=renderer.getRenderTarget(),shadows=renderer.shadowMap.needsUpdate;
   hide=[...new Set([...hide,...sheets])];
   const states=hide.map(o=>o.visible);for(let o of hide)o.visible=false;
   sky.position.copy(reflected.position);renderer.shadowMap.needsUpdate=false;
   const shape=cam.aspect,dims=renderer.getDrawingBufferSize(new T.Vector2());
   const w=Math.min(offline?1740:768,Math.floor(dims.x*.67)),hh=Math.min(1552,Math.round(w/shape));
   if(w!==tex.width||hh!==tex.height)tex.setSize(w,hh);
   try{
     renderer.setRenderTarget(tex);renderer.clear();renderer.render(scene,reflected);
   }finally{
     renderer.setRenderTarget(last);renderer.shadowMap.needsUpdate=shadows;
     sky.position.copy(eye);hide.forEach((o,i)=>o.visible=states[i]);
   }
   return true
 }
 const canvas=renderer.domElement,drop=()=>tex.dispose();canvas.addEventListener('webglcontextlost',drop);return {matrix,tex:tex.texture,capture,sheets,release(){canvas.removeEventListener('webglcontextlost',drop);sheets.clear();drop()}};
}

function buildRoth(T,parent,D,flock,mirror){
 const field=makeWakeField(T,flock),outline=D.water[2],elevation=D.siteSurvey.pond;
 const vs=[],id=[],uv=[],colors=[];
 const cuts=location.search.includes('model')||matchMedia('(pointer:coarse)').matches;
 // Preserve the measured outline. Allocate more vertices in the two bends
 // where the birds congregate and leave farther reaches at background density.
 const rows=cuts?446:996,cols=cuts?117:239;
 for(let i=0;i<=rows;i++){
   const z=cuts?310.83+(416.45-310.83)*i/rows:
       i<84?310.83+12.17*i/84:
       i<584?323.+32.*(i-84)/500:
       i<720?355.+33.*(i-584)/136:
       i<948?388.+18.*(i-720)/228:406.+10.45*(i-948)/48;
   let X=Infinity,W=-Infinity;
   for(let j=1;j<outline.length;j++){
     const [x0,z0]=outline[j-1],[x1,z1]=outline[j];
     if((z0>z)===(z1>z))continue;
     const x=x0+(x1-x0)*(z-z0)/(z1-z0);
     X=Math.min(X,x);W=Math.max(W,x);
   }
   X-=.11;W+=.11;
   for(let j=0;j<=cols;j++){
     const x=X+(W-X)*j/cols;
     const near=Math.min(x-X,W-x,416.5-z,z-310.8);
     const deep=Math.min(1,Math.max(0,near*.71));
     const root=.051*Math.sin(x*.98+z*.51)+.045*Math.cos(z*1.981-x*.62);
     const damp=.5+.5*Math.cos(z*1.78+x*.64);
     const y=elevation+(Math.sin(x*2.28+z*1.12)*.0071+Math.cos(x*3.21-z*2.97)*.0049)*deep;
     vs.push(x,y,z);uv.push(x/9,z/9);
     colors.push((.091+root*.082)*(.77+.23*deep),(.111+root*.087)*(.78+.22*deep),(.056+root*.032)*(.7+.30*deep));
     const k=vs.length/3-1;
     if(i&&j)id.push(k-cols-2,k-1,k-cols-1,k-1,k,k-cols-1)
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(id);geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.218,metalness:.034,side:T.DoubleSide});
 mat.name='Roth • olive water';
 const surface=new T.Mesh(geo,mat);surface.receiveShadow=true;surface.castShadow=false;surface.name='Roth • rippled meniscus';parent.add(surface);mirror.sheets.add(surface);
 const sources=flock.entries.map(e=>new T.Vector4());
 const metrics=flock.entries.map(e=>new T.Vector3(e.size*(e.big?1.422:1.),0.,0.));
 const uniforms={
  waveField:{value:field.texture},solar:{value:skyU.sun.value},waveTime:{value:0},
  livePond:{value:0},lagoonDark:{value:0},birdAt:{value:sources},hullAt:{value:metrics},pondView:{value:mirror.tex},pondMat:{value:mirror.matrix}
 };
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec3 loft;uniform float waveTime; uniform sampler2D waveField; uniform vec4 birdAt['+sources.length+'];uniform vec3 hullAt['+sources.length+'];\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 coords=(position.xz-vec2(-89.,325.))/28.;
      float margin=max(abs(coords.x-.5),abs(coords.y-.5));
      float wake=(1.-smoothstep(.446,.49,margin))*texture2D(waveField,clamp(coords,0.,1.)).r;
      transformed.y+=.0049*sin(position.x*1.73+position.z*.97-waveTime*3.59)+.00321*cos(position.z*2.11-position.x*.81-waveTime*3.873)+1.31*wake;
      // Lift the mesh at each displaced shoulder. This is followed by a
      // finer normal field for waves below the vertex spacing.
      for(int i=0;i<${sources.length};i++){
        vec2 delta=position.xz-birdAt[i].xy;
        float d=dot(delta,delta);
        if(d>.65)continue;
        float size=hullAt[i].x, speed=length(birdAt[i].zw)+.0001;
        vec2 dir=birdAt[i].zw/speed;
        float aft=-dot(delta,dir)/size;
        float lat=dot(delta,vec2(dir.y,-dir.x))/size;
        float radius=length(vec2(1.753*lat,aft+.018));
        float q=(radius-.246)*14.27;
        float thrust=.0041+.00852*min(1.,speed*1.77);
        float crest=exp(-q*q)*(1.-smoothstep(-.131,.168,aft));
        transformed.y+=size*thrust*crest;
      }
      loft=transformed;
   `);
   s.fragmentShader=`
    uniform float waveTime,livePond,lagoonDark;uniform vec3 solar;
    uniform sampler2D waveField,pondView;uniform mat4 pondMat;
    uniform vec4 birdAt[${sources.length}];uniform vec3 hullAt[${sources.length}];varying vec3 loft;
    vec2 wavelet(vec2 d,vec2 p,float offset,float slope,float time){
      float k=length(d),fade=1.-smoothstep(1.6,5.4,length(fwidth(p))*k);
      return d/k*(slope*fade*cos(dot(p,d)-time*sqrt(k*9.81)*.823+offset));
    }
    float dep(vec2 uv){return texture2D(waveField,uv).r;}
   `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
    vec2 wp=loft.xz,luv=(wp-vec2(-89.,325.))/28.;
    float clockW=waveTime;
    vec2 gradient=wavelet(vec2(1.73,.97),wp,.32,.014,clockW)+wavelet(vec2(-.81,2.11),wp,.25,.01,clockW)
      +wavelet(vec2(3.72,1.49),wp,1.51,.016,clockW)+wavelet(vec2(3.21,-2.97),wp,.9,.018,clockW)
      +wavelet(vec2(8.64,2.58),wp,3.53,.012,clockW)+wavelet(vec2(12.76,5.97),wp,3.13,.015,clockW)
      +wavelet(vec2(16.55,-8.16),wp,1.52,.011,clockW)+wavelet(vec2(-6.65,24.18),wp,5.52,.012,clockW)
      +wavelet(vec2(32.86,19.75),wp,2.83,.011,clockW)+wavelet(vec2(-9.37,54.04),wp,1.8,.009,clockW)
      +wavelet(vec2(96.11,67.6),wp,4.4,.0062,clockW);
    const vec2 off=vec2(.0022321429,0.);
    if(all(lessThan(abs(luv-.5),vec2(.497)))){
       vec2 flow=vec2(dep(luv+off)-dep(luv-off),dep(luv+off.yx)-dep(luv-off.yx))*8.;
       gradient+=flow*1.84;
    }
    float birdShadow=0.,bubble=0.,agitation=0.;
    for(int i=0;i<${sources.length};i++){
       vec4 bird=birdAt[i];
       vec2 delta=wp-bird.xy;
       float d=dot(delta,delta);
       if(d>12.)continue;
       float speed=length(bird.zw)+.0001;
       vec2 dir=bird.zw/speed;
       float aft=-dot(delta,dir);
       float side=dot(delta,vec2(dir.y,-dir.x));
       float r=length(vec2(aft*.61,side));
       vec2 ortho=vec2(dir.y,-dir.x);
       float size=hullAt[i].x,stroke=hullAt[i].y,dip=hullAt[i].z;
       float a=aft/size,l=side/size,lat=abs(l);
       float pressure=length(vec2(1.753*l,a+.018));
       float radial=length(vec2(1.53*l,a-.027));
       float shade=exp(-radial*radial*29.);
       birdShadow+=shade;
       float bow=1.-smoothstep(-.131,.168,a);
       vec2 ridge=(ortho*(l*3.073)-dir*(a+.018))/max(.002,pressure);
       float edge=pressure-.246;
       float thrust=min(1.,speed*1.77);
       float forward=exp(-406.*edge*edge);
       float irreg=cos(117.7*edge+16.13*l-9.7*clockW+.6*stroke);
       gradient+=ridge*((.058+.08*thrust)*forward*bow*(-40.5*edge+.644*irreg));
       float bowR=pressure-.316+.007*sin(82.*l+clockW*7.);
       gradient+=ridge*(.046+.04*thrust)*cos(bowR*71.+.51*irreg)*exp(-121.*bowR*bowR)*bow;
       // A Kelvin envelope and asynchronous leg impulses. Avoid a rigid V
       // by allowing the shorter wave packets to run along its edge.
       float bank=lat-.337*a-.12;
       float heel=stroke*sign(l)*.7;
       float trail=exp(-abs(a)*.91)*smoothstep(-.179,.104,a)*(.14+.86*thrust);
       float phase=48.11*bank+2.45*a-1.626*clockW+float(i)+heel;
       float fs=sin(phase)*.185+.047*cos(phase*2.21-3.48*clockW);
       vec2 tangent=dir*.337+sign(l)*ortho;
       float ribbon=exp(-bank*bank*41./(.47+max(a,.0)));
       gradient+=tangent*fs*ribbon*trail;
       float wash=exp(-22.*lat*lat-1.4*abs(a))*smoothstep(.08,.28,a);
       gradient+=dir*(.093*cos(a*52.+4.67*clockW+2.71*l)+.05*sin(106.*a+12.1*clockW+heel))*wash;
       gradient+=delta/max(.01,r)*.043*cos((r-.12*size)*89.-waveTime*7.)*exp(-r*4.3);
       float hullChop=exp(-abs(radial-.184)*8.);
       agitation+=.57*hullChop+.45*ribbon*trail+.79*forward*bow+.44*wash;
       bubble+=exp(-abs(bank)*51.+.65*(irreg-1.))*trail*.57+.17*forward*bow;
       if(dip>.12){
         vec2 probe=delta/size-dir*(.272-.022*dip);
         float spread=length(probe);
         gradient+=probe/max(.001,spread)*.174*dip*cos(82.*spread-17.8*clockW)*exp(-spread*5.);
       }
    }
    // Wind ripples soften at grazing angles. Short waves survive close
    // ups only where their wavelength is resolved by the fragment grid.
    vec2 breeze=wp+.036*cos(wp.yx*vec2(2.31,3.52)+vec2(1.61,-1.36)*clockW);
    float wind=.79+.17*sin(wp.x*1.201+wp.y*2.61-clockW*1.144)+.084*cos(dot(wp,vec2(6.65,-1.49))-clockW);
    gradient=gradient*wind*1.045+wind*(
       wavelet(vec2(128.23,-26.96),breeze,1.91,.012,clockW)+
       wavelet(vec2(214.34,116.26),breeze,3.263,.009,clockW)+
       wavelet(vec2(70.61,245.2),breeze,4.623,.0077,clockW)+
       wavelet(vec2(-310.29,145.22),breeze,1.651,.0061,clockW));
    agitation=min(agitation,1.24);
    gradient+=agitation*(wavelet(vec2(298.61,-33.31),breeze,2.46,.044,clockW)+
        wavelet(vec2(-122.37,184.5),breeze,2.82,.033,clockW)+
        wavelet(vec2(87.4,151.83),breeze,1.84,.062,clockW)+
        wavelet(vec2(38.62,-91.24),breeze,4.72,.056,clockW));
    gradient/=1.+1.298*length(gradient);
    vec3 seaNormal=normalize(vec3(-gradient.x,1.,-gradient.y));
    normal=normalize(mat3(viewMatrix)*seaNormal);
   `).replace('#include <opaque_fragment>',`
     vec3 sight=normalize(cameraPosition-loft),bounceRay=reflect(-sight,seaNormal);
     float glancing=clamp(dot(sight,seaNormal),0.,1.);
     float reflectance=.021+.979*pow(1.-glancing,5.);
     float closeFade=clamp(length(vViewPosition)*.11,.44,1.);
     vec4 projection=pondMat*vec4(loft+vec3(gradient.x,.0,gradient.y)*.34*closeFade,1.);
     vec2 projected=projection.xy/max(projection.w,.001)*.5+.5;
     vec2 sh=(mat3(viewMatrix)*vec3(gradient.x,0.,gradient.y)).xy;
     projected+=vec2(sh.x*.291,sh.y*.247+.694*dot(gradient,sight.xz))*max(closeFade,.653+.28*agitation);
     float valid=(1.-smoothstep(.437,.497,max(abs(projected.x-.5),abs(projected.y-.5))))*livePond;
     vec3 reflected=texture2D(pondView,clamp(projected,vec2(.002),vec2(.998))).rgb;
     vec3 fallback=mix(vec3(.062,.098,.108),vec3(.44,.59,.73),max(.0,bounceRay.y))*(1.-.86*lagoonDark);
     reflected=mix(fallback,reflected,valid);
     float pin=pow(clamp(dot(bounceRay,solar),0.,1.),1050.);
     // The soft fill lights the woods and brick but is not a second sun.
     // Keep the sky reflection and sub-surface scatter separate. Otherwise
     // the BRDF adds a continuous second highlight down the entire pond.
     vec3 waterDiffuse=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
     vec3 scatter=waterDiffuse*vec3(.41,.655,.606)*(.67+.33*glancing);
     outgoingLight=mix(scatter,reflected*vec3(.914,.951,.983),.081+.902*reflectance);
     outgoingLight+=vec3(1.,.83,.61)*pin*2.977*(1.-lagoonDark);
     outgoingLight*=max(.463,1.-birdShadow*.594);
     outgoingLight+=min(.07,bubble*.066)*(1.-lagoonDark);
     #include <opaque_fragment>
   `);
 };
 function update(t){
   const eye=camera.position;
   const d=Math.hypot(eye.x+69,Math.max(0,Math.abs(eye.z-364)-48),eye.y-elevation);
   surface.visible=D.pond.visible;
   uniforms.waveTime.value=t;uniforms.lagoonDark.value=night;
   if(!surface.visible||d>151){
     uniforms.livePond.value=0;return false;
   }
   if(d<67)field.tick(t);
   for(let i=0;i<sources.length;i++){
     const a=flock.entries[i].info;
     sources[i].set(a.x,a.z,a.dx,a.dz);
     metrics[i].y=a.morph[3]-.5;metrics[i].z=a.drink;
   }
   let seen=mirror.capture(camera,elevation,[surface,D.pond]);
   uniforms.livePond.value=seen?Math.max(0,Math.min(1,(151-d)*.021)):0;
   return seen
 }
 return {surface,field,uniforms,update}
}

 return {createFlock,makeWaterMirror,buildRoth,billAnchor};
};