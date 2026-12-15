// East Campus. Local metres from the northwest turn of the podium.
// Source: NYS 2024 aerial LiDAR and OSM. See east/SKYLINE.md.
function replacesEast(id){
 return [60922552,60922548,834561129,561120847,54509740,836633184].includes(id);
}
function addEastSilhouette(T,parent,D){
 'use strict';
 const {sin,cos,hypot,atan2,PI}=Math,turn=PI*2,deg=Math.atan2(23.77,144.42),C=cos(deg),S=sin(deg);
 const district=new T.Group();district.name='East • Health Sciences skyline';parent.add(district);
 let seed=930179;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const at=([u,h,v])=>[484.01+u*C-v*S,h,446.26+u*S+v*C];
 const tint=(col,f=1)=>(col.isColor?col.clone():new T.Color(col)).multiplyScalar(f);
 function canvas(name,w,h,draw){
   const el=document.createElement('canvas');el.width=w;el.height=h;
   const c=el.getContext('2d',{willReadFrequently:true});draw(c,w,h);
   const a=new T.CanvasTexture(el);a.name='East • '+name;
   a.wrapS=a.wrapT=T.RepeatWrapping;a.anisotropy=4;a.colorSpace=T.SRGBColorSpace;return a;
 }
 const groups=[],islands=[];
 class Batch {
   constructor(name,options={}){
     this.name='East • '+name;
     this.mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.8,...options});
     this.mat.name=this.name;this.pts=[];this.clr=[];this.tex=[];this.idx=[];groups.push(this);
   }
   poly(verts,co,uv,shade){
     const off=this.pts.length/3,cc=co.isColor?co:new T.Color(co);
     for(let j=0;j<verts.length;j++){
       const f=shade?.[j]??1;
       this.pts.push(...at(verts[j]));this.clr.push(cc.r*f,cc.g*f,cc.b*f);
       if(uv)this.tex.push(...uv[j]);
       else this.tex.push(verts[j][0]/6.5,verts[j][2]/6.5);
     }
     for(let i=2;i<verts.length;i++)this.idx.push(off,off+i-1,off+i);
   }
   finish(){
     if(!this.idx.length)return;
     const g=new T.BufferGeometry();
     for(const [key,data,sz] of [['position',this.pts,3],['color',this.clr,3],['uv',this.tex,2]])
       g.setAttribute(key,new T.Float32BufferAttribute(data,sz));
     g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();
     const o=new T.Mesh(g,this.mat);
     o.castShadow=o.receiveShadow=true;o.name=this.name;district.add(o);
   }
 }
 // Optical grain in the shell, cast-panel seams and rain streaks.
 const hides=canvas('cast stone weathering',896,896,(g,w,h)=>{
   g.fillStyle='#f4f3ed';g.fillRect(0,0,w,h);
   for(let j=0;j<6;j++)for(let i=0;i<6;i++){
     const x=i*w/6,y=j*h/6;
     g.fillStyle='rgba(71,60,52,'+(.024+.062*r())+')';
     g.fillRect(x,y,w/6,h/6);
     g.fillStyle='rgba(38,28,18,.6)';g.fillRect(x,y,1.6,h/6);g.fillRect(x,y,w/6,1.6);
     g.fillStyle='rgba(255,255,253,.7)';g.fillRect(x+2,y+2,w/6-2,1.1);
   }
   for(let j=0;j<338;j++){
     const x=w*r(),l=6+97*r()**2;
     const k=g.createLinearGradient(0,0,0,l*1.35);
     k.addColorStop(0,'rgba(47,37,30,'+(.094+.224*r())+')');k.addColorStop(1,'rgba(80,61,51,0)');
     g.fillStyle=k;g.fillRect(x,0,.96+22*r()**3,l*1.35);
   }
   const im=g.getImageData(0,0,w,h);
   for(let p=0;p<im.data.length;p+=4){
     const x1=p%3584/4,y1=p/3584;
     const y=(r()+r()-1)*28-4.*(1.+sin(.321*x1+1.2*sin(.167*y1)))*(.6+.31*cos(.029*y1))
           -1.48*(1.+cos(x1*.061+y1*.038+sin(.001*x1*y1)))-2.28*(1.+cos(y1*.213+cos(x1*.169)));
     for(let i=0;i<3;i++)im.data[p+i]+=y;
   }
   g.putImageData(im,0,0);
 });
 const ripples=canvas('insulated glass',640,512,(g,w,h)=>{
   const grad=g.createLinearGradient(0,0,0,h);
   grad.addColorStop(0,'#778289');grad.addColorStop(.095,'#d8e3f5');
   grad.addColorStop(.86,'#a8b6c4');grad.addColorStop(.991,'#647479');
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   for(let j=0;j<16;j++){
     g.fillStyle='rgba(38,38,48,'+(.045+r()*.25)+')';g.fillRect(j*40,0,40,h);
     g.fillStyle='#31434b';g.fillRect(j*40,0,1.5,h);
     g.fillStyle='rgba(255,255,245,.6)';g.fillRect(j*40+1,0,.9,h);
   }
 });
 const stucco=new Batch('curved concrete panels',{map:hides,roughness:.83});
 const wall=new Batch('site concrete');
 const roofs=new Batch('roof terraces',{roughness:.891});
 
 const stripe=new Batch('slate and bronze',{metalness:.23,roughness:.52});
 const lite=new Batch('window glass',{roughness:.18,metalness:.26});
 const dusk=new Batch('glazing at dusk',{roughness:.161,emissive:0xf9d7a8,emissiveIntensity:.054});
 const ribbon=new Batch('MART glass fins',{map:ripples,roughness:.136,metalness:.37});
 const silver=new Batch('silver mullions',{metalness:.57,roughness:.36});
 const offwhite=0xc7bba9,ash=0x626265,limestone=0xb8aca2,plate=0x442e33;
 const A=0xbcbcb8,black=0x31343d,char=0x3c3d44,sill=0x676466;
 const low=0x314253,glass=0x6c91ab;
 // A run is positive in the clockwise direction, with left normal outwards in u,v.
 function line(a,b){
   const w=hypot(b[0]-a[0],b[1]-a[1]),cs=(b[0]-a[0])/w,sn=(b[1]-a[1])/w;
   const P=(s,y,d=0)=>[a[0]+s*cs+d*sn,y,a[1]+s*sn-d*cs];
   const panel=(B,c,x,X,y,Y,d=0,n=1,t=1,u=0,v=0,sh=null)=>{
     B.poly([P(x,y,d),P(x,Y,d),P(X,Y,d),P(X,y,d)],c,[[u,v],[u,v+t],[u+n,v+t],[u+n,v]],sh)
   };
   return {w,cs,sn,P,panel};
 }
 function around(poly,fn){
   for(let j=0;j<poly.length;j++){
     const a=poly[j],b=poly[(j+1)%poly.length];
     if(hypot(b[0]-a[0],b[1]-a[1])>.01)fn(line(a,b),j,a,b);
   }
 }
 function top(B,c,poly,y,invert=false){
   const face=poly.map(a=>new T.Vector2(...a)),off=B.pts.length/3;
   for(const [i,j,k] of T.ShapeUtils.triangulateShape(face,[])){
     const pts=(invert?[i,j,k]:[i,k,j]).map(j=>[poly[j][0],y,poly[j][1]]);
     B.poly(pts,c)
   }
   if(B===roofs&&B.pts.length/3>off)islands.push([off,B.pts.length/3,y,poly]);
 }
 function prism(B,c,poly,y,Y,roof=c,base=true){
   around(poly,({w,panel})=>panel(B,c,0,w,y,Y,0,w/5,(Y-y)/5,0,0,[.74,1,1,.74]));
   top(B===wall?roofs:B,roof,poly,Y);if(base)top(B,tint(c,.69),poly,y,true);
 }
 const sq=(a,b,x,z)=>[[a,b],[x,b],[x,z],[a,z]];
 function block(B,c,a,b,x,z,y,Y,roof=c,base=true){prism(B,c,sq(a,b,x,z),y,Y,roof,base)}
 function arc(x,z,rr,k=40,f=0){
   return Array.from({length:k},(_,i)=>[x+rr*cos(f+turn*i/k),z+rr*sin(f+turn*i/k)]);
 }
 function beam(B,c,a,b,y,Y,d=1,roof=c,over=0){
   const l=line(a,b),p=(s,v)=>{const [x,h,z]=l.P(s,0,v);return [x,z]};
   prism(B,c,[p(-over,d*.5),p(l.w+over,d*.5),p(l.w+over,-d*.5),p(-over,-d*.5)],y,Y,roof);
 }
 function ledge(B,c,ring,y,Y,w){
   around(ring,(_,j,a,b)=>beam(B,c,a,b,y,Y,w,c,w*.397))
 }
 function shaft(x,z,d,y,Y,rad=1.04,col=0xa8a7a5){
    const list=arc(x,z,d,48);
    prism(silver,col,list,y,Y,0x7b7b78);
    for(let k=0;k<3;k++)ledge(silver,k?A:ash,arc(x,z,d+.018,40),k?Y-k*.33:y+.26,k?Y+.06-k*.33:y+.37,.1);
    around(list,({w,panel},j)=>{
      if(j%3===1)panel(stripe,ash,.0,.077,y+.15,Y-.09,.031)
    });
    if(rad>0){
      for(let a of [-PI*.25,PI*.25]){
        const l=d-.15;
        beam(silver,0xb6b7b3,[x-l*cos(a),z-l*sin(a)],[x+l*cos(a),z+l*sin(a)],Y-.03,Y+rad,.71)
      }
    }
 }
 // The slabs have a curved undercut and an octagonal rim around each
 // opening. These details make the light fall away from the lower corners.
 function windowFace(face,mid,h,out=.012){
   const ox=.855,oy=1.384,N=18,edge=[];
   function ring(ar,br,offset,shade){
     const q=[];
     for(let i=0;i<N;i++){
       const t=turn*i/N;
       q.push(face.P(mid+ar*cos(t),h+br*sin(t),out+offset));
     }
     if(edge.length){
       const prev=edge.at(-1);
       for(let i=0;i<N;i++)stripe.poly([prev[i],prev[(i+1)%N],q[(i+1)%N],q[i]],shade);
     }
     edge.push(q);return q;
   }
   ring(ox,oy,0);
   ring(ox-.021,oy-.016,.042,0x8f897f);
   ring(ox-.105,oy-.109,.072,0x564e48);
   let rim=ring(ox-.117,oy-.124,.011,black);
   const cc=tint(low,.66+.59*r()),B=r()<.176?dusk:lite;
   B.poly(rim.slice().reverse(),cc,null,rim.map((_,j)=>.76+.27*sin(turn*(17-j)/18)));
 }
 function setback(poly,id,k,axis,reverse){
    let list=[],val=p=>(reverse?-1:1)*(k*(p[axis]-id)-19.014);
    around(poly,(f,j,a,b)=>{
      const x=val(a),y=val(b);
      if(x>=0)list.push(a);
      if((x>=0)!==(y>=0)){
        const t=x/(x-y);
        list.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
      }
    });
    return list;
 }
 function collar(x,v,y,Y,col,crest,cx,cz,ex,ez,shade=.67){
   const l=11.91;
   function ring(d,h){
     const a=l-d,k=1.64-.5*d,m=.37-.139*d;
     const q=[];
     for(let j=0;j<4;j++){
       const ca=[1,0,-1,0][j],sa=[0,1,0,-1][j];
       for(const [a0,b0] of [[a-k-m,-a],[a-k,-a+.208],[a-.208,-a+k],[a,-a+k+m]])
          q.push([x+a0*ca-b0*sa,h,v+a0*sa+b0*ca])
     }
     return q;
   }
   let rings=[[1.32,y,shade*.64],[.72,y+.143,shade*.73],[.275,y+.513,shade*.84],
              [.066,y+.866,shade*.915],[0,y+1.389,1],
              [0,Y-.684,1],[.074,Y-.366,.9],[.287,Y-.141,.86],[.65,Y,.84]];
   const slices=rings.map(([d,h])=>ring(d,h)),n=slices[0].length;
   function boundary(a){return a.map(p=>[p[0],p[2]])}
   for(let j=0;j<slices.length-1;j++){
     let a=slices[j],b=slices[j+1];
     for(let k=0;k<n;k++){
       const nn=(k+1)%n;
       const A=a[k],B=b[k],CC=b[nn],E=a[nn],sh=[rings[j][2],rings[j+1][2],rings[j+1][2],rings[j][2]];
       if(k%4===3){
         const v0=(A[1]-y)/(Y-y),v1=(B[1]-y)/(Y-y);
         stucco.poly([A,B,CC,E],col,[[.017,v0],[.017,v1],[.982,v1],[.982,v0]],sh);
       }
       else wall.poly([A,B,CC,E],tint(col,k%4===1?.773:.836),null,sh)
     }
   }
   top(wall,tint(col,.468),boundary(slices[0]),y,true);
   // Raised outside L-plan. The centre of each block is below the outer lip.
   const roof=boundary(slices.at(-1));
   const A1=setback(roof,cx,ex,0,false),A2=setback(roof,cx,ex,0,true);
   const L=setback(A2,cz,ez,1,false),rest=setback(A2,cz,ez,1,true);
   for(const f of [L,A1]){
     top(roofs,tint(crest,1.176),f,Y+.263);
     around(f,({w,panel})=>panel(wall,tint(crest,.62),0,w,Y-1.337,Y+.263))
   }
   top(roofs,crest,rest,Y-1.291);
   const belt=boundary(slices[4]),pitch=(Y-y-1.74)/6;
   // Each corner window has a projecting rim and a shadowed inner reveal.
   for(let j=1;j<n;j+=4){
     const face=line(belt[j],belt[j+1]);
     for(let i=0;i<6;i++)windowFace(face,face.w*.5,y+1.18+pitch*(i+.5));
   }
 }
 function gridFrame(a,b,y,Y,count,col=glass,step=1.79,upper=true){
   const f=line(a,b),w=f.w,dy=(Y-y)/count,N=Math.max(1,Math.round(w/step)),du=w/N;
   for(let i=0;i<count;i++){
     const t=y+dy*i,cap=upper?.63:.32;
     f.panel(ribbon,tint(col,.81+r()*.29),0,w,t,t+dy,.021,N/16,1,0,0,[.66,1,1,.66]);
     f.panel(stripe,0x494a50,0,w,t,t+cap,.064);
     for(let j=0;j<N;j++){
       f.panel(silver,A,j*du,j*du+.071,t,t+dy,.091);
       if(r()<.206)f.panel(dusk,tint(col,.72),j*du+.074,(j+1)*du-.073,t+cap+.09,t+dy-.56,.034)
     }
     beam(stripe,0x37383d,a,b,t-.055,t+.105,.32);
   }
 }
 function science(x,v,tall){
   const levels=tall?[[33.86,57.92],[63.7,87.73]]:[[21.09,45.13]],podium=tall?17.82:8.51;
   const base=tall?0xc6b9a5:0xbcae99;
   prism(wall,0xb3a78d,arc(x,v,tall?10.66:9.21,20),podium-5.05,levels.at(-1)[1]-1.411,sill);
   for(let i of [-1,1])for(let j of [-1,1]){
     let a=x+i*13.963,b=v+j*13.963;
     for(const [u,z] of [[8.4,-7.8],[-7.8,8.4],[6.8,6.8]]){
       let l=a+i*u,n=b+j*z;
       block(stripe,0x534649,l-.728,n-.728,l+.728,n+.728,podium-5.156,levels[0][0]+.196);
       block(wall,sill,l-.91,n-.91,l+.91,n+.91,podium-.6,podium+.88);
     }
     for(const [y,Y]of levels)collar(a,b,y,Y,tint(base,.956+.059*r()),tall?0x505259:0xb0afa7,x,v,i,j);
   }
   for(const [y,Y]of levels){
     const ring=sq(x-22.94,v-22.94,x+22.94,v+22.94);
     prism(wall,0x514d4a,ring,y+.29,Y-1.315,tall?0x55565b:0xacaba9);
     around(ring,(f,j)=>{
       const n=f.w/2,h=(Y-y-1.243)/6;
       for(let k=0;k<6;k++){
         const b=y+.68+k*h;
         f.panel(lite,low,n-2.36,n+2.36,b,b+h,.094);
         f.panel(stripe,char,n-2.27,n+2.27,b,b+1.,.203);
         for(const s of [-2.178,-1.113,0,1.113,2.178])
           f.panel(silver,sill,n+s-.054,n+s+.054,b,b+h,.236);
         f.panel(silver,A,n-2.343,n+2.343,b+.841,b+.975,.221);
       }
     })
   }
   if(tall){
     const ring=sq(x-21.77,v-21.77,x+21.77,v+21.77);
     around(ring,(f,j,a,b)=>gridFrame(a,b,57.683,64.52,2,0x4a6478,1.742,false));
     ledge(stripe,0x655956,ring,58.05,58.39,.83);
     ledge(stripe,0x524f4b,ring,62.98,63.56,1.4);
   }
   const r0=tall?12.746:11.207;
   const h=tall?100.14:53.42;
   const y=levels.at(-1)[1];
   // Service ring over the square towers, crossed ribs and the quarter canopies.
   if(tall)shaft(x,v,r0,y-1.53,h,1.03,0xa3a5a4);
   else for(let j=0;j<4;j++){
     const verts=[],start=PI*j*.5-PI/4+.05;
     for(const d of [r0,4.045])for(let k=0;k<=13;k++){
       const a=start+(PI/2-.1)*(d===r0?k:13-k)/13;
       verts.push([x+d*cos(a),v+d*sin(a)])
     }
     const Y=[53.432,49.16,49.24,50.831][j];
     prism(silver,0xb9b9b2,verts,y-2.031,Y,0x929287);
     ledge(silver,0xcececb,verts,Y-.13,Y+.05,.197)
   }
   for(let k=0;k<4;k++){
     const j=k*PI*.5,u=x+(r0-.02)*cos(j),s=v+(r0-.02)*sin(j);
     const line1=[u+sin(j)*.45,s-cos(j)*.45],line2=[u-sin(j)*.45,s+cos(j)*.45];
     beam(stripe,char,line1,line2,y-.3,tall?h+.22:[53.42,49.16,49.24,50.81][k]+.14,.37);
     if(tall)beam(silver,A,[u,s],[u+.23,s],h-.42,h+1.5+r()*2.9,.132)
   }
 }
 function bridge(a,b,y,Y,n,w){
   let axis=line(a,b);
   function offset(s,z){
     let [x,k,v]=axis.P(s,0,z);return [x,v];
   }
   beam(wall,0x474342,a,b,y-.29,y+.39,w+.24,sill);
   beam(stripe,A,a,b,Y-.297,Y+.127,w+.21,A);
   for(const k of [-1,1]){
     gridFrame(offset(k>0?0:axis.w,k*w*.5),offset(k>0?axis.w:0,k*w*.5),y+.31,Y-.16,n,0x4a5d6e,1.61);
   }
 }
 function patient(x,z,south){
   const shape=arc(x,z,19.614,6);
   const rise=4.241,bottom=22.825,Y=86.43;
   around(shape,({panel,w},i,a,b)=>{
      panel(wall,black,0,w,bottom,Y);
      for(let k=0;k<15;k++){
        const y=bottom+k*rise;
        for(let j=0;j<6;j++){
          const tint0=tint(0x49505b,.72+.32*r());
          const u=w*j/6,u2=u+w/6;
          panel(stripe,tint0,u+.042,u2-.042,y+.036,y+rise*.46,.063);
          panel(stripe,tint(tint0,1.04),u+.042,u2-.042,y+rise*.46+.066,y+rise-.018,.063);
          if(j!==0&&j!==5){
            const off=j<3?-.36:.36,v=(u+u2)*.5+off;
            panel(stripe,black,v-.771,v+.771,y+2.055,y+3.617,.104);
            panel(r()<.39?dusk:lite,tint(0x95a7b9,.45+r()*.73),v-.627,v+.627,y+2.24,y+3.47,.133);
          }
        }
      }
      beam(stripe,char,a,b,Y-.17,Y+.33,.48);
   });
   top(wall,0x636866,shape,Y);
   const collar=arc(x,z,13.58,32);
   prism(stripe,0x9ca0a2,collar,Y,91.99,0x767e81);
   // Recess the circular rooftop plant and keep its cylindrical rim.
   ledge(silver,0xb3b2ac,arc(x,z,11.55,48),91.88,94.31,.532);
   block(silver,A,x-(south?7.58:2.88),z-(south?2.93:7.62),
                   x+(south?7.58:2.88),z+(south?2.93:7.62),91.84,south?95.61:96.124);
   for(let k of [-1,1]){
     beam(silver,A,[x-(south?7.14:0)+(!south?k*2:0),z-(south?0:7.14)+(south?k*2:0)],[x+(south?7.14:0)+(!south?k*2:0),z+(south?0:7.14)+(south?k*2:0)],94.269,south?95.72:96.397,.44);
   }
   for(let j=0;j<12;j++){
     const a=j*turn/12,b=x+12.24*cos(a),v=z+12.24*sin(a);
     block(stripe,ash,b-.06,v-.06,b+.06,v+.06,91.87,95.8+3.61*r())
   }
 }
 function silhouette(){
   science(52.04,66.14,false);
   science(110.81,124.374,true);
   bridge([72.441,86.221],[90.545,104.21],34.844,38.216,1,4.29);
   const core=sq(146.9,160.53,164.46,180.225);
   prism(stripe,0x55555a,core,22.955,84.41,sill);
   around(core,(f,j,a,b)=>gridFrame(a,b,25.915,83.862,15,0x424955));
   patient(148.17,190.02,true);patient(177.238,160.296,false);
   for(const [y,Y,n]of [[67.13,79.873,3],[37.1,50.54,3],[24.39,26.98,1]])
     bridge([132.94,146.714],[157.481,171.383],y,Y,n,6.146);
 }
 // Four stairs of the podium follow the rise in the ground, 4.87 m per step.
 // Volumes outside the main quadrangle are deliberately lighter in detail.
 function deck(shape,y,Y,roof=0xbdb9b2,col=0x968678,band=1,step=4,rail=true){
   prism(wall,col,shape,y,Y,roof,false);
   if(rail)ledge(wall,tint(col,1.29),shape,Y-.094,Y+.473,.306);
   around(shape,({w,panel},j,a,b)=>{
     if(w<5)return;
     for(let k=0;k<band;k++){
       const t=Y-1.533-step*k;
       if(t<y+1.22)break;
       if(!j&&band<2&&w>22&&w<70)continue;
       panel(stripe,black,.47,w-.47,t-1.73,t+.29,.114);
       const q=Math.max(1,Math.round((w-.94)/3.34)),p=(w-.94)/q;
       for(let i=0;i<q;i++){
         const x=.475+i*p;
         panel(r()<.144?dusk:lite,tint(low,r()*.57+.88),x+.05,x+p-.08,t-1.55,t+.22,.123);
       }
     }
   })
 }
 function yard(){
   const p0=[[0,.075],[146.4,.075],[146.4,101],[139.5,101],[139.5,151.1],[86.39,151.1],[86.39,162.56],[-.12,162.56]];
   deck(p0,-5.87,3.566,0xafa99d,0xb1a496,2,4.34);
   block(wall,0x8b8175,-9,50,0,102,1.11,5.416,0xe1e0dc,false);
   deck(sq(.08,57.54,139.3,162.39),3.56,8.632);
   deck(sq(44.63,14.47,146.32,57.48),3.56,8.576);
   deck(sq(139.21,57.44,146.19,100.74),3.56,8.546);
   deck(sq(26.90,40.221,44.55,57.57),3.56,8.56);
   deck(sq(.087,117.12,139.24,161.82),8.601,13.538);
   deck(sq(58.4,91.6,106.13,117.13),8.6,13.495);
   deck(sq(72.2,72.94,102.73,91.61),8.6,13.513);
   deck(sq(102.81,28.82,146.137,101.114),8.45,13.443);
   deck(sq(103.1,100.99,139.271,117.27),8.59,13.49);
   deck(sq(58.584,117.13,132.22,161.92),13.52,18.363,0xb4ad9f);
   deck(sq(79.2,94.77,139.319,117.15),13.48,18.377,0xafaea9);
   deck(sq(103.2,72.88,145.941,95.6),13.4,18.343);
   deck(sq(79.17,161.79,114.48,176.23),6.052,17.862,limestone,ash,2);
   // Deep square skylights, penthouse grilles, garden terraces.
   for(const [x,z,y]of [[21.6,36.09,3.57],[37.12,96.11,8.64],[81.03,50.28,8.59],
         [124.78,50.49,13.45],[125.25,95.23,18.38],[36.94,135,13.54],[80.654,136.98,18.38]]){
     const pts=sq(x-5.89,z-5.82,x+5.89,z+5.82);
     block(stripe,char,x-5.64,z-5.64,x+5.64,z+5.64,y,y+.31,0x393f44);
     ledge(wall,offwhite,pts,y-.014,y+.84,.425);
     for(let k=0;k<6;k++){
       const a=x-5.62+1.87*k;
       block(lite,0x434c55,a,z-5.4,a+1.804,z+5.4,y+.299,y+.382);
     }
   }
   for(let [x,z,y]of [[33,22,3.564],[126,18,8.58],[62,25,8.58],[124,33.2,13.462],[27,122,13.562]]){
     let paint=new T.Color(0x646665);
     for(let j=0;j<4;j++)for(let k=0;k<3;k++){
       let a=x-7+j*4,b=z-4.21+k*3.37,h=y+1.052+r()*.56;
       block(wall,A,a,b,a+2.44,b+2.21,y-.21,h);
       prism(stripe,paint,arc(a+1.211,b+1.121,.977,10),h-.01,h+.237,char);
     }
   }
   block(wall,limestone,14,98,54,112,8.605,8.89,0xb59f90);
   for(let [xx,zz,y,w]of [[9,156,13.551,31],[14,100,8.67,10],[29,144,13.6,21],[93,166,17.9,19]]){
     block(wall,offwhite,xx,zz,xx+w,zz+4.3,y,y+.47,0x716f59);
     for(let s=0;s<w-2;s+=1.56){
        const shape=arc(xx+1.1+s,zz+1.1+r()*1.69,.45+1.13*r(),8);
        prism(wall,tint(0x636741,.61+.5*r()),shape,y+.4,y+.61+.45*r())
     }
   }
 }
 function pavilion(){
   const feet=[[114.39,129.33],[250.88,129.33],[251.02,186.12],[190.21,207.05],[190.71,262.07],[117.61,263.17],[114.45,202.01]];
   deck(feet,4.54,23.087,0x695555,0x77665e,3,4.6);
   const bent=[[192.3,204.82],[250.84,185.74],[250.17,124.92],[334.51,124.92],[345,144],
      [333.196,154.5],[261.1,178.35],[258.531,197.81],[223.79,206.12],[214.83,248.881],[192.52,261.31]];
   deck(bent,8.99,29.45,0xe2e0dd,0xd3c7bd,3,4.17);
   deck(sq(122,233,144.14,260.45),23.08,28.38,0x959793);
   for(const [x,z,r0,y]of [[143.2,214.7,5.4,29.45],[183.1,206.1,5.26,30.052],[201.2,153.8,4.41,28.086]]){
     prism(silver,0xb1b2b2,arc(x,z,r0),23.068,y,0x696566);
     beam(silver,A,[x-r0*.89,z-r0*.38],[x+r0*.89,z+r0*.38],y,y+.58,.65);
   }
   block(wall,A,216,139,242,157,23.081,27.471,0x9c8b85);
   // MART and Pavilion. White edge banding, silver vertical fins on the research volume.
   function curtain(pts,y,Y,n,clear){
     const obs=clear?0x87a9bf:0x435c70,p=(Y-y)/n;
     prism(wall,0x545c60,pts,y-1.2,Y,0xe1e1dc,false);
     ledge(wall,0xccd2d4,pts,Y-.6,Y+.73,.4);
     around(pts,({w,panel,P},j,a,b)=>{
       const wide=w>49;
       const count=Math.round(w/(clear?1.62:2.26));
       for(let m=0;m<n;m++){
         let h=y+m*p;
         const col=tint(obs,.953+.168*r());
         panel(ribbon,col,0,w,h,h+p,.176,count/16,1,r(),0,[.85,1,1,.85]);
         beam(silver,A,a,b,h,h+.155,clear?.58:.92,A,.18);
         if(!clear){
           panel(ribbon,0x284655,0,w,h+.16,h+1.81,.239,count/16);
           panel(stripe,0x465764,0,w,h+1.82,h+1.892,.267);
         }
         if(m>0)for(let k=0;k<count;k++){
           const span=w/count,x=k*span;
           if(r()<.16)panel(dusk,0x718994,x+.103,x+span-.109,h+(clear?.5:1.92),h+p-.44,.225,1);
         }
       }
       const N=clear&&wide?count:Math.floor(count/2);
       for(let i=0;i<N;i++){
         const x=w*i/N;
         panel(silver,A,x-.068,x+.068,y,Y,.38);
         if(clear){
           silver.poly([P(x,y,.205),P(x,y,.81),P(x,Y,.81),P(x,Y,.205)],tint(A,.95));
           panel(lite,0xacc7da,x-.044,x+.012,y+.02,Y,.843)
         }
       }
     })
   }
   const x0=[[-4.39,176.89],[114.27,175.24],[115.08,201.61],[-3.975,203.21]];
   const z0=[[13.38,227.61],[44.606,227.03],[46.223,316.71],[14.91,317.31]];
   curtain(x0,12.90,48.539,8,false);
   curtain(z0,17.514,43.328,6,true);
   deck([[13.731,227.855],[39.205,227.521],[40.41,307.212],[15.17,307.372]],43.314,50.161,0xcccac6,0xb0b3b3);
   deck(sq(6.35,202.916,45.017,228.128),10.94,23.147,0xcec9c1,0xb8b6af,2,4.4);
   bridge([28.4,205.513],[28.89,228.406],20,26.392,1,24.43);
   // Short metallic flues above the return wall.
   for(let j=0;j<7;j++){
     const x=16.28+3.27*(j%2),z=238+j*9.21;
     prism(silver,0x939997,arc(x,z,1.08,12),50.03,54.5);
     prism(stripe,A,arc(x,z,1.21,12),54.33,54.75,0x4b4b47);
   }
   for(let i=0;i<4;i++){
     block(silver,0xb8bbbd,29+i*20,186.1-i*.29,38+i*20,191.7-i*.29,48.513,49.19);
   }
   // Public canopy over the forecourt.
   for(const a of [[46,238],[46,228],[56,218],[66,211],[82,211],[96,211],[104,211]]){
     const [u,v]=a;
     block(silver,A,u-.17,v-.21,u+.17,v+.21,16.683,22.39)
   }
   const rail=[[39.51,246.7],[45.41,230.67],[53.74,219.61],[66.01,211.84],[79.67,211.54],[105.89,211.08],[105.51,200.94]];
   for(let j=0;j<rail.length-1;j++)beam(silver,0xe1e1df,rail[j],rail[j+1],22.169,22.964,6.86,A,1.07);
 }
 function garage(x,v,w,d,Y,n,solar,marks=true){
   const rect=sq(x,v,x+w,v+d),t=Y-3.864*(n+.25);
   prism(wall,0x807874,rect,t,Y,0x727279,false);
   for(let i=0;i<=n;i++){
     const h=Y-3.66*i;
     if(i!==0)around(rect,({w,panel})=>panel(stripe,0x35373c,0,w,h+.47,h+2.985,.081));
     ledge(wall,0xc8bdb3,rect,h-.645,h+.59,.463)
   }
   around(rect,({w,P,panel})=>{
     for(let i=1;i<w-1;i+=7.65)panel(wall,0xc3bbb0,i,i+.51,t+.3,Y+.68,.249)
   });
   const lines=new Batch('parking bays '+Math.floor(x));
   if(marks)for(let j=0;j<6;j++){
     const off=j%2===0?5:0;
     let sz=(d-10)/6;
     const b=v+4+j*sz+off;
     if(j===1||j===3)continue;
     for(let k=x+2.5;k<x+w-2.48;k+=2.79){
       const l=Y+.08;
       lines.poly([[k,l,b],[k,l,b+4.858],[k+.117,l,b+4.858],[k+.117,l,b]],0xddd9be)
     }
   }
   if(solar)for(let j=1;j<15;j++){
     const z=v+3.41*j;
     block(lite,0x49474a,x+1.02,z,x+54.37,z+3.165,Y+2.54,Y+2.69);
     for(let k=0;k<5;k++)
       block(silver,A,x+2.39+11.73*k,z-.03,x+2.58+11.73*k,z+3.21,Y+2.68,Y+2.789);
     if(j%3===1)for(let a of [x+7,x+36])block(silver,A,a,z,a+.27,z+.27,Y,Y+2.641)
   }
 }
 silhouette();yard();pavilion();
 garage(40.1,-92.13,140.17,73.78,3.38,2,true);
 garage(180.5,-112.58,123.46,75.12,3.276,2,false);
 garage(91.86,290.15,140.074,81.71,25.031,3,false);
 const layout=groups.filter(g=>g.idx.length).map(g=>[g.name,g.pts.length/3]);
 if(D.captureEast)D.eastSkinWitness={islands,layout};
 if(typeof EastLight==='function')EastLight(groups,roofs,islands,layout,T);
 for(const g of groups)g.finish();
 D.eastSkyline=district;
 return district;
}
