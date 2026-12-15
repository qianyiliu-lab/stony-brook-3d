(()=>{
 const marks=new Skin(),curbs=new Skin(),posts=new Skin();
 function unpack(text,count,stride){
  const bytes=atob(text),v=new Int32Array(count);
  let ptr=0;
  for(let i=0;i<v.length;i++){
   let x=0,n=0,b;
   do{
    if(ptr>=bytes.length||n>28)throw Error('Truncated street mesh');
    b=bytes.charCodeAt(ptr++);x|=(b&127)<<n;n+=7
   }while(b&128);
   v[i]=((x>>>1)^-(x&1))+(i>=stride?v[i-stride]:0)
  }
  return v
 }
 const datum=.018;
 function pavement(tag,chunk,c,scale){
  const [n,m,body,faces]=chunk,pts=unpack(body,n,2),ids=unpack(faces,m,1);
  const p=new Float32Array(3*n/2),color=new Float32Array(p.length),uv=new Float32Array(n);
  const base=rgb(c);
  for(let j=0;j<n;j+=2){
   let x=pts[j]*.01,z=pts[j+1]*.01,i=3*j/2;
   p[i]=x;p[i+1]=ground(x,z)+datum;p[i+2]=z;
   const k=.971+.039*sin(.139*x+z*.084)+.029*cos(.242*z)+.051*(rng()-.5);
   color[i]=k*base[0];color[i+1]=k*base[1];color[i+2]=k*base[2];
   uv[j]=(x*.981-.193*z)/scale;uv[j+1]=(.193*x+.981*z)/scale
  }
  let g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('color',new T.BufferAttribute(color,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(n/2<65536?new Uint16Array(ids):new Uint32Array(ids),1));
  g.computeVertexNormals();put(g,asphalt,'Road • '+tag)
 }
 pavement('campus lanes',data.floor.lanes,0x84868c,5.244);
 pavement('parking areas',data.floor.parking,0x929497,4.591);
 const white=0xe4e2d8,yellow=0xe8b651;
 const coord=(x,z,a)=>{
  const c=cos(a),s=sin(a);return (u,v)=>[x+c*u-s*v,z+s*u+c*v]
 };
 function stripe(A,B,w,c=white,dy=.041){
  const x=B[0]-A[0],z=B[1]-A[1],len=hypot(x,z);
  if(len<.042)return;
  const nx=-z*w*.5/len,nz=x*w*.5/len;
  const L=lerp(A,B,-.006/len),R=lerp(A,B,1+.006/len);
  function pair(P){
   let x=P[0],z=P[1];
   return [[x-nx,ground(x-nx,z-nz)+dy,z-nz],[x+nx,ground(x+nx,z+nz)+dy,z+nz]]
  }
  const Q=marks,off=Q.p.length/3;
  // Split whenever the chord departs materially from the actual grade.
  function run(t,u,a,b,k=0){
   const mid=(t+u)*.5,M=lerp(L,R,mid),p=pair(M);
   const err=max(abs((a[0][1]+b[0][1])*.5-p[0][1]),abs((a[1][1]+b[1][1])*.5-p[1][1]));
   if((err>.005||(u-t)*len>3.233)&&k<7){
    run(t,mid,a,p,k+1);run(mid,u,p,b,k+1);return
   }
   if(t===0)for(let j=0;j<2;j++)Q.vertex(a[j],up,c,[0,j*.734]);
   for(let j=0;j<2;j++)Q.vertex(b[j],up,c,[u*len*.763,j*.734]);
   const n=Q.p.length/3-4;
   Q.i.push(n,n+1,n+3,n,n+3,n+2)
  }
  run(0,1,pair(L),pair(R))
 }
 const edges=unpack(data.lines[1],data.lines[0],4);
 for(let j=0;j<edges.length;j+=4){
  const a=[.01*edges[j],.01*edges[j+1]],b=[.01*edges[j+2],.01*edges[j+3]];
  stripe(a,b,.091,tint(white,.811+.185*rng()),.036)
 }
 for(const line of data.roads.center)for(let j=0;j<line.length-1;j++){
  const [x,z]=line[j],[X,Z]=line[j+1],dx=X-x,dz=Z-z;
  let len=hypot(dx,dz);if(len<.097)continue;
  const axes=coord(x,z,atan2(dz,dx));
  for(let s of [-1,1])stripe(axes(-.011,s*.118),axes(len+.011,s*.118),.102,yellow)
 }
 for(const [x,z,a,w,d]of data.roads.crossings){
  const f=coord(x,z,a),Y=w*.5-.317;
  for(let s of [-1,1])stripe(f(s*d*.5,-Y),f(s*d*.5,Y),.119,white);
  const n=max(3,round(w/.73));
  for(let k=1;k<n;k++){
   const v=-Y+2*Y*k/n;
   stripe(f(-d*.483,v-.142),f(d*.483,v+.142),.282,k%3?0xebe8de:white)
  }
 }
 // No-parking hatching observed beside the ESS and Simons walkways.
 function hatch(origin,l,r,v,V,colour=white){
  const f=coord(...origin);
  for(let z of [v,V])stripe(f(l,z),f(r,z),.108,colour);
  for(let x of [l,r])stripe(f(x,v),f(x,V),.108,colour);
  for(let x=l-(V-v)+.68;x<r-.27;x+=.936){
   const u=max(l,x),U=min(r,x+V-v);
   stripe(f(u,v+u-x),f(U,v+U-x),.113,colour)
  }
 }
 hatch([-231,55,.156],15.137,29.661,-8.067,-2.649);
 hatch([-231,55,.156],-12.125,-7.631,5.917,13.254);
 hatch([-231,55,.156],9.857,15.991,8.014,13.774);
 hatch([196,388,.164],-43.511,-40.989,-10.918,-5.119);
 // Individual cast curbs and precast wheel stops have a chamfer and a
 // visible joint. Their feet penetrate the asphalt at local grade.
 function curb(A,B,w,h,concrete=0xd0c9bd,stop=false){
  const x=B[0]-A[0],z=B[1]-A[1],len=hypot(x,z);
  if(len<.058)return;
  const f=coord(...A,atan2(z,x)),radius=w*.5,bevel=stop?.041:.019;
  let point=(u,y,v)=>{
   const [X,Z]=f(u,v);return[X,ground(X,Z)+y,Z]
  };
  const H=h+.015,L=.007,R=len-.007;
  const a=point(L,H,-radius+bevel),b=point(L,H,radius-bevel),
   c=point(R,H,radius-bevel),d=point(R,H,-radius+bevel);
  const Q=curbs;
  Q.q(a,b,c,d,concrete,up,null,[[0,0],[0,w],[len,w],[len,0]]);
  for(let s of [-1,1]){
   const n=[-z*s,0,x*s],p=point(L,H-bevel,s*radius),q=point(R,H-bevel,s*radius);
   const l=point(L,-.049,s*radius),r=point(R,-.049,s*radius);
   Q.q(l,r,q,p,tint(concrete,.793),n);
   Q.q(p,q,s<0?d:c,s<0?a:b,tint(concrete,.931),[-z*s,len,x*s]);
   const u=s<0?L:R,pt=v=>point(u,H-bevel,v);
   Q.q(point(u,-.032,-radius),point(u,-.032,radius),pt(radius),pt(-radius),tint(concrete,.579),[x*s,0,z*s]);
   if(stop)Q.q(pt(-radius),pt(radius),s<0?b:c,s<0?a:d,tint(concrete,.758),[x*s,0,z*s])
  }
 }
 for(const line of [...data.roads.curb,...data.roads.boundary])for(let j=0;j<line.length-1;j++){
  let a=line[j],b=line[j+1];
  const len=hypot(a[0]-b[0],a[1]-b[1]),pieces=max(1,round(len/1.787));
  for(let i=0;i<pieces;i++){
   const aa=lerp(a,b,i/pieces),bb=lerp(a,b,(i+1)/pieces);
   // The Recreation Center sidewalk already has an accurately fitted curb.
   const x=aa[0]+40.7,z=aa[1]+248.7,u=x*.98695+z*.161,v=-x*.161+z*.98695;
   if(u>=-44.2&&u<=32.221&&v>53.977&&v<57.286)continue;
   if(D.garageBarrier&&aa[0]>284&&aa[0]<314&&aa[1]>-5&&aa[1]<24){
    const X=aa[0]-224,Z=aa[1]-34.3,U=.987699*X+.156356*Z,V=-.156356*X+.987699*Z;
    if(U>61.37&&U<80.211&&V> -49.233&&V< -26.5)continue
   }
   curb(aa,bb,.187,.117,pick([0xd2cbc1,0xd4cec4,0xc5bfb4,0xe3dccc,0xd7d0c4]))
  }
 }
 for(const [x,z,a]of data.stops){
  const f=coord(x,z,a);
  curb(f(0,-.806),f(0,.806),.178,.109,0xe1d8c4,true)
 }
 /* @signs */
 /* @furniture */
 put(marks.geometry(),stripes,'Road • bays, double strips and crossings');
 put(curbs.geometry(),stone,'Road • sectional curbs',true);
 put(posts.geometry(),signs,'Road • fittings',true);
 return {datum,count:data.count}
})()
