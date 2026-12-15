// Geometry tools shared by the public rooms, water works and site furniture.
// Dimensions are in metres. Positive planar rotation takes +X towards +Z.
class Fabric {
 constructor(T,root) {
   this.T=T;this.root=root;this.parts=new Map();this.rgb=new T.Color();
   this.p=new T.Vector3();this.q=new T.Vector3();this.r=new T.Vector3();
 }
 surface(name,options={}){
   const m=new this.T.MeshStandardMaterial({vertexColors:true,roughness:.78,...options});
   m.name=name;return m
 }
 part(m){
   if(!this.parts.has(m))this.parts.set(m,{p:[],n:[],c:[],i:[],t:[]});
   return this.parts.get(m)
 }
 pt(b,x,y,z,nx,ny,nz,col,u,v,strength=1){
   const c=typeof col==='number'?this.rgb.setHex(col):col;
   b.p.push(x,y,z);b.n.push(nx,ny,nz);b.t.push(u,v);
   b.c.push(c.r*strength,c.g*strength,c.b*strength);return b.p.length/3-1
 }
 quad(m,P,Q,R,S,color,scale=1,offset=[0,0],ao=[1,1,1,1]){
   const b=this.part(m);
   const east=this.p.fromArray(Q).sub(this.q.fromArray(P)),south=this.r.fromArray(S).sub(this.q);
   const n=this.q.crossVectors(east,south).normalize(),u=east.length()/scale,v=south.length()/scale;
   const [l,t]=offset,i=b.p.length/3;
   this.pt(b,...P,n.x,n.y,n.z,color,l,t,ao[0]);this.pt(b,...Q,n.x,n.y,n.z,color,l+u,t,ao[1]);
   this.pt(b,...R,n.x,n.y,n.z,color,l+u,t+v,ao[2]);this.pt(b,...S,n.x,n.y,n.z,color,l,t+v,ao[3]);
   b.i.push(i,i+1,i+2,i,i+2,i+3);
 }
 // Rounded edges follow a constant spherical radius even on slender pieces.
 block(m,col,x,y,z,w,h,d,a=0,bevel=0,scale=1,base=1){
   const b=this.part(m),e=[w*.5,h*.5,d*.5],r=Math.min(...e)*.96;
   if(r<=0)throw Error('Degenerate block '+m.name);
   const rad=Math.min(bevel,r),ct=Math.cos(a),st=Math.sin(a);
   const q=[0,0,0],g=[0,0,0],normal=[0,0,0];
   const uv0=x*.718+z*.312,uv1=y*.413+z*.182;
   for(let i=0;i<3;i++)for(let side=-1;side<=1;side+=2){
     const j=(i+(side>0?1:2))%3,k=3-i-j;
     const N=rad?4:2,o=b.p.length/3;
     for(let v=0;v<N;v++)for(let u=0;u<N;u++){
       q[i]=e[i]*side;
       q[j]=u===0?-e[j]:u===N-1?e[j]:(u===1?-1:1)*(e[j]-rad);
       q[k]=v===0?-e[k]:v===N-1?e[k]:(v===1?-1:1)*(e[k]-rad);
       if(!rad){
          g[0]=q[0];g[1]=q[1];g[2]=q[2];normal[i]=side;normal[j]=normal[k]=0;
       }else{
          for(let l=0;l<3;l++){
            g[l]=Math.max(-e[l]+rad,Math.min(e[l]-rad,q[l]));normal[l]=q[l]-g[l]
          }
          let len=Math.hypot(...normal);
          for(let l=0;l<3;l++){normal[l]/=len;g[l]+=normal[l]*rad}
       }
       this.pt(b,x+ct*g[0]-st*g[2],y+g[1],z+st*g[0]+ct*g[2],
          ct*normal[0]-st*normal[2],normal[1],st*normal[0]+ct*normal[2],col,
          (uv0+(i===0?g[2]:g[0]))/scale,(uv1+(i===1?g[2]:g[1]))/scale,1.-(1-base)*(.5-.5*g[1]/e[1]));
       if(u&&v){const off=o+u+N*v;b.i.push(off-1-N,off-N,off,off-1-N,off,off-1)}
     }
   }
 }
 beam(m,col,p,q,w,h,rad=0){
   const dx=q[0]-p[0],dz=q[1]-p[1];
   this.block(m,col,(p[0]+q[0])*.5,h[0],(p[1]+q[1])*.5,Math.hypot(dx,dz),h[1],w,Math.atan2(dz,dx),rad)
 }
 rod(m,col,P,Q,r,rb=r,N=10,caps=true){
   const b=this.part(m),ax=this.p.fromArray(Q).sub(this.q.fromArray(P)),L=ax.length();
   if(L<1e-5)return;ax.divideScalar(L);
   const sy=Math.abs(ax.y)<.92;
   let e=this.q.set(0,sy?1:0,sy?0:1).cross(ax).normalize(),f=this.r.crossVectors(ax,e);
   let o=b.p.length/3, slope=(r-rb)/L,t=1/Math.sqrt(1+slope*slope);
   for(let end=0;end<2;end++)for(let i=0;i<=N;i++){
     const angle=i*2*Math.PI/N,ct=Math.cos(angle),st=Math.sin(angle),g=end?rb:r,pt=end?Q:P;
     let nx=e.x*ct+f.x*st,ny=e.y*ct+f.y*st,nz=e.z*ct+f.z*st;
     this.pt(b,pt[0]+nx*g,pt[1]+ny*g,pt[2]+nz*g,(nx+slope*ax.x)*t,(ny+slope*ax.y)*t,(nz+slope*ax.z)*t,col,i/N,end*L);
     if(end&&i){let h=o+i;b.i.push(h-1,h,h+N+1,h-1,h+N+1,h+N)}
   }
   if(caps)for(let i=1;i<N-1;i++){let k=o+N+1;b.i.push(o,o+i+1,o+i,k,k+i,k+i+1)}
 }
 flush(){
   const T=this.T,list=[];
   for(let [mat,b] of this.parts){
     if(!b.p.length)continue;
     const geo=new T.BufferGeometry();
     for(let [key,field,d] of [['position','p',3],['normal','n',3],['color','c',3],['uv','t',2]])geo.setAttribute(key,new T.Float32BufferAttribute(b[field],d));
     geo.setIndex(b.i);geo.computeBoundingSphere();
     const o=new T.Mesh(geo,mat);o.name=mat.name;
     o.castShadow=!mat.transparent;o.receiveShadow=true;this.root.add(o);list.push(o)
   }
   this.parts.clear();return list
 }
}
