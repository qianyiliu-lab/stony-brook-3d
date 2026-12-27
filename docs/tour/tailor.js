'use strict';
// An extra level for arm's-length views. Run in one dedicated worker while walking.
// Never change the rig, the copy used by the IK solver, or the medium-distance LODs.
function sewCloseMesh({input,index,rest,avatar,id}){
 const {hypot,min,max,exp,sin,cos,abs,round}=Math;
 const src=input.position.array,base=input.normal.array,raw=input.tailoring.array,joints=input.skinIndex.array;
 const n=src.length/3,near=new Uint8Array(n);
 // Cape seams, hems, shoelaces and exposed forearms. Leave facial features,
 // lashes, the book grips, eyewear and individual hair cards in their own space.
 for(let i=0;i<n;i++){
   const m=raw[4*i],j=joints[4*i];
   near[i]=m===1||m===2||m===4||m===5||m===6||m===14||m===18||m===19||m===21||
     m===0&&(j>=8&&j<=10||j>=14&&j<=16||j>=24&&j<34)
 }
 // A shared edge is bisected only once. Split only incident facets along an
 // interface; UV and hard-normal splits still get their own interpolation.
 const table=new Map(),edges=[],output=[];
 function midpoint(a,b){
   if(!near[a]||!near[b])return -1;
   if(a>b){let t=b;b=a;a=t}
   const key=a*n+b;
   let i=table.get(key);
   if(i==null){i=n+edges.length/2;edges.push(a,b);table.set(key,i)}
   return i
 }
 for(let j=0;j<index.length;j+=3){
   const a=index[j],b=index[j+1],c=index[j+2];
   const x=midpoint(a,b),y=midpoint(b,c),z=midpoint(c,a);
   if(x>=0&&y>=0&&z>=0)output.push(a,x,z,x,b,y,z,y,c,x,y,z);
   else if(x>=0&&y>=0)output.push(x,b,y,a,x,y,a,y,c);
   else if(x>=0&&z>=0)output.push(a,x,z,x,b,c,x,c,z);
   else if(y>=0&&z>=0)output.push(z,y,c,a,b,y,a,y,z);
   else if(x>=0)output.push(a,x,c,x,b,c);
   else if(y>=0)output.push(a,b,y,a,y,c);
   else if(z>=0)output.push(a,b,z,z,b,c);
   else output.push(a,b,c)
 }
 const count=n+edges.length/2,data={};
 for(const k in input){
   const {array:a,size,normalized}=input[k];
   const dest=new a.constructor(count*size);dest.set(a);
   data[k]={array:dest,size,normalized};
   if(k==='skinIndex'||k==='skinWeight')continue;
   for(let i=0;i<edges.length;i+=2){
     const x=edges[i]*size,y=edges[i+1]*size,u=(n+i/2)*size;
     for(let h=0;h<size;h++)dest[u+h]=(a[x+h]+a[y+h])*.5
   }
 }
 const p=data.position.array,normal=data.normal.array;
 const bones=data.skinIndex.array,weights=data.skinWeight.array;
 const colors=data.color.array,mask=data.tailoring.array;
 const mixed=new Uint16Array(48),used=new Uint8Array(8);
 // Cubic edge tangents project onto the two endpoint tangent planes. A
 // restrained tangent at sharp creases prevents cloth from ballooning over a cuff.
 for(let i=0;i<edges.length;i+=2){
   const left=edges[i],right=edges[i+1],mid=n+i/2;
   const a=3*left,b=3*right,m=3*mid;
   const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2];
   const x=base[a],y=base[a+1],z=base[a+2],u=base[b],v=base[b+1],w=base[b+2];
   const k=mask[4*mid]=mask[4*left];
   const arc=(k===0?.074:k===4?.055:.119)*min(1,max(0,(x*u+y*v+z*w-.21)*2.5));
   const l=-(x*dx+y*dy+z*dz)*arc,r=(u*dx+v*dy+w*dz)*arc;
   const length=hypot(x+u,y+v,z+w);
   if(length>.001){
     normal[m]=(x+u)/length;normal[m+1]=(y+v)/length;normal[m+2]=(z+w)/length
   }else{normal[m]=x;normal[m+1]=y;normal[m+2]=z}
   p[m]+=x*l+u*r;p[m+1]+=y*l+v*r;p[m+2]+=z*l+w*r;
   // Combine up to eight influences. Normalize the four strongest to exactly
   // 255, including joints that occur in a different slot at each end.
   let len=0;
   for(let j=0;j<8;j++){
     const ix=(j<4?left:right)*4+(j&3),bone=bones[ix],w=weights[ix];
     if(!w)continue;
     if(!mixed[bone])used[len++]=bone;
     mixed[bone]+=w
   }
   let sum=0;
   for(let j=0;j<min(4,len);j++){
     let best=j;
     for(let h=j+1;h<len;h++)if(mixed[used[h]]>mixed[used[best]])best=h;
     const a=used[best];used[best]=used[j];used[j]=a;
     sum+=mixed[a];bones[4*mid+j]=a
   }
   let done=0;
   for(let j=0;j<len;j++){
     if(j<4){const w=round(255*mixed[used[j]]/sum);weights[4*mid+j]=w;done+=w}
     mixed[used[j]]=0
   }
   weights[4*mid]+=255-done
 }
 const hip=rest[0][1],knee=rest[6][1],ankle=rest[7][1],elbow=rest[9],wrist=rest[10],shoulder=rest[8];
 const scale=.84/hip;
 const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 const bell=t=>exp(-t*t);
 // Uneven, short compression ridges from the inside elbow to the cuff and
 // around the bent knee. Positions and shading normals use the same height field.
 function fold(x,y,z,leg){
   const side=x<0?-1:1;
   if(leg){
     let k=(y-knee)*scale,t=(y-ankle)*scale;
     const u=abs(x)-abs(rest[6][0])+.082*(y-knee),s=sin(13*z+side*.85+u*23);
     const front=smooth((z+.044)*7.41);
     const lower=.6*bell((t-.071)/.066);
     const L=t-.16*u*side-.009*sin(24*z+.7*side)+.004*cos(u*29-2);
     const kneeFold=k+.25*u*side+.021*sin(11*z+1.4*side+u*7.8);
     const thigh=hip-y;
     const hipPull=thigh+.35*u-.03*cos(z*17+.94*side);
     return smooth(t/.052)*smooth((thigh+.014)/.118)*(
       .0032*(1.13-.94*front)*bell((k+.018)/.112)*(sin(kneeFold*104+s)+.51*sin(kneeFold*178-s))
       +lower*.0034*(sin(L*121+1.11)+.71*sin(L*194+.4*s))
       +.0023*bell((thigh-.147)/.072)*front*(sin(hipPull*82+s)+.41*sin(hipPull*141))
       +.0017*bell((k+.166)/.178)*sin(k*27+u*58+13*z)*sin(19*z+2))
   }
   const X=abs(x),d=X+elbow[0],e=y-elbow[1],u=z-elbow[2];
   const arm=smooth((X+shoulder[0]-.038)/.066);
   let f=0;
   if(arm>0){
     const L=.627*d-.698*e+.352*u,dz=u-.28*L;
     const A=.46*(X+wrist[0])-.512*(y-wrist[1])+.717*(z-wrist[2]);
     const r=.706*d+.677*e;
     const soft=sin(28*r+side*1.7);
     const crease=L+.21*dz*side+.015*soft-.009*sin(27*dz+1.);
     const cuff=A+.18*r+.007*sin(21*dz+side*4.5);
     f+=arm*smooth(-A/.05)*(
        .00345*bell(L/.117)*(.57+.45*smooth((dz+.037)*13.9))*(sin(crease*92)+.48*sin(crease*136+.21+soft))
       +.0031*bell((A+.078)/.048)*(sin(cuff*108+.87)+.48*sin(cuff*184-soft))
       +.0016*bell((L+.134)/.102)*sin(r*67+u*23+L*19))
   }
   if(arm<1){
     const h=(y-hip)*scale,out=smooth((X-.033)/.094),t=h-.29*X+.023*sin(18*x+6*z);
     const rise=smooth((h-.043)/.074)*smooth((.462-h)/.148);
     f+=(1-arm)*rise*(.0036*bell((h-.125)/.094)*(.33+.6*out)*(sin(71*t)+.54*sin(121*t+.4))
       +.0033*out*bell((h-.318)/.121)*sin(67*x+22*h+18*z+.27*sin(h*71))
       +.0016*sin(15*h-66*x+7*z)*sin(28*z+5*h))
   }
   return f
 }
 const dd=.00138;
 let deformed=0;
 for(let i=0;i<count;i++){
   const k=mask[4*i];
   if(k!==1&&k!==2)continue;
   const j=i*3,x=p[j],y=p[j+1],z=p[j+2],leg=k===2;
   const value=fold(x,y,z,leg);
   if(abs(value)<.000002)continue;
   const a=normal[j],b=normal[j+1],c=normal[j+2];
   const ga=(fold(x+dd,y,z,leg)-value)/dd,gb=(fold(x,y+dd,z,leg)-value)/dd,gc=(fold(x,y,z+dd,leg)-value)/dd;
   const tangent=ga*a+gb*b+gc*c,strength=leg?.84:.88;
   const A=a-strength*(ga-tangent*a),B=b-strength*(gb-tangent*b),C=c-strength*(gc-tangent*c);
   const mag=1/max(.01,hypot(A,B,C));
   p[j]+=a*value;p[j+1]+=b*value;p[j+2]+=c*value;
   normal[j]=A*mag;normal[j+1]=B*mag;normal[j+2]=C*mag;
   const pigment=1+min(.088,max(-.196,value*(value<0?38:16)));
   colors[j]*=pigment;colors[j+1]*=pigment;colors[j+2]*=pigment;
   deformed++
 }
 const result={data,triangles:count<=65535?Uint16Array.from(output):Uint32Array.from(output),deformed,added:count-n,id,avatar};
 return result
}

