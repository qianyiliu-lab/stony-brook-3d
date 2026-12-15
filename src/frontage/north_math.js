// Mathematics Tower. Six upper reading-room bands at 2.84 m intervals,
// a lower ventilated floor and a four-storey gallery extending north.
{
 const F=start('Mathematics Tower and plaza',60912002,.1567194484);
 const {B,rod,lid,rim}=F;
 const clay=rgb(1.585,2.08,2.431),sunlit=rgb(1.733,2.473,2.858),foot=rgb(1.93,2.722,3.113);
 const top=21.278,cap=20.486,deck=-2.536,plaza=-3.683,SE=21.644,E=18.856;
 const ring=[[-11.922,21.642],[10.94,21.643],[10.94,19.742],[12.34,19.742],[12.34,21.621],[E,SE],
 [E,-3.895],[17.272,-3.895],[17.272,-5.316],[E,-5.316],
 [E,-10.497],[-1.198,-10.469],[-1.197,-9.604],[-4.211,-9.604],[-4.212,-39.416],
 [-11.493,-39.413],[-11.493,-8.114],[-18.726,-8.117],[-18.704,8.163],[-11.891,8.164]];
 const collisions=[[3.444,4.595,30.664,29.964],[-15.097,.083,7.309,16.224],
 [-7.846,-9.146,7.219,2.033],[15.493,20.366,6.742,2.457],[-.133,20.124,23.175,1.017]];
 B(brick,clay,3.233,6.469,3.887,27.844,26.027,19.433,0,.682,5);
 const sills=[4.053,6.882,9.719,12.545,15.393,18.205];
 function storeys(f,l,r,n,lo,hi,base,h,face=clay){
  const dx=(r-l-.512)/n;
  const w=.498;
  for(let j=0;j<=n;j++){
   const x=l+w*.5+j*dx;
   f.slab(brick,tint(face,.958+.063*rand()),x-w*.5-.029,x+w*.5+.019,base,h,.094,.83,.723)
  }
  for(let j=0;j<n;j++){
   const L=l+w+j*dx,R=l+(j+1)*dx;
   let bottom=base;
   for(let k=lo;k<=hi;k++){
    const y=sills[k],t=y+1.732;
    f.slab(brick,tint(face,.97+.047*rand()),L-.021,R+.025,bottom,y+.016,-.034,.626);
    f.slab(brick,foot,L-.047,R+.051,t-.017,t+.312,.014,.943);
    f.B(steel,0x453830,(L+R)*.5,t-.016,-.113,R-L+.046,.086,.363);
    f.B(steel,0x53463e,(L+R)*.5,t+.307,.046,R-L+.051,.069,.174);
    f.B(silver,0x928072,(L+R)/2,y-.021,-.061,R-L+.078,.067,.315);
    windowBay(f,L,R,y,t,-.033,4,{blind:k===0?.621:.214,lit:.09,inset:.313,edge:.029,color:0x43413b,lip:false});
    if(k===hi||j===2&&k%2===1)f.decal(damp,0xdbc6ae,L,R,y-.78,y-.03,-.016);
    bottom=t+.246
   }
   if(bottom<h)f.slab(brick,face,L-.031,R+.029,bottom,h,-.031,.718,.811)
  }
 }
 // Eastern elevation. Compare Wikimedia's straight-on view with the
 // exterior strip lights, four panes per opening and lower air grilles.
 const east=F.local(E,SE,-PI/2),extent=25.474;
 storeys(east,0,extent,3,0,5,3.054,top);
 for(let j=0;j<=3;j++){
  let x=.249+j*(extent-.509)/3;
  east.B(brick,clay,x,-1.341,-.271,.521,8.836,.731,0,.723,5);
  if(j===3)continue;
  const l=x+.241,r=x+(extent-.509)/3-.25,X=(l+r)/2,w=r-l;
  east.slab(brick,foot,l-.027,r+.021,-5.874,-2.472,-.132,.914);
  if(!j){
   windowBay(east,l+.171,l+3.769,-5.06,-3.772,.213,2,{blind:.769,inset:.143,rear:.181,lip:true})
  }
  windowBay(east,l+.028,r-.021,-2.483,.421,-.121,4,{blind:.113,lit:.168,inset:.418,m:wallglass,edge:.052,frameDepth:true});
  east.slab(brick,sunlit,l-.05,r+.045,.382,1.557,-.135,.714);
  east.slab(brick,clay,l-.027,r+.032,1.469,2.911,-.39,.552);
  east.panel(grate,0xaaa296,l+.012,r-.028,1.639,2.731,-.331,1.712);
  for(let i=0;i<=6;i++)east.B(steel,0x68584d,l+.049+i*(w-.097)/6,2.182,-.259,.062,1.079,.094);
  east.B(brick,sunlit,X,2.97,-.227,w+.136,.418,.704,0,.692,5);
  east.B(steel,0x6f625a,X,3.133,.043,w+.091,.071,.214)
 }
 const notch=F.local(E-1.539,SE,-PI*.5);
 for(let j=0;j<8;j++){
  const b=j===0?-2.467:j===1?.746:sills[j-2]-.122,t=j===0?.508:b+2.102;
  windowBay(notch,extent-.052,27.17,b,t,0,2,{blind:.099,cross:t-.581,edge:.057,frameDepth:true,lit:.196});
  notch.B(brick,foot,26.294,t+.326,-.037,1.913,.755,.616,0,.67,5)
 }
 east.B(brick,clay,25.351,8.049,-.772,.327,25.968,1.673,0,.772,5);
 east.B(brick,clay,27.169,8.199,-.82,.326,26.212,1.756,0,.77,5);
 east.B(brick,clay,26.242,20.734,-1.712,1.864,1.241,.649,0,.746,5);
 east.B(brick,clay,29.638,7.674,-2.318,5.123,27.182,4.683,0,.791,5);
 east.B(steel,0x67594c,29.633,top+.033,-2.229,5.194,.109,4.645);
 cast(east,'MATHEMATICS',29.677,6.487,.059,4.319,.46,0xd7d7d2,.063);
 east.decal(damp,0xd1c5b6,27.19,32.084,18.175,21.136,.044);
 // The south elevation has a recessed pair of floors under the cantilever.
 const south=F.local(0,19.642),left=-11.961,right=11.118;
 storeys(south,left,right,3,0,1,2.919,7.178);
 storeys(F.local(0,16.714),left,right,3,2,3,7.113,14.317);
 storeys(F.local(0,21.584),left,right,3,4,5,14.211,top);
 B(precast,pale,-.422,14.311,19.018,23.51,.271,5.274,0,.682,5);
 B(precast,pale,-.413,7.085,18.165,23.358,.283,3.113,0,.672,5);
 B(steel,0x51483f,-.451,14.184,21.513,23.448,.108,.157);
 for(let i=0;i<15;i++){
  let x=left+.218+i*1.572;
  B(steel,0x54504c,x,14.157,19.111,.031,.037,4.933)
 }
 for(let x of [left+.135,right-.11]){
  B(brick,clay,x,10.611,18.073,.287,7.134,2.944,0,.737,5)
 }
 B(brick,sunlit,15.651,7.712,20.432,6.523,27.15,2.491,0,.772,5);
 B(brick,clay,11.673,7.777,19.227,1.607,26.982,1.021,0,.757,5);
 B(brick,clay,12.369,8.031,20.328,.284,26.443,2.688,0,.715,5);
 for(let y of sills)windowBay(south,10.957,12.309,y-.146,y+1.916,.368,1,{inset:.172,rear:.28,blind:.159,lit:.139});
 for(let j=0;j<4;j++){
  let x=left+.288+j*7.494;
  south.B(brick,foot,x,-.633,-.518,.621,8.773,1.087,0,.741,5);
  if(j===3)continue;
  const l=x+.311,r=x+7.184,c=(l+r)*.5;
  south.slab(brick,foot,l-.143,r+.146,.218,3.132,-.149,1.329);
  south.slab(brick,foot,l-.143,r+.146,-5.943,-4.992,-.153,1.324);
  if(j===1){
   lobby(south,c,-5.229,-.796,3.619,2.594);
   for(let s of [-1,1])windowBay(south,c+s*2.612-.787,c+s*2.612+.787,-5.211,-2.649,-.759,1,{m:wallglass,inset:.177,blind:0,frameDepth:true});
   windowBay(south,l,r,-2.643,.314,-.753,4,{m:wallglass,inset:.172,blind:.04,cross:-1.349,lit:.722});
   south.B(steel,0x3b3835,c,-2.587,.064,r-l+.282,.193,1.79)
  }else{
   windowBay(south,l,r,-5.032,.371,-.151,4,{inset:.34,cross:-2.373,blind:.173,lit:.235,frameDepth:true})
  }
 }
 flagstone(F,-8.813,10.817,19.276,24.753,{step:.674,base:.064});
 rack(south,4.842,9.532,1.051);
 clearLights(F,-12.053,19.146,16.918,22.277);
 // North and west campus links. Level changes are reflected at the piers
 // so that the arcade beneath the bridge remains walkable.
 const north=F.local(0,-10.337,PI);
 storeys(north,-14.611,1.241,2,0,5,3.014,top);
 north.B(brick,clay,-5.931,1.863,-.439,17.348,2.47,.957,0,.724,5);
 for(let j=0;j<2;j++){
  const x=-10.627+j*7.598;
  if(j){
   lobby(north,x,deck,-.618,3.669,2.502);
   for(let s of [-1,1])windowBay(north,x+s*2.726-.807,x+s*2.726+.807,deck,.691,-.546,1,{blind:0,m:wallglass,cross:-.176,inset:.198})
  }else windowBay(north,x-3.57,x+3.572,deck-.29,.793,-.383,4,{lit:.277,blind:.241,cross:-.249,inset:.18});
  north.B(brick,sunlit,x-3.773,-.925,-.526,.569,4.594,1.174,0,.723,5)
 }
 north.slab(brick,clay,1.067,4.714,-4.433,21.236,-.729,.713);
 const west=F.local(-11.931,0,PI*.5);
 storeys(west,7.546,19.709,2,0,5,3.041,top);
 west.slab(brick,clay,7.352,19.868,-5.996,3.162,.041,1.231);
 windowBay(west,8.644,16.334,-4.781,-2.76,.446,4,{inset:.129,rear:.229,blind:.31});
 B(brick,clay,-15.262,7.398,.019,6.91,27.861,16.319,0,.719,5);
 const gallery=F.local(-18.714,0,PI*.5);
 for(let i=0;i<4;i++){
  const y=3.391+4.266*i;
  for(let j=0;j<2;j++){
   let x=j?-4.464:4.108;
   windowBay(gallery,x-2.051,x+2.051,y,y+2.663,.321,2,{blind:.667,inset:.17,rear:.148,lip:true})
  }
 }
 const width=7.348,U=-7.865,v0=-39.757,v1=-8.113;
 B(precast,shade,U,1.994,(v0+v1)*.5,width,.386,v1-v0,0,.655,5);
 B(paint,0x544c43,U,11.168,(v0+v1)*.5,width-2.451,18.481,v1-v0);
 B(steel,0x574f49,U,20.446,-23.911,width+.043,.189,v1-v0);
 for(let s of [-1,1]){
  let f=F.local(U+s*width*.5,s>0?v1:v0,-s*PI/2);
  let W=v1-v0;
  for(let i=0;i<=6;i++){
   let x=i*W/6;
   f.B(brick,sunlit,x,11.491,-.293,.41,19.174,.69,0,.706,5);
   if(i===6)continue;
   let l=x+.17,r=x+W/6-.17,b=1.981;
   for(let j=0;j<4;j++){
    const h=3.358+j*4.2672;
    f.slab(brick,clay,l-.129,r+.159,b,h+.022,0,.64);
    windowBay(f,l,r,h,h+2.989,.016,2,{blind:.462,inset:.224,lit:.221,edge:.068,frameDepth:true});
    b=h+2.976
   }
   f.slab(brick,clay,l-.107,r+.099,b,21.163,.015,.716)
  }
 }
 for(let v of [-36.369,-25.476,-13.977]){
  for(let x of [-10.654,-5.071]){
   B(brick,foot,x,-.171,v,.739,5.387,.791,0,.702,5);
   collisions.push([x,v,.739,.791])
  }
  B(precast,shade,U,1.555,v,6.679,.581,.749,0,.676,5);
  B(bulbs,0xc5b599,U,1.686,v+1.191,1.948,.061,.194)
 }
 passThrough(F,-19.329,19.243,-38.798,21.975,collisions);
 clearLights(F,-12.013,-3.872,-40.276,-7.91);
 lid(ring,cap,rgb(2.546,2.577,2.632));
 rim(ring,top-.279,.618,.205,0x827b6d);
 rim(ring,top+.005,.112,.253,0x978e82);
 for(let [x,z,w,d,t]of [[-2.706,-.581,3.856,6.409,23.684],[-2.513,9.992,4.048,6.393,23.563],[8.938,-.544,4.119,6.341,23.521]]){
  B(brick,clay,x,(t+cap)/2,z,w,t-cap,d,0,.719,5);
  B(precast,pale,x,t-.079,z,w+.163,.172,d+.199,0,.858,5);
  B(steel,0x797c79,x,t+.018,z,w+.246,.052,d+.243);
  B(roofmem,rgb(2.22,2.283,2.391),x,t+.058,z,w-.099,.061,d-.084,0,.825,5);
  const f=F.local(x,z+d*.5);
  f.panel(grate,0xc4c1b9,-w*.432,w*.433,t-2.1,t-.373,.028,2.037)
 }
 for(let [x,z,u,v]of [[-17.652,5.167,-1.614,5.219],[-6.436,-4.281,-6.422,13.812],[-10.741,-5.417,-10.823,-36.091],[1.683,-3.224,1.735,5.346],[-5.873,-5.996,9.873,-6.034]])
  redLine(F,x,z,u,v,21.011,.536,.385);
 roofPlant(F,.725,4.311,2.18,1.494,20.461,21.471,true);
 // A low edging bounds the sunken lawn beside the east wall.
 const retaining=[];
 for(let [u,v,U,V,b,t]of [[19.43,18.842,30.946,18.82,-5.588,-3.248],[30.919,18.811,34.157,15.166,-5.445,-3.223],
 [37.284,-3.236,37.284,13.348,-3.913,-3.198]]){
  const len=hypot(U-u,V-v),a=atan2(V-v,U-u);
  B(precast,shade,(u+U)/2,(b+t)/2,(v+V)/2,len+.127,t-b,.214,0,.684,5,a);
  B(precast,pale,(u+U)/2,t+.003,(v+V)/2,len+.146,.089,.226,0,.783,5,a);
  if(t-b>.819)retaining.push([(u+U)/2,(v+V)/2,len,.207,a])
 }
 clearLights(F,18.874,37.518,-5.267,20.986);
 for(let [x,z,h]of [[35.886,16.094,4.347],[35.994,8.826,4.246],[35.827,-3.358,4.411]]){
  mushroomLamp(F,x,z,h);
  retaining.push([x,z,.174,.174])
 }
 // The solitary weeping evergreen is visible in the east elevation.
 // Drooping secondary branches are linked to arched supports instead of
 // being sized from the flat LiDAR returns extending from the windows.
 {
  const u0=27.619,v0=10.138,F0=F.local(u0,v0),base=F0.at(0,0);
  const Q=R.part(foliage),bark=0x57473b;
  const spray=(P,a,h,w,bend,c,lum)=>{
   const off=Q.p.length/3,dx=cos(a),dz=sin(a),ny=.571+.482*rand();
   const norm=hypot(1,ny),nx=cos(a+F0.a)/norm,nz=sin(a+F0.a)/norm;
   for(let [i,j]of [[0,0],[1,0],[1,1],[0,1]]){
    const t=(i-.5)*w;
    const x=P[0]-dz*t+j*bend*dx,z=P[2]+dx*t+j*bend*dz;
    R.pt(Q,...F0.p(x,P[1]-j*h,z),nx,ny/norm,nz,c,i,j,lum*(j?.862:1.109))
   }
   Q.i.push(off,off+1,off+2,off,off+2,off+3)
  };
  const p=t=>[.146*sin(t*3.49)-.131*t,base-.097+t*4.984,.189*sin(t*4.69)+.23*t];
  const link=(A,B,r,r1=r,n=6)=>F0.rod(paint,bark,A,B,r,r1,n);
  for(let j=0;j<14;j++)link(p(j/14),p((j+1)/14),.164-.0097*j,.155-.0097*j,8);
  for(let j=0;j<26;j++){
   const t=.298+.695*j/26,a=2.394*j+rand()*.288;
   const r=(.566+1.018*(1-t))*(.871+.494*rand());
   const X=p(t),dx=cos(a),dz=sin(a);
   const pt=f=>[X[0]+r*dx*f,X[1]+.941*f-.672*f*f,X[2]+r*dz*f];
   link(X,pt(.58),.056,.029);
   link(pt(.58),pt(1),.031,.014);
   for(let k=0;k<6;k++){
    const n=pt(.239+.745*rand()),a0=a+(k%2?1:-1)*(.135+rand()*.849);
    const depth=min(n[1]-base-.124,(.426+rand()*.759)*(2.49-t));
    const s=tint(pick([0x536338,0x526435,0x6a733f,0x677745,0x44593a,0x566441]),.878+.321*rand());
    const end=[n[0]+.252*cos(a0),n[1]-depth*.674,n[2]+.252*sin(a0)];
    if(k%2===0)link(n,end,.011,.004,4);
    const segs=max(1,round(depth/.619));
    for(let m=0;m<=segs;m++){
     let f=m/(segs+1),q=sqrt(f);
     const P=[n[0]+.341*q*cos(a0),n[1]-depth*f,n[2]+.341*q*sin(a0)];
     spray(P,a0+rand()*.591-.268,depth/(segs+1)*1.593,.418+rand()*.421,.071+.257*rand(),s,.629+.524*t+.073*rand());
     if(m===1||m===0)spray(P,a0+1.487,.617,.627,.162,s,.721+.433*t)
    }
   }
  }
  soil(F0,-.637,.722,-.609,.633,.116);
  retaining.push([u0,v0,.699,.701])
 }
 passThrough(F,19.283,37.519,-5.25,19.632,retaining);
 /* @torus */
 finish()
}
