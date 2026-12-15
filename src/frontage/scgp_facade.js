const capMap=canvas(256,256,(ctx,w,h)=>{
 ctx.fillStyle='#b8bdc2';ctx.fillRect(0,0,w,h);
 for(let j=0;j<h;j++){
  const n=round(163+42*rand());
  ctx.fillStyle='rgba('+n+','+(n+5)+','+(n+5)+',.43)';ctx.fillRect(0,j,w,1)
 }
 for(let j=0;j<180;j++){
  ctx.fillStyle=j%2?'#41434817':'#ffffff1d';ctx.fillRect(rand()*w,rand()*h,rand()*w*.673,.37+rand())
 }
});
const alloy=std('brushed sunshade blades',{map:capMap,normalMap:reliefMap(capMap,.471),normalScale:new T.Vector2(.224,.126),roughness:.391,metalness:.364});
const line=(f,c,x,y,z,w,h,d)=>f.B(alloy,c,x,y,z,w,h,d);
const bladeColor=rgb(1.362,1.453,1.488);
const rise=5.792;
const arcs=[[-.20578,.17885,61.58549,16,0],[.18912,.46751,63.96407,12,1]];
const lower=[];
for(let [from,to,R0,count,accent]of arcs){
 const wall=R0-1.781;
 const A=profile(from,to,0,wall,count),E=profile(from,to,0,R0,count);
 lower.push(...A);
 for(let i=0;i<count;i++){
  const [s,w]=chord(A[i],A[i+1]);
  for(let j=0;j<3;j++){
   const h=rise+(front-rise)*j/3,H=rise+(front-rise)*(j+1)/3;
   vision(s,w,h,H,1,2,{blinds:.229,raw:false,edge:.048,depth:.096,metal:0x45505a});
   s.B(steel,0x303e44,w*.5,h+.281,-.061,w+.064,.537,.167);
   s.panel(paint,0x6b8785,-.011,w+.016,h+.117,h+.682,-.227,1)
  }
  const [p,W]=chord(E[i],E[i+1]);
  const pitch=.4982,bottom=4.134;
  const h=17.731;
  line(p,0xf1f4f5,0,(h+bottom)*.5,-.134,.061,h-bottom+.119,.132);
  p.B(steel,0x6c757e,0,(bottom+h)/2,-.187,.053,h-bottom+.065,.147);
  // Broad stepped blades at slab edges and a thinner series above the windows.
  for(let j=0;j<=27;j++){
   const Y=bottom+pitch*j;
   let thick=j<=3||j>=8&&j<=10||j>=15&&j<=17||j>=22&&j<=23;
   const w0=thick?.236:.168;
   line(p,bladeColor,W*.5,Y,-.046,W+.021,thick?.094:.073,w0);
   if(thick)p.panel(silver,0xe0e3e5,-.011,W+.009,Y-.017,Y+.023,w0*.5-.034)
  }
  for(let j=0;j<4;j++){
   const h=rise+(front-rise)*j/3;
   p.B(steel,0x646e74,0,h-.052,-.887,.102,.128,1.819);
   p.B(silver,0x9fa4a4,W/2,h-.119,-.93,W+.103,.049,1.283);
   p.B(steel,0x4a565e,W/2,h-.051,-.289,W+.071,.121,.142);
   if(i%2===0)pipeRail(p,0,W+.037,h-.131,-.521,.583,1.618,0x9ca0a1)
  }
  // The western screen is cantilevered over the café. The first three
  // rows of eastern glazing continue down to the front landing.
  if(accent){
   vision(s,w,entry-.229,rise-.137,1,5,{detail:true,back:-2.231,blinds:.077,depth:.154});
   s.B(steel,0x354247,w/2,entry-.051,-.124,w+.015,.338,.303)
  }else{
   const inside=wall-2.466,aa=cur(from+(to-from)*i/count,inside),bb=cur(from+(to-from)*(i+1)/count,inside);
   const [t,W1]=chord(aa,bb);
   vision(t,W1,garden-.141,rise-.086,1,2,{back:-2.14,detail:true,blinds:.072,edge:.057});
   s.B(paint,0xb6b8b1,w/2,rise-.258,-1.529,w+.068,.338,3.146);
   s.B(steel,0x646a6b,w/2,rise-.386,-1.292,w+.056,.033,.038);
   if(i%2===1){
    s.rod(steel,0x636865,[w*.5,rise-.467,-1.341],[w*.5,rise-.348,-1.341],.194,.196,10);
    s.rod(bulbs,0xffeac7,[w*.5,rise-.477,-1.341],[w*.5,rise-.468,-1.341],.145,.145,10)
   }
  }
 }
 for(let [P,theta]of [[E[0],from],[E[count],to]]){
  const s=F.local(...P,-theta);
  line(s,plate,0,10.894,-.113,.082,13.753,.248);
  for(let j=0;j<4;j++)s.B(steel,sill,0,rise+(front-rise)*j/3,-.973,.092,.133,1.871)
 }
}
let [P,Q]=[lower[16],lower[17]];
{
 const [f,w]=chord(P,Q);
 f.slab(steel,0x626970,-.332,w+.336,base,17.492,.132,.481);
 f.B(silver,0xb8babb,w*.5,7.84,.164,w+.132,19.312,.071);
 const p=F.local(P[0]+.239,P[1],-.206);
 p.B(steel,0x7d7e82,0,6.104,.074,.881,22.439,1.389);
 p.B(silver,0xc3c7c9,0,6.174,.808,.813,22.534,.084)
}
// Upper clerestory over the plant and reflective membrane.
const shell=[...lower,[27.919,-1.303],[23.376,-9.604],[19.697,-9.664],[19.689,-12.794],[-22.589,-12.782],[-22.59,-3.861],[-14.73,-3.853],[-14.723,.05],[-17.062,-.141]];
flat(shell,front,front-.216,roofmem,rgb(2.369,2.411,2.526));
rim(shell,16.742,.271,.118,0xbdc0c3);
const crown=[[ -10.142,1.817],[-7.823,2.317],[-4.93,2.485],[-1.377,2.399],[4.347,1.985],[11.562,.886],[16.946,-.672],[20.231,-2.346],[18.531,-5.394],[4.945,-5.394],[4.942,-12.592],[-22.537,-12.613],[-22.536,-3.771],[-10.143,-3.774]];
lid(crown,19.674,rgb(2.522,2.572,2.615));
rim(crown,19.849,.394,.166,0xbcc0c1);
rim(crown,20.069,.091,.223,0xd7d6d3);
for(let i=0;i<crown.length;i++){
 const [f,w]=chord(crown[i],crown[(i+1)%crown.length]);
 if(i<7){
  vision(f,w,16.483,19.715,max(1,round(w/1.771)),1,{blinds:0,edge:.076,depth:.121,back:-.774,metal:0x697274,detail:true});
  f.B(steel,0x8d9294,w*.5,19.529,-.077,w+.115,.278,.242)
 }else if(i<10||i>12)f.slab(folds,0xc5c8c7,-.057,w+.061,16.261,19.713,.031,.313);
 else f.slab(brick,clay,-.069,w+.063,16.296,19.843,.073,.378)
}
for(let [u,v,w,d,t]of [[20.648,-6.444,3.461,5.253,21.173],[10.428,-9.364,11.321,7.009,17.432],[17.559,-9.155,2.81,6.281,17.444]]){
 B(folds,0xbabdc3,u,(t+16.317)/2,v,w,t-16.317,d,0,.731,3.76);
 B(steel,0xa2aaad,u,t+.028,v,w+.145,.104,d+.138);
 B(roofmem,rgb(2.665,2.701,2.744),u,t+.116,v,w-.103,.086,d-.135,0,.86,5)
}
for(let j=0;j<4;j++){
 let x=6.251+j*2.559;
 roofPlant(F,x,-7.694,1.724,3.584,17.403,18.923,true);
 redLine(F,x,-9.257,x,-10.872,17.977,.387,.418)
}
B(folds,0xb9bbc0,10.632,18.423,-11.678,10.167,2.116,1.969,0,.785,4.43);
B(steel,0xdfdddc,10.637,19.488,-11.657,10.261,.118,1.988);
for(let x of [-19.237,-13.449,-7.187,-2.073])roofPlant(F,x,-10.228,.824,1.442,19.622,19.981,false);
// Seen from Physics the long elevation is brick with individual lights.
B(steel,0x404145,-.791,5.381,-5.544,25.412,21.919,8.543);
B(brick,clay,-18.612,6.88,-8.142,7.946,23.926,8.118,0,.75,5);
const north=F.local(0,-12.703,PI);
const runs=[[-19.7,-14.632,2],[-14.612,-.612,5],[-.596,8.615,3],[8.627,15.234,2],[15.239,22.583,3]];
for(let [l,r,n]of runs){
 let pitch=(r-l)/n;
 for(let j=0;j<n;j++){
  const L=l+j*pitch,A=L+.353,C=L+pitch-.358,R=L+pitch;
  const color=tint(clay,.957+rand()*.092);
  north.slab(brick,color,L-.086,A+.04,-3.671,16.676,.083,.704);
  north.slab(brick,color,C-.057,R+.096,-3.671,16.67,.084,.737);
  let b=-4.154;
  for(let i=0;i<5;i++){
   let y=-1.379+3.795*i;
   north.slab(brick,color,A-.096,C+.087,b,y+.013,.03,.663);
   windowBay(north,A,C,y,y+2.432,.063,1,{inset:.224,lit:.226,blind:.371,cross:y+1.791,color:0x586061});
   b=y+2.414
  }
  north.slab(brick,color,A-.031,C+.041,b,16.676,.036,.691);
  if(j%2===0)north.decal(damp,0xe1c8ba,L,R,13.213,16.547,.097)
 }
}
for(let [x,z,w,d,h]of [[-1.278,-13.808,11.531,2.491,15.967],[10.672,-13.317,10.519,1.688,16.214],[18.061,-11.831,3.285,2.164,17.099]]){
 B(brick,clay,x,(h-3.438)/2,z,w,h+3.438,d,0,.723,5);
 B(steel,0x898d8e,x,h,z,w+.12,.154,d+.111);
 const side=F.local(x,z-d*.5,PI);
 for(let i=0;i<5;i++){
  const y=i*3.762-1.688;
  windowBay(side,-w*.326,-w*.326+1.181,y,y+1.847,.228,1,{inset:.116,lit:.247,blind:.187,rear:.108,frameDepth:true});
  side.B(steel,0xb4b4ae,-w*.326+.569,y+1.902,.136,1.379,.109,.262)
 }
}
const west=F.local(-22.513,-12.66,PI/2);
west.slab(brick,clay,-.129,8.918,-4.848,19.719,.073,1.614);
for(let j=0;j<5;j++)for(let x of [1.572,4.172,6.77]){
 const y=-1.442+j*3.767;
 windowBay(west,x-.573,x+.573,y,y+2.681,.389,1,{inset:.128,rear:.14,frameDepth:true,blind:.366,lit:.188,cross:y+.752});
}
B(brick,clay,-18.734,6.094,-4.21,7.882,23.522,1.133,0,.731,5);
B(brick,clay,-14.332,6.077,-2.236,1.043,23.475,4.696,0,.72,5);
B(brick,clay,-15.833,10.338,-.259,3.639,12.997,.625,0,.758,5);
{
 const [f,w]=chord([-17.075,0],lower[0]);
 vision(f,w,5.469,16.731,3,6,{blinds:.285,depth:.083});
 f.B(steel,0xbcbfbe,w*.5,5.451,-.513,w+.2,.235,1.312);
  const [edge,W]=chord(cur(-.207,60.13),cur(-.148,60.13));
  edge.B(steel,0xafb2b7,W*.5,16.429,-.203,W+.125,.226,.753)
}
B(brick,clay,-14.332,1.187,-.817,1.066,13.765,3.418,0,.72,5);
for(let x of [-11.872,-5.371,1.137,4.729]){
 B(steel,0x8f9394,x,-.331,2.434,.391,12.175,.465)
}
B(paint,0x3e3d36,-5.171,-1.739,-.489,20.068,8.728,3.315);
// Connecting glazed staircase. Its side wall and the upper link share
// full clear bays. The masonry core stands north of the glazing.
const last=lower[lower.length-1],corner=[27.913,-1.279],back=[23.325,-9.686];
const [slim,W]=chord(last,corner),[turn,W2]=chord(corner,back);
vision(slim,W,entry+2.589,16.547,3,10,{detail:true,clear:true,depth:.193,edge:.06});
for(let u of [0,W*.491+1.129])vision(slim.local(u,0),u?W-u:W*.491-1.181,entry-.137,entry+2.626,1,2,{detail:true,clear:true,depth:.193,edge:.061});
vision(turn,W2,entry-.211,16.56,6,12,{detail:true,clear:true,depth:.161,edge:.056});
turn.B(steel,0x21313a,W2*.5+.338,5.928,-3.161,W2-.593,21.235,.326);
turn.B(brick,clay,W2+.713,7.84,-1.603,2.145,26.071,3.454,0,.752,5);
for(let j=0;j<6;j++){
 let y=-1.481+j*3.785;
 windowBay(turn,W2+.372,W2+1.069,y,y+1.326,.452,1,{inset:.114,lit:.489,rear:.105,blind:0})
}
const floorHeights=[entry,1.711,rise,9.401,13.009,16.523];
for(let j=0;j<5;j++){
 const y=floorHeights[j],H=floorHeights[j+1];
 const plane=(x,z,w,d,h)=>{
  turn.B(steel,0xabb3b4,x,h-.13,z,w,.238,d);
  turn.B(steel,0x697578,x,h-.26,z+.047,w,.047,d+.081)
 };
 plane(1.349,-1.657,1.316,3.17,y);
 plane(W2-1.57,-1.673,3.259,3.243,y);
 for(let flip of [0,1]){
  const left=flip?W2-3.111:1.974,right=flip?2.057:W2-3.114,Z=flip?-2.358:-.884;
  const h=y+(H-y)*flip*.5,h1=h+(H-y)*.5;
  const lerp=(a,b,d)=>a+(b-a)*d;
  for(let i=0;i<11;i++)turn.B(steel,0xa0a6a5,lerp(left,right,(i+.5)/11),lerp(h,h1,(i+.57)/11)-.084,Z,abs(right-left)/11+.036,.179,1.289);
  for(let side of [-.619,.619])turn.rod(silver,0xc2c4c3,[left,h+.952,Z+side],[right,h1+.952,Z+side],.031,.031,6);
  for(let t of [.137,.55,.926])turn.B(steel,0x828986,lerp(left,right,t),lerp(h,h1,t)+.458,Z+.615,.039,.988,.042)
 }
 turn.B(bulbs,0xf5eadb,1.239,H-.417,-1.316,1.068,.041,.223)
}
lobby(slim,W*.491,entry,.071,2.367,2.553);
slim.B(steel,0x61696a,W*.491,entry+2.483,-.774,3.129,.321,1.888);
slim.B(silver,0xd9d8d7,W*.491,entry+2.562,.179,3.271,.083,.135);
slim.B(paint,0x3d4145,W*.491,entry-.183,-1.282,W+.132,.242,3.228);
const [link,w]=chord([24.442,-6.11],[39.263,-10.977]);
link.B(steel,0x969a9c,w*.5,12.593,0,w+.09,.631,3.332);
link.B(steel,0xb9bcbb,w*.5,12.937,0,w+.143,.076,3.391);
link.B(steel,0xe5e5df,w*.5,16.462,0,w+.146,.253,3.476);
link.B(roofmem,rgb(2.321,2.44,2.536),w*.5,16.603,0,w+.166,.078,3.386,0,.86,5);
for(let s of [1,-1]){
 const side=link.local(s===1?0:w,s*1.673,s===1?0:PI);
 vision(side,w,12.842,16.433,10,2,{detail:true,clear:true,edge:.054,depth:.096});
 pipeRail(side,.147,w-.174,12.987,-.217,1.079,w/9,0x767d80);
 for(let j=0;j<4;j++){
  const l=j*w/4,r=(j+1)*w/4;
  side.rod(steel,0x696f6d,[l,j%2?16.391:12.877,-.205],[r,j%2?12.877:16.391,-.205],.035,.034,6)
 }
}
for(let j=0;j<6;j++){
 let x=w*(j+.5)/6;
 link.B(bulbs,0xf5e9d3,x,16.309,.026,.912,.06,.176);
 if(j%2===1)link.rod(bulbs,0xf1e6ca,[x,12.235,0],[x,12.328,0],.161,.161,9)
}
passThrough(link,-.219,w-.841,-2.071,2.071,[]);
clearLights(link,-.193,w-.551,-1.921,1.922);