// The near mesh takes the place of the existing finest level. It uses the very
// same skeleton, shaders and draw call. Limit both residents and pending work.
function fitCloseWardrobe(T,people,synchronous,D){
 const actors=people.actors,slots=new Map(),candidates=[],active=new Map();
 const workers=typeof Worker!=='undefined'&&!synchronous;
 const coarse=matchMedia('(pointer:coarse)').matches,limit=coarse?4:7;
 let worker=null,failed=false,pending=-1,next=0,tailored=false;
 const stats=people.group.userData.sewing={baked:0,active:0,pool:0,limit,added:0,worker:workers};
 for(const actor of actors){
   const lod=actor.mesh.children.find(o=>o.isLOD);
   const owner=lod?.levels[0].object;
   if(!owner?.isSkinnedMesh||!owner.geometry.attributes.tailoring)continue;
   if(actor.path.grass==='relax'&&(actor.avatar===5||actor.avatar===3))tuckSeatedPolo(T,actor);
   candidates.push({actor,owner,geometry:owner.geometry,d:1e9})
 }
 function payload({actor,geometry}){
   const input={};
   for(const [k,a] of Object.entries(geometry.attributes))input[k]={array:a.array,size:a.itemSize,normalized:a.normalized};
   return {input,index:geometry.index.array,rest:actor.model.row.joints,avatar:actor.avatar,id:actor.id}
 }
 function install(row){
   pending=-1;
   const g=new T.BufferGeometry();
   for(const [k,field]of Object.entries(row.data))g.setAttribute(k,new T.BufferAttribute(field.array,field.size,field.normalized));
   g.setIndex(new T.BufferAttribute(row.triangles,1));
   g.name='Near • articulated fabric';
   if(slots.size>=limit){
     const id=[...slots.keys()].find(i=>!active.has(i));
     if(id==null){g.dispose();return}
     slots.get(id).dispose();slots.delete(id)
   }
   slots.set(row.id,g);stats.pool=slots.size;stats.baked++;stats.added+=row.added;
   next=0
 }
 function disable(){
   worker?.terminate();worker=null;pending=-1;failed=true;stats.worker=false
 }
 function refine(c){
   if(synchronous)return install(sewCloseMesh(payload(c)));
   if(failed||pending!==-1)return;
   if(!workers){disable();return}
   try{
     if(!worker){
       worker=new Worker('tour/tailor.js?v=grove1',{name:'Campus clothing'});
       worker.onmessage=e=>install(e.data);
       worker.onerror=disable
     }
     pending=c.actor.id;
     // Preserve ownership of all source arrays for context recovery and IK.
     worker.postMessage(payload(c))
   }catch{disable()}
 }
 // The camera is sampled on a distance threshold. Turning in place does not
 // require new models. The old high resolution skin stays live during a build.
 function update(cam,time){
   if(!synchronous&&time<next)return;
   let changed=false;
   next=time+.102;
   const pos=cam.position,visible=[];
   if(D&&!tailored&&(synchronous||Math.hypot(pos.x-104.8,pos.z+33.5)<28)){
      stats.cloth=fitPicnicCloth(T,people,D);tailored=true
   }
   for(const c of candidates){
     const o=c.actor.mesh;
     if(!o.visible||!o.parent.visible||c.actor.host&&!c.actor.host.root.visible)continue;
     const x=o.position.x-pos.x,z=o.position.z-pos.z,y=o.position.y+.83-pos.y;
     const d=x*x+y*y+z*z;
     if(d>97)continue;
     c.d=d;visible.push(c)
   }
   visible.sort((a,b)=>a.d-b.d);
   if(visible.length>limit)visible.length=limit;
   for(const [id,c] of active){
     if(c.d<50&&visible.includes(c))continue;
     c.owner.geometry=c.geometry;active.delete(id);changed=true
   }
   for(const c of visible){
     const id=c.actor.id;
     if(!slots.has(id))refine(c);
     if(c.d>38||!slots.has(id)||active.has(id))continue;
     const g=slots.get(id);slots.delete(id);slots.set(id,g);
     active.set(id,c);c.owner.geometry=g;changed=true
   }
   stats.active=active.size;return changed
 }
 update.lost=()=>{for(const g of slots.values())g.dispose()};
 return update
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=e=>{
   const result=sewCloseMesh(e.data);
   self.postMessage(result,[result.triangles.buffer,...Object.values(result.data).map(v=>v.array.buffer)])
 }
}

