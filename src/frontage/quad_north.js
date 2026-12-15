// Science buildings at the north end of the academic mall. The podium
// surfaces, roof plateaux and mechanical decks have separate elevations.
// Single-sided indexed strips keep the many repeated window returns light.
{
 const glass=std('northern silver window glass',{transparent:true,opacity:.582,depthWrite:false,side:T.DoubleSide,roughness:.154,metalness:.282});
 const solar=std('Simons silver window glass',{transparent:true,opacity:.665,depthWrite:false,side:T.DoubleSide,roughness:.106,metalness:.212});
 const skyglass=std('open lawn silver window glass',{transparent:true,opacity:.717,depthWrite:false,side:T.DoubleSide,roughness:.122,metalness:.182});
 const wallglass=std('northern entrance glazing',{transparent:true,opacity:.421,depthWrite:false,side:T.DoubleSide,roughness:.119,metalness:.336});
 const opening=(f,l,r,b,t,z,n=1,opts={})=>K.opening(f,l,r,b,t,z,n,{vision:glass,divider:0,sheers:false,brown:0x47494a,...opts});
 const pale=rgb(2.323,2.664,2.982),charcoal=0x313333;
 const walkAreas=[];
 const decks=[];
 function walkHeight(f,l,r,v,V,surface){
  const U=(l+r)/2,Z=(v+V)/2,A=(r-l)/2,B=(V-v)/2,C=cos(f.a),S=sin(f.a);
  const [x,,z]=f.p(U,0,Z);
  decks.push([x,z,A*abs(C)+B*abs(S),A*abs(S)+B*abs(C),C,S,A,B,U,Z,surface])
 }
 // Never recurse through D.floorY here. Base grades come from f.at(),
 // which evaluates the original terrain via D.groundAt.
 D.quadY=(x,z)=>{
  let result=null;
  for(let i=decks.length-1;i>=0;i--){
   const p=decks[i],dx=x-p[0];if(abs(dx)>p[2])continue;
   const dz=z-p[1];if(abs(dz)>p[3])continue;
   const u=dx*p[4]+dz*p[5],v=dz*p[4]-dx*p[5];
   if(abs(u)>p[6]||abs(v)>p[7])continue;
   const h=p[10](u+p[8],v+p[9]);
   if(h!=null&&(result==null||h>result))result=h
  }
  return result
 };
 function clearLights(f,l,r,v,V){
  const c=cos(f.a),s=sin(f.a);
  if(!D.lamps)return;
  D.lamps=D.lamps.filter(([x,z])=>{
   const dx=x-f.x,dz=z-f.z;
   const u=dx*c+dz*s,y=dz*c-dx*s;
   return u<l||u>r||y<v||y>V
  })
 }
 // All collision tests use local metres. Broad-phase culling usually ends
 // the query after a single absolute value per pavilion.
 function passThrough(f,l,r,v,V,boxes){
  let u=(l+r)*.5,z=(v+V)*.5,A=(r-l)*.5,B=(V-v)*.5;
  const [x,,y]=f.p(u,0,z),c=cos(f.a),s=sin(f.a);
  let dims=boxes.map(([U,Z,W,D,a=0])=>[U-u,Z-z,W*.5+.213,D*.5+.213,cos(a),sin(a)]);
  walkAreas.push([x,y,A*abs(c)+B*abs(s),A*abs(s)+B*abs(c),c,s,A,B,dims])
 }
 D.quadWalk=(x,z)=>{
  let known=false;
  for(let i=0;i<walkAreas.length;i++){
   const p=walkAreas[i],dx=x-p[0];
   if(abs(dx)>p[2])continue;
   const dz=z-p[1];if(abs(dz)>p[3])continue;
   const u=dx*p[4]+dz*p[5],v=dz*p[4]-dx*p[5];
   if(abs(u)>p[6]||abs(v)>p[7])continue;
   known=true;
   const boxes=p[8];
   for(let j=0;j<boxes.length;j++){
    const b=boxes[j],X=u-b[0],Z=v-b[1];
    if(abs(X*b[4]+Z*b[5])<=b[2]&&abs(Z*b[4]-X*b[5])<=b[3])return false
   }
  }
  return known||null
 };
 // Fluorescent reflectors hang under the recessed overhang and remain
 // legible at dusk. Only short pieces of the embossed diffuser are lit.
 const bulbs=std('study room diffusers',{emissive:0xffe6b1,emissiveIntensity:.546,roughness:.352});
 const officePaint=[0x262623,0x172129,0x1e2425,0x202532,0x202328,0x191917];
 const indoor=[0x343e47,0x4b463a,0x554b37,0x434a4d,0x49473e];
 const veil=[0xc4c2ae,0xccd1cc,0xc4bda9,0xb7beb9,0xa7aca5,0xa3b1b9,0xcfcfc5];
 const panes=[0x49657d,0x758493,0x788391,0x748a9a,0x35495d,0x9aadaf,0x526274,0x6c815d];
 // l,r,b,t are the measured clear rough opening. The concrete sill,
 // frame edges, glass, blinds and interior have independent depths.
 function windowBay(f,l,r,b,t,z=0,N=1,options={}){
  const w=r-l,h=t-b,pitch=w/N;
  if(w<.127||h<.148||N<1)throw Error('Invalid upper bay '+[l,r,b,t,N]);
  const {panel,quad,B}=f;
  const {color=0x403e39,inset=.173,edge=.052,rear=.709,blind=.633,cross=-Infinity,base=-Infinity,lit=.119,
   m=glass,silverFrame=false,frameDepth=false,lip=true,inner=paint,blinds=pleats}=options;
  const inside=z-inset-rear,g1=z-inset,frame=g1+.027;
  const led=rand()<lit;
  const far=led?pick(indoor):pick(officePaint);
  const uprights=silverFrame?silver:steel;
  const strip=(L,R,H0,H1,depth=frame)=>{
   if(frameDepth)B(uprights,color,(L+R)/2,(H0+H1)/2,depth-.019,R-L,H1-H0,.073);
   else panel(uprights,color,L,R,H0,H1,depth)
  };
  panel(inner,far,l,r,b,t,inside,1,[0,0],[.36,.41,.817,.763]);
  for(let side of [-1,1]){
   const X=side<0?l:r,U=side<0?r:l,Y=side<0?b:t,T=side<0?t:b;
   const c=side<0?0x776d61:0x45484b;
   quad(paint,c,[X,Y,z],[U,Y,z],[U,Y,inside],[X,Y,inside],1,[0,0],[.835,.832,.244,.239]);
   quad(paint,0x756557,[X,Y,inside],[X,T,inside],[X,T,z],[X,Y,z],1,[0,0],[.269,.271,.851,.829]);
   const dx=side<0?X:X-edge,y=side<0?Y:Y-edge;
   strip(dx,dx+edge,b,t);
   strip(l+edge,r-edge,y,y+edge)
  }
  if(lip){
   panel(silver,0x998e80,l-.02,r+.02,b-.037,b+.009,z+.008);
   quad(silver,0x888078,[l,b+.006,z+.013],[r,b+.006,z+.013],[r,b+.017,g1],[l,b+.017,g1])
  }
  for(let j=1;j<N;j++){
   const u=l+j*pitch;
   strip(u-edge*.49,u+edge*.49,b+.017,t-.019,frame+.004)
  }
  if(cross>b+.041&&cross<t-.041)strip(l+.01,r-.01,cross-edge*.5,cross+edge*.5,frame+.011);
  if(base>b+.028&&base<t-.025)strip(l+.01,r-.01,b,base,frame+.009);
  const tintColor=pick(veil),behind=g1-min(.321,rear*.562);
  if(rand()<blind){
   const broad=N===1||rand()<.516;
   let offset=rand();
   for(let j=0;j<(broad?1:N);j++){
    const p=broad?w:pitch,x=l+j*p;
    const drop=rand()<.63?1:.191+.789*rand();
    const style=rand();
    if(style<.288&&p>1.235){
      const x1=x+p*(.077+.366*rand()),x2=x+p*(.55+.343*rand());
      panel(blinds,tintColor,x+.027,x1,b+.042,t-.041,behind,1.98,[offset,.034],[.65,.49,.604,.82]);
      panel(blinds,tintColor,x2,x+p-.027,b+.051,t-.04,behind-.019,2.16,[offset+.425,.035],[.532,.619,.838,.641])
    }else if(style<.704){
     // Vertical blinds occasionally part at the jamb.
     let u=rand()<.573?.965:.336+rand()*.577,W=u*p,left=x+(p-W)*rand();
     panel(blinds,tintColor,left,left+W,b+.029,t-.041,behind,2.361,[offset,.031],[.613,.694,.805,.728])
    }else{
     panel(blinds,tintColor,x+.026,x+p-.027,t-drop*(h-.037),t-.024,behind,2.954,[offset,.062],[.704,.751,.847,.83])
    }
    offset+=p*.339
   }
   }else if(led&&rear>.309){
   panel(bulbs,0xd5c29c,l+.117*w,l+.509*w,t-.314,t-.251,inside+.018);
   if(w>3.771)panel(bulbs,0xe5cca6,r-.408*w,r-.091*w,t-.317,t-.261,inside+.021)
  }
  panel(m,pick(panes),l+.011,r-.012,b+.012,t-.011,g1,1,[0,0],[.788,.844,.978,.968])
 }
 function lobby(f,x,y,z,w=3.584,t=2.38,caption=''){
  const H=y+t;
  for(let side of [-1,1])recessed(f.local(x+side*w*.25,z),-w*.25,w*.25,y,H,-.145);
  if(caption)cast(f,caption,x,H+.417,z+.014,min(w,3.81),.418,0x434344)
 }
 // The shade of each architectural metal panel changes minutely with
 // orientation. Folds have a measured thickness, unlike painted lines.
 const ribMap=canvas(512,512,(ctx,w,h)=>{
  let ry=rand();
  for(let j=0;j<32;j++){
   const x=j*16,L=183+floor(9*rand());
   let g=ctx.createLinearGradient(x,0,x+16,0);
   for(let [u,c]of [[0,.636],[.108,.952],[.232,1.14],[.339,.957],[.617,.943],[.817,.786],[.883,.56],[1,.621]]){
    const value=floor(L*c);g.addColorStop(u,'rgb('+value+','+(value+1)+','+(value+3)+')')
   }
   ctx.fillStyle=g;ctx.fillRect(x,0,16,h);
   if(j%4===0){
    ctx.fillStyle='#171d254e';ctx.fillRect(x,0,1.896,h);
    for(let y of [43,473]){
     ctx.fillStyle='#404148';ctx.beginPath();ctx.arc(x+10,y,1.758,0,2*PI);ctx.fill();
     ctx.fillStyle='#e1e5e8';ctx.fillRect(x+9.713,y-.924,1.593,.937)
    }
   }
  }
  for(let j=0;j<1194;j++){
   ctx.fillStyle=j%2?'#eff0e717':'#1917120e';ctx.fillRect(rand()*w,rand()*h,rand()*1.29,rand()**3*291)
  }
 });
 const folds=std('corrugated aluminium',{map:ribMap,normalMap:reliefMap(ribMap,.866),normalScale:new T.Vector2(.619,.322),metalness:.311,roughness:.545});
 const grate=std('parallel air blades',{map:canvas(256,256,(ctx,w,h)=>{
  ctx.fillStyle='#191e22';ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=8){
   ctx.fillStyle='#717776';ctx.fillRect(0,y+1,w,2);
   ctx.fillStyle='#a4aaa9';ctx.fillRect(0,y,w,1);
   ctx.fillStyle='#3b4041';ctx.fillRect(0,y+3,w,1)
  }
  for(let x=0;x<w;x+=64){
   ctx.fillStyle='#50585a';ctx.fillRect(x,0,3,h);
   ctx.fillStyle='#919297';ctx.fillRect(x,0,1,h)
  }
 }),metalness:.254,roughness:.599});
 const pavingMap=canvas(768,768,(ctx,w,h)=>{
  const sz=w/3;
  for(let j=0;j<3;j++)for(let k=0;k<3;k++){
   const x=j*sz,y=k*sz,l=171+floor(13*rand());
   ctx.fillStyle='rgb('+l+','+(l-2)+','+(l-7)+')';ctx.fillRect(x,y,sz,sz);
   ctx.fillStyle='#4a4943';ctx.fillRect(x,y,sz,1.4);ctx.fillRect(x,y,1.4,sz);
   ctx.fillStyle='#d8d3c7';ctx.fillRect(x+2,y+2,sz-3,1.25);ctx.fillRect(x+2,y+2,1.25,sz-3)
  }
  for(let j=0;j<35488;j++){
   ctx.fillStyle=j%2?'#ebeee229':'#49353128';ctx.fillRect(rand()*w,rand()*h,.7+rand()*1.7,.48+rand()*1.17)
  }
  for(let i=0;i<57;i++){
   const x=rand()*w,y=rand()*h,k=rand()*2*PI,r=1+rand()*4.22;
   ctx.beginPath();ctx.ellipse(x,y,r,r*.537,k,0,2*PI);ctx.fillStyle=pick(['#8857417b','#95785183','#7954377e']);ctx.fill()
  }
 });
 const flags=std('scored paving slabs',{map:pavingMap,normalMap:reliefMap(pavingMap,.884),normalScale:new T.Vector2(.472,.467),roughness:.816});
 function flagstone(f,l,r,v,V,opts={}){
  const {step=.951,base=.061,scale=4.27,shade=1,c=0xeeeae4,level=null,m=flags}=opts;
  const M=max(1,round((r-l)/step)),N=max(1,round((V-v)/step));
  const Q=R.part(m),off=Q.p.length/3;
  const surface=level||((x,z)=>f.at(x,z)+base);
  for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){
   let u=l+(r-l)*i/M,z=v+(V-v)*j/N;
   let k=typeof shade==='number'?shade:shade(u,z);
   R.pt(Q,...f.p(u,surface(u,z),z),0,1,0,c,u/scale,-z/scale,k);
   if(i<M&&j<N){
    let a=off+i*(N+1)+j;
    Q.i.push(a,a+1,a+N+2,a,a+N+2,a+N+1)
   }
  }
  return surface
 }
 function pipeRail(f,l,r,y,z,h=.947,pitch=1.983,tone=0x767b7d){
  let count=max(1,round((r-l)/pitch));
  for(let j=0;j<=count;j++)f.B(steel,tone,l+(r-l)*j/count,y+h*.499,z,.046,h,.046);
  for(let H of [.521,1])f.B(silver,tone,(l+r)*.5,y+h*H,z,r-l+.071,.047,.052)
 }
 function markerLight(f,x,y,z){
  f.B(steel,0x575e64,x,y,z,.294,.177,.284);
  f.B(bulbs,0xe5d4b7,x,y-.048,z+.117,.231,.048,.112)
 }
 function rack(f,l,r,z,y=null,shade=0x777d7f){
  let n=max(1,round((r-l)/.95));
  for(let j=0;j<n;j++){
   const x=l+(r-l)*(j+.5)/n;
   const h=y??f.at(x,z)+.052;
   for(let side of [-1,1]){
    let Z=z+side*.338;
    f.rod(silver,shade,[x,h-.059,Z],[x,h+.651,Z],.026,.027,6);
    f.rod(steel,0x4d5457,[x,h-.021,Z],[x,h+.029,Z],.084,.084,6)
   }
   for(let i=0;i<6;i++){
    let q=t=>[x,h+.651+.196*sin(t),z+.338*cos(t)];
    f.rod(silver,shade,q(PI*i/6),q(PI*(i+1)/6),.026,.026,6)
   }
  }
 }
 // A short row of locked bicycles gives the walk a reliable 1.8 m scale
 // cue. Spokes are crossed on alternate sides of the front and rear hub.
 function parkedCycle(f,u,v,a,y,colour=0x526471){
  const p=f.local(u,v,a),tire=0x282625;
  const bar=(A,B,r=.016,c=colour,n=5,m=steel)=>p.rod(m,c,A,B,r,r,n);
  const pt=(x,h,z=0)=>[x,y+h,z];
  for(let x of [-.531,.539]){
   const arc=(i,r,z=0)=>pt(x+r*cos(i*PI/10),.346+r*sin(i*PI/10),z);
   for(let i=0;i<20;i++){
    bar(arc(i,.326),arc(i+1,.326),.023,tire,5,paint);
    bar(arc(i,.301),arc(i+1,.301),.01,0xb7b7b3,4,silver);
    bar(arc(i,.018,i%2?.041:-.041),arc(i+(i%2?2:-2),.298),.0022,0x818181,3,silver)
   }
   bar(pt(x,.346,-.067),pt(x,.346,.067),.026,0x777774,6,silver)
  }
  const crank=pt(-.092,.317),top=pt(-.218,.826),front=pt(.391,.833);
  bar(crank,top,.022);bar(crank,front,.023);bar(top,front,.018);
  bar(pt(.412,.731),pt(.362,.929),.023);
  for(let side of [-1,1]){
   const rear=pt(-.531,.346,.058*side),fork=pt(.539,.346,.056*side);
   bar(rear,top,.012);bar(rear,crank,.014);bar(fork,pt(.412,.731),.016);
   bar(pt(-.09,.317,.073*side),pt(-.09,.317+.156*side,.073*side),.011,0x555755);
   p.B(paint,tire,-.09,y+.317+.156*side,.113*side,.094,.024,.103);
   bar(pt(.43,1.02,.202*side),pt(.373,1.016,.298*side),.018,tire)
  }
  bar(pt(-.092,.317,-.096),pt(-.092,.317,.096),.036,0x514d48);
  bar(pt(-.092,.317,.047),pt(-.092,.317,.065),.095,0x777375,10,silver);
  for(let s of [-1,1])bar(pt(-.093,.317+.092*s,.064),pt(-.53,.346+.04*s,.065),.004,0x494642,4);
  bar(top,pt(-.243,.934),.016,0xa6a8a2,6,silver);
  p.B(paint,tire,-.227,y+.934,0,.237,.054,.136,.021,.791);
  bar(pt(.367,.92),pt(.422,1.022),.013,0xa1a19c);
  bar(pt(.419,1.019,-.229),pt(.419,1.019,.229),.012,0xb3b3ad);
  p.B(paint,0x9c2c2d,-.307,y+.884,0,.03,.06,.051)
 }
 function slopeWall(f,x,lo,hi,v,V,d,b,c=shade){
  const L=x-d*.5,R=x+d*.5;
  const face=(m,t,A,B,C,D)=>f.quad(m,t,A,B,C,D,4.87,[v/4.87,b/4.87],[.734,.745,.943,.909]);
  for(let i of [0,1]){
   const X=i?R:L,Z=i?v:V,z=i?V:v,Y=i?lo:hi,y=i?hi:lo;
   face(precast,c,[X,b,z],[X,b,Z],[X,Y,Z],[X,y,z]);
   face(precast,pale,[X,y-.032,z],[X,Y-.032,Z],[X,Y+.046,Z],[X,y+.046,z]);
   const u=i?L:R;
   face(precast,c,[X,b,Z],[u,b,Z],[u,Y+.047,Z],[X,Y+.047,Z])
  }
  face(precast,pale,[L,lo+.046,v],[L,hi+.046,V],[R,hi+.046,V],[R,lo+.046,v])
 }
 function flight(f,l,r,v,V,top,end,n,mark=false,stone=pale){
  const dy=(top-end)/n,dz=(V-v)/n,x=(l+r)/2,width=r-l;
  for(let i=0;i<n;i++){
   const b=v+i*dz,t=b+dz,h=top-i*dy;
   f.B(precast,stone,x,(h+end-.289)*.5,(b+t)*.5,width,h-end+.289,dz+.004,0,.771,5);
   f.B(precast,stone,x,h-.015,(b+t)*.5,width+.044,.058,dz+.044,0,.812,5);
   f.B(steel,mark?0xd8a83c:0x716e67,x,h+.016,t-.013,width+.009,.011,.039);
   if(mark)f.B(paint,0xe5b635,x,h-.041,t+.021,width+.014,.086,.012)
  }
  walkHeight(f,l,r,v-.009,V+.023,(x,z)=>top+.018-dy*min(n-1,max(0,floor((z-v)/dz))))
 }
 function banister(f,x,v,V,h,H,color=0x797c7a,height=.944,lower=true,pitch=1.138){
  const n=max(1,round(hypot(V-v,H-h)/pitch));
  for(let j=0;j<=n;j++){
   let z=v+j*(V-v)/n,y=h+j*(H-h)/n;
   f.rod(silver,color,[x,y-.168,z],[x,y+height,z],.023,.021,7);
   f.rod(steel,color,[x,y-.049,z],[x,y+.026,z],.068,.064,7)
  }
  for(let rise of lower?[.248,.582,height]:[height]){
   const r=rise===height?.031:.018;
   f.rod(silver,color,[x,h+rise,v],[x,H+rise,V],r,r,8)
  }
 }
 const courts=canvas(512,512,(ctx,w,h)=>{
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const v=161+floor(21*rand())+((i+1)%8===0||j%8===0?-7:0);
   ctx.fillStyle='rgb('+v+','+(v-1)+','+(v-5)+')';
   ctx.fillRect(i*32,j*32,32,32);
   ctx.fillStyle='#736c63';ctx.fillRect(i*32,j*32,1.219,32);ctx.fillRect(i*32,j*32,32,1.146);
   ctx.fillStyle='#deddd7';ctx.fillRect(i*32+1.436,j*32+1.411,.819,30.324);ctx.fillRect(i*32+1.372,j*32+1.419,30.279,.873)
  }
  for(let j=0;j<16354;j++){
   ctx.fillStyle=j%2?'#eae9db21':'#31251b2e';ctx.fillRect(rand()*w,rand()*h,rand()+.749,rand()+.734)
  }
 });
 const tiles=std('limestone plaza joints',{map:courts,normalMap:reliefMap(courts,.881),normalScale:new T.Vector2(.433,.489),roughness:.813});
 function mushroomLamp(f,x,z,height=4.382,bottom=-Infinity){
  const y=max(bottom,f.at(x,z)),top=y+height;
  const stem=0x4e5150;
  const lathe=(a,b,w,d,c,m=steel,n=10)=>f.rod(m,c,[x,a,z],[x,b,z],w,d,n);
  lathe(y-.119,y+.281,.128,.097,0x3c3e3b);
  lathe(y+.239,top-.417,.075,.058,stem);
  lathe(top-.451,top-.39,.122,.154,0x3b3c38);
  lathe(top-.392,top-.089,.146,.163,0xf4ebda,bulbs,12);
  lathe(top-.112,top-.057,.289,.311,0x3a3f40,steel,14);
  lathe(top-.053,top+.021,.311,.172,0x606462,steel,14);
  lathe(top+.01,top+.059,.127,.081,0x363938);
  for(let i=0;i<3;i++){
   let a=2*i*PI/3;
   f.rod(steel,stem,[x+.151*cos(a),top-.418,z+.151*sin(a)],[x+.181*cos(a),top-.093,z+.181*sin(a)],.011,.012,5)
  }
 }
 // Actual frame locations can differ from OSM edges near an upper bridge.
 function passage(f,u,v,U,V,w,b,t,cols=6,skin=brick,hue=tan,capColor=0x706c64){
  const W=hypot(U-u,V-v),A=atan2(V-v,U-u),p=f.local((u+U)*.5,(v+V)*.5,A);
  p.B(skin,hue,0,b+.489,0,W+.208,.989,w,0,.743,5);
  p.B(steel,capColor,0,t-.134,0,W+.295,.277,w+.209);
  p.B(steel,0x605e5b,0,t-.301,0,W+.117,.103,w-.108);
  p.B(steel,0x464945,0,b-.038,0,W+.176,.128,w+.011);
  p.B(paint,0x68615c,0,(t+b)/2,0,W,t-b,.062);
  for(let side of [-1,1]){
   const s=p.local(0,side*w*.5,side===1?0:PI);
   windowBay(s,-W*.5,W*.5,b+.896,t-.184,0,cols,{blind:.079,cross:t-.872,edge:.073,m:wallglass,inset:.112,rear:.893,frameDepth:true});
   for(let j=1;j<cols;j+=2)s.B(bulbs,0xedd8ad,(j/cols-.5)*W,t-.59,-.751,.741,.022,.112)
  }
  return p
 }
 // A single planar or tapered roof face. Plan coordinates keep tile UVs
 // continuous across hips, even for triangular ends and tapered dormers.
 function facet(f,m,c,points,scale=1,shade=.917){
  let p=points.map(v=>new T.Vector3(...f.p(...v)));
  const n=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
  const reverse=n.y<0;
  if(reverse)n.negate();
  const q=R.part(m),off=q.p.length/3;
  for(let i=0;i<points.length;i++){
   const [x,y,z]=points[i];
   R.pt(q,...p[i].toArray(),n.x,n.y,n.z,c,x/scale,z/scale,shade);
   if(i>1)q.i.push(off,off+i-(reverse?0:1),off+i-(reverse?1:0))
  }
 }
 function hipped(f,l,r,v,V,y,t,m,c,sc=4,over=.113,fascia=0x625e56){
  const w=(r-l)*.5,d=(V-v)*.5,x=r-w,z=V-d;
  const p=[[l,y,v],[r,y,v],[r,y,V],[l,y,V]];
  const ridge=w<d?[[x,t,v+w],[x,t,V-w]]:[[l+d,t,z],[r-d,t,z]];
  const axes=w<d?[0,0,1,1]:[0,1,1,0];
  for(let i=0;i<4;i++){
   const j=(i+1)%4,A=p[i],B=p[j],u=axes[i],U=axes[j];
   facet(f,m,c,u===U?[A,B,ridge[U]]:[A,B,ridge[U],ridge[u]],sc);
   f.rod(steel,fascia,A,ridge[u],.051,.053,6)
  }
  f.rod(steel,fascia,ridge[0],ridge[1],.078,.078,7);
  f.B(steel,fascia,x,y-over*.5,z,r-l,over,V-v);
  f.rim(p.map(([x,y,z])=>[x,z]),y-.089,.162,.132,fascia)
 }
 const shingleMap=canvas(768,768,(ctx,w,h)=>{
  ctx.fillStyle='#6f736e';ctx.fillRect(0,0,w,h);
  for(let j=0;j<32;j++){
   const y=j*24;
   for(let i=-1;i<12;i++){
    let x=(j%2)*32+64*i,c=124+floor(rand()*22);
    ctx.fillStyle='rgb('+c+','+(c+3)+','+(c+6)+')';ctx.fillRect(x,y,63,23);
    ctx.fillStyle='#292e352e';ctx.fillRect(x,y+21,64,2.361)
   }
  }
  for(let j=0;j<55411;j++){
   ctx.fillStyle=j%2?'#2d362f21':'#eff3f720';ctx.fillRect(w*rand(),h*rand(),.366+rand()*1.86,.686+rand())
  }
 });
 const shingles=std('grey asphalt shingles',{map:shingleMap,normalMap:reliefMap(shingleMap,.817),normalScale:new T.Vector2(.626,.408),roughness:.844});
 /* @chem */
 /* @phys */
 /* @math */
 let switchgrass;
 /* @sim */
 /* @frey */
 /* @ess */
 /* @harr */
 /* @rec */
 /* @van */
 /* @northReflect */
}
