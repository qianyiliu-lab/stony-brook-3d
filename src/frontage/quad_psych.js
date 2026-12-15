// The A block includes the three-storey office wing and a recessed
// four-light stair bay. The B block sits on a continuous high plinth.
for(const isA of [true,false]){
 const id=isA?55675447:55675448;
 const angle=isA?.1587192028:.1582538062;
 const F=start(isA?'Psychology A':'Psychology B',id,angle),b=blocks.get(id);
 const roof=isA?12.161:13.65,top=isA?12.504:13.911;
 const y0=isA?.529:1.269,rows=isA?3:4,soffit=top-(isA?1.084:.881),pitch=(soffit-y0)/rows;
 const wall=isA?rgb(1.146,1.758,1.98):rgb(1.017,1.561,1.842);
 const ivory=rgb(3.413,3.352,3.567),light=0xc5c6c2;
 function stair(f,w){
  const {B,slab,quad,rod,panel}=f;
  const floorY=f.at(w/2,.724)+.057,x=w*.5,z=-1.21,l=.517,r=w-.498,b=floorY,t=3.851;
  const h=13.114;
  for(let i of [0,w-.591]){
   slab(brick,wall,i-.056,i+.649,-.718,h-1.024,.049,1.631);
   slab(precast,ivory,i-.059,i+.651,h-1.026,h,.067,.646)
  }
  slab(precast,gray,l,r,-.715,b,-.319,1.362);
  slab(precast,white,l,r,t,t+.304,.094,1.711);
  slab(steel,0x444340,l,r,t-.062,t,.087,1.326);
  slab(precast,ivory,l,r,h-1.057,h,.094,.531);
  slab(steel,0x4a4c50,-.208,w+.197,h-.018,h+.119,.173,2.28);
  // Opaque reveals stop the sky showing beside and behind the glazing.
  slab(paint,0x797b76,l-.095,r+.109,t+.062,h-.807,-3.445,.147);
  for(let u of [l,r])B(paint,0x9a9584,u,7.946,-1.874,.212,8.479,3.532);
  B(paint,0xc5b497,x,h-1.011,-1.986,w-.76,.218,3.987);
  // Non-reflecting interior jambs and the doors, all behind the projecting head.
  recessed(f,x-1.981,x,b,b+2.109,z);
  recessed(f,x,x+1.055,b,b+2.109,z);
  for(let s of [-1,1]){
   let L=s<0?l:x+1.071,Rt=s<0?x-1.981:r;
   opening(f,L,Rt,b,b+2.11,z,s<0?1:2,{vision:wallglass,recess:.06,divider:b+.915,brown:0x858581});
   B(steel,0xa7a6a0,(L+Rt)/2,b+.123,z,Rt-L,.205,.092)
  }
  opening(f,l,r,b+2.108,t-.069,z,5,{vision:wallglass,recess:.076,back:2,divider:t-.394});
  cast(f,'PSYCH A',x,3.052,z+.089,2.827,.469,0xf1ead6,.047);
  const low=t+.317,high=h-1.088,dx=(r-l-.079)/4;
  // The upper window panes span two storeys and reveal the landing behind.
  panel(paint,0x706e62,l,r,low,high,-3.568);
  for(let i=0;i<4;i++){
   const a=l+.039+i*dx,c=a+dx;
   const Y=low+.713,U=high-.859;
   slab(paint,light,a,c,low,Y,-.071,.167);
   slab(paint,0xd0d0c9,a,c,U,high+.088,-.082,.16);
   panel(wallglass,pick([0xb0c7c6,0x83b1bf,0xa9c8d6]),a,c,Y,U,-.086);
   for(let sy of [.725,2.092,4.094])B(silver,0xc0c0b7,(a+c)*.5,Y+sy,-.043,dx,.089,.115);
   if(i<3&&i!==0)B(glow,0xfff0ca,(a+c)*.5,high-.951,-.847,1.039,.046,.274);
   if(i===0)for(let j=0;j<4;j++)B(glow,0xe4ded2,(a+c)*.5,5.726+j*1.34,-1.554,.84,.031,.31)
  }
  for(let j=0;j<=4;j++){
   let u=l+.039+j*dx;
   B(precast,ivory,u,(low+high)*.5,.014,j===0||j===4?.163:.116,high-low+.221,.391,0,.728,5);
   if(j%2===1)B(steel,0x696967,u,h-.499,.109,.018,1.016,.018)
  }
  B(precast,shade,x,5.81,-1.95,r-l,.189,2.65,0,.768,5);
  for(let sy of [5.959,6.882])rod(silver,metal,[l,sy,-.601],[r,sy,-.601],.038);
  for(let j=0;j<12;j++)B(silver,0x6e6c65,l+.215+j*.521,6.404,-.609,.045,.964,.045);
  for(let j=0;j<9;j++)B(steel,0x858277,l+.267+j*.401,6.071+j*.182,-1.424,.42,.161,1.014);
  for(let j=0;j<4;j++)B(glow,0xd3bb7c,l+.732+j*1.683,t-.081,-.368,.284,.034,.15);
  const ground=walk(f,x,-3.174,3.174,z-.067,4.238,b,1.781);
  for(let side of [-1,1])stripe(f,ground,x+side*1.201,z-.051,4.211,.289);
  for(let s of [-1,1])B(steel,0x414344,x+1.118*s,3.329,z+.073,.021,.709,.042);
  const left=f.local(l+.021,.014,-PI/2);
  left.B(steel,0x77524c,-.192,b+2.651,.027,.295,.528,.062);
  left.B(paint,0xd6d0b9,-.192,b+2.651,.059,.211,.427,.019);
  seats(f,w-.151,2.062,1.697);
  // The evergreen attached to the western return clings to the mortar.
  // Use real foliage silhouette geometry in each clump to avoid a flat decal.
  const vine=f.local(w+.482,-.731);
  for(let j=0;j<389;j++){
   const H=rand()**1.333*8.566,q=1-H/9;
   const u=.814+q*(rand()-.5)*1.828,v=.117+rand()*.212,t=rand()*PI,s=.264+.356*rand();
   const pt=(i,h)=>[u+i*cos(t)*s,b+H+h*s,v+i*sin(t)*s+h*.132];
   vine.quad(yewSprigs,tint(pick([0x57844c,0x496e38,0x365b30,0x67883e]),.72+.56*rand()),pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5),s)
  }
 }
 function equipment(f,x,sill,z,lower){
  const {B,rod,decal}=f;
  const w=.74,v=z+.337,y=sill+.248;
  B(paint,0x3a3431,x,sill+.258,z-.138,.968,.494,.141);
  B(paint,pick([0xbab8b1,0xb9bcc1,0xd7d4c5]),x,y,z+.072,w,.401,.532);
  decal(fins,0xc4c4c2,x-w*.443,x+w*.443,y-.157,y+.156,v+.006);
  for(let s of [-1,1]){
   rod(silver,0x959690,[x+s*.271,y-.19,v-.008],[x+s*.271,y-.519,z-.029],.014,.014,4);
   const side=f.local(x+s*w/2,z,-s*PI*.5);
   side.decal(fins,0x80807d,-s*.171-.103,-s*.171+.103,y-.097,y+.101,.002)
  }
  if(rand()<.44)decal(damp,0xffffff,x-.368,x+.415,lower+.023,sill,.035)
 }
 function office(f,x,y,W,k,num,row,major){
  const {slab,B,panel}=f;
  const l=x-W*.5,r=x+W*.5,b=y+.139,t=y+pitch-.079;
  const w=isA?1.076:.947,h=isA?2.029:1.641;
  const sill=b+(isA?.643:.459),head=sill+h;
  // Cast reinforced-concrete cassette with raised side fins.
  const L=x-w*.5,Rt=x+w*.5;
  slab(precast,white,l,r,b,sill,.022,.257);
  slab(precast,ivory,l,r,head,t,.013,.254);
  slab(precast,white,l,L,b+.01,t-.009,.083,.347);
  slab(precast,white,Rt,r,b+.01,t-.009,.071,.341);
  for(let s of [-1,1])B(precast,white,x+s*(W/2-.039),(b+t)*.5,.111,.081,t-b+.036,.216,0,.742,5);
  B(steel,0x837e74,x,head+.038,.017,w,.073,.044);
  B(silver,0xc3c4bf,x,sill-.028,.026,w+.051,.082,.313);
  const ratio=rand();
  const ac=k!==0&&(major?(k===1&&[0,3,6,7,8,9].includes(num)):ratio<(isA?.167:.129));
  const frame=pick([0xb3b6b2,0xbcbcaf,0xc7c4b9]);
  opening(f,L,Rt,sill,head,.012,1,{divider:sill+.613,recess:.114,brown:frame,light:ratio<.148});
  const cloth=pick([0xd9d9ce,0xeae8df,0xebe9df,0xbfc4c1,0xc5bdaf,0xc3c0b4]);
  const hem=ac?sill+.519:sill+.051;
  if(ratio<.876){
   let v=max(hem,head-h*(ratio<.206?.978:.076+.611*rand()));
   panel(pleats,cloth,L+.047,Rt-.047,v,head-.043,-.233,1.882,[rand(),0],[.76,.78,.74,.71]);
   B(silver,0xb8b7b1,x,v+.011,-.221,w-.091,.031,.041)
  }
  if(ac)equipment(f,x,sill,.062,b);
  if(major&&k===1&&num===6)f.decal(fins,0xf2eacf,L+.028,Rt-.024,head+.133,t-.066,.036)
 }
 function face(f,w,k,court=false){
  if(k===9&&isA)return stair(f,w);
  const {B,slab}=f;
  const count=court?5:(isA?({0:5,1:1,2:4,3:5,4:1,5:5})[k]:({0:11,10:11,5:9,15:9})[k])||0;
  const n=isA?2:1,W=isA?1.781:1.627;
  slab(precast,gray,-.103,w+.092,-.925,y0+.147,.049,.416);
  slab(precast,ivory,-.124,w+.122,soffit-.076,top,.121,.571);
  slab(steel,0x565660,-.159,w+.147,top-.028,top+.08,.099,.557);
  const h=isA&&k===13?top:soffit;
  if(!count){slab(brick,wall,-.097,w+.083,y0-.126,h,.028,.362);return}
  const step=isA?(k===5?7.367:k===4?7.526:k===0?7.87:k===2?7.182:w/count):w/count;
  const x0=isA?(k===5?6.981:k===4?10.156:(w-step*(count-1))*.5):step*.5;
  const centers=Array.from({length:count},(_,i)=>x0+step*i);
  for(let j=0;j<=count;j++){
   const l=j?centers[j-1]+n*W/2:-.026,r=j<count?centers[j]-n*W/2:w+.013;
   if(l<r)slab(brick,tint(wall,.962+.059*rand()),l,r,y0+.074,soffit+.014,.007,.326)
  }
  const left=centers[0]-n*W/2,right=centers[count-1]+n*W/2;
  for(let k0=0;k0<rows;k0++){
   const y=y0+k0*pitch;
   slab(precast,white,left-.118,right+.12,y-.077,y+.164,.131,.428);
   if(w>8)for(let u=left;u<right-.089;u+=6.294)f.decal(damp,0xffffff,u,min(right,u+6.28),y-.069,y+.144,.14);
   for(let j=0;j<count;j++){
    if(!isA&&k===15&&j===4&&k0===0)continue;
    for(let a=0;a<n;a++){
     const num=j*n+a,x=centers[j]+(a-(n-1)/2)*W;
     office(f,x,y,W,k0,num,j,k===5&&isA)
    }
   }
  }
  if(!isA&&k===15){
   const x=centers[4],h=y0+pitch-.024;
   slab(steel,0x525658,x-1.632,x+1.63,y0-.099,h,.281,.467);
   recessed(f,x-1.194,x+1.194,y0,y0+2.299,.399);
   cast(f,'PSYCH B',x,h-.211,.337,1.913,.247,0xf0ebe1);
   B(steel,0x4f5457,x,h+.202,1.093,3.674,.178,2.314);
   for(let s of [-1,1])B(glow,0xd3c091,x+s*.911,h+.098,1.224,.274,.039,.109);
   steps(f,x,.179,3.699,y0,1.702);
   apron(f,x,-1.859,1.859,2.98,8.092,f.at(x,2.981)+.041);
   const q=f.local(x-2.597,.029);
   q.B(precast,gray,.105,y0-.15,.88,1.694,.296,1.741,0,.881,5);
   let low=q.at(-9.176,1.017)+.061;
   q.quad(precast,stone,[-9.176,low,1.799],[0,y0,1.799],[0,y0,.241],[-9.176,low,.241],5);
   for(let v of [.264,1.764]){
    for(let h of [.626,.925])q.rod(silver,metal,[-9.176,low+h,v],[0,y0+h,v],.029);
    for(let i=0;i<=7;i++){
     let x=-9.176*i/7,h=y0+(low-y0)*i/7;
     q.rod(silver,metal,[x,h-.089,v],[x,h+.928,v],.023)
    }
   }
  }
  if(isA&&k===5)cast(f,'PSYCHOLOGY',2.75,4.255,.054,3.301,.327,0x303332,.033);
  if(w>8){
   for(let j=0;j<w-2;j+=4.85){
    const x=min(j+4.839,w-.024);
    f.decal(damp,0xffffff,j,x,soffit,top-.04,.079)
   }
  }
 }
 for(let k=0;k<F.q.length;k++)face(...F.edge(k),k);
 const holes=[];
 for(let hole of b.holes){
  const g=origin({...b,p:hole.slice(0,-1)},angle);
  holes.push(g.q);
  for(let k=0;k<g.q.length;k++)face(...g.edge(k),k,true);
  F.rim(g.q,top,.147,.236,0x575357)
 }
 ringLid(F,F.q,roof,0x919186,holes,isA);
 F.rim(F.q,roof+.142,.373,.14,0x57585a);
 if(isA){
  const [q]=F.edge(5),[e]=F.edge(4);
  for(let [l,r,z,s]of [[.801,18.293,1.259,.961],[18.091,39.035,1.407,1.144],[32.63,41.24,2.311,.591]])shrubs(q,l,r,z,1.327,s);
  shrubs(e,.252,16.626,1.374,1.257,.741);
  const west=F.edge(0)[0];shrubs(west,1.041,31.82,.96,1.366,.627);
  /* @psychPlant */
 }else{
  roofPlant(F,9.222,10.125,3.629,6.242,roof,15.99,false);
  roofPlant(F,-13.327,-15.166,1.418,1.177,roof,14.651,false);
  for(let j=0;j<3;j++)redLine(F,-13,-15.281+j*.349,15.176,-15.281+j*.349,14.281,.214,.235);
  const east=F.edge(10)[0];
  for(let x of [6.828,12.32,24.55])seats(east,x,1.624)
 }
 finish()
}
