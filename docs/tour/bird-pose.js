'use strict';
// Local coordinates in metres, with +Z forward. A neck is a short series
// of oriented cross-sections. The bill, eyes and crown share one rigid end
// frame. Blend its neighbours with a cubic B-spline over the throat.
function birdProfile(big,bank=false){
 const {sin,cos,max,min,floor}=Math;
 const ease=(v,a,b)=>{v=max(0,min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
 // Rest pivot, upright centre and angle, reaching centre and angle.
 const sections=big?(bank?[
  [.135,.272, .135,.272,0,   .135,.272,0],
  [.172,.295, .193,.295,0,   .163,.326,.58],
  [.210,.313, .259,.305,-.20,.160,.412,1.06],
  [.249,.333, .332,.319,-.25,.128,.491,1.38],
  [.289,.347, .405,.334,-.11,.079,.566,1.56],
  [.332,.350, .471,.352,-.08,.056,.622,1.01]
 ]:[
  [.135,.272, .135,.272,0, .135,.272,0],
  [.172,.295, .177,.295,0, .166,.321,.29],
  [.210,.313, .227,.313,0, .195,.374,.61],
  [.249,.333, .282,.329,0, .219,.431,.91],
  [.289,.347, .336,.344,0, .230,.484,1.08],
  [.332,.350, .383,.350,0, .232,.541,.763]
 ]):[
  [.036,.124, .036,.124,0, .036,.124,0],
  [.055,.131, .055,.131,0, .058,.148,.12],
  [.074,.136, .074,.136,0, .083,.181,.48],
  [.093,.140, .093,.140,0, .108,.221,.76],
  [.112,.152, .112,.152,0, .136,.252,.633]
 ];
 const limit=sections.length-1;
 // The middle guide carries the head out in an arc instead of linearly
 // shrinking the throat between the two endpoint silhouettes.
 const maps=[0,.5,1].map(f=>sections.map(([y,z,a,b,q,c,d,r],i)=>{
   const angle=q+f*(r-q),m=cos(angle)-1,n=sin(angle),lift=4*f*(1-f)*ease(i/limit,0,.97);
   const Y=a+f*(c-a)+lift*(big?(bank?.057:.018):.008);
   const Z=b+f*(d-b)+lift*(big?(bank?.094:.011):.005);
   return [m,n,Y-y-m*y+n*z,Z-z-n*y-m*z,angle]
 }));
 const out=new Float64Array(9);
 const curve=new Float64Array(4);
 return (y,z)=>{
   out.fill(0);
   const s=big?(y+.29*(z-.35)-.112)/.044:(y+.065*(z-.146)-.036)/.019;
   const gate=big?ease(z,.085,.23):ease(z,.064,.11);
   if(s<=-1||!gate)return out;
   const k=floor(s),u=s-k,v=1-u;
   curve[0]=v*v*v/6;curve[1]=(4-6*u*u+3*u*u*u)/6;
   curve[2]=(4-6*v*v+3*v*v*v)/6;curve[3]=u*u*u/6;
   for(let j=0;j<4;j++){
     const w=curve[j]*gate,index=max(0,min(limit,k+j-1));
     for(let n=0;n<3;n++){
       const a=maps[n][index];
       out[3*n]+=w*(a[0]*y-a[1]*z+a[2]);
       out[3*n+1]+=w*(a[1]*y+a[0]*z+a[3]);
       out[3*n+2]+=w*a[4]
     }
   }
   return out
 }
}

// Extra attributes only on the two grazing geese. Pack the middle and
// end offsets, plus the matching normal rotations, to signed 16-bit values.
function fitBankNeck(T,geometry){
 const p=geometry.attributes.position,solve=birdProfile(true,true);
 const down=new Int16Array(3*p.count),arc=new Int16Array(down.length);
 const scale=32767;
 for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i);
   if(y<.04||z<.08)continue;
   const q=solve(y,z);
   p.setXYZ(i,p.getX(i),y+q[0],z+q[1]);
   down[i*3]=Math.round((q[6]-q[0])*scale);
   down[i*3+1]=Math.round((q[7]-q[1])*scale);
   down[i*3+2]=Math.round(q[8]*scale*.5);
   arc[i*3]=Math.round((q[3]-.5*(q[0]+q[6]))*scale);
   arc[i*3+1]=Math.round((q[4]-.5*(q[1]+q[7]))*scale);
   arc[i*3+2]=Math.round(q[2]*scale*.5)
 }
 geometry.setAttribute('bankReach',new T.BufferAttribute(down,3,true));
 geometry.setAttribute('bankArc',new T.BufferAttribute(arc,3,true))
}

