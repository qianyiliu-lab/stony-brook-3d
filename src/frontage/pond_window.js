const frost=[0xc4baa6,0xadbcc0,0xe6dfca,0xe1ddce,0xe6e4db,0xbabfc1,0xd2d4c8];
const glazing=[0x688093,0x8ca0ab,0x778391,0x4a697b,0x586774,0x7a8890];
function opening(f,l,r,b,t,z,count=1,opts={}){
 const {B,slab,panel,decal,quad}=f,w=r-l,h=t-b,m=(l+r)*.5;
 const {ac=[],sheers=true,divider=b+h*.546,recess=.151,vision=glass,light=false,brown=black}=opts;
 // Surface-mounted portals need the shadowbox in front of the substrate.
 // Open bays in the structural wall have a much deeper interior.
 const paneZ=z-recess,back=opts.back??(paneZ>.022?min(.609,max(.018,paneZ-.021)):.609),inside=paneZ-back,S=(w-.052)/count;
 const room=rand()<.11&&sheers||light;
 panel(room?glow:paint,room?0x55483a:pick([0x19202a,0x272c30,0x161c1d,0x282420]),l,r,b,t,inside,1,[0,0],[.38,.38,.89,.89]);
 for(let d of [-1,1]){
  // Four returns have actual depth. Top, bottom and sides are shaded independently.
  let u=d<0?l:r,y=d<0?b:t;
  let X=d<0?l:r,U=d<0?r:l;
  quad(paint,d<0?0x675d53:0x494a4c,[X,y,z],[U,y,z],[U,y,inside],[X,y,inside],1,[0,0],[1,1,.33,.33]);
  let a=d<0?b:t,c=d<0?t:b;
  quad(paint,0x635a4e,[u,a,inside],[u,c,inside],[u,c,z],[u,a,z],1,[0,0],[.36,.36,.81,.81]);
  B(steel,brown,u-d*.026,(b+t)*.5,paneZ,.052,h,.101);
  B(steel,brown,m,y-d*.028,paneZ,w,.056,.094)
 }
 if(sheers)B(precast,shade,m,b-.038,z-.028,w+.079,.086,.274,0,.827,5);
 if(divider)B(steel,brown,m,divider,paneZ+.009,w-.024,.058,.099);
 if((room||!sheers&&rand()<.32)&&back>.251){
  B(glow,0xc4a973,m,t-.171,inside+.159,w*.66,.031,.135)
 }
 const base=pick(frost);
 for(let j=0;j<count;j++){
  const u=l+.026+S*(j+.5),x=u-S*.5+.007,q=u+S*.5-.007;
  if(j)B(steel,brown,u-S*.5,(b+t)*.5,paneZ,.066,h-.041,.101);
  const windowAC=ac.includes(j);
  if(sheers&&rand()<.907){
   let remain=rand()<.52?1:.13+.814*rand(),hem=windowAC?b+.528:b+.076;
   let cloth=rand()<.6?base:pick(frost);
   let curtain=paneZ-min(.201,back*.648);
   for(let side of [-1,1]){
    let X=side<0?x:q,W=.5*S*remain,h0=hem+rand()*.063;
    let L=side<0?X:X-W,Rr=side<0?X+W:X;
    panel(pleats,cloth,L,Rr,h0,t-.036,curtain,1.626,[rand(),0],[.756,.805,.83,.72])
   }
  }
  panel(vision,pick(glazing),x,q,b+.017,t-.017,paneZ+.004,1,[rand(),rand()],[.843,.865,.986,.97]);
  if(!windowAC)continue;
  const width=min(.676,S-.061),v=z+.309,low=b+.108,high=b+.511;
  B(steel,0x252a32,u,b+.317,paneZ+.033,S-.028,.529,.041);
  B(paint,pick([0xc9c5b7,0xe3e1d9,0x848585,0xd9d4c9]),u,(low+high)*.5,(v+paneZ)*.5,width,high-low,v-paneZ);
  decal(fins,0xd6dadb,u-width/2+.033,u+width/2-.033,low+.039,high-.034,v+.004);
  for(let k of [-1,1])decalSide(f.local(u+k*width*.5,0,-k*PI*.5),k,v,low,high);
  if(rand()<.32)decal(damp,0xffffff,u-width*.531,u+width*.43,b-.573,b-.08,z+.056)
 }
 function decalSide(j,k,v,low,high){
  let u=-k*(v-.16);j.decal(fins,0x949797,u-.084,u+.084,low+.114,high-.066,.004)
 }
}
function door(f,x,floorY,v,w=2.25,h=2.463){
 const {slab,B,rod,panel}=f;
 opening(f,x-w*.5,x+w*.5,floorY,floorY+h,v,2,{sheers:false,divider:floorY+.979,recess:.067,brown:0x433531,vision:wallglass});
 for(let i of [-1,1]){
  const cx=x+i*w*.25;
  B(steel,0x332929,cx,floorY+.902,v+.029,w*.487,.178,.058);
  B(steel,0x49342d,cx,floorY+.089,v+.035,w*.476,.172,.064);
  B(silver,0xb5af9f,cx,floorY+h-.104,v+.026,w*.277,.084,.074);
  rod(silver,0xbdb49d,[x+i*.089,floorY+.841,v+.114],[x+i*.089,floorY+1.258,v+.114],.019);
  for(let k of [.864,1.238])rod(silver,0xbebcb9,[x+i*.089,floorY+k,v],[x+i*.089,floorY+k,v+.114],.019)
 }
 panel(paint,0xd5cfb4,x+w*.212,x+w*.352,floorY+1.129,floorY+1.337,v+.028);
 B(steel,0x28262d,x-w*.5-.174,floorY+1.176,v+.045,.118,.218,.079);
 B(glow,0x748957,x-w*.5-.174,floorY+1.242,v+.091,.081,.023,.013)
}
function steps(f,x,v,width,height,landing=1.112,n0=0){
 const {B,at,rod}=f;
 const foot=v+landing;
 let n=n0||max(1,min(11,round((height-at(x,foot+1.45))/.167)));
 const ground=at(x,foot+n*.302),rise=(height-ground)/n;
 if(rise<.036){B(precast,stone,x,height-.108,v+landing/2,width,.214,landing,0,.858,5);return}
 B(precast,tan,x,(height+ground)*.5-.173,v+landing/2,width,height-ground+.347,landing,0,.84,5);
 for(let j=0;j<n;j++){
  let z=foot+.302*(j+.5),h=height-rise*j;
  B(precast,tan,x,h-.158,z,width,.313,.305,0,.734,5);
  B(steel,0x766959,x,h+.001,z+.116,width-.046,.009,.029);
  for(let i of [-1,1])B(precast,shade,x+i*(width*.5-.046),h-.568,z,.113,1.281,.306,0,.69,5)
 }
 const rails=width>3.66?[-1,-.325,.325,1]:[-1,1];
 for(let d of rails){
  const u=x+d*(width/2-.131),z=foot+.302*(n-.48);
  let y=height+.902,y2=ground+.948;
  rod(silver,0x64707a,[u,y,foot-.242],[u,y,foot+.124],.028);
  rod(silver,0x687384,[u,y,foot+.124],[u,y2,z],.028);
  rod(silver,0x66707d,[u,y2,z],[u,y2,z+.239],.028);
  rod(silver,0x67737e,[u,y-.289,foot+.124],[u,y2-.289,z],.019);
  for(let j=0;j<=2;j++){
   let t=j*.5,h=y*(1-t)+y2*t,V=(foot+.124)*(1-t)+z*t;
   rod(silver,0x626e7d,[u,h-1.107,V],[u,h,V],.026)
  }
 }
}