// A tucked polo follows the raised thigh. Refit only the wearer's own copy;
// other students using this size or walking in the same shirt keep their fit.
function tuckSeatedPolo(T,actor){
 const m=actor.model,hip=m.rest[0].y,base=m.g.attributes;
 const position=base.position.clone(),joints=base.skinIndex.clone();
 const narrow=actor.avatar===3;
 const {abs,max,min,exp,sin}=Math;
 const cut=narrow?.64:.535,rise=narrow?.06:.077,hem=.039,belt=.009;
 const scale=narrow?.924:1;
 const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 for(let i=0;i<position.count;i++){
   const h=position.getY(i)-hip,x=position.getX(i),z=position.getZ(i);
   const q=m.tint[i],j=m.joints[4*i];
   if(h>.254||abs(x)>.226||j===8||j===9||j>=14)continue;
   if(q===2){
     const t=smooth((h+.047)/.124);
     if(t>0)position.setXYZ(i,x*(1-.025*t),hip+h+t*rise*(.505+.495*smooth((z+.082)*6.4)),z*(1-.021*t))
   }else if([1,14,18,19].includes(q)){
     // The woven lower band needs to follow the torso when the legs
     // are bent. Keep any upper-spine motion, including the breathing pose.
     for(let l=0;l<4;l++){
       const joint=joints.getComponent(i,l);
       if(joint===5||joint===11)joints.setComponent(i,l,0)
     }
     const t=smooth(1-(h+.021)/.231);
     const roll=smooth(1-(h+.016)/.157);
     const front=smooth((z+.054)*6.7);
     const lift=smooth((x+.071)*7);
     const fit=t*(.045+lift*.089)+roll*(1-cut);
     const u=h+.071*x+.007*sin(x*48+z*32);
     const fold=exp(-(((h-.095)/.068)**2))*sin(u*121)*.019;
     const back=(narrow?.004:.012)*(1-front)*exp(-((x/.113)**2)-(((h-.076)/.067)**2));
     const shift=scale*t*(hem+.043*front+.019*front*lift+.0026*sin(x*27+z*11)-.007*(1-front));
     const r=1-fit+fold;
     position.setXYZ(i,x*r,hip+h+shift,z*(1-fit*.92+fold)+roll*belt-back)
   }
 }
 actor.mesh.traverse(o=>{
   if(o.isSkinnedMesh&&o.geometry.attributes.position===base.position){
     o.geometry.setAttribute('position',position);
     o.geometry.setAttribute('skinIndex',joints)
   }
 })
}

