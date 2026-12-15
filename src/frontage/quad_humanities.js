// Humanities: a low lecture wing, the recessed north-west rotunda, and the
// long teaching wing, with a pair of independently roofed atria behind it.
{
 const F=start('Humanities',60912001,.1525929736),q=F.q;
 const {B,rod,quad,rim,lid}=F;
 const clay=rgb(1.481,1.542,1.693),soldier=rgb(1.408,1.455,1.579),border=0xa5a295;
 // A different, buff, modular brick under the windows. Its joints are
 // measured against the transoms, approximately 23 courses to 1.8 metres.
 const limestoneMap=canvas(512,512,(ctx,w,h)=>{
  ctx.fillStyle='#8a7f6f';ctx.fillRect(0,0,w,h);
  for(let j=0;j<24;j++)for(let k=-1;k<10;k++){
   const x=(k+(j%2)*.5)*w/9,y=h*j/24,v=192+floor(rand()*31);
   ctx.fillStyle='rgb('+v+','+(v-9)+','+(v-27)+')';ctx.fillRect(x+.536,y+.702,w/9-1.321,h/24-1.922);
   ctx.fillStyle='#fbf3e3a3';ctx.fillRect(x+.637,y+.728,w/9-1.471,1.249)
  }
  for(let j=0;j<17272;j++){
   ctx.fillStyle=rand()>.47?'#67523337':'#f6e9cc55';
   ctx.fillRect(rand()*w,rand()*h,1+rand(),1+rand())
  }
 });
 const buff=std('buff stretcher bond',{roughness:.786,map:limestoneMap,normalMap:reliefMap(limestoneMap,.743),normalScale:new T.Vector2(.614,.614)});
 const screen=std('etched glass canopy',{transparent:true,opacity:.742,depthWrite:false,roughness:.238,metalness:.319,side:T.DoubleSide});
 const zinc=std('galvanized standing seam',{roughness:.537,metalness:.28,side:T.DoubleSide});
 const ochre=0xfdfdf1;
 function pale(f,l,r,b,t,out=.031){
  f.panel(buff,ochre,l,r,b,t,out,1.921,[l/1.921,b/1.921],[.868,.905,.972,.969]);
  f.slab(paint,0xa29a83,l,r,b,t,out-.018,.272);
  f.slab(silver,border,l-.046,r+.047,b-.034,b+.067,out+.051,.272);
  f.slab(silver,0xbdb7a8,l-.046,r+.042,t-.049,t+.053,out+.072,.297)
 }
 function high(f,l,r,b,t){
  f.slab(brick,clay,l-.049,r+.049,b,t,.001,.331);
  f.slab(silver,0xb8b9b0,l-.089,r+.079,t-.073,t+.046,.062,.389);
  f.slab(brick,soldier,l-.054,r+.057,t-.308,t-.106,.034,.327)
 }
 function classroom(f,l,r,head,count){
  const {B,slab,panel}=f;
  const width=(r-l)/count,low=head>=8.715?5.096:head>7.9?4.677:4.236,top=min(low+1.998,head-.646);
  high(f,l,r,top,head);
  slab(precast,gray,l-.082,r+.065,-1.521,.443,.012,.317);
  slab(brick,clay,l-.022,r+.043,.111,.762,.039,.339);
  pale(f,l-.023,r+.036,3.058,low,.037);
  for(let j=0;j<count;j++){
   let x=l+(j+.5)*width,w=min(width-.477,head>8.3?3.974:3.606),a=x-w*.5,b=x+w*.5;
   const upper=(k,l,r,base,h,n)=>{
    let cx=(l+r)*.5,w=r-l;
    for(let [u,v]of [[x-width*.5-.017,l+.002],[r-.002,x+width*.5+.017]])slab(brick,tint(clay,.966+.065*rand()),u,v,base-.011,h+.016,.049,.369);
    opening(f,l,r,base,h,.031,n,{sheers:false,recess:.156,brown:0x787478,divider:k?base+.428:h-.417,light:rand()<.124});
    B(silver,0x777873,cx,base-.017,.034,w+.052,.078,.255);
    for(let i=0;i<n;i++){
     if(rand()>.782)continue;
     let y=h-.089-rand()*(h-base-.198),u=l+i*w/n;
     let col=pick([0xd5d0bc,0xc5c5b9,0xb8bcb8,0xdddac1]);
     panel(pleats,col,u+.039,u+w/n-.041,y,h-.006,-.386,1.774,[rand(),.04],[.974,.982,.812,.846]);
     B(steel,0xaaa69c,u+w/n*.5,y,-.377,w/n-.062,.031,.037)
    }
   };
   upper(1,a,b,low,top,3);
   const z=w*.402;
   upper(0,x-z,x+z,.75,3.056,3);
   if(!(j%3))f.decal(damp,0xfffffe,x-.802,x+.781,3.134,low-.051,.059);
   if(j%4===2)f.decal(fins,0x99999a,x-width*.5-.209,x-width*.5+.209,top+.242,top+.408,.104)
  }
 }
 // The east-facing office bars have wall-to-wall strips at two grades.
 for(let i=0;i<=8;i++){
  const [f,w]=F.edge(i);
  if(i===8){high(f,-.033,w+.039,-1.463,8.58);continue}
  const h=i===7?8.703:7.551;
  if(i===1||i===5){
   high(f,-.025,w+.032,-1.459,h);
   pale(f,.581,w-.583,3.051,4.239,.069);
   opening(f,w*.5-1.231,w*.5+1.231,4.274,6.295,.195,2,{divider:4.728});
   continue
  }
  if(i===3){
   classroom(f,0,w,8.883,6);
   high(f,.723,w-4.352,8.739,10.772)
  }else if(i===0){
   classroom(f,0,6.874,9.127,1);
   classroom(f,6.874,w,7.532,11)
  }else classroom(f,0,w,h,round(w/5.504))
 }
 // Single-storey brick auditorium. The north end has two shifted panels
 // divided by narrow expansion joints, with a lowered coping.
 for(let i=9;i<=19;i++){
  const [f,w]=F.edge(i),h=6.012;
  high(f,-.067,w+.086,-1.818,h);
  if(w>3.601){
   pale(f,.362,w-.329,2.082,3.836,.043);
   f.slab(silver,0x93877e,-.057,w+.061,2.051,2.131,.108,.229);
   f.slab(silver,0xb2aca3,-.067,w+.052,3.788,3.882,.095,.205)
  }
  if(i===19){
   f.B(silver,0xc6beb4,9.621,3.494,.118,.31,.126,.283);
   f.rod(steel,0x434342,[9.497,3.487,.251],[9.257,3.37,.419],.048);
   shrubs(f,1.411,8.619,.883,1.152,.674);
   f.B(brick,clay,7.381,.302,1.612,10.707,.518,.541,0,.814,5);
   pale(f,2.03,12.733,.459,1.189,1.911);
   f.B(silver,border,7.377,1.23,1.788,10.831,.078,.455);
   seats(f,10.482,2.358,3.068)
  }
 }
 const [turn,tw]=F.edge(20);
 high(turn,-.078,tw+.071,-.762,9.401);
 pale(turn,-.037,tw+.066,3.119,5.09,.049);
 opening(turn,1.617,tw-.035,5.108,7.02,.214,1,{divider:5.541});
 const [west,span]=F.edge(25);
 classroom(west,0,20.769,9.397,4);
 classroom(west,20.769,31.184,10.764,2);
 classroom(west,31.184,67.445,8.124,7);
 classroom(west,67.445,span,9.024,2);
 for(let x of [20.769,31.184,67.445])west.B(steel,0x5f5550,x,4.187,.073,.145,7.629,.089);
 shrubs(west,.985,11.621,.941,1.159,.523);
 shrubs(west,14.019,26.772,1.072,1.071,.617);
 shrubs(west,35.772,61.756,.993,1.091,.525);
 for(let x of [10.719,24.904,53.131])seats(west,x,3.214);
 // The ends of the recessed rotunda are from the surveyed footprint.
 // The radius is solved from the chord and the measured 1.615 m sagitta.
 const [u,v]=q[21],[U,V]=q[25],len=hypot(U-u,V-v),x=len*.5,sag=1.615;
 const radius=(x*x+sag*sag)/(2*sag),curve=i=>radius-sag-sqrt(radius**2-(i-x)**2);
 const gate=F.local(u,v,atan2(V-v,U-u));
 const ground=gate.at(x,.055),floorY=ground+.101,doorZ=-1.469;
 const lower=3.111,upper=5.079,head=7.048,crown=9.374;
 // The doors sit on a straight chord. The second floor follows the arc.
 for(let side of [-1,1]){
  let u=x+side*1.733;
  recessed(gate,u-.917,u+.917,floorY,2.487,doorZ);
  opening(gate,u-.917,u+.917,2.487,lower,doorZ,2,{recess:.04,brown:0x756f68,divider:0,vision:wallglass});
  let l=side<0?.212:x+2.66,r=side<0?x-2.66:len-.212;
  opening(gate,l,r,floorY,lower,doorZ,2,{recess:.054,divider:2.377,brown:0x625f57,vision:wallglass});
  for(let z of [floorY+.123,floorY+1.011])gate.B(silver,0x8d8a84,(l+r)/2,z,doorZ,r-l,.186,.071);
  gate.B(brick,clay,x+side*(x-.023),1.133,-.769,.541,4.021,1.769,0,.763,5);
  gate.B(precast,tan,x+side*(x-.011),floorY+.243,-.812,.602,.184,1.902,0,.771,5)
 }
 opening(gate,x-.804,x+.804,floorY,lower,doorZ,2,{divider:2.549,recess:.042,brown:0x6c655f,vision:wallglass});
 gate.B(silver,0x989489,x,floorY+1.005,doorZ,1.651,.192,.069);
 gate.B(silver,0x87837a,x,floorY+.114,doorZ,1.651,.213,.087);
 gate.B(steel,0x343533,x+2.957,floorY+.595,doorZ+.577,.147,1.265,.15);
 gate.B(paint,0xc9c3aa,x+2.957,floorY+1.108,doorZ+.661,.062,.126,.025);
 gate.B(steel,0xb4993b,len-.027,1.458,.149,.248,.399,.074);
 gate.B(paint,0xe7dba7,len-.027,1.458,.189,.16,.309,.021);
 gate.B(steel,0x353638,x,3.077,-.811,len-.241,.162,1.776);
 for(let j=0;j<8;j++){
  let a=.644+j*(len-1.288)/7;
  gate.rod(glow,0xf2d19a,[a,2.971,-.851],[a,3.003,-.851],.103,.104,9)
 }
 const ends=[0,.699,1.694,2.642,3.184,4.074,5.212,6.081,6.681,7.634,8.648,len];
 for(let j=0;j<ends.length-1;j++){
  const a=ends[j],b=ends[j+1],z=curve(a),Z=curve(b),angle=atan2(Z-z,b-a);
  const w=hypot(b-a,Z-z),f=gate.local(a,z,angle);
  const {B,slab}=f;
  slab(brick,clay,-.019,w+.027,head-.016,crown,0,.369);
  pale(f,-.008,w+.011,lower,upper,.028);
  slab(silver,border,-.023,w+.024,crown-.082,crown+.054,.048,.393);
  slab(silver,0xd0cbbf,-.022,w+.024,upper-.049,upper+.069,.106,.319);
  slab(steel,0x74716d,-.02,w+.028,head-.071,head+.032,.074,.282);
  if(j===2||j===8){
   slab(brick,clay,-.009,w+.022,upper,head,.018,.316);
   f.B(steel,0x494746,w*.5,crown-.935,.051,.024,1.769,.043)
  }else opening(f,-.016,w+.016,upper,head,.058,1,{recess:.055,brown:0x797678,divider:upper+.49,vision:glass});
  for(let k of [0,w])B(silver,0x9d9c96,k,(upper+head)/2,.027,.059,head-upper,.112)
 }
 for(let u of [0,len]){
  gate.B(paint,0xdacdb8,u,4.113,-.006,.159,1.987,.206);
  gate.B(silver,0xafacab,u,6.092,-.136,.177,2.046,.151)
 }
 cast(gate,'HUMANITIES',x,8.154,.069,3.676,.463,0xdddcd2,.044,curve);
 // The suspended glass canopy is narrower than the facade. Its cable
 // pairs are attached to narrow piers on either side of the inscription.
 const Z=t=>.952+.041*(t-x)**2;
 const P=(a,front)=>[a,3.331+(front?.047:0),front?Z(a):curve(a)-.016];
 for(let j=0;j<6;j++){
  const a=.924+j*(len-1.848)/6,b=.924+(j+1)*(len-1.848)/6;
  gate.quad(screen,0x547d70,P(a,true),P(b,true),P(b,false),P(a,false));
  for(let front of [false,true]){
   const A=P(a,front),C=P(b,front),dx=C[0]-A[0],dz=C[2]-A[2];
   gate.B(silver,0x727f7d,(a+b)*.5,A[1]-.044,(A[2]+C[2])*.5,hypot(dx,dz)+.043,.132,.124,0,.78,1,atan2(dz,dx));
   if(front)gate.B(paint,0x80a695,(a+b)*.5,A[1]+.047,(A[2]+C[2])*.5,hypot(dx,dz)+.018,.059,.112,0,.836,1,atan2(dz,dx))
  }
  for(let k of (j===5?[a,b]:[a])){
   gate.B(silver,0x4c5252,k,3.264,(Z(k)+curve(k))*.5,.102,.179,Z(k)-curve(k)+.203);
   gate.B(steel,0xa6a99f,k,3.393,(Z(k)+curve(k))*.5,.058,.034,Z(k)-curve(k)+.134)
  }
 }
 for(let s of [-1,1]){
  const u=x+s*2.479,high=[u,7.816,curve(u)+.189];
  gate.B(steel,0x636766,u,7.817,curve(u)+.122,.142,.209,.264);
  for(let j of [-1,1]){
   const a=x+s*(2.479+1.226*j),low=[a,3.38,Z(a)];
   gate.rod(silver,0xb5b4af,high,low,.024,.024,6);
   gate.rod(steel,0x3c4346,[a,3.388,Z(a)],[a,3.526,Z(a)],.064);
   gate.B(silver,0xa9a69c,a,3.389,Z(a),.174,.073,.237)
  }
 }
 const g=walk(gate,x,-7.681,7.681,-1.541,13.724,floorY,2.157);
 radiate(gate,g,x,6.338,1.611,.523);
 radiate(gate,g,x,6.338,5.736,.583);
 // Roof hall and lower lecture room. The point cloud distinguishes seven
 // primary roof heights instead of a single two-storey cap.
 ringLid(F,q.slice(9,21),5.681,0x858281);
 ringLid(F,[...q.slice(0,8),[14.321,-14.455],[-24.813,-14.455]],7.17,0x898582);
 ringLid(F,[[-24.811,-14.414],[14.32,-14.414],q[8],q[9],q[20],...q.slice(21)],8.342,0x837e7b);
 B(brick,clay,-5.132,7.727,-14.534,39.03,1.232,.251,0,.831,5);
 for(let [x,z,w,d,b,h]of [[-21.505,-9.348,6.616,10.922,7.116,10.618],[-21.31,37.888,6.883,10.806,7.112,10.624],
  [-16.484,13.476,16.646,34.981,7.113,7.548],[-1.688,-41.026,21.539,5.881,5.633,9.19],[-2.809,-45.491,10.33,3.349,5.631,9.155]]){
  B(brick,clay,x,(b+h)*.5,z,w,h-b,d,0,.734,5);
  B(steel,0x635e5b,x,h+.062,z,w+.091,.133,d+.189)
 }
 const Z0=F.local(-22.135,-41.278,PI);
 Z0.B(steel,0x423937,-9.91,7.685,-1.486,6.093,3.984,2.991);
 for(let j=0;j<19;j++){
  let y=6.012+.184*j;
  Z0.B(steel,0x764137,-9.916,y,.048,5.947,.086,.419);
  Z0.B(steel,0x7c4738,-6.966,y,-1.284,.283,.092,2.814)
 }
 Z0.B(silver,0xc1beb5,-9.919,9.575,-1.401,6.211,.117,3.148);
 function pitched(x,z,w,d,base,eave,ridge,isGlass){
  const f=F.local(x,z),l=-w*.5,r=w*.5,v=-d*.5,V=d*.5,end=isGlass?0:.84*r;
  f.B(brick,clay,0,(base+eave)*.5,0,w,eave-base,d,0,.784,5);
  for(let s of [-1,1]){
   const t=f.local(0,0,s===1?0:PI);
   let a=[l,eave,V],b=[r,eave,V],c=[0,ridge,V-end],d=[0,ridge,V-end-.002],e=[r,eave,v],h=[0,ridge,v+end];
   t.quad(zinc,isGlass?0x455865:0xb6b3a8,a,b,c,d,1);
   t.quad(zinc,isGlass?0x597081:0xb7b8b5,b,e,h,c,1);
   const count=isGlass?round(V*2/1.42):round(V*2/.511);
   for(let j=0;j<=count;j++){
    const k=j/count;
    t.rod(silver,isGlass?0x929997:0x9b9d99,[r,eave+.032,v+2*V*k],[0,ridge+.03,v+end+2*(V-end)*k],isGlass?.054:.025,isGlass?.053:.024,4)
   }
   t.rod(steel,0x716e70,[l,eave+.036,V],[r,eave+.036,V],.051,.052,5);
   if(isGlass)t.rod(silver,0x7a838b,[r*.52,(ridge+eave)/2+.062,v],[r*.52,(ridge+eave)/2+.062,V],.033)
  }
  f.rod(silver,0x7c7f81,[0,ridge+.041,v+end],[0,ridge+.041,V-end],.073,.068,6)
 }
 pitched(4.695,16.999,17.841,41.221,7.121,10.67,13.088,false);
 pitched(-9.198,17.292,8.32,35.49,7.132,9.214,10.117,true);
 pitched(-9.137,-25.164,8.179,13.845,8.198,9.472,10.616,true);
 for(let z of [6.621,26.183])pitched(4.775,z,8.899,4.988,12.181,15.242,15.519,false);
 roofPlant(F,3.994,-21.536,10.839,7.118,8.274,13.088,false);
 roofPlant(F,5.299,-15.371,14.578,5.074,8.279,12.144,false);
 for(let x of [.821,4.656])roofPlant(F,x,-22.346,2.907,2.579,13.081,13.389);
 finish()
}
