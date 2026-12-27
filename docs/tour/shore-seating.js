// Local axes: +X along the boards, +Z in front of the seat. D.shoreSeats
// owns both the actor datum and the surveyed elevation, including after load.
// The compact model exporter keeps the original two flat batches.
function refineShoreSeating(T,D,scene){
 const bank=scene.getObjectByName('Roth Pond • shoreline');
 const original=bank?.getObjectByName('Roth • weathered seat boards');
 const irons=bank?.getObjectByName('Roth • bench castings');
 if(!original||!irons||!D.shoreSeats?.length||location.search.includes('model'))return;
 const {sin,cos,PI,abs,min,max,hypot}=Math;
 const vec=(...p)=>new T.Vector3(...p),shade=k=>new T.Color(k);
 let state=26118;
 const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);

 // A single linear, mipmapped atlas. Warp the longitudinal fibres around
 // knots, then break up the earlywood with shorter pores and drying checks.
 // The last 48 rows are cut across the grain for the narrow sawn ends.
 function makeCedar(){
   const W=1024,H=256,rgba=new Uint8Array(W*H*4);
   const fibres=Float32Array.from({length:512},()=>rand()-.5);
   const knots=Array.from({length:10},()=>[65+rand()*(W-130),rand()*208,4+rand()*5]);
   const checks=Array.from({length:100},()=>[rand()*W,rand()*209,10+rand()*119]);
   const dye=(i,v,w)=>{
     rgba[i]=min(255,v+w);rgba[i+1]=min(255,v);rgba[i+2]=min(255,v-1.8*w);rgba[i+3]=255
   };
   for(let y=0;y<H;y++){
     const eyes=knots.filter(k=>abs(k[1]-y)<k[2]*2.5);
     const lines=checks.filter(k=>abs(k[1]-y)<4);
     const a=sin(y*.049),b=sin(y*.115);
     let pore=0;
     for(let x=0;x<W;x++){
       const k=(x+y*W)*4;
       const speck=rand()+rand()-1;
       if(y>=208){
         const cut=x>>6;
         const dist=hypot((x%64)-34-17*cos(cut*2.3),y-182-11*sin(cut));
         dye(k,163+18*cos(dist*1.45)+14*sin(dist*3.2)+37*speck,5);continue
       }
       const phase=2*PI*x/W;
       let t=y+1.43*sin(phase+a)+.79*sin(3*phase+b)+.31*sin(9*phase+a+b);
       let ring=0;
       for(let i=0;i<eyes.length;i++){
         const eye=eyes[i],dx=(x-eye[0])*.39,r=eye[2];
         if(abs(dx)>r*3)continue;
         const dy=t-eye[1],d=hypot(dx,dy)/r,f=max(0,1-d*.34);
         t+=dy*f*f*1.46;
         if(d<1)ring+=(1-d)*(93+36*cos(21*d))
       }
       for(let i=0;i<lines.length;i++){
         const line=lines[i],s=(x-line[0])/line[2];
         if(abs(s)<1)ring+=77*max(0,1-abs(s)-1.5*abs(t-line[1]+.35*sin(s*6)))
       }
       const q=t*1.54+64,j=q|0,w=q-j;
       const grain=fibres[j]*(1-w)+fibres[j+1]*w;
       const ridge=max(0,sin(t*.94+.58*cos(t*.291)+.6*sin(2*phase)));
       const late=ridge*ridge*ridge*ridge;
       pore=.76*pore+speck;
       const v=216+39*grain+11*sin(t*.254)-31*late+15*pore+17*speck-ring;
       dye(k,max(51,v),3+8*late+6*grain)
     }
   }
   const tx=new T.DataTexture(rgba,W,H);
   tx.name='Roth • cedar grain';tx.wrapS=T.RepeatWrapping;
   tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;
   tx.generateMipmaps=true;tx.anisotropy=4;tx.needsUpdate=true;
   return tx
 }
 const map=makeCedar();
 const wood=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.00145,roughness:.66});
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.4});
 const far=new T.MeshStandardMaterial({vertexColors:true,roughness:.64});
 const contact=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 wood.name='Roth • solid cedar';
 metal.name='Roth • coated metal and fittings'; // shares the daylight HDR probe
 far.name='Roth • bench silhouette';
 contact.name='Roth • foot contact';
 function batch(alpha=false){
   const pos=[],norm=[],uv=[],rgb=[],ix=[];
   return {
    point(p,n,c,k=1,u=0,v=0){
      const id=pos.length/3;
      pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);uv.push(u,v);
      if(alpha)rgb.push(c.r,c.g,c.b,k);else rgb.push(c.r*k,c.g*k,c.b*k);
      return id
    },
    tri:(a,b,c)=>ix.push(a,b,c),
    mesh(mat){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if(!alpha)g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      if(mat.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,alpha?4:3));
      g.setIndex(ix);
      const obj=new T.Mesh(g,mat);obj.name=mat.name;
      obj.castShadow=obj.receiveShadow=!alpha;
      return obj
    }
   }
 }
 const right=vec(1,0,0),up=vec(0,1,0),front=vec(0,0,1);
 // Compute the actual asphalt surface on the northern landing. Elsewhere
 // the feet lie directly on the same triangles as the terrain.
 const path=bank.getObjectByName('Roth • asphalt footpath');
 const cast=new T.Raycaster(vec(),vec(0,-1,0),0,1);
 path?.updateWorldMatrix(true,false);
 function bench(seat,close){
   const {x,z,red,id,floor,facing:[dx,dz]}=seat;
   const boards=batch(),steel=close?batch():boards,shadow=close?batch(true):null;
   const frame=shade(red?0x703d37:0x424b48),edge=shade(red?0x915041:0x5c645e);
   const bolt=shade(0xa9a394),occlusion=shade(0x0a0806);
   const palette=red?[0xa74436,0xa84c39,0xa24637,0x9d4132]:[0xad805e,0xb3835c,0xa97752,0xa67b5d];
   const cedar=i=>shade(palette[(i*3+id+(i>>2))%4]);
   // A swept rounded rectangle with rolled edges and inset cut faces.
   // UV follows the long axis even on the short arm caps.
   function rail(a,b,h,d,r,c,isWood=false,tilt=0){
     const mesh=isWood?boards:steel;
     const A=vec(...a),B=vec(...b),X=B.clone().sub(A),len=X.length();
     X.normalize();
     const Z=vec().crossVectors(X,abs(X.y)>.85?front:up).normalize().applyAxisAngle(X,tilt);
     const Y=vec().crossVectors(Z,X);
     const corner=close?r:0,lip=corner*.72;
     const steps=close?2:1,points=4*(steps+1);
     const ox=rand(),oy=(40+rand()*127)/256;
     const end=64*(rand()*16|0)+32;
     const lengthUV=.516;
     const contour=(s,cut,normal)=>{
       const loop=[];
       for(let j=0;j<4;j++)for(let i=0;i<=steps;i++){
         const t=(j+i/steps)*PI*.5,y0=cos(t),z0=sin(t);
         const y=(j===0||j===3?1:-1)*(h*.5-corner)+y0*(corner-cut);
         const z=(j<2?1:-1)*(d*.5-corner)+z0*(corner-cut);
         const p=A.clone().addScaledVector(X,s).addScaledVector(Y,y).addScaledVector(Z,z);
         const n=Y.clone().multiplyScalar(y0).addScaledVector(Z,z0);
         let u=ox+s*lengthUV,v=oy+(y+z)*1.84;
         let f=1;
         if(normal){
           n.copy(X).multiplyScalar(normal);
           u=(end+y*640)/1024;v=(232+z*480)/256;
           f=.94
         }else{
           if(cut)n.addScaledVector(X,s===0?-1:1).normalize();
           const lit=isWood?(Y.y*y0+Z.y*z0):0;
           f=(isWood ? .92+.09*lit : 1)+(i===1&&steps===2 ? .18 : 0)+(cut ? .13 : 0)
         }
         loop.push(mesh.point(p,n,c,close ? f : isWood ? .81 : 1,u,v))
       }
       return loop
     };
     const join=(prev,next)=>{
       for(let i=0;i<points;i++){
         if(!close&&i%2===0)continue;
         const j=(i+1)%points;
         mesh.tri(prev[i],prev[j],next[i]);mesh.tri(prev[j],next[j],next[i])
       }
     };
     const start=contour(lip,0,0),stop=contour(len-lip,0,0);
     join(start,stop);
     if(close){join(contour(0,lip,0),start);join(stop,contour(len,lip,0))}
     for(const sign of [-1,1]){
       const cut=contour(sign<0?0:len,lip,sign);
       const stride=close?1:2;
       for(let i=stride;i<points-stride;i+=stride){
         if(sign>0)mesh.tri(cut[0],cut[i],cut[i+stride]);else mesh.tri(cut[0],cut[i+stride],cut[i])
       }
     }
   }
   // Local turned profile for a dark washer, domed fastener and recess.
   function stud(center,axis,size=1,anchor=false){
     if(!close)return;
     const p=vec(...center),v=vec().crossVectors(axis,right);
     const rings=anchor?[[12,0,.39],[12,2,.61],[8.2,2,.35],[8.2,8,.6],[7,9,.93],[0,9,.67]]:
       [[9.5,-.4,.23],[9.2,.65,.39],[7.4,1.05,.69],[5.3,2.05,1.11],[2.3,2.26,.78],[1.97,1.81,.11],[0,1.81,.09]];
     const count=anchor?6:10;
     let prev;
     for(const [r,h,k] of rings){
       const ring=[];
       for(let n=0;n<(r?count:1);n++){
         const angle=2*PI*n/count,dir=right.clone().multiplyScalar(cos(angle)).addScaledVector(v,sin(angle));
         const q=p.clone().addScaledVector(axis,h*.001*size).addScaledVector(dir,r*.001*size);
         const normal=axis.clone().addScaledVector(dir,r>7?1.48:r*.065).normalize();
         ring.push(steel.point(q,normal,bolt,k))
       }
       if(prev)for(let i=0;i<count;i++){
         const j=(i+1)%count;
         steel.tri(prev[i],prev[j],ring[r?i:0]);
         if(r)steel.tri(prev[j],ring[j],ring[i])
       }
       prev=ring
     }
   }
   // A small soft footprint follows the grade under each base, including
   // on phones where screen-space contact shading may be disabled.
   function mount(u,t){
     const X=x+u*dz+t*dx,Z=z-u*dx+t*dz;
     const ground=(i,j)=>D.groundAt(X+i*dz+j*dx,Z-i*dx+j*dz)-floor;
     let lift=0;
     if(path&&id===4){
       cast.ray.origin.set(X,floor+.4,Z);
       const hit=cast.intersectObject(path,false)[0];
       if(hit)lift=hit.point.y-floor-ground(0,0)
     }
     const foot=ground(0,0)+lift-(lift>0?0:.005),top=foot+.022;
     rail([u-.068,foot-.007,t],[u+.068,foot-.007,t],.058,.128,.008,frame);
     if(close){
       rail([u-.039,top+.005,t],[u+.039,top+.005,t],.013,.079,.005,edge);
       for(const a of [-1,1])stud([u+a*.052,top,t],up,.78,true);
       const centre=shadow.point(vec(u,ground(0,0)+lift+.003,t),up,occlusion,.8);
       let prev;
       for(const [r,alpha] of [[.069,.67],[.107,.28],[.195,.08],[.33,0]]){
         const circle=[];
         for(let k=0;k<16;k++){
           const a=PI*k/8,sign=(n)=>Math.sign(n)*Math.sqrt(abs(n));
           const i=r*sign(cos(a)),j=r*sign(sin(a));
           circle.push(shadow.point(vec(u+i,ground(i,j)+lift+.003,t+j),up,occlusion,alpha))
         }
         for(let k=0;k<16;k++){
           const j=(k+1)%16;
           if(prev)shadow.tri(prev[k],prev[j],circle[k]);
           shadow.tri(prev?prev[j]:centre,circle[j],circle[k])
         }
         prev=circle
       }
     }
     // The castings rake inwards immediately below the seat bearer.
     rail([u,top,t],[u,.383,t*.86],.054,.051,.009,frame)
   }
   const rake=-.173,vertical=cos(rake),slope=sin(rake);
   const backNormal=vec(0,-slope,vertical);
   const spine=(u,h)=>[u,h,-.176+(h-.535)*Math.tan(rake)-.046/vertical];
   for(let row=0;row<7;row++){
     const z=.072*row-.214;
     rail([-.9135,.436,z],[.9135,.436,z],.038,.062,.0046,cedar(row),true)
   }
   for(let row=0;row<5;row++){
     const y=.535+.08*row,z=-.176-.014*row;
     rail([-.9085,y,z],[.9085,y,z],.07,.037,.0042,cedar(7+row),true,rake)
   }
   for(const sign of [-1,1]){
     const u=sign*.697;
     mount(u,-.169);mount(u,.169);
     rail([u,.389,-.236],[u,.389,.245],.056,.065,.008,frame);
     rail(spine(u,.38),spine(u,.881),.056,.051,.007,frame);
     rail([u,.446,.144],[u,.619,.166],.039,.044,.008,frame);
     rail([u,.617,-.18],[u,.617,.197],.028,.05,.007,frame);
     rail([u,.642,-.18],[u,.642,.21],.022,.07,.007,cedar(12+sign),true);
     for(const z of [-.119,.151])stud([u,.653,z],up,.75);
     for(let row=1;row<7;row++){
       if(row!==5)stud([u,.455,.072*row-.214],up)
     }
     for(let row=0;row<5;row++){
       const y=.535+.08*row,z=-.176-.014*row;
       if(row!==1)stud([u,y-.0185*slope,z+.0185*vertical],backNormal);
       stud([u,y+.074*slope,z-.074*vertical],backNormal.clone().negate(),.84,true)
     }
   }
   rail([-.698,.232,-.16],[.698,.232,-.16],.042,.042,.006,frame);
   if(!close)return boards.mesh(far);
   const parts=new T.Group();
   parts.add(boards.mesh(wood),steel.mesh(metal),shadow.mesh(contact));
   return parts
 }
 const fitted=new T.Group();
 fitted.name='Roth • fitted benches';
 for(const seat of D.shoreSeats){
   const detail=new T.LOD();
   detail.name='Roth • bench '+seat.id;
   detail.position.set(seat.x,seat.floor,seat.z);
   detail.rotation.y=seat.yaw;
   detail.addLevel(bench(seat,true),0);
   detail.addLevel(bench(seat,false),19,.15);
   fitted.add(detail)
 }
 bank.add(fitted);
 for(const obj of [original,irons]){
   obj.removeFromParent();obj.geometry.dispose();obj.material.dispose()
 }
}
