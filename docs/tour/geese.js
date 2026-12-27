'use strict';
// Additional Canada geese for the west bank. Share the existing CC0 Branta
// mesh, painted feather layers and eyes. All positions use campus metres.
function campusGeese(T,D,scene){
 const src=D.flock?.entries.find(e=>e.kind==='goose'),seat=D.shoreSeats?.[5];
 if(!src||!seat||!D.roth||!D.groundAt)return;
 if(D.geese)return D.geese.update;
 const {cos,sin,hypot,atan2,min,max,PI}=Math,tau=2*PI;
 const [sx,sz]=seat.facing;
 const world=(u,v)=>[seat.x+u*sz+v*sx,seat.z-u*sx+v*sz];
 const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
 const level=D.siteSurvey.pond,ground=D.groundAt;
 const mobile=matchMedia('(pointer:coarse)').matches;
 const family=new T.Group(),entries=[];
 family.name='Roth Pond • west bank geese';
 src.mesh.parent.add(family);

 // Keep the first eleven vectors by reference. The original simulation
 // owns its source list, lookup indices and wake field. Only the two GPU
 // arrays grow. The same bow, paddle wash and Kelvin wake apply to all.
 const water=D.roth.surface.material,U=D.roth.uniforms;
 const oldCount=U.birdAt.value.length;
 const hulls=Array.from({length:3},()=>new T.Vector4());
 const strokes=hulls.map(()=>new T.Vector3());
 U.birdAt.value=U.birdAt.value.concat(hulls);
 U.hullAt.value=U.hullAt.value.concat(strokes);
 const before=water.onBeforeCompile,cacheKey=water.customProgramCacheKey();
 water.customProgramCacheKey=()=>cacheKey+'-west-geese';
 water.onBeforeCompile=function(s,r){
   before.call(this,s,r);
   const count=oldCount+hulls.length;
   for(const shader of ['vertexShader','fragmentShader']){
     s[shader]=s[shader]
      .replace('birdAt['+oldCount+']','birdAt['+count+']')
      .replace('hullAt['+oldCount+']','hullAt['+count+']')
      .replace('for(int i=0;i<'+oldCount+';i++){','for(int i=0;i<'+count+';i++){')
   }
 };
 water.needsUpdate=true;
 function swimmer(i,size){
   const mesh=src.mesh.clone();
   mesh.name='West shore • swimming goose '+i;
   mesh.scale.setScalar(size);
   const down=mesh.children[src.mesh.children.indexOf(src.down)];
   for(const child of mesh.children){
     child.name=mesh.name+' • '+child.material.name;
     child.morphTargetInfluences=mesh.morphTargetInfluences
   }
   // Three gently diverging loops with a common drift along the bank.
   // Stagger the turn at each end so one goose can lag or lead without
   // repeatedly swimming through the other two sightlines from the bench.
   function point(t){
     const lane=i-1,flow=t*tau/37.68-1.28;
     const a=flow+.206*lane+.084*sin(t*.286+i*2.13);
     const spread=2.078+.082*sin(t*.178+.71);
     const v=9.64+1.025*cos(a)+.218*sin(flow*1.45+i*1.78)-.237*lane;
     const u=(-.52+lane*spread+.96*sin(a)+.071*sin(flow*1.78+.619*i))*v/9.94;
     return world(u,v)
   }
   function poseAt(t){
     const [x,z]=point(t),p=point(t-.041),q=point(t+.041);
     const dx=(q[0]-p[0])/.082,dz=(q[1]-p[1])/.082,speed=hypot(dx,dz);
     const phase=t*(1.46+.125*i)+i*3.32;
     const turn=.48*sin(t*.76+4*i)+.38*cos(t*.362+i*2.36);
     const paddle=.5+.5*sin(t*(3.73+i*.14)+i*1.47);
     const bob=.008*sin(1.73*x+.97*z-3.59*t)+.003*cos(z*2.11-x*.81-3.873*t);
     const yaw=atan2(dx,dz),y=level+bob;
     const pitch=.023*sin(phase)+.013*cos(2.07*phase);
     return {x,y,z,yaw,pitch,roll:.026*sin(phase*.78),dx,dz,speed,
       morph:shapeSwimmer([max(0,-turn),max(0,turn),0,paddle,1-paddle,.48+.32*sin(phase*.68)],true),
       aim:[x+.046*size*sin(yaw),y+.207*size,z+.046*size*cos(yaw)]}
   }
   function show(a){
     mesh.position.set(a.x,a.y,a.z);mesh.rotation.set(a.pitch,a.yaw,a.roll,'YXZ');
     for(let k=0;k<a.morph.length;k++)mesh.morphTargetInfluences[k]=a.morph[k];
     hulls[i].set(a.x,a.z,a.dx,a.dz);strokes[i].set(size*1.422,a.morph[3]-.5,0)
   }
   family.add(mesh);
   entries.push({mesh,down,poseAt,show,size,kind:'goose',ashore:false})
 }
 swimmer(0,1.07);swimmer(1,.957);swimmer(2,1.01);

 // No new morph target textures. A shallow geometry shares vertex
 // buffers with the swimmers. The land pose also runs in the shadow pass.
 const shared=new Map();
 const iris=src.mesh.children.find(o=>o.name.includes('iris'));
 function standingGeometry(g){
   if(shared.has(g))return shared.get(g);
   const copy=new T.BufferGeometry();
   copy.index=g.index;copy.attributes={...g.attributes};
   const p=copy.attributes.position=bankPositions.get(g)||g.attributes.position.clone();
   // The paddle shape keys also store the webbing and leg weights.
   // Undo the tucked swimming posture before rotating the ankles on land.
   if(g===src.mesh.geometry){
     const [,,,left,right]=g.morphAttributes.position;
     for(let j=0;j<p.count;j++){
       const f=(left.getY(j)+right.getY(j))/.033;
       if(f){
         p.setY(j,p.getY(j)-.0606*f);
         p.setZ(j,p.getZ(j)+.0565*f)
       }
     }
   }else if(g===iris?.geometry){
     // Keep the pinpoint sky reflections outside the corneal domes.
     for(let j=0;j<p.count;j++)if(g.attributes.color.getX(j)>.32){
       p.setX(j,p.getX(j)+.00113*Math.sign(p.getX(j)))
     }
   }
   fitBankNeck(T,copy);
   copy.boundingSphere=new T.Sphere(new T.Vector3(0,.1,.08),.92);
   shared.set(g,copy);return copy
 }
 const poseShader=`
   attribute vec3 bankReach,bankArc;
   uniform vec4 goosePose;
   uniform vec3 gooseL,gooseR;
   uniform vec4 gooseSlope;
   mat2 brantaRot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   vec3 branta(vec3 p,bool vector){
     float high=position.y;
     if(high<-.117){
       if(!vector){
         vec3 shift=position.x<0.?gooseL:gooseR;
         vec2 tilt=position.x<0.?gooseSlope.xy:gooseSlope.zw;
         float f=smoothstep(.121,.228,-high);
         float sole=dot(tilt,vec2(position.x-sign(position.x)*.084,position.z));
         p+=f*(shift+vec3(0.,sole,0.));
       }
       return p;
     }
     float graze=goosePose.x;
     float neck=smoothstep(.152,.454,high)*smoothstep(.120,.270,position.z);
     float shift=vector?0.:1.;
     if(vector){
       // Surface normal, shadow caster and feathers all use the same bend.
       p.yz=brantaRot(2.*mix(bankArc.z,bankReach.z,graze))*p.yz;
     }else{
       p.yz+=bankReach.xy*graze+bankArc.xy*(4.*graze*(1.-graze));
       p.y+=goosePose.w*neck;
     }
     vec2 axis=vec2(0.,mix(.347,.298,graze))*shift;
     p.xz=brantaRot(goosePose.y*neck)*(p.xz-axis)+axis;
     p.yz=brantaRot(goosePose.z*smoothstep(-.117,.0,high))*p.yz;
     return p;
   }`;
 function rig(mat,bones,feet=false){
   mat.customProgramCacheKey=()=> feet?'west-branta-feet':'west-branta-ground';
   mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,bones);
     s.vertexShader=poseShader+'\n'+s.vertexShader
       .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=branta(objectNormal,true);')
       .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=branta(transformed,false);')
     if(feet){
       const decl='varying vec3 gooseRest;\n';
       s.vertexShader=decl+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngooseRest=position;');
       s.fragmentShader=decl+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
         #include <roughnessmap_fragment>
         float foot=smoothstep(.140,.169,-gooseRest.y);
         float web=smoothstep(.219,.248,-gooseRest.y);
         float ray=length(vec2(abs(gooseRest.x)-.084,gooseRest.z+.073));
         float bands=mix(-gooseRest.y-.201,ray,web)*881.;
         float scaleFade=1.-smoothstep(1.12,4.78,fwidth(bands));
         float scute=cos(bands+.48*sin(gooseRest.x*293.))*scaleFade;
         diffuseColor.rgb+=vec3(.012,.012,.014)*foot*(1.+.27*scute);
         roughnessFactor=mix(roughnessFactor,.627+.074*scute,foot);
       `)
     }
   };
   return mat
 }

 // Per-foot darkening stays pinned at the contact, not the centre of
 // the body. Each corner samples the same height field as the bank.
 const shadeMat=new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,transparent:true,
   polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1});
 shadeMat.name='West bank • goose contact';
 function footprints(){
   const meshG=new T.BufferGeometry(),indices=[],num=12;
   const pos=new T.BufferAttribute(new Float32Array(3*(2*num+1)*3),3);
   const color=new T.BufferAttribute(new Float32Array(pos.count*4),4);
   let k=0;
   for(let f=0;f<3;f++){
     const start=k++;
     for(let n=0;n<num;n++){
       const j=(n+1)%num;
       indices.push(start,start+j+1,start+n+1,start+n+1,start+j+1,start+n+1+num,start+n+1+num,start+j+1,start+j+1+num)
     }
     k+=2*num
   }
   meshG.setIndex(indices);meshG.setAttribute('position',pos);meshG.setAttribute('color',color);
   const [x,z]=world(0,4.2);
   meshG.boundingSphere=new T.Sphere(new T.Vector3(x,ground(x,z),z),2.4);
   const obj=new T.Mesh(meshG,shadeMat);obj.name=shadeMat.name;family.add(obj);
   function patch(i,x,z,a,width,len,opacity){
     const c=cos(a),s=sin(a);
     let k=i*(2*num+1);
     function dot(u,v,o){
       const X=x+c*u+s*v,Z=z-s*u+c*v;
       pos.setXYZ(k,X,ground(X,Z)+.0028,Z);color.setXYZW(k,.007,.006,.004,o);k++
     }
     dot(0,0,opacity);
     for(const r of [.51,1])for(let j=0;j<num;j++){
       dot(width*r*cos(j*tau/num),len*r*sin(j*tau/num),r===1?0:.62*opacity)
     }
   }
   let prevX,prevZ;
   return (a,size)=>{
     // No new ground samples or buffer uploads between steps.
     if(prevX===a.x&&prevZ===a.z)return;
     prevX=a.x;prevZ=a.z;
     patch(0,a.x,a.z,a.yaw,.285*size,.51*size,.425);
     a.feet.forEach((p,i)=>patch(i+1,p.x,p.z,a.yaw,.102*size,.135*size,.76-p.lift*9));
     pos.needsUpdate=true;color.needsUpdate=true
   }
 }

 function grazer(id,u0,v0,angle,size){
   const bones={goosePose:{value:new T.Vector4()},gooseL:{value:new T.Vector3()},
      gooseR:{value:new T.Vector3()},gooseSlope:{value:new T.Vector4()}};
   const depth=rig(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),bones);
   const mesh=new T.Group(),mark=footprints();
   let down;
   for(const part of [src.mesh,...src.mesh.children]){
     const body=new T.Mesh(standingGeometry(part.geometry),rig(part.material.clone(),bones,part===src.mesh));
     body.castShadow=part.castShadow;body.receiveShadow=true;
     body.customDepthMaterial=depth;
     body.name='West bank • '+id+' • '+part.material.name;
     if(part===src.down)down=body;
     mesh.add(body)
   }
   mesh.name='West bank • Canada goose '+id;
   mesh.scale.setScalar(size);family.add(mesh);
   function point(s){
     const a=angle+s*tau/18;
     const [x,z]=world(u0+.349*sin(a),v0+.277*cos(a));
     const yaw=seat.yaw+atan2(.349*cos(a),-.277*sin(a));
     return {x,z,yaw}
   }
   // Every burst advances two short steps. A support foot stays fixed
   // in world space while the other passes it. Both pause during grazing.
   function poseAt(t){
     const period=id===3?10.36:12.67,cycle=(t+(id===3?.012:5.19))/period;
     const whole=Math.floor(cycle),second=(cycle-whole)*period;
     const step=whole*2+2*ease(second/1.6);
     const {x,z,yaw}=point(step-.5);
     const c=cos(yaw),s=sin(yaw),index=Math.floor(step),beat=step-index;
     const phase=t*(id===3?3.14:2.81)+id;
     const feed=ease((second-3.08)/1.29)*ease((8.59-second)/1.31);
     const graze=feed*(.988+.012*sin(phase*2.14));
     const turn=.61*sin(.75*t+id*3.73)*(.98-.81*feed)+.195*cos(.54*t+id*1.21);
     const h=ground(x,z),y=h+(.294-.025*graze+.006*sin(beat*PI)**2)*size;
     // The extended tip is 419 mm beyond the turn pivot. Solve height and
     // horizontal reach together, as a steeper pitch shortens that reach.
     const bob=.004*sin(phase*.57);
     let pitch=.012*sin(phase)*(1-feed);
     if(graze>0){
       const side=-.419*sin(turn),reach=.298+.419*cos(turn),height=-.12334+bob;
       const arc=hypot(height,reach);
       let drop=.265;
       for(let j=0;j<4;j++){
         const span=Math.sqrt(arc*arc-drop*drop);
         const lip=ground(x+size*(s*span+c*side),z+size*(c*span-s*side));
         drop=max(.055,min(.5,.265+(h-lip)/size))
       }
       pitch+=(atan2(height,reach)+Math.asin(drop/arc))*graze
     }
     const feet=[];
     const slope=[];
     for(let k=0;k<2;k++){
       const side=k?1:-1;
       const plant=j=>{
         const p=point(j),a=p.yaw;
         return [p.x+.084*size*side*cos(a),p.z-.084*size*side*sin(a)]
       };
       const anchor=(index%2===k),p=plant(anchor?index:index-1),q=plant(anchor?index:index+1);
       const m=ease(beat),X=p[0]+m*(q[0]-p[0]),Z=p[1]+m*(q[1]-p[1]);
       const lift=anchor?0:.047*sin(PI*beat)**2;
       const dx=(X-x)/size,dz=(Z-z)/size;
       const localY=(ground(X,Z)-y+lift)/size;
       const localX=dx*c-dz*s-side*.084,localZ=dx*s+dz*c;
       const h=.064;
       slope.push((ground(X+c*h,Z-s*h)-ground(X-c*h,Z+s*h))/(2*h),
                  (ground(X+s*h,Z+c*h)-ground(X-s*h,Z-c*h))/(2*h));
       feet.push({x:X,z:Z,lift,offset:[localX,localY+.273,localZ]})
     }
     const b=point(step-.49),a=point(step-.51),v=min(1,second/1.6);
     const k=12*v*(1-v)/1.6/.02,dx=(b.x-a.x)*k,dz=(b.z-a.z)*k;
     return {x,y,z,yaw,pitch,roll:0,dx,dz,speed:hypot(dx,dz),feet,slope,
       posture:[graze,turn,pitch,bob],
       aim:[x+(.05+.064*graze)*s*size,y+(.104-.146*graze)*size,z+(.05+.064*graze)*c*size]}
   }
   function show(a){
     mesh.position.set(a.x,a.y,a.z);mesh.rotation.y=a.yaw;
     bones.goosePose.value.fromArray(a.posture);bones.gooseSlope.value.fromArray(a.slope);
     bones.gooseL.value.fromArray(a.feet[0].offset);bones.gooseR.value.fromArray(a.feet[1].offset);
     mark(a,size)
   }
   entries.push({mesh,down,poseAt,show,size,kind:'goose',ashore:true})
 }
 grazer(3,.77,4.33,PI,.959);
 grazer(4,-1.199,4.23,-.57,1.023);

 function update(cam,t,night){
   const p=cam.position;
   const near=hypot(p.x-seat.x-6,p.z-seat.z,p.y)<89;
   if(!near&&family.visible)for(const h of hulls)h.set(-1e3,-1e3,0,0);
   family.visible=near;
   if(!family.visible)return;
   for(const e of entries){
     const a=e.info=e.poseAt(t);
     const d=hypot(p.x-a.x,p.z-a.z,p.y-a.y);
     e.down.visible=d<(mobile?5.1:8.1)||cam.fov<19;
     e.show(a)
   }
 }
 D.geese={entries,update};
 return update
}
