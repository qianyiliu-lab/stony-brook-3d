// Chemistry. Four primary storeys sit over deeply recessed lower bays.
// The four outer stair towers rotate independently of the offset penthouse.
{
 const F=start('Chemistry',60911995,.1532796351);
 const {B,lid,rod,rim}=F;
 const wall=rgb(2.132,3.317,4.087),paleWall=rgb(2.338,3.718,4.42);
 const pier=rgb(2.76,4.317,5.53),deep=rgb(2.27,3.357,4.254);
 const level=-3.351,roof=27.621,plant=34.523,underside=9.033;
 const boxes=[];
 clearLights(F,-49.17,49.972,-21.234,21.53);
 clearLights(F,-16.453,-12.233,16.51,43.251);
 const ring=[[-45.628,20.738],[46.662,20.889],[46.651,17.14],[48.872,17.131],[48.862,-15.525],
  [46.641,-15.526],[46.65,-19.336],[-45.649,-19.69],[-45.663,-16.356],[-47.814,-16.358],[-47.853,16.98],[-45.662,16.98]];
 // Two continuous plates enclose the soffit and exposed roof.
 lid(ring,roof,rgb(2.884,2.885,2.945));
 rim(ring,roof+.164,.379,.217,0x978e81);
 rim(ring,roof+.387,.094,.259,0xb7afa5);
 B(precast,pale,.477,9.114,.604,91.943,.168,40.177,0,.628,5);
 B(precast,shade,.486,9.081,.315,96.532,.171,32.634,0,.674,5);
 B(paint,0x4f463b,.501,18.221,.804,89.81,17.744,35.713);
 for(let side of [-1,1]){
  const Z=side===1?20.871:-19.486;
  const f=F.local(0,Z,side===1?0:PI);
  for(let u=-44.327;u<46;u+=3.064)f.B(steel,0x665e54,u,9.024,-2.231,.024,.016,4.391);
 }
 function upper(f,l,r,n,z=0,notch=false){
  const {B,slab}=f,step=4.2672;
  const end=notch?.117:.701,dx=(r-l-2*end)/n,clear=notch?dx-.086:dx*.789;
  const color=tint(wall,(.974+.046*rand())*(f.z<-163?1.293:1));
  let h=underside-.034;
  for(let j=0;j<4;j++){
   let b=10.432+step*j,t=b+(notch?2.379:2.556);
   if(notch){b-=.366;t-=.419}
   slab(brick,color,l-.021,r+.021,h,b+.012,z,.479,.777);
   let last=l-.021;
   for(let k=0;k<n;k++){
    let x=l+end+dx*(k+.5),L=x-.5*clear,R=x+.5*clear;
    slab(brick,tint(color,.975+.043*rand()),last,L,b-.017,t+.012,z+.002,.487);
    windowBay(f,L,R,b,t,z,1,{blind:notch?.074:.663,lit:.136,color:0x383b3e,inset:.153,edge:.043,lip:true,frameDepth:false});
    last=R
   }
   slab(brick,color,last,r+.015,b-.014,t+.018,z+.002,.475);
   h=t-.014
  }
  slab(brick,color,l-.023,r+.018,h,roof+.282,z,.474,.796);
  B(steel,0x8a8477,(l+r)*.5,roof+.321,z-.05,r-l+.069,.075,.328);
  if(notch){
   for(let x of [l,r])B(brick,pier,x,18.357,z*.5,.192,18.743,abs(z)+.227,0,.707,5);
   B(steel,0x4a4948,(l+r)/2,8.967,z*.5,r-l,.192,abs(z)+.201)
  }else{
   for(let x=l;x<r-.417;x+=3.109){
    f.decal(damp,0xd1c6b7,x,min(x+3.113,r),25.97,roof+.282,z+.013)
   }
   for(let x=l+.488;x<r-.63;x+=10.289)B(steel,0x988974,x,27.18,z+.022,.017,1.548,.028)
  }
 }
 for(let s of [-1,1]){
  const f=F.local(0,s===1?20.874:-19.48,s===1?0:PI);
  for(let [l,r,n]of [[-45.686,-35.473,3],[-34.213,-14.976,6],[-13.642,5.633,6],[7.078,35.663,9],[36.947,46.678,3]]){
   const x=s>0?l:-r,X=s>0?r:-l;
   upper(f,x,X,n)
  }
  for(let [l,r]of [[-35.473,-34.213],[-14.976,-13.642],[5.633,7.078],[35.663,36.947]]){
   const x=s>0?l:-r,X=s>0?r:-l;
   upper(f,x,X,1,-1.287,true)
  }
 }
 // The narrow side elevations are one module farther out than the brick
 // returns. Slender vertical setbacks break the corners.
 for(let s of [-1,1]){
  const u=s>0?48.843:-47.804;
  const a=s>0?-.5*PI:.5*PI;
  const f=F.local(u,.437,a);
  upper(f,-16.63,16.63,10);
  const edge=F.local(s>0?46.619:-45.643,.481,a);
  for(let k of [-1,1]){
   let x=18.36*k;
   edge.slab(brick,wall,x-2.017,x+2.017,underside-.017,roof+.326,.035,.714);
   let r=f.local(k*16.493,0,k<0?PI/2:-PI/2);
   r.B(brick,pier,k*1.226,18.478,0,2.632,18.847,.373,0,.747,5)
  }
 }
 // A glazed gallery at level two wraps the recessed lower colonnade.
 const axes=[-43.668,-35.167,-26.711,-18.232,-9.782,-1.348,5.331,7.234,15.699,24.158,32.644,35.469,37.261,45.702];
 for(let s of [-1,1]){
  const south=s>0,z=south?16.74:-15.324,g=F.local(0,z,south?0:PI);
  const {B,slab}=g;
  slab(brick,pier,south?-44.138:-46.221,south?46.229:44.168,3.616,5.358,.018,2.973);
  slab(brick,wall,south?-44.143:-46.199,south?46.196:44.13,7.368,9.067,.017,3.394);
  slab(precast,shade,south?-44.024:-46.211,south?46.217:44.079,3.561,3.692,-1.195,9.131);
  for(let i=0;i<axes.length;i++){
   let U=axes[i],u=U*s,thin=i===6||i===7||i===11||i===12;
   let w=thin?.84:1.028;
   B(brick,pier,u,1.866,-.714,w,11.74,1.523,0,.671,5);
   boxes.push([U,z-.714*s,w,1.523]);
   if(i===axes.length-1)continue;
   let A=axes[i+1]*s,l=min(u,A)+.478,r=max(u,A)-.478;
   if(r-l>.37){
    const n=max(1,round((r-l)/1.333));
    windowBay(g,l,r,5.342,7.394,0,n,{blind:.113,lit:.315,cross:6.46,inset:.179,edge:.043,color:0x403b35,lip:false,m:wallglass});
    if(thin&&r-l<2.126){
     windowBay(g,l,r,level,3.732,-.181,1,{blind:0,inset:.106,lip:false,cross:.136,edge:.061});
     boxes.push([(U+axes[i+1])*.5,z-.439*s,r-l,.357])
    }
    const mid=(A+u)*.5;
    g.B(steel,0x837665,mid,3.55,-3.039,.431,.066,.418);
    g.B(bulbs,0xf1d7b2,mid,3.509,-3.04,.343,.048,.339);
    if(i===7||i===8||i===10)markerLight(g,u,-.321,.094)
   }
  }
  const door=south?11.587:-11.587;
  cast(g,'CHEMISTRY',south?19.803:door,4.456,.051,3.318,.461,south?0x383539:0xd5cfc1,.058);
  // The inner lobby has a second frame visible through the outer glass.
  const rear=south?-6.624:-6.166;
  const L=door-3.616,R=door+3.616;
  lobby(g,door,level,rear,3.938,2.69);
  for(let d of [-1,1]){
   let x=door+d*2.759;
   windowBay(g,x-.788,x+.788,level,-.677,rear,1,{inset:.164,blind:0,m:wallglass,frameDepth:true,cross:-2.414})
  }
  windowBay(g,L,R,-.685,3.488,rear,6,{blind:0,inset:.138,edge:.071,cross:1.644,lit:.8,frameDepth:true,m:wallglass});
  B(steel,0x2e3336,door,-.537,rear+.012,7.323,.463,.362);
  for(let U of [-1,1]){
   const x=door+U*3.776;
   B(brick,deep,x,.044,-4.188,.347,7.268,5.513,0,.673,5);
   boxes.push([x*s,z-4.188*s,.347,5.513])
  }
  for(let [x,X,solid]of [[-31.52,-24.752,false],[-24.752,-18.304,true],[-18.304,-9.721,false],[-9.721,-1.317,false],
   [-1.317,5.416,false],[5.416,7.884,true],[15.282,22.615,true],[22.615,25.862,false]]){
   let l=south?x:-X,r=south?X:-x;
   if(solid)slab(brick,deep,l-.17,r+.143,-4.658,3.646,rear,.607,.56);
   else{
    slab(brick,pier,l-.071,r+.092,-.911,.623,rear,.444,.621);
    slab(brick,deep,l-.107,r+.127,3.009,3.63,rear,.389);
    slab(brick,deep,l-.164,l+.276,-4.42,3.624,rear+.067,.616);
    let count=max(1,round((r-l)/1.317));
    for(let [B,T]of [[level,-.899],[.615,3.058]])windowBay(g,l+.196,r-.073,B,T,rear-.122,count,{m:wallglass,edge:.046,blind:.077,lit:.353,inset:.232,lip:false});
    for(let i=0;i<count;i++)g.B(bulbs,0xd3b28f,l+(i+.5)*(r-l)/count,-1.011,rear-.174,.096,.057,.084)
   }
  }
  // Signage, cylindrical receptacles, step-free concrete apron and racks.
  for(let u of [door+3.766,door-3.825]){
   const z=.945;
   g.rod(steel,0x273d4a,[u,level-.142,z],[u,level+.829,z],.259,.297,10);
   g.rod(steel,0x425e69,[u,level+.827,z],[u,level+.928,z],.318,.304,12);
   g.rod(paint,0x202326,[u,level+.924,z],[u,level+.953,z],.196,.196,10)
  }
  if(!south){
   rack(g,-22.794,-17.619,1.874,level+.031,0x565d5c)
  }else{
   for(let z of [12.634,18.097,23.746])rack(g,6.437,10.233,z,null,0x919797);
   rack(g,27.371,33.813,9.649,null,0x868e90);
   const u=29.396,r=8.172,h=g.at(u,r)+.073;
   g.B(steel,0x26282a,u,h+1.013,r,.663,2.074,.468);
   g.B(steel,0x393e3e,u,h+2.106,r,.747,.142,.549);
   g.B(paint,0xe9e5d8,u,h+1.771,r+.237,.537,.27,.026);
   g.B(paint,0xa9b4b2,u,h+.921,r+.241,.548,.897,.033);
   for(let j=0;j<9;j++)g.B(steel,0x46595c,u,h+.705+.069*j,r+.266,.441,.017,.022);
   boxes.push([u,z+r,.699,.554])
  }
 }
 B(brick,deep,-2.797,-.349,.494,57.242,6.991,14.323,0,.612,5);
 for(let s of [-1,1]){
  const f=F.local(s>0?25.79:-31.358,.526,s>0?-PI/2:PI/2);
  f.slab(brick,pier,-9.799,9.831,-4.274,3.692,.059,.291,.723);
  for(let x of [-6.442,3.735]){
   windowBay(f,x-1.731,x+1.718,level+.261,.317,.493,3,{m:wallglass,blind:.116,cross:-1.042,inset:.133,rear:.261});
   f.B(steel,0x3e3a37,x,.497,.278,3.501,.193,.528)
  }
 }
 boxes.push([-2.79,.528,57.396,19.449]);
 for(let side of [-1,1]){
  let x=side>0?45.723:-43.669;
  const q=F.local(x,.689,side>0?-PI/2:PI/2);
  for(let h of [3.641,7.367])q.B(brick,pier,0,h+.898,-2.853,31.297,1.831,6.395,0,.67,5);
  for(let j=-2;j<=2;j++){
   let z=7.766*j;
   q.B(brick,pier,z,1.641,-.526,1.044,11.661,1.479,0,.712,5);
   boxes.push([x-.526*side,.689-z*side,1.479,1.044]);
   if(j<2)windowBay(q,z+.507,z+7.26,5.432,7.415,.023,5,{edge:.041,cross:6.437,blind:.176,lit:.11,inset:.18});
   if(abs(j)<2)markerLight(q,z,-.631,.267)
  }
 }
 // The inner rail and side door are recessed at ground level.
 for(let [x,z,s]of [[-34.856,24.366,1],[6.36,24.432,1],[-14.277,-23.305,-1],[36.396,-23.157,-1]]){
  const q=F.local(x,z,PI/4);
  const W=5.174,d=1.631;
  q.B(brick,tint(paleWall,.962+.058*rand()),0,15.134,0,W,30.391,W,0,.746,5);
  q.B(steel,0x77716c,0,30.394,0,W+.057,.104,W+.054);
  q.B(precast,pale,0,30.443,0,W-.226,.059,W-.221,0,.814,5);
  boxes.push([x,z,W,W,PI/4]);
  const join=F.local(x,z-s*3.614,s===1?0:PI);
  join.B(brick,pier,0,13.972,-.46,2.07,27.411,3.779,0,.693,5);
  join.B(steel,0x5e5d5e,0,27.703,-.54,2.161,.105,3.884);
  for(let h of [27.893,28.07,28.247])join.B(silver,0x74706e,0,h,-.574,1.978,.061,.385);
  for(let k=0;k<4;k++){
   const g=q.local(0,0,k*PI/2);
   const A=PI/4+k*PI/2;
   if(cos(A)*s>0){
    g.B(brick,pier,0,-1.778,W*.5-.381,W,3.557,.821,0,.693,5);
    g.B(steel,0x67635c,0,.049,W*.5,W,.144,.115);
    g.decal(damp,0x827a73,-W*.5,W*.5,24.979,30.113,W*.5+.015)
   }else{
    for(let d of [-1,1])g.B(brick,deep,d*1.924,-1.67,W*.5-.496,1.052,4.093,1.079,0,.624,5);
    windowBay(g,-1.421,1.421,level,-.039,W*.5-.506,2,{blind:0,lit:.373,lip:false,inset:.218,frameDepth:true,m:wallglass});
    g.B(steel,0x434241,0,-2.254,W*.5-.684,2.809,.157,.101)
   }
   g.B(precast,shade,0,-3.428,W*.5-.648,W+.078,.211,1.478,0,.745,5)
  }
 }
 // Keep the axial promenade below the overhang clear. Grade is sampled at
 // 0.9 m joints and short recessed sills rest just above finished paving.
 const near=(u,v)=>.527+.434*min(1,max(0,(abs(v)-10.411)/14.778));
 flagstone(F,-48.839,48.954,-20.713,21.63,{step:1.411,shade:near,base:.067});
 flagstone(F,-16.489,38.43,-29.499,-20.688,{step:.866,base:.069});
 flagstone(F,7.541,37.112,-39.538,-29.489,{step:.871,base:.069});
 flagstone(F,8.679,43.212,21.605,37.217,{step:.918,base:.081});
 flagstone(F,10.21,40.646,37.201,42.117,{step:.741,base:.082});
 const lane=(u,v,V)=>{
  let n=round((V-v)/.341);
  for(let i=0;i<n;i++){
   const Z=v+(V-v)*i/n,E=v+(V-v)*(i+1)/n;
   const p=(x,z)=>[x,F.at(x,z)+.101,z];
   F.quad(band,pick(walkColor),p(u-.446,E),p(u+.446,E),p(u+.446,Z),p(u-.446,Z))
  }
 };
 lane(7.981,-29.5,-12.3);lane(14.901,14.319,42.379);
 for(let [u,v,V]of [[-1.396,21.799,35.731],[33.528,20.814,51.117]]){
  if(u<0)continue;
  for(let z=v;z<V;z+=4.838){
   let y=F.at(u,z);
   F.rod(steel,0x494f52,[u,y+.073,z],[u,y+.099,z],.245,.245,12);
   F.rod(steel,0x373f43,[u,y+.097,z],[u,y+.103,z],.178,.178,12)
  }
 }
 passThrough(F,-49.58,49.662,-28.739,28.469,boxes);
 // The pedestrian bridge at the south portal connects to the older part
 // of Frey Hall above the planted embankment.
 passage(F,-14.583,16.212,-14.641,42.352,3.288,4.369,8.386,16,brick,pier,0x423d37);
 // Measured service enclosure and secondary cooling decks.
 B(steel,0x827e75,.442,30.849,.674,78.584,6.777,28.191);
 B(precast,pale,.464,27.915,.592,79.353,.711,29.405,0,.75,5);
 B(precast,pale,.493,34.369,.713,78.729,.226,28.605,0,.781,5);
 B(roofmem,rgb(2.32,2.315,2.363),.5,34.502,.712,78.74,.058,28.704,0,.736,6.697);
 for(let z=-12.817;z<14.491;z+=1.513)B(paint,0x817e76,.486,34.539,z,77.776,.011,.028);
 for(let x=-36.934;x<38.964;x+=9.022)B(paint,0x8f8d85,x,34.539,.652,.027,.011,27.68);
 for(let side of [-1,1]){
  const d=side>0?0:PI;
  for(let [x,z,a,w]of [[.493,.691+side*14.315,d,78.58],[.491+side*39.257,.707,d-PI/2,28.652]]){
   const f=F.local(x,z,a);
   f.panel(folds,0xe9e4db,-w/2,w/2,28.221,34.479,.033,3.758);
   for(let j=0;j<round(w/6.572);j++){
    const u=-w/2+j*w/round(w/6.572);
    f.B(silver,0x757778,u,31.375,.044,.067,6.279,.088);
    if(j%4===0)f.panel(grate,0x858986,u+.193,u+1.968,29.242,32.616,.053,2.303)
   }
   f.B(silver,0x96988e,0,34.486,.049,w+.155,.151,.182);
   pipeRail(f,-w*.5+.22,w*.5-.226,34.511,-.383,1.019,2.273)
  }
 }
 // Four pairs of diagonal discharge housings have distinct centres in the
 // highest return clusters. The three cross-flow fan groups stand above.
 for(let x of [-18.976,1.643,17.596,24.697]){
  for(let z of [-6.546,-1.088]){
   B(steel,0x4b5051,x,36.443,z,4.361,3.965,4.361,0,.713,1,PI/4);
   B(silver,0x7c7b76,x,38.633,z,4.407,.149,4.408,0,.751,1,PI/4);
   for(let a=PI/4;a<6.26;a+=PI/2){
    let e=F.local(x,z,a);
    e.panel(grate,0xaaa9a2,-2.012,2.018,35.217,38.236,2.196,2.858);
    e.B(silver,0x8a8a80,0,38.371,2.197,4.436,.346,.083);
    e.B(silver,0x747977,0,35.106,2.211,4.441,.258,.122)
   }
  }
  B(silver,0x858985,x,35.569,-3.877,2.04,2.142,8.33);
 }
 for(let [x,z,t]of [[-29.05,-3.954,0],[-8.721,5.281,0],[30.19,5.437,PI*.5]]){
  let q=F.local(x,z,t);
  roofPlant(q,0,0,5.667,8.749,34.476,37.48,false);
  q.B(silver,0xaeafa6,0,38.014,0,4.328,1.147,1.832);
  for(let a of [-1,1])for(let d of [-1,1]){
   const u=a*1.379,v=d*2.788;
   q.B(steel,0x6c7474,u,37.882,v,2.21,.746,2.467);
   q.rod(silver,0xa0a9a9,[u,38.133,v],[u,39.11,v],.918,.799,10);
   q.rod(silver,0x98a2a4,[u,39.091,v],[u,40.358,v],.791,.689,10);
   q.rod(steel,0x565c5a,[u,40.304,v],[u,40.474,v],.84,.814,12);
   q.rod(paint,0x2d3536,[u,40.476,v],[u,40.506,v],.657,.657,12);
   q.rod(silver,0xc5c7bc,[u,40.481,v],[u,40.87,v],.207,.164,7);
   for(let j=0;j<3;j++)q.B(silver,0x858d8b,u,40.536,v,1.326,.039,.134,0,.713,1,j*PI/3)
  }
 }
 for(let [u,v,U,V,Y,w,h]of [
  [-35.91,-3.72,-29.46,-3.717,36.487,3.022,1.562],[-35.947,-4.997,-35.811,7.262,35.468,1.668,1.537],
  [-24.517,-10.441,-24.174,7.236,36.187,2.114,1.821],[-25.377,-10.441,-13.412,-10.363,35.973,1.73,1.448],
  [-34.806,7.191,-16.593,7.269,35.728,2.225,1.559],[-24.897,7.03,-13.728,7.194,36.053,2.61,1.993],
  [-18.755,7.213,-18.599,12.356,35.62,1.784,1.567],[-16.331,6.708,-11.83,3.958,36.538,2.889,1.997],
  [-6.014,5.242,5.767,5.324,35.442,1.794,1.587],[5.328,5.292,5.215,13.052,35.486,1.706,1.671],
  [1.821,-10.446,17.318,-10.532,35.568,1.678,1.526],[12.879,-11.343,12.934,11.624,35.642,1.766,1.419],
  [5.22,9.682,35.753,9.691,35.626,2.217,1.817],[35.126,1.091,35.45,12.411,35.509,1.831,1.625],
  [26.396,-10.936,31.811,-10.79,35.434,1.758,1.514],[31.668,-11.399,31.691,1.335,35.41,1.833,1.617],
  [13.182,-10.648,25.563,-10.731,35.752,1.87,1.476],[26.327,1.633,26.27,9.916,35.467,1.963,1.28]
 ])redLine(F,u,v,U,V,Y,w,h);
 for(let [x,z]of [[-34.733,12.189],[-18.756,12.213],[6.854,12.597],[35.25,12.484],[-36.26,-8.019]]){
  roofPlant(F,x,z,2.362,2.246,34.472,36.235,false)
 }
 for(let x of [-17.94,-2.471,25.168]){
  B(silver,0xa9aba8,x,36.073,13.672,.091,3.147,.079);
  rod(steel,0x7f8384,[x,34.648,14.11],[x,36.478,13.661],.029,.029,5)
 }
 finish()
}
