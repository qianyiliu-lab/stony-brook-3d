'use strict';
const {objects,geometry,mats,index,rooms,array,pack,save,mb}=require('./source.cjs');
// A mesh can span many districts. Split triangles, not whole buildings.
// All close-up faces survive. The large structural faces have a longer
// residency than small components. Public rooms are separate pages.
const byRoom=new Map(rooms.map(r=>[r.root,r.id]));
const packets=new Map(),used=new Set();
const cell=[292,122,64,32],flags={cast:1,receive:2,basic:4,staticInstance:8,liquid:16};

function packet(x,z,l,room){
 const size=cell[l],u=Math.floor(x/size+.5),v=Math.floor(z/size+.5);
 const k=room?'inside/'+room:l+'/'+u+'/'+v;
 let p=packets.get(k);
 if(!p){
   p={key:k,level:l,room,box:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],sources:new Map(),tri:0,vertices:0};
   packets.set(k,p)
 }
 return p
}
const bound=(box,x,y,z)=>{
 if(x<box[0])box[0]=x;if(y<box[1])box[1]=y;if(z<box[2])box[2]=z;
 if(x>box[3])box[3]=x;if(y>box[4])box[4]=y;if(z>box[5])box[5]=z
};
const byId=new Map(),decoded=new Map();
function values(a){
 const v=array(a);
 if(!a.norm)return v;
 if(!decoded.has(a.i)){
    const d={Int16Array:32767,Uint16Array:65535,Int8Array:127,Uint8Array:255}[a.type];
    if(!d)throw Error('Unknown normalised buffer '+a.type);
    decoded.set(a.i,Float32Array.from(v,x=>Math.max(-1,x/d)))
 }
 return decoded.get(a.i)
}
for(const q of objects){
 if(q.g==null||q.m==null||q.type!=='Mesh'&&q.type!=='InstancedMesh')continue;
 const P=[];for(let a=q;a.parent>=0;a=objects[a.parent])P.unshift(a);
 const [branch,block]=P,parent=objects[q.parent],name=q.name;
 const section=block?.name||'';
 if(![index.land,index.blocks,index.detail,index.civic,index.flora,index.street].includes(branch.i)&&!branch.name.includes('understory'))continue;
 if(P.some(a=>[index.people,index.birds,index.trees].includes(a.i)))continue;
 if(/Staller Steps • east landing|Campus • 6 m terrain|Circle Road • bus bays|Staller • living turf|Campus transit|Light pools|Roth • rippled meniscus|Meadow • late-season|Autumn foliage ×|Trunks ×/.test(section))continue;
 if(/Breeze •|Spray •|Brook • impact/.test(name))continue;
 if(!mats[q.m].visible||q.count===0)continue;
 if(q.instances&&name.includes(' × ')&&q.count!==+name.split(' × ')[1]&&parent.name===name)continue;
 if(parent.type==='LOD'&&q.i!==parent.i+2)continue;
 if(/Road .*•.* • L[12] /.test(name))continue;
 if(!q.visible&&parent.type!=='LOD'&&!name.endsWith(' ambient contact'))continue;
 const gg=geometry[q.g],a=gg.attributes,mt=mats[q.m];
 if(!a.position||!a.normal)continue;
 const pos=values(a.position),norm=values(a.normal),uv=(mt.map!=null||mt.alphaMap!=null||mt.normalMap!=null||mt.emissiveMap!=null)&&a.uv?values(a.uv):null;
 const col=mt.vertexColors&&a.color?values(a.color):null;
 const cSize=col?a.color.size:0;
 const ix=array(gg.index),nb=ix?.length??pos.length/3;
 const room=P.map(z=>byRoom.get(z.i)).find(Boolean);
 const wet=/Roth Pond and water|stream|cascade|ripples|brook.*water|jet pool|fountain.*water/i.test(name);
 const mask=(q.castShadow?flags.cast:0)+(q.receiveShadow?flags.receive:0)+(q.instances?flags.staticInstance:0)+(wet?flags.liquid:0);
 const who={q,ix,mt,pos,norm,col,cSize,uv,mask,room};
 byId.set(q.i,who);
 const m=q.matrix,wp=new Float32Array(pos.length),wn=new Float32Array(norm.length);
 const A=1/(m[0]**2+m[1]**2+m[2]**2),B=1/(m[4]**2+m[5]**2+m[6]**2),C=1/(m[8]**2+m[9]**2+m[10]**2);
 for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    wp[i]=m[0]*x+m[4]*y+m[8]*z+m[12];
    wp[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
    wp[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
    const u=norm[i]*A,v=norm[i+1]*B,w=norm[i+2]*C;
    const nx=m[0]*u+m[4]*v+m[8]*w,ny=m[1]*u+m[5]*v+m[9]*w,nz=m[2]*u+m[6]*v+m[10]*w;
    const f=127/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    wn[i]=nx*f;wn[i+1]=ny*f;wn[i+2]=nz*f
 }
 who.wp=wp;who.wn=wn;
 if(![...wp.subarray(0,3),...wn.subarray(0,3)].every(Number.isFinite))throw Error('Bad transform '+name);
 const road=section.includes('road and parking');
 const garden=section.includes('Gardens •');
 const fine=/grasses|underplanting|acorns|grate|lettering|individual|shrubs|leaf litter|autumn littoral|understory|root zones|fallen maple|soft leaf|canopy shade|hostas/i.test(name+' '+section);
 const external=branch.i===index.blocks;
 // Preserve the exact actor-space geometry on repeated benches, lamps,
 // vehicles and auditorium seats. A tile only stores the active transforms.
 if(q.instances){
   const mat=array(q.instances);
   const l=room?2:/Road •/.test(name)||/×/.test(name)?1:2;
   for(let j=0;j<q.count;j++){
     const k=j*16,x=mat[k+12],y=mat[k+13],z=mat[k+14];
     const wx=m[0]*x+m[4]*y+m[8]*z+m[12],wy=m[1]*x+m[5]*y+m[9]*z+m[13],wz=m[2]*x+m[6]*y+m[10]*z+m[14];
     const p=packet(wx,wz,l,room);
     bound(p.box,wx,wy,wz);
     if(!p.sources.has(q.i))p.sources.set(q.i,[]);
     p.sources.get(q.i).push(j)
   }
   continue
 }
 const samples=new Map();
 const micro=/fescue|hostas|fallen|windrows|ornamental grasses|grass, sedge|underplanting|foliage|inscription|branch |bamboo|root zones|canopy shade/i.test(name);
 for(let j=0;j+2<nb;j+=3){
   const i=3*(ix?ix[j]:j),b=3*(ix?ix[j+1]:j+1),c=3*(ix?ix[j+2]:j+2);
   const x=wp[i],y=wp[i+1],z=wp[i+2];
   const ux=wp[b]-x,uy=wp[b+1]-y,uz=wp[b+2]-z,vx=wp[c]-x,vy=wp[c+1]-y,vz=wp[c+2]-z;
   const dx=uy*vz-uz*vy,dy=uz*vx-ux*vz,dz=ux*vy-uy*vx;
   const area2=dx*dx+dy*dy+dz*dz;
   if(!(area2>1e-20))continue;
   let l=room||fine?2:external||area2>170?0:area2>.03||road||garden?1:2;
   if(garden)l=2;
   if(l===2&&!room&&(micro||area2<.000025&&!/bronze name|wordmark|channel letter|relief letter/i.test(name)))l=3;
   if(wet)l=1;
   const p=packet(x+(ux+vx)/3,z+(uz+vz)/3,l,room);
   let ids=samples.get(p);if(!ids){ids=[];samples.set(p,ids);p.sources.set(q.i,ids)}
   ids.push(j)
 }
}
const round=v=>Math.round(v*10000)/10000;
const info=[];
function write(p){
 const file=pack(),parts=[];
 for(const [id,list]of p.sources){
   const {q,ix,mt,cSize,col,uv,wp,wn,mask,pos}=byId.get(id);
   let start=0;
   const inst=q.instances;
   const total=inst?ix?.length/3??pos.length/9:list.length;
   const table=new Map(),items=[],indices=[];
   while(start<total){
     table.clear();items.length=0;indices.length=0;
     while(start<total&&items.length<65532){
       const j=inst?start*3:list[start];start++;
       for(let f=j;f<j+3;f++){
          const i=ix?ix[f]:f;
          let which=table.get(i);
          if(which==null){which=items.length;items.push(i);table.set(i,which)}
          indices.push(which)
       }
     }
     if(!items.length)continue;
     const v=items.length,t=indices.length/3;
     const pp=inst?pos:wp;
     const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
     let range=1;
     for(const i of items){
       const j=3*i;
       bound(box,pp[j],pp[j+1],pp[j+2]);
       if(cSize)range=Math.max(range,col[i*cSize],col[i*cSize+1],col[i*cSize+2])
     }
     if(!box.every(Number.isFinite))throw Error('Non-finite bounds for '+q.name);
     const size=Math.max(.0001,box[3]-box[0],box[4]-box[1],box[5]-box[2]);
     const opaque=!mt.transparent&&mt.opacity>=1;
     const a=new Uint16Array(v*3),n=new Int8Array(v*3),c=col?new Uint8Array(v*cSize):null;
     const u=uv?new Float32Array(v*2):null;
     const normal=inst?values(geometry[q.g].attributes.normal):wn;
     for(let k=0;k<v;k++){
       const i=items[k],j=3*i;
       for(let l=0;l<3;l++){
         a[3*k+l]=Math.round((pp[j+l]-box[l])*(65535/size));
         n[3*k+l]=Math.round(normal[j+l]*(inst?127:1))
       }
       if(u){u[2*k]=uv[2*i];u[2*k+1]=uv[2*i+1]}
       if(c)for(let d=0;d<cSize;d++)c[k*cSize+d]=Math.round(Math.min(1,col[i*cSize+d]/(d===3?1:range))*255);
     }
     let im=-1,ic=-1,instances=0;
     if(inst){
       instances=list.length;
       const matrix=array(inst),colors=array(q.colors),mat=new Float32Array(16*instances),paint=colors?new Float32Array(3*instances):null;
       const M=q.matrix;
       for(let k=0;k<instances;k++){
         const pos=list[k]*16,r=k*16;
         for(let j=0;j<4;j++){
            const f=pos+4*j;
            for(let h=0;h<4;h++)mat[r+4*j+h]=M[h]*matrix[f]+M[h+4]*matrix[f+1]+M[h+8]*matrix[f+2]+M[h+12]*matrix[f+3]
         }
         if(paint)paint.set(colors.subarray(3*list[k],3*list[k]+3),3*k)
       }
       im=file.add(mat);ic=file.add(paint)
     }else{
       bound(p.box,box[0],box[1],box[2]);bound(p.box,box[3],box[4],box[5])
     }
     const attr=[file.add(a),file.add(n),file.add(c),file.add(u),file.add(Uint16Array.from(indices))];
     const part={m:q.m,mask,v,t,s:size,b:box.slice(0,3),attr};
     if(cSize)part.c=cSize;
     if(range>40)throw Error('Unexpected vertex radiance '+q.name+' '+range);
     if(range>1.0001)part.r=round(range);
     if(q.renderOrder)part.o=q.renderOrder;
     if(inst)part.inst=[instances,im,ic];
     if(!opaque&&q.name.endsWith(' ambient contact'))part.contact=round(box[1]);
     parts.push(part);p.tri+=t*(instances||1);p.vertices+=v;used.add(q.m)
   }
 }
 if(!parts.length)return;
 const d=file.encode(parts);
 info.push({...d,key:p.key,level:p.level,room:p.room,box:p.box.map(round),tri:p.tri,n:parts.length,v:p.vertices})
}
for(const p of packets.values())write(p);
const sum=(a,f)=>a.reduce((s,q)=>s+f(q),0);
for(const [k,t]of Object.entries(Object.groupBy(info,q=>q.room||q.level))){
 console.log(k,t.length,'pages',mb(sum(t,q=>q.transfer)),'MB on wire',mb(sum(t,q=>q.bytes)),'MB expanded',Math.round(sum(t,q=>q.tri)/1000),'k triangles',sum(t,q=>q.n),'batches')
}
save('tiles',{info,used:[...used]});
