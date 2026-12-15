// Umbilic Torus. Fit a one-third twist of a rounded hypocycloid to the
// observed returns (frontage/torus_fit.py). The bronze and etching are
// generated here, independent of any photograph or pre-existing model.
{
 const u0=42.376,v0=22.237,a=-PI/3;
 const q=F.local(u0,v0,a),radius=3.468;
 const alloyMap=canvas(1024,512,(ctx,w,h)=>{
  const scales=[4,8,16,32,64,128,256,512];
  const seed=Array.from(scales,w=>Float32Array.from({length:w*w/2},()=>rand()));
  const noise=(n,x,y)=>{
   const S=scales[n],P=seed[n];
   let x0=floor(x*S),y0=floor(y*S/2);
   let a=x*S-x0,b=y*S/2-y0;
   a=a*a*(3-2*a);b=b*b*(3-2*b);
   const X=(x0+1)%S,Y=((y0+1)%(S/2))*S;
   const Z=y0*S;
   return (P[x0+Z]*(1-a)+P[X+Z]*a)*(1-b)+(P[x0+Y]*(1-a)+P[X+Y]*a)*b
  };
  let tex=ctx.createImageData(w,h),p=tex.data;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i/w,y=j/h;
   const f=.27*noise(0,x,y)+.16*noise(1,x,y)+.17*noise(2,x,y)+.14*noise(3,x,y)+.12*noise(4,x,y)+.081*noise(5,x,y)+.059*noise(6,x,y);
   const wear=min(1,max(0,(f-.489)*7.6));
   const value=19.1+f*69+noise(7,x,y)*16+9*(rand()-.5);
   const dust=max(0,(noise(6,x,y)-.523)*3.453)*wear;
   let k=4*(i+w*j);
   p[k]=value+7-wear*12;
   p[k+1]=value+3+7*dust+wear*14;
   p[k+2]=value-6+5*dust+wear*18;
   p[k+3]=255
  }
  ctx.putImageData(tex,0,0);
  const hilbert=i=>{
   let x=0,y=0;
   for(let j=1;j<64;j*=2){
    let A=(i>>1)&1,B=(i^A)&1;
    if(!B){if(A){x=j-1-x;y=j-1-y}let t=x;x=y;y=t}
    x+=j*A;y+=j*B;i>>=2
   }
   return [x,y]
  };
  for(let j=0;j<2;j++)for(let k=0;k<4;k++){
   ctx.beginPath();
   for(let i=0;i<4096;i++){
    const [x,y]=hilbert(i);
    ctx.lineTo(k*256+2+x*4,j*256+2+y*4)
   }
   ctx.lineWidth=.774;ctx.strokeStyle='#0b1a1a3e';ctx.stroke()
  }
  for(let i=0;i<18;i++){
   ctx.fillStyle='#10131626';ctx.fillRect(i*w/18,0,1.245,h);
   ctx.fillStyle='#cab18625';ctx.fillRect(i*w/18+1.556,0,.979,h)
  }
 });
 const bronze=std('patinated bronze',{map:alloyMap,normalMap:reliefMap(alloyMap,.93),normalScale:new T.Vector2(.443,.364),metalness:.331,roughness:.525});
 const crystal=canvas(256,256,(ctx,w,h)=>{
  ctx.fillStyle='#b8b9bc';ctx.fillRect(0,0,w,h);
  for(let j=0;j<9147;j++){
   ctx.fillStyle=pick(['#575d6342','#7f7e754a','#eeeeee78','#58585d55','#343c4976']);
   ctx.fillRect(rand()*w,rand()*h,.57+rand()*1.21,.47+rand()*1.16)
  }
 });
 const stone=std('charcoal granite plinth',{map:crystal,normalMap:reliefMap(crystal,.64),normalScale:new T.Vector2(.255,.256),roughness:.582,metalness:.084});
 const Q=R.part(bronze),I=Q.p.length/3,cosA=cos(q.a),sinA=sin(q.a);
 const shape=(t,s)=>{
  let r=.3992,twist=.60462-t/3;
  let radial=2.4065+r*(2*cos(s+twist)+.92228*cos(twist-2*s));
  let d=r*(2*sin(s+twist)+.92228*sin(twist-2*s));
  return [radial*cos(t),radial*sin(t),d]
 };
 const N=120,M=42;
 let h0=99;
 for(let i=0;i<N;i++)for(let j=0;j<M;j++)h0=min(h0,shape(2*PI*i/N-PI/2,2*PI*j/M)[1]);
 const centre=-2.864-h0;
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  let T=2*PI*i/N-PI/2,S=2*PI*j/M;
  const [u,h,v]=shape(T,S);
  const U=shape(T+.001,S),V=shape(T-.001,S),E=shape(T,S+.001),G=shape(T,S-.001);
  const x=U[0]-V[0],y=U[1]-V[1],z=U[2]-V[2],X=E[0]-G[0],Y=E[1]-G[1],Z=E[2]-G[2];
  const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X,r=hypot(nx,ny,nz);
  R.pt(Q,...q.p(u,h+centre,v),(nx*cosA-nz*sinA)/r,ny/r,(nx*sinA+nz*cosA)/r,0xe9eceb,i/N,j/M-i/(N*3),.804+.19*min(1,max(0,h*.256+.512)));
  if(i<N&&j<M){
   const k=I+i*(M+1)+j;
   Q.i.push(k,k+M+1,k+M+2,k,k+M+2,k+1)
  }
 }
 const darkstone=0x555960;
 q.rod(stone,darkstone,[0,-4.436,0],[0,-3.268,0],radius,radius,80);
 q.rod(stone,0x707374,[0,-3.268,0],[0,-3.216,0],radius,radius-.037,80);
 q.rod(stone,0x868886,[0,-3.215,0],[0,-3.196,0],radius-.037,radius-.043,80);
 // Three radial granite ribs touch the sculpture at the lower cusp.
 for(let i=0;i<3;i++){
  const d=F.local(u0,v0,i*PI*2/3-.548);
  d.B(stone,darkstone,1.571,-3.023,0,3.193,.358,.428,.012,.734,2.872);
  d.B(stone,0x74777c,1.578,-2.845,0,3.179,.051,.435,0,.745,2.33)
 }
 q.rod(stone,darkstone,[0,-3.236,0],[0,-2.838,0],.381,.381,20);
 const text=F.local(u0,v0,-.175);
 cast(text,'UMBILIC TORUS',0,-3.511,0,2.233,.149,0xe4d8bc,.013,u=>sqrt(radius*radius-u*u)+.011);
 const f=F.local(u0,v0),N0=96;
 const finish=(u,v)=>{
  const d=hypot(u,v),y=f.at(u,v);
  const k=min(1,max(0,(d-4.68)/3.616));
  return max(y+.064,-3.706*(1-k)+(y+.063)*k)
 };
 const ring=(r,w,n,m,colors,stretch=1)=>{
  const phase=rand();
  const p=(i,t)=>{
   const a=2*PI*(i+phase)/n,x=(r+t*w)*cos(a),z=(r+t*w)*sin(a);
   return [x,finish(x,z)+(m===band?.019:.006),z]
  };
  for(let j=0;j<n;j++){
   f.quad(m,pick(colors),p(j,0),p(j+1,0),p(j+1,1),p(j,1),stretch,[rand(),rand()],[.736,.951,.974,.836])
  }
 };
 const mottled=[0x999a94,0xacaeab,0x908e82,0x877e74,0xb7b6ae,0xc4c6c7,0x9a9590,0x797e81];
 for(let i=0;i<13;i++){
  const r=3.425+i*.1713;
  ring(r,.1731,round(2*PI*r/.2323),aggregate,mottled,2.089)
 }
 ring(5.621,.256,171,band,[0x735042,0x6b4a3d,0x795745],.923);
 for(let i=0;i<5;i++)ring(5.852+i*.565,.588,72,flags,[0xf4f3ec,0xedeae3,0xf3f2e8],3.936);
 walkHeight(f,-8.706,8.706,-8.706,8.706,(x,z)=>hypot(x,z)<8.697?finish(x,z):null);
 const obs=[];
 for(let i=0;i<8;i++)obs.push([0,0,radius*1.983,1.449,PI*i/8]);
 passThrough(f,-4.016,4.016,-4.016,4.016,obs);
 clearLights(f,-4.611,4.611,-4.611,4.611)
}
