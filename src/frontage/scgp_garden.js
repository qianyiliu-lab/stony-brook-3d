// The low lecture room doubles as the roof of the dining terrace.
{
 const a=-14.967,b=4.872,d=20.145,w=b-a;
 const lowY=-5.641;
 const concrete=0xc6ba9d;
 B(precast,stone,-5.008,-2.443,10.871,18.929,7.359,16.854,0,.718,5);
 B(steel,0x646760,-5.089,1.454,11.269,19.892,.254,17.874);
 B(precast,pale,-5.081,1.603,11.278,19.901,.134,17.922,0,.78,5);
 flagstone(F,a,b,2.314,d,{step:1.674,scale:2.697,level:()=>garden});
 B(aggregate,concrete,a,-1.133,11.367,.619,8.326,17.809,0,.736,4);
 B(aggregate,concrete,b-.224,-1.206,4.208,.472,8.002,3.956,0,.744,4);
 const southside=F.local(a,d);
 for(let j=0;j<11;j++){
  let u=j*w/11;
  southside.slab(aggregate,tint(concrete,.986+.075*rand()),u+.004,u+w/11-.004,-5.981,1.601,.066,.629)
 }
 southside.B(steel,0xabaa9d,w*.5,1.673,.021,w+.083,.153,.229);
 southside.slab(aggregate,0xb8aa8b,-.219,.895,-5.968,2.742,.167,.474);
 southside.slab(aggregate,0xb8aa8b,w-1.087,w+.071,-5.969,2.741,.164,.652);
 const side=F.local(b,d,-PI*.5);
 vision(side,14.318,lowY,1.504,9,4,{back:-.364,depth:.106,detail:true,blinds:.061});
 side.B(steel,0x535c60,7.213,1.521,-.061,14.488,.119,.311);
 lobby(side,1.618,-5.514,.173,2.013,2.418);
 for(let [x,v,l]of [[a,3.058,d-3.058],[b,5.773,d-5.773]]){
  let f=x===a?F.local(x,v,PI*.5):F.local(x,d,-PI*.5);
  vision(f,l,1.643,2.751,round(l/1.768),1,{clear:true,detail:false,depth:.041,edge:.035,metal:0xb3b8b7,coat:wallglass});
  f.B(silver,0xaeb0b0,l*.5,2.758,.013,l+.037,.055,.059)
 }
 vision(southside,w,1.655,2.753,11,1,{clear:true,edge:.034,depth:.041,coat:wallglass});
 southside.B(silver,0x9d9f9e,w*.501,2.747,.016,w+.029,.044,.05);
 // Fixed interior shade in the lower bay. Interlocking frames are
 // offset from the vision glass so the two lattices shift with the eye.
 const weaveMap=canvas(384,384,(ctx,w,h)=>{
  for(let i=-2;i<8;i++)for(let j=-2;j<8;j++){
   const x=64*i,y=64*j;
   ctx.lineWidth=3.11;
   ctx.strokeStyle='#d6e2df';
   ctx.beginPath();
   for(let k=0;k<8;k++)ctx.lineTo(x+cos(PI*k/4)*43,y+sin(PI*k/4)*43);
   ctx.closePath();ctx.stroke();
   ctx.strokeStyle='#8f9da1';ctx.strokeRect(x-23,y-23,46,46)
  }
 },false);
 const lattice=std('sliding shade pattern',{map:weaveMap,alphaTest:.431,roughness:.602,metalness:.327,side:T.DoubleSide});
 for(let i=1;i<11;i++){
  const [f,W0]=chord(lower[i+17],lower[i+18]);
  f.panel(lattice,i%3?0xa9bcbd:0x9caeaf,.087,W0-.083,-1.971,2.733,-.547,1.117,[.104,.072]);
  if(i%3===1)f.panel(lattice,0x9aa9a7,.07,W0-.091,-1.962,2.739,-.719,1.218,[.075,.169]);
  f.B(steel,0x485c61,W0*.5,2.858,-.493,W0,.116,.165)
 }
 // Clipping of the de Bruijn pentagrid needs no periodic texture wrap.
 const penrose=canvas(1024,1024,(ctx,w,h)=>{
  ctx.fillStyle='#716e69';ctx.fillRect(0,0,w,h);
  const e=Array.from({length:5},(_,i)=>[cos(2*PI*i/5+.141),sin(2*PI*i/5+.141)]);
  const offset=[.0121,.176,-.473,.348,-.0631],edge=27.146;
  for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
   const [x,z]=e[i],[X,Z]=e[j],D=x*Z-z*X;
   for(let n=-12;n<=12;n++)for(let m=-12;m<=12;m++){
    let u=((n-offset[i])*Z-(m-offset[j])*z)/D;
    let v=((m-offset[j])*x-(n-offset[i])*X)/D;
    let a=0,b=0;
    for(let k=0;k<5;k++){
     const l=k===i?n:k===j?m:Math.ceil(e[k][0]*u+e[k][1]*v+offset[k]);
     a+=l*e[k][0];b+=l*e[k][1]
    }
    const pale=abs(D)>.73;
    let L=(pale?176:151)+floor(rand()*17);
    ctx.fillStyle='rgb('+L+','+(L-2)+','+(L-7)+')';
    ctx.strokeStyle='#757875';ctx.lineWidth=1.229;
    ctx.beginPath();
    for(let [p,q]of [[a,b],[a+x,b+z],[a+x+X,b+z+Z],[a+X,b+Z]])ctx.lineTo(w*.5+edge*p,h*.5+edge*q);
    ctx.closePath();ctx.fill();ctx.stroke()
   }
  }
  for(let j=0;j<23065;j++){
   ctx.fillStyle=rand()<.538?'#231f152c':'#efeee62b';ctx.fillRect(rand()*w,rand()*h,.84+rand(),.769+rand())
  }
 },false);
 const mosaic=std('auditorium plaza rhombi',{map:penrose,normalMap:reliefMap(penrose,.94),normalScale:new T.Vector2(.463,.472),roughness:.857});
 const M=18,N=24,A0=4.714,L=13.691,V=6.159,Z=22.189;
 const P0=R.part(mosaic),O=P0.p.length/3;
 const plaza=(x,z)=>max(F.at(x,z)+.125,-5.437+.026*(z-11.818));
 for(let i=0;i<=M;i++)for(let k=0;k<=N;k++){
  const u=i/M,t=k/N,x=A0+(L-A0+.379*t)*u,z=V+(Z-V)*t;
  R.pt(P0,...F.p(x,plaza(x,z),z),0,1,0,0xefefec,.076+.773*(x-A0)/(Z-V),.916-.823*t,.901+.067*u);
  if(i<M&&k<N){
   let q=O+(N+1)*i+k;P0.i.push(q,q+1,q+N+2,q,q+N+2,q+N+1)
  }
 }
 walkHeight(F,A0,L,V,Z,plaza);
 // A shaded gallery and retaining planter separate the two entrance levels.
 south.B(aggregate,0xb7b4a2,.268,-3.566,14.137,6.217,3.317,.687,0,.717,4.104);
 for(let i=0;i<4;i++){
  const x=-2.034+i*1.548;
  south.B(stripless,0x727572,x,-3.851,14.39,1.532,3.311,.223,0,.717,3.452);
  for(let j=0;j<5;j++)south.slab(stripless,tint(0x85878a,.911+.178*rand()),x-.762,x+.758,-5.453+j*.582,-4.887+j*.582,14.53,.046)
 }
 south.B(aggregate,0x99958a,-2.797,-3.725,10.755,.419,3.552,6.979,0,.756,4.137);
 south.B(precast,gray,.238,-2.361,14.382,6.291,.271,.549,0,.868,5);
 pipeRail(south,-2.783,3.447,entry,14.441,.893,1.463);
 flagstone(F,4.532,11.433,20.228,22.447,{base:.116,step:.799,scale:3.267});
 // Fine bent blades on thin curving beds. Layered fans keep a soft outline
 // at ground level and still break up the dining terrace in aerial views.
 const bladesMap=canvas(256,256,(ctx,w,h)=>{
  for(let j=0;j<227;j++){
   const x=128+rand()*64-32,y=259,r=rand()-.5,p=.437+.537*rand();
   const tx=x+116*r*1.714,ty=251-232*p+abs(r)*116;
   let g=ctx.createLinearGradient(x,y,tx,ty);g.addColorStop(0,'#424439');
   g.addColorStop(.298,'#a1a18d');g.addColorStop(1,j%3?'#e7e9d1':'#c4c9af');
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,y);
   ctx.quadraticCurveTo(x+27*r,ty-22,tx,ty);ctx.quadraticCurveTo(x+27*r+2.114,ty-21,x+1.381+rand()*1.441,y);
   ctx.closePath();ctx.fill()
  }
  for(let j=0;j<14;j++){
   const x=46+rand()*174,y=4+rand()*63;
   ctx.strokeStyle='#bcb59a';ctx.lineWidth=1.415;ctx.beginPath();ctx.moveTo(136,255);ctx.quadraticCurveTo(x,84,x,y);ctx.stroke();
   ctx.fillStyle='#d9cfaa';ctx.beginPath();ctx.ellipse(x,y+9,1.73,12.511,0,0,PI*2);ctx.fill()
  }
 },false);
 const blades=std('switchgrass panicles',{map:bladesMap,roughness:.937,alphaTest:.315,side:T.DoubleSide});
 const fan=(f,x,z,y,h,summer=false)=>{
  const p=f.local(x,z,rand()*PI);
  for(let i=0;i<3;i++){
   const r=p.local(0,0,i*PI/3+rand()*.437);
   const w=h*(1.142+.372*rand());
   const color=summer?pick([0x989e57,0x839142,0x9aa959,0x8b964d]):pick([0xa39259,0xc6ab75,0xad9c6c,0xcbb580,0xb9b176,0x9d9c63]);
   r.decal(blades,color,-w*.5,w*.5,y-.037,y+h*(.961+.211*rand()),0,[.638,.653,1.093,1.171])
  }
 };
 switchgrass=fan;
 const wave=(f,start,end,z,y,d,h,amp=.245,hue=0x6e6862,green=false)=>{
  const n=round((end-start)/.487),dz=(end-start)/n;
  for(let k=0;k<n;k++){
   const x=start+dz*k,Z=z+amp*sin(.745*x+3.493*z);
   const t=atan2(amp*.745*cos(.745*x+3.493*z),1);
   f.B(steel,hue,x+dz*.5,y+h*.5,Z,dz+.148,h,d,0,.721,1,t);
   f.B(mulch,0x968777,x+dz*.5,y+h+.006,Z,dz+.116,.045,d-.052,0,.718,1.941,t);
   for(let j=0;j<2;j++)fan(f,x+rand()*dz,Z+d*(j*.414-.207),y+h,.592+.432*rand(),green)
  }
 };
 wave(F,-13.938,3.797,8.229,garden,1.728,.466,.293,0x665e5a,true);
 wave(F,-13.472,3.279,11.864,garden,1.771,.439,.419);
 wave(F,-14.175,.943,15.057,garden,1.686,.447,.472);
 wave(F,-12.453,2.224,18.443,garden,1.447,.429,.407);
 wave(south,3.602,13.353,13.683,-2.361,1.253,.667,.011,0x766f68,true);
 for(let j=0;j<4;j++){
  const x=13.459,y=-2.692-j*.583,z=15.391+j*1.924;
  south.B(aggregate,0xb3b3b2,x,(y-5.476)*.5,z,1.644,y+5.476,2.083,.019,.733,3.138);
  for(let i=0;i<8;i++)fan(south,x+rand()*1.077-.448,z+rand()*1.418-.693,y+.012,.487+.289*rand(),j<2)
 }
 for(let j=0;j<4;j++){
  const x=22.271,y=-2.381-j*.537,z=15.979+j*2.085;
  south.B(aggregate,0xa3a7a7,x,(y-5.233)*.5,z,3.155,y+5.233,2.101,0,.711,3.337);
  for(let i=0;i<25;i++){
   const X=x+rand()*2.99-1.455,Z=z+rand()*1.911-.9;
   fan(south,X,Z,max(south.at(X,Z)+.02,y),.552+.571*rand(),j%2===0)
  }
  para.push([x,z,3.115,2.059])
 }
 passThrough(south,20.659,24.257,14.713,23.289,para.slice(-4));
 // The existing tree to the right of the door passes through an inset bed.
 {
  const u=23.845,v=9.255,y=apronY(u,v);
  south.B(mulch,0xeaeddb,u,y+.114,v,2.153,.198,1.971,0,.721,1.92);
  for(let side of [-1,1]){
   south.B(aggregate,0xaaa8a1,u+side*1.143,y-.104,v,.204,.797,2.251,.012,.821,3.173);
   south.B(aggregate,0xaaa8a1,u,y-.099,v+side*1.013,2.211,.797,.226,.013,.794,3.262);
   for(let i=0;i<6;i++)fan(south,u-.992+i*.391,v+side*(.613+.177*rand()),y+.191,.334+.391*rand(),true)
  }
  passThrough(south,u-1.475,u+1.475,v-1.492,v+1.492,[[u,v,2.431,2.282]])
 }
 // Bistro sets on the rooftop dining terrace. Tubular frames and wire
 // chair backs modelled in metres, no opaque tabletop billboard.
 const table=(f,x,z,y,a)=>{
  const q=f.local(x,z,a);
  q.rod(steel,0x8c8783,[0,y+.019,0],[0,y+.764,0],.047,.038,8);
  q.rod(silver,0x8a8881,[0,y,0],[0,y+.057,0],.244,.224,10);
  q.rod(silver,0xb2a894,[0,y+.724,0],[0,y+.764,0],.463,.463,20);
  q.rod(paint,0xc2a878,[0,y+.764,0],[0,y+.787,0],.449,.449,20);
  for(let j=0;j<2;j++){
   const s=q.local(0,0,j*PI+rand()*.457-.218).local(0,.743,PI);
   s.rod(silver,0x9da4a1,[0,y+.429,0],[0,y+.467,0],.229,.242,10);
   s.rod(paint,0xacaca6,[0,y+.464,0],[0,y+.474,0],.222,.222,12);
   const hue=0xb2b4b3;
   for(let x of [-.173,.173]){
    for(let z of [-.131,.131])s.rod(silver,hue,[x*1.178,y+.006,z*1.326],[x,y+.431,z],.014,.014,5);
    s.rod(silver,hue,[x,y+.447,-.151],[x*1.264,y+.876,-.268],.016,.015,5)
   }
   for(let i=0;i<5;i++){
    const p=i=>[.247*cos(PI*i/5),y+.814+.057*sin(PI*i/5),-.126-.139*sin(PI*i/5)];
    s.rod(silver,hue,p(i),p(i+1),.016,.016,5);
    if(i>0)s.rod(silver,hue,[p(i)[0]*.714,y+.451,-.173],p(i),.008,.008,4)
   }
  }
 };
 for(let [x,z,a]of [[-12.374,4.572,.682],[-9.153,4.875,1.442],[-5.651,5.064,2.733],[-2.038,5.247,1.978],[1.297,4.811,.953],[2.976,14.443,.481],[-7.532,13.672,1.377]])
  table(F,x,z,garden,a);
 // The shaded court to the bridge has slate discussion walls and ledges.
 const deck=(u,v)=>F.at(u,v)+.083;
 flagstone(F,24.448,38.681,-11.128,3.776,{level:deck,step:.84,scale:2.892});
 flagstone(F,27.257,37.872,3.714,7.568,{step:.803,base:.086});
 for(let x of [26.974,31.187]){
  const f=F.local(x,-11.485,.031),b=f.at(0,0);
  f.B(aggregate,0x88898b,0,b+1.541,0,4.218,3.243,.381,0,.728,3.375);
  for(let j=0;j<3;j++)f.B(stripless,0x666b71,0,b+1.012+j*.718,.167,4.211,.711,.118,0,.847,4.698);
  f.B(silver,0xb2b3b3,0,b+.731,.254,3.992,.052,.093);
  markerLight(f,0,b+3.274,.466)
 }
 passThrough(F,24.548,33.621,-12.183,-10.672,[[29.078,-11.485,8.36,.443,.031]]);
 clearLights(F,23.646,37.614,-13.44,4.997)
}
