// Only the rooms visible from the sidewalks are represented. Lobby
// glazing turns the corner behind the projecting workout floor above.
{
 const sill=streetLevel+.126,soffit=band-.024,upper=.474;
 const wall=0xbdb3a5,grey=0x67645d;
 const wood=0xb69d80,metallic=0x939796;
 const suite=(f,l,r,b,t,z,c=wall)=>{
  f.panel(interior,c,l,r,b,t,z,1,[0,0],[.212,.255,.716,.66]);
  f.B(steel,0x454643,(l+r)*.5,b+.091,z+.033,r-l,.182,.117)
 };
 const strip=(f,x,y,z,w=1.25)=>{
  f.B(steel,0x706f6b,x,y+.045,z,w+.133,.086,.234);
  f.B(lightPanel,0xffdeb2,x,y,z,w,.027,.161)
 };
 function screen(f,x,y,z,w=.873){
  f.B(steel,0x292727,x,y,z,w,.535*w,.086);
  f.B(paint,0x384245,x,y,z+.05,w*.944,.488*w,.006);
  for(let j=0;j<3;j++)f.panel(j<1?bulbs:steel,j===0?0xcfdac3:0x849188,x-w*.392,x-w*(.09+j*.067),y+w*(.024+j*.049),y+w*(.045+j*.049),z+.06);
  f.panel(paint,0xb23b36,x+w*.086,x+w*.412,y-w*.163,y+w*.172,z+.059)
 }
 function spin(f,x,y,z,a=0){
  const p=f.local(x,z,a),line=(m,c,P,Q,r)=>p.rod(m,c,P,Q,r,r,5);
  p.B(paint,0x383b37,0,y+.012,0,.772,.026,1.442);
  for(let v of [-.53,.514])p.B(steel,inside,0,y+.089,v,.616,.073,.111);
  p.rod(steel,0x3e4245,[-.072,y+.401,.251],[.072,y+.401,.251],.293,.293,10);
  p.rod(silver,0x86827d,[-.081,y+.401,.251],[.081,y+.401,.251],.204,.204,8);
  line(steel,metallic,[0,y+.101,-.523],[0,y+.104,.514],.056);
  line(steel,metallic,[0,y+.129,.507],[0,y+1.253,.287],.049);
  line(steel,metallic,[0,y+.19,-.179],[0,y+.935,-.363],.045);
  line(steel,metallic,[0,y+.717,-.35],[0,y+.723,.396],.051);
  p.B(paint,0x262824,0,y+.997,-.319,.19,.063,.225);
  p.B(paint,0x242524,0,y+1.213,.273,.512,.041,.077);
  for(let sign of [-1,1]){
   p.B(paint,0x222722,sign*.21,y+1.214,.288,.039,.049,.282);
   p.B(steel,inside,sign*.143,y+.393+sign*.124,-.087,.15,.056,.11)
  }
 }
 function treadmill(f,x,y,z){
  f.B(steel,0x3b4140,x,y+.153,z,.883,.23,1.981);
  f.B(paint,0x171917,x,y+.268,z,.631,.019,1.881);
  for(const side of [-1,1]){
   const u=x+.371*side;
   f.rod(silver,0x878b89,[u,y+.233,z+.857],[u,y+1.336,z+.567],.036,.047,5);
   f.rod(paint,0x343634,[u,y+1.221,z+.611],[u,y+1.167,z-.129],.028,.03,6)
  }
  f.B(steel,0x313437,x,y+1.241,z+.581,.844,.097,.204);
  f.B(steel,0x252a2a,x,y+1.437,z+.597,.491,.334,.107);
  f.B(paint,0x574743,x+.248,y+1.345,z+.593,.064,.037,.15)
 }
 function exerciseBall(f,x,y,z,r,c){
  const Q=R.part(paint),offset=Q.p.length/3;
  const N=11,M=7;
  for(let i=0;i<=N;i++){
   const u=i*2*PI/N;
   for(let j=0;j<=M;j++){
    const v=(j/M-.5)*(PI-.0004);
    const nx=cos(v)*cos(u+f.a),ny=sin(v),nz=cos(v)*sin(u+f.a);
    R.pt(Q,...f.p(x+r*cos(v)*cos(u),y+r*ny,z+r*cos(v)*sin(u)),nx,ny,nz,c,i/N,j/M,.847+.138*ny);
    if(i<N&&j<M){
     const k=offset+(M+1)*i+j;
     Q.i.push(k,k+1,k+M+2,k,k+M+2,k+M+1)
    }
   }
  }
 }
 function rackOfBalls(f,x,y,z,n=3){
  const w=n*.736;
  for(let i=0;i<3;i++){
   const h=y+.118+i*.729;
   for(let s of [-1,1])f.rod(silver,metallic,[x-w*.5,h,z+s*.163],[x+w*.5,h,z+s*.163],.022,.022,5);
   for(let j=0;j<n;j++){
    if(i===0&&j===0)continue;
    const r=.285+rand()*.063;
    const c=pick([0xd73433,0xef4c42,0xd94136,0xc03632,0x91989c,0x5d676f]);
    exerciseBall(f,x-w*.5+.368+j*.736,h+r-.033,z,r,c)
   }
  }
  for(let s of [-1,1])f.B(silver,0x838782,x+s*w*.5,y+1.097,z,.047,2.198,.056)
 }
 const edge=(f,x,y,z,h,m=steel,c=0xadb0aa)=>f.rod(m,c,[x,y,z],[x,h,z],.151,.152,12);
 // At grade the entrance vestibule extends into a sheltered recess.
 const front=gate.local(uGate,0);
 const w=1.784;
 gate.B(cmu,oxide,gate.w/2,streetLevel-.693,-.098,gate.w,1.495,.259,0,.788,3.205);
 glazed(gate,.008,uGate-w,streetLevel+.132,soffit,4,-.055,{thick:true,frost:true});
 glazed(gate,uGate+w,gate.w-.013,sill,soffit,6,-.032,{thick:true});
 const flanks=[[-w,-.928],[.928,w]];
 for(let [a,b]of flanks)glazed(front,a,b,streetLevel+.019,soffit,1,.837,{thick:true,bars:0xbac3be});
 for(let sign of [-1,1]){
  const side=front.local(w*sign,.389,-sign*PI*.5);
  glazed(side,-.455,.449,streetLevel+.048,soffit,1,.011,{thick:true,bars:0x636768})
 }
 recessed(front,-.939,.939,streetLevel+.041,-1.192,.901);
 glazed(front,-.957,.957,-1.195,soffit,2,.835,{bars:0x76797a});
 for(let sign of [-1,1]){
  front.B(silver,0xc4c5ba,sign*1.003,-2.401,.889,.12,2.518,.168);
  front.B(steel,0xccc8bc,sign*.919,-2.023,.936,.056,.482,.088)
 }
 edge(gate,1.057,streetLevel-.262,.488,soffit,steel,0xaea9a1);
 gate.B(steel,0x858789,1.059,streetLevel+.054,.487,.382,.141,.379);
 addWall(gate,0,uGate-w,-.106);addWall(gate,uGate+w,gate.w,-.071);
 addWall(front,-w,w,.841);
 for(let s of [-1,1])addWall(front.local(w*s,0,-PI*.5),-.948,.036,0);
 // West return under the second floor, with the repeated fritted glass.
 const returnEnd=F.local(-29.704,29.788,PI*.5);
 const width=8.189;
 glazed(returnEnd,-width,.022,sill,soffit,7,.008,{thick:true,frost:true});
 darkWall(returnEnd,-width,.022,-5.397,sill);
 addWall(returnEnd,-width,0,-.093);
 B(cmu,oxide,-29.668,-1.931,21.672,1.347,3.663,.241,0,.716,3.2);
 // Road frontage, three distinct depths. Street-facing solid masonry
 // separates a seating area from the row of stationary cycles.
 darkWall(road,0,road.w,-5.567,sill);
 glazed(road,0,6.786,sill,soffit,6,-.034,{thick:true});
 darkWall(road,6.767,14.771,streetLevel-.197,soffit);
 glazed(road,14.761,road.w,sill,soffit,9,-.045,{thick:true});
 addWall(road,0,road.w,-.119);
 road.B(steel,0x555a57,13.317,streetLevel+1.103,.053,1.286,2.117,.081);
 road.B(steel,0x77766e,13.31,streetLevel+1.027,.103,1.211,2.011,.028);
 road.B(silver,0xa09786,12.89,streetLevel+1.045,.167,.117,.124,.089);
 road.B(steel,0x8e7560,14.013,streetLevel+.469,.12,.331,.116,.172);
 for(const x of [7.844,11.954]){
  const m=road.local(x,0);
  m.B(thinScreen,0x676d6a,0,-.918,.092,.267,.353,.233);
  m.B(lightPanel,0xffebc6,0,-.992,.182,.217,.186,.104)
 }
 // The first room is a shallow polygon. The backing aligns with the
 // corner, leaving visibility through both sides of the lobby.
 const walk=[[...SW],[-29.692,29.813],[-19.391,30.485],[-17.239,39.619],[-2.873,41.536],[...se0]];
 lid(walk,streetLevel+.039,0x927e6a,paint);
 suite(road,4.239,road.w,streetLevel,band,-5.446,wall);
 suite(gate,.047,gate.w-1.619,streetLevel,band,-7.783,0xc3bcb0);
 suite(returnEnd,-3.331,5.868,streetLevel,band,-4.188,0xa99887);
 suite(road,6.529,13.221,streetLevel,band,-1.146,grey);
 for(let x of [1.421,5.871,13.892,19.121,23.546])edge(road,x,streetLevel,-2.541,soffit,paint,0xbebbb0);
 for(let j=0;j<8;j++)strip(road,1.661+j*3.021,-.824,-1.733,1.613);
 for(let j=0;j<4;j++)strip(gate,2.364+j*3.679,-.811,-3.461,1.31);
 const sofa=(p,x,z,a,c)=>{
  const f=p.local(x,z,a),y=streetLevel;
  f.B(paint,0x4c4440,0,y+.149,0,1.793,.227,.621);
  f.B(interior,c,0,y+.336,0,1.792,.228,.655,.056);
  f.B(interior,c,0,y+.616,-.317,1.871,.582,.195,.047);
  for(let s of [-1,1])f.B(interior,c,.841*s,y+.463,.007,.199,.529,.721)
 };
 sofa(road,3.033,-2.812,-.471,0x9a6657);
 sofa(road,1.917,-1.381,2.706,0xb79d83);
 sofa(gate,10.112,-2.391,1.761,0x9b775e);
 sofa(gate,13.109,-2.049,-.142,0xc0a18b);
 road.B(paint,0x594c41,2.471,streetLevel+.461,-1.971,.911,.084,.487);
 road.B(steel,0x544a41,2.47,streetLevel+.247,-1.964,.178,.438,.198);
 screen(road,6.346,-1.965,-1.041,.941);
 const desk=gate.local(9.51,-5.476,.047);
 desk.B(paint,0x241f22,0,streetLevel+.497,0,4.141,.994,.684);
 for(let j=0;j<5;j++){
  desk.B(paint,pick([0xa92d2c,0x95342e,0xd63c32,0x802d26]),-1.623+.811*j,streetLevel+.466,.354,.796,.579,.022);
  desk.B(paint,j%2===1?0x791d20:0x342823,-1.623+.811*j,streetLevel+.843,.357,.799,.141,.027)
 }
 desk.B(steel,0x393934,0,streetLevel+1.037,.024,4.366,.103,.845);
 desk.B(steel,0x333532,-.216,streetLevel+1.153,0,.073,.257,.067);
 screen(desk,-.216,streetLevel+1.382,0,.579);
 for(let j=0;j<9;j++)spin(road,15.194+j*1.031,streetLevel+.039,-1.819,.245+.188*rand());
 // Behind the lower ribbon glazing at the far end of the street.
 suite(south,24.009,south.w,-4.44,-.67,-3.557,0xb6aa9e);
 south.B(paint,0x655744,39.441,-3.966,-1.573,30.674,.114,3.229);
 for(let i=0;i<11;i++){
  if(i%2===0)strip(south,26.328+2.467*i,-1.033,-1.59);
  treadmill(south,27.549+2.206*i,-3.916,-1.916)
 }
 // Workout-floor cabinets, exercise balls, cardio machines and ceiling
 // strips sit in the opening, rather than on a painted window texture.
 suite(west,.281,west.w-1.479,upper,5.359,-6.819,0xbbb9ac);
 suite(south,1.841,south.w,upper,5.374,-7.291,0xb0aca2);
 suite(south,25.612,south.w,upper,5.374,-4.383,0xc9c7b7);
 const second=[[...q[0]],[...q[1]],q[2],[21.35,37.164],[-11.821,37.407],[-11.822,26.182],[-30.577,29.801]];
 lid(second,upper,0x8b7364,paint);
 lid(second,5.117,0x898779,shadow);
 for(let j=0;j<7;j++){
  if(j!==3)strip(west,1.964+j*2.614,3.886,-2.694,1.533);
  if(j%2===1)edge(west,1.667+j*2.688,upper,-2.113,5.136,paint,0xbdbcb2)
 }
 for(let j=0;j<18;j++){
  strip(south,1.483+j*3.048,3.719,-2.856,1.731);
  if(j%3===1)edge(south,1.594+j*3.044,upper,-3.97,5.137,paint,0xbdbcb2)
 }
 for(let j=0;j<5;j++)treadmill(west,1.313+j*1.471,upper,-1.782);
 for(let j=0;j<13;j++)treadmill(south,20.744+j*1.158,upper,-2.147);
 for(let j=0;j<5;j++)spin(south,10.68+j*1.267,upper+.136,-1.772,PI*.843);
 rackOfBalls(west,13.692,upper-.076,-1.189,2);
 rackOfBalls(south,3.689,upper-.032,-1.363,2);
 rackOfBalls(south,46.981,upper-.054,-1.573,2);
 for(let i=0;i<5;i++){
  const x=37.417+i*2.273;
  south.B(paint,0x6d2e29,x,1.551,-3.184,2.253,2.147,.387);
  south.B(paint,i%2?0x873729:0x443a37,x,2.896,-3.177,2.251,.529,.413)
 }
}
