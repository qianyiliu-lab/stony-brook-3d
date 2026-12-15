// Ward Melville Social and Behavioral Sciences. Two offset red-brick
// slabs joined by a fully glazed central stair and a taller service core.
{
 const F=start('Social and Behavioral Sciences',60911990,.1597970716);
 const {B,lid,rod,rim}=F;
 const wall=rgb(2.044,2.441,2.653),edgeColor=rgb(2.213,2.886,3.21);
 const roof=24.26,ground=-2.691,top=24.637;
 const slot=(f,l,r,y,n,returnDepth=.173,stair=false)=>{
  const b=y-.769,t=y+.754,h=t-b,w=r-l,c=(l+r)*.5,z=-returnDepth;
  const {panel,B,quad}=f;
  const inside=z-.574;
  const color=pick([0x969da9,0xb5bbbd,0x99a5ae,0xa6b8c9]);
  panel(paint,pick([0x293945,0x292932,0x3e3e45,0x3d3631]),l,r,b,t,inside,1,[0,0],[.591,.643,.874,.821]);
  quad(paint,0x40302a,[l,t,0],[l,b,0],[l,b,inside],[l,t,inside]);
  quad(paint,0x483b33,[r,b,0],[r,t,0],[r,t,inside],[r,b,inside]);
  quad(paint,0x3e332d,[r,t,0],[l,t,0],[l,t,inside],[r,t,inside]);
  quad(paint,0x8e7b6c,[l,b,0],[r,b,0],[r,b,inside],[l,b,inside]);
  for(let j=0;j<n;j++){
   const a=l+j*w/n,e=l+(j+1)*w/n;
   panel(glass,tint(color,.789+.258*rand()),a+.017,e-.018,b+.03,t-.029,z,1,[0,0],[.889,.872,1,.983]);
   if(!stair&&rand()<.467){
    const cloth=pick([0xd3cbbb,0x6f797f,0x889295,0x938979,0x858380]);
    panel(pleats,cloth,a+.024,e-.022,b+.076+rand()*1.226,t-.02,z-.109,1.84,[rand(),rand()])
   }
   if(j>0)panel(steel,0x3f3833,a-.027,a+.027,b,t,z+.028)
  }
  for(let u of [l+.038,r-.038])panel(steel,0x423b35,u-.036,u+.036,b,t,z+.031);
  for(let y of [b,t-.054])panel(steel,0x473f39,l,r,y,y+.058,z+.034);
  B(precast,edgeColor,c,b-.034,-.069,w+.028,.069,.269,0,.817,5)
 };
 function front(f,w,gate,south=false){
  const h=f.at(w*.5,1.033)+.062,x=w*.5;
  const {slab,B}=f;
  const n=south?2:3,step=(w-3.71)/2;
  slab(steel,0x4b4440,-.041,w+.041,h-.357,h+3.247,-.885,.319);
  for(let s of [-1,1]){
   const a=x+s*.928;
   recessed(f,a-.921,a+.921,h,h+2.188,-.249);
   B(silver,0x6f6662,x+s*(w*.5-.156),h+1.508,.359,.267,3.034,2.666);
   let l=s===1?x+1.859:.223,r=s===1?w-.212:x-1.86;
   if(r-l>.074)opening(f,l,r,h,h+2.441,-.158,max(1,round((r-l)/1.271)),{vision:wallglass,divider:0,recess:.096,brown:0x524c47});
   B(glow,0xffdbac,x+1.493*s,h+2.829,.766,.466,.028,.151)
  }
  opening(f,x-1.859,x+1.859,h+2.19,h+2.776,-.222,4,{vision:wallglass,divider:0,brown:0x4c4641});
  B(steel,0x383131,x,h+2.963,.422,w+.137,.382,2.527);
  B(steel,0x756f68,x,h+3.178,.441,w+.165,.076,2.582);
  if(gate)cast(f,'SOCIAL & BEHAVIORAL SCIENCES',x,h+2.969,1.709,5.263,.219,0xe6dfce,.032);
  const g=walk(f,x,-w*.5,w*.5,-.382,4.611,h,1.76);
  for(let s of [-1,1])stripe(f,g,x+s*(w*.5-.287),.044,4.595,.214)
 }
 function facadeBand(i,pattern,first=0,pitch=5.448){
  const [f,w]=F.edge(i),{slab,B}=f;
  const row=Array.from(pattern);
  const offset=first===0?.746:first,H=3.567;
  const hasDoor=i===5||i===2;
  const apertures=[];
  let start=offset;
  for(let j=0;j<row.length;j++){
   const t=row[j],W=t==='s'?1.643:t==='g'?8.233:pitch-.781;
   apertures.push([start,start+W,t]);start+=W+.781
  }
  const body=tint(wall,.943+.106*rand());
  for(let k=0;k<7;k++){
   const y=-.644+k*H,b=y-.769,t=y+.754;
   if(hasDoor&&k===0){
    let l=i===2?1.276:w-8.45,r=i===2?w-1.282:w-.521;
    front(f.local(l,0),r-l,i===2,i===5);
    slab(brick,body,-.091,l,-4.469,b+2.113,.027,.392);
    slab(brick,body,r,w+.068,-4.467,b+2.112,.027,.397);
    slab(brick,body,l,r,.377,b+2.101,.024,.342);continue
   }
   slab(brick,tint(body,.976+.046*rand()),-.089,w+.083,k===0?ground-2.573:t-H-.008,b+.008,.013,.384);
   let edge=-.092;
   for(let j=0;j<apertures.length;j++){
    const [l,r,type]=apertures[j];
    if(l>edge)slab(brick,body,edge,l,b-.006,t+.012,.008,.384);
    const depth=i===13&&j===1?(k>0&&k<6?.657:.216):.179;
    slot(f,l,r,y,type==='s'?2:type==='g'?6:4,depth,i===2);
    if(k>0&&j<apertures.length-1&&type!=='g')B(steel,0xb09b8e,r+.378,y-H*.12,.021,.031,H,.024);
    edge=r
   }
   if(edge<w+.068)slab(brick,body,edge,w+.068,b-.013,t+.013,.009,.356);
  }
  slab(brick,body,-.079,w+.094,21.496,top,.028,.387);
  slab(steel,0x8b7c76,-.113,w+.128,top-.068,top+.046,.05,.481);
  for(let j=0;j<w-1.32;j+=6.564)f.decal(damp,0xffffff,j,min(w,j+6.451),22.281,top-.112,.042)
 }
 // This is the visible rhythm in the west approach and the southeast lot.
 facadeBand(0,'sxxxx',3.731,5.794);
 facadeBand(2,'g',1.816);
 facadeBand(3,'xxx',.779,5.944);
 facadeBand(4,'sxxxx',3.632,5.772);
 facadeBand(5,'sxxxxxx',1.621,6.066);
 facadeBand(6,'xxxxs',.759,5.934);
 facadeBand(13,'xxx',5.479,5.924);
 facadeBand(14,'xxxxs',.884,5.988);
 facadeBand(15,'xxxxxxs',1.286,6.107);
 for(let i of [1,7,8,9,10,11,12]){
  let [f,w]=F.edge(i);
  const h=[9,10,11].includes(i)?29.614:top;
  f.slab(brick,wall,-.141,w+.134,-5.208,h,.013,.448);
  f.slab(steel,0x756c66,-.133,w+.129,h-.039,h+.091,.064,.51)
 }
 lid(F.q,roof,0x756f69);rim(F.q,roof+.283,.164,.139,0x706a67);
 B(brick,wall,4.392,26.829,-.055,9.719,5.427,6.961,0,.767,5);
 B(steel,0x6a6766,4.392,29.591,-.055,9.959,.166,7.104);
 B(brick,wall,-2.679,24.984,-.053,4.78,1.546,7.134,0,.768,5);
 B(steel,0x6a6866,-2.68,25.783,-.055,4.93,.121,7.318);
 for(let [x,z,w,d,t]of [[-25.718,26.42,4.047,7.882,27.511],[23.391,-24.083,4.431,7.274,27.561],[-7.409,-9.21,3.472,5.527,27.135]]){
  B(brick,wall,x,(roof+t)*.5,z,w,t-roof,d,0,.82,5);
  B(steel,0x706865,x,t+.046,z,w+.206,.183,d+.201);
  let v=F.local(x,z+d*.5,0);
  v.decal(fins,0xb6b0a8,-w*.418,w*.414,t-1.438,t-.317,.014)
 }
 for(let x of [-14.126,-7.938])roofPlant(F,x,14.882,2.246,6.512,roof,25.617,true);
 redLine(F,-11.947,-16.824,-11.465,-6.781,25.271,.772,.628);
 const west=F.edge(0)[0],south=F.edge(5)[0],north=F.edge(15)[0];
 shrubs(west,1.216,22.357,1.461,1.528,.747);
 shrubs(north,6.762,35.418,1.144,1.544,.867);
 shrubs(south,4.357,32.382,1.218,1.418,.846);
 finish()
}