// Save the unswum rest positions once. The two land birds will share
// these writable attributes rather than duplicating the swimmer's lift.
const bankPositions=new WeakMap();
function articulatePond(T,entries,water){
 const {sin,cos,min,max}=Math;
 const done=new Set(),materials=new Set(),bills=new Map();
 const goose=birdProfile(true),duck=birdProfile(false);
 const smooth=(a,b,t)=>{const f=min(1,max(0,(t-a)/(b-a)));return f*f*(3-2*f)};
 // Do the skinning once per shared geometry. Existing paddling and breathing
 // stay in their original channels, preserving the wake and bill simulation.
 function prepare(g,big){
   if(done.has(g))return;
   done.add(g);
   const p=g.attributes.position,keys=g.morphAttributes.position;
   if(big)bankPositions.set(g,p.clone());
   const arc=new Float32Array(p.count*3),solve=big?goose:duck;
   const turn=big?.655:.682,axis=big?.345:.152;
   const n=keys[0].array.length/3;
   for(let j=0;j<3;j++)keys[j].array.fill(0);
   for(let i=0;i<n;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     if(y<(big?.05:.009)||z<(big?.08:.062))continue;
     const q=solve(y,z),j=i*3;
     if(big)p.setXYZ(i,x,y+q[0],z+q[1]);
     keys[2].setXYZ(i,0,q[6]-q[0],q[7]-q[1]);
     arc[j+1]=q[3]-.5*(q[0]+q[6]);arc[j+2]=q[4]-.5*(q[1]+q[7]);
     const w=big?smooth(.143,.336,y)*smooth(.13,.274,z):smooth(.041,.108,y)*smooth(.061,.107,z);
     if(!w)continue;
     const a=turn*w,c=cos(a)-1,s=sin(a),d=z-axis;
     keys[0].setXYZ(i,x*c-d*s,0,d*c+x*s);
     keys[1].setXYZ(i,x*c+d*s,0,d*c-x*s)
   }
   const attr=new T.BufferAttribute(arc,3);attr.name='Neck extension';
   keys.push(attr);
   g.boundingSphere=new T.Sphere(new T.Vector3(0,.05,.065),big?.84:.58)
 }
 // The shape keys move bent feathers. Rotate their rest normals too, including
 // the eye domes, without a second texture full of normal morph targets.
 function normals(mat,big){
   if(materials.has(mat))return;
   materials.add(mat);
   const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   mat.customProgramCacheKey=()=>key+(big?'-branta-neck':'-mallard-neck');
   mat.onBeforeCompile=function(s,r){
     compile.call(this,s,r);
     s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`
       #include <beginnormal_vertex>
       #ifdef USE_MORPHTARGETS
       float y=position.y,z=position.z;
       float shift=morphTargetInfluences[1]-morphTargetInfluences[0];
       float drink=morphTargetInfluences[2];
       ${big?`
         float joint=smoothstep(.13,.274,z);
         float along=y+.29*(z-.35);
         float bend=joint*drink*(1.04*smoothstep(.085,.316,along)-.277*smoothstep(.316,.403,along));
         float swivel=joint*shift*.655*smoothstep(.143,.386,y);
       `:`
         float joint=smoothstep(.061,.107,z);
         float bend=joint*drink*.642*smoothstep(.046,.101,y);
         float swivel=joint*shift*.682*smoothstep(.041,.108,y);
       `}
       objectNormal.yz=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*objectNormal.yz;
       objectNormal.xz=mat2(cos(swivel),-sin(swivel),sin(swivel),cos(swivel))*objectNormal.xz;
       #endif`)
   }
 }
 for(const e of entries){
   const big=e.big;
   const layers=[e.mesh,...e.mesh.children];
   for(const m of layers){
      prepare(m.geometry,big);
      normals(m.material,big);
      m.morphTargetInfluences=e.mesh.morphTargetInfluences
   }
   e.mesh.morphTargetInfluences[6]=0;
   // Calibrate the fully extended bill once for each mesh. Compensate for
   // the ripple under the breast while the tip skims below the waterline.
   const g=e.mesh.geometry;
   if(!bills.has(g)){
     const node=billAnchor(T,e).nodes[0],tip=node.base.clone().add(node.off[2]);
     bills.set(g,[tip.y,tip.z,node.off[5].y])
   }
   const [y,z,breath]=bills.get(g);
   const get=e.poseAt;
   e.poseAt=t=>{
     const a=get(t);
     const d=a.drink;
     if(d>0&&Number.isFinite(water)){
       const ripple=a.y-water;
       const h=y+breath*a.morph[5],arm=Math.hypot(h,z)*e.size;
       const depth=(big?.016:.010)+.003*sin(6.75*t);
       const skim=Math.atan2(h,z)+Math.asin(min(.5,max(-.5,(ripple+depth)/arm)));
       a.pitch=d*skim+(1-.93*d)*(a.pitch-d*(big?.207:.167));
       // The head reaches slightly ahead of the breast as the bird leans.
       a.morph[2]=d+.19*d*(1-d)
     }
     shapeSwimmer(a.morph,big);
     return a
   }
 }
}

// Match the circular motion of a turning head at intermediate angles.
// Sine controls lateral movement, the cosine term maintains skull width.
function shapeSwimmer(m,big){
 const t=(m[1]-m[0])*(1-m[2]),angle=big?.655:.682;
 const s=Math.sin(t*angle)/Math.sin(angle),c=(1-Math.cos(t*angle))/(1-Math.cos(angle));
 m[0]=(c-s)/2;m[1]=(c+s)/2;
 m[6]=4*m[2]*(1-m[2]);
 return m
}