// Re-fit the check blanket to the two current readers. The original baked
// height data still supplies the edge binding and the field kit. A distance
// field over the cloth measures pressure from the posed shoes, legs and hips.
// This is evaluated once, outside the draw loop, in metres.
function fitPicnicCloth(T,people,D){
 const cloth=people.group.getObjectByName('Afternoon on Staller Lawn');
 const kit=people.group.getObjectByName('Field notes and insulated flask');
 if(!cloth||!kit)return;
 const g=cloth.geometry,{position:p,color:c}=g.attributes,W=161,H=117;
 if(p.count!==W*H)return;
 const dist=new Float32Array(p.count).fill(1),v=new T.Vector3(),t=new T.Vector3(),b=new T.Vector3();
 let hits=0;
 for(const actor of people.actors){
   const f=actor.path;
   if(!f.grass||Math.hypot(f.x-kit.position.x,f.z-kit.position.z)>1.9)continue;
   const {joints,weights,g}=actor.model;
   const a=g.attributes.position;
   actor.mesh.updateMatrix();
   for(let i=0;i<a.count;i++){
     if(a.getY(i)>actor.model.rest[0].y+.22)continue;
     b.fromBufferAttribute(a,i);v.set(0,0,0);
     for(let j=i*4;j<i*4+4&&weights[j];j++)
       v.addScaledVector(t.copy(b).applyMatrix4(actor.transforms[joints[j]]),weights[j]/255);
     v.applyMatrix4(actor.mesh.matrix);
     if(v.y-f.floor>.184)continue;
     const [u,w]=D.toLawn(v.x,v.z);
     const x=Math.round(80+(u-13.60)*160/2.18),z=Math.round(58+(w-10.3)*116/1.57);
     for(let l=Math.max(1,z-2);l<=Math.min(H-2,z+2);l++)
       for(let j=Math.max(1,x-2);j<=Math.min(W-2,x+2);j++){
         const k=l*W+j;
         const dx=v.x-p.getX(k),dy=Math.max(0,v.y-p.getY(k)),dz=v.z-p.getZ(k);
         const gap=Math.sqrt(dx*dx+dy*dy+dz*dz);
         if(gap<dist[k]){dist[k]=gap;hits++}
       }
   }
 }
 if(!hits)return;
 const relax=(k,d)=>{dist[k]=Math.min(dist[k],.01352+Math.min(dist[k-d],dist[k-d*W]),
   .01918+Math.min(dist[k-d*W+1],dist[k-d*W-1]))};
 for(let k=W+1;k<dist.length-W-1;k++)relax(k,1);
 for(let k=dist.length-W-2;k>W;k--)relax(k,-1);
 const tr=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 let low=1;
 for(let k=0;k<dist.length;k++){
   const x=p.getX(k),z=p.getZ(k),y=p.getY(k),d=dist[k];
   const edge=Math.min(k%W,W-1-k%W,Math.floor(k/W),H-1-Math.floor(k/W));
   const mix=tr((edge-1)/5)*tr((Math.hypot(x-kit.position.x,z-kit.position.z)-.266)/.109);
   if(!mix)continue;
   // Keep the arched shoe tips clear of the fabric. The heavier heel
   // presses lower, leaving a small fold outside the contact patch.
   const load=1-tr(d/.041),rim=tr((d-.009)/.033)*(1-tr((d-.044)/.073));
   const wrinkle=rim*.0026*Math.sin(d*88+x*46-z*12);
   const floor=load>0?D.outdoorY(x,z):y;
   const h=Math.max(-.005,Math.min(.002,floor+.0088-y));
   p.setY(k,y+mix*(load*h+wrinkle));
   const ao=1-.48*Math.exp(-d/.03)-.363*Math.exp(-d/.137);
   low=Math.min(low,ao);
   const tint=(old,value)=>old+mix*(Math.min(old*.79+.21*value,value)*(.94+.06*old)-old);
   c.setXYZ(k,tint(c.getX(k),.055+.945*ao),tint(c.getY(k),.023+.977*ao),tint(c.getZ(k),ao))
 }
 p.needsUpdate=c.needsUpdate=true;g.computeVertexNormals();
 return {hits,low}
}
