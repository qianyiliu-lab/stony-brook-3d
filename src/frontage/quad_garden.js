// Finely striated cement finish. Long lines soften where the rain dries.
// The near entrances have separate leafy sprays over an occluding core.
const aggregateMap=canvas(768,768,(ctx,w,h)=>{
 ctx.fillStyle='#b9b5ae';ctx.fillRect(0,0,w,h);
 for(let j=0;j<798;j++){
  const x=w*rand(),y=h*rand(),len=(.41+.53*rand())*h;
  const c=rand()<.53?[67,54,45]:[249,240,221];
  const width=.39+1.11*rand()+(rand()<.051?7.75*rand():0);
  for(let z of [y,y+h]){
   const fill=ctx.createLinearGradient(0,z-len,0,z);
   const a='rgba('+c.join(',')+',';
   fill.addColorStop(0,a+'0)');fill.addColorStop(.472,a+(.07+.081*rand())+')');fill.addColorStop(1,a+'0)');
   ctx.fillStyle=fill;ctx.fillRect(x,z-len,width,len)
  }
 }
 for(let i=0;i<36451;i++){
  ctx.fillStyle=rand()<.717?'#3929233d':'#f4ecdb5a';
  ctx.fillRect(rand()*w,rand()*h,.58+rand()*.65,.26+rand()*1.41)
 }
});
const aggregate=std('ribbed cement finish',{map:aggregateMap,normalMap:reliefMap(aggregateMap,1.758),normalScale:new T.Vector2(.648,.71),roughness:.866});
const leafMap=canvas(256,256,(ctx,w,h)=>{
 const arm=(x,y,t,d,r,depth)=>{
  if(!depth)return;
  let ex=x+d*sin(t),ey=y-d*cos(t);
  ctx.strokeStyle='#73583d';ctx.lineWidth=r;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
  if(depth<3)for(let j=0;j<16;j++){
   const a=rand(),u=x+(ex-x)*a,v=y+(ey-y)*a;
   const b=t+(j%2?1:-1)*(.421+.835*rand());
   const R=5.17+rand()*8.27,lum=rand()**.685*136+113;
   ctx.fillStyle='rgb('+floor(lum)+','+floor(lum)+','+floor(lum-16)+')';
   ctx.beginPath();ctx.ellipse(u+R*.75*sin(b),v-R*.75*cos(b),.323*R,R,b,0,2*PI);ctx.fill()
  }
  for(let j=0;j<3;j++){
   let a=.673+.306*rand(),u=x+(ex-x)*a,v=y+(ey-y)*a;
   arm(u,v,t+(j-1)*(.529+rand()*.399),d*(.567+rand()*.251),r*.823,depth-1)
  }
 };
 for(let j=-1;j<=1;j++)arm(129,253,j*.317,75.4+rand()*17,2.819,4)
},false);
const foliage=std('autumn broadleaf sprays',{map:leafMap,alphaTest:.367,side:T.DoubleSide,roughness:.846});
const mulchMap=canvas(512,512,(ctx,w,h)=>{
 ctx.fillStyle='#392c29';ctx.fillRect(0,0,w,h);
 for(let j=0;j<9801;j++){
  const x=w*rand(),y=h*rand(),a=2*PI*rand(),size=.7+rand()*5.51;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+size*cos(a),y+size*sin(a));
  ctx.lineWidth=.837+rand()*2.616;
  ctx.strokeStyle=pick(['#382c22','#3c2f29','#4a3b31','#675039','#2f2922','#332621','#322521']);ctx.stroke()
 }
 for(let i=0;i<102;i++){
  const x=rand()*w,y=rand()*h,t=rand()*PI,r=3+6.7*rand();
  ctx.beginPath();ctx.ellipse(x,y,r,r*.442,t,0,2*PI);
  ctx.fillStyle=pick(['#824126','#b7753a','#684334','#905436','#af753e','#6a4832']);ctx.fill();
  ctx.beginPath();ctx.moveTo(x-r*cos(t),y-r*sin(t));ctx.lineTo(x+r*cos(t),y+r*sin(t));
  ctx.strokeStyle='#d1986055';ctx.lineWidth=.92;ctx.stroke()
 }
});
const mulch=std('bark and leaf litter',{map:mulchMap,normalMap:reliefMap(mulchMap,.777),normalScale:new T.Vector2(.691,.786),roughness:.952});
function soil(f,l,r,v,V,wave=.08){
 const M=max(1,round((r-l)/.581)),N=max(1,round((V-v)/.529));
 const pt=(i,j)=>{
  let u=l+(r-l)*i/M,z=v+(V-v)*j/N;
  u+=wave*sin(z*2.571+u*1.917);
  z+=wave*cos(u*2.213-z*.936);
  return [u,max(f.at(u,z),f.at(u,z+.056))+.053,z]
 };
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){
  let P=pt(i,j+1);
  const lit=.949-.321*Math.sin(PI*(i+.5)/M);
  f.quad(mulch,tint(0xefe8db,lit),P,pt(i+1,j+1),pt(i+1,j),pt(i,j),2.268,[P[0]/2.268,-P[2]/2.268])
 }
}
function foundationBeds(f,x,side){
 const {rod,p}=f;
 const Q=R.part(foliage);
 const leaf=(u,y,v,w,h,a,tilt,c)=>{
  const off=Q.p.length/3;
  const nx=sin(a+f.a),nz=-cos(a+f.a),up=.43+rand()*.422;
  const length=hypot(nx,nz,up);
  for(let [i,j]of [[0,0],[1,0],[1,1],[0,1]]){
   let x=u+(i-.5)*w*cos(a)-j*sin(a)*tilt,z=v+(i-.5)*w*sin(a)+j*cos(a)*tilt;
   R.pt(Q,...p(x,y+h*j,z),nx/length,up/length,nz/length,c,i,j,j?1.137:.516)
  }
  Q.i.push(off,off+1,off+2,off,off+2,off+3)
 };
 const vivid=[0xcaca41,0xdac541,0xe0ce5b,0xe5c052,0xbdce55,0x98aa38];
 const bronze=[0x4b5032,0x414128,0x695234,0x685430,0x584325,0x4b4d2b];
 const stems=[0x524031,0x564631,0x554334];
 for(let j=0;j<9;j++)for(let layer=0;layer<2;layer++){
  const z=.119+j*1.098+rand()*.371,u=x+side*(2.598+1.081*layer+.291*rand());
  const h=f.at(u,z),H=(1.753+layer*.911)*(.902+.315*rand())*(1-.458*(j/9)**1.412);
  const palette=side===1&&j<8?vivid:side<0&&j<7?bronze:[0x596333,0x4c5b32,0x758336];
  const bark=pick(stems);
  for(let i=0;i<6;i++){
   const a=i*PI/3+rand(),r=.249+rand()*.447;
   const P=[u,h-.106,z],E=[u+r*cos(a),h+H*(.368+.187*rand()),z+r*sin(a)];
   rod(steel,bark,P,E,.018,.011,4);
   for(let k=0;k<6;k++){
    const t=a+rand()*2.687-1.393;
    const X=E[0]+cos(t)*(.067+.236*rand()),Z=E[2]+sin(t)*(.133+.227*rand());
    const y=E[1]-.069*H+.15*H*rand(),w=.512+.464*rand();
    leaf(X,y,Z,w,H*(.24+.268*rand()),t+.97+rand(),.038+.283*rand(),tint(pick(palette),.87+.427*rand()));
    if(k===0||k===3){
     const a0=t+1.676;
     leaf((u+X)*.5,h+.079,(z+Z)*.5,w*.913,H*.557,a0,.211,tint(pick(palette),.731))
    }
   }
  }
 }
}
