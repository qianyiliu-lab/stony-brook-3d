// Measured east walk. The elevation is almost constant beside the gym.
// Between the two rails another 1.85 m wide path falls toward the lane.
{
 const deck=-3.836;
 const walkway=(x,z)=>deck-(min(24.949,max(23.211,x))-23.211)*.0127;
 const ramp=(x,z)=>{
  const f=max(0,min(1,(z+3.932)/34.821)),a=max(0,min(1,(z-26.5)/5.334));
  const y=walkway(24.932,z)-f*1.322;
  return y*(1-a)+(F.at(x,z)+.064)*a
 };
 const concrete=(l,r,v,V,surface,c=0xd1d0c9)=>{
  flagstone(F,l,r,v,V,{step:.578,scale:3.66,c,level:surface});
  walkHeight(F,l,r,v,V,surface)
 };
 const foot=0xbdbdb7;
 concrete(21.454,24.955,-9.288,36.911,walkway);
 concrete(24.955,26.791,-9.288,31.875,ramp,0xe4e4dc);
 slopeWall(F,24.913,deck-.002,deck-.002,-9.313,36.926,.124,-6.253,gray);
 slopeWall(F,26.729,deck-.058,deck-.058,-9.313,-3.937,.134,-6.004,gray);
 slopeWall(F,26.729,deck-.057,-5.163,-3.937,28.706,.134,-6.053,gray);
 // A slim repeated metal drain runs alongside the screen at the court.
 for(let i=0;i<25;i++){
  const z=-8.377+i*1.842;
  B(steel,0x696f74,23.513,deck+.004,z,.262,.022,1.836);
  B(grate,0x767879,23.524,deck+.019,z,.216,.017,1.828,0,.721,.823)
 }
 for(let x of [24.906,26.737]){
  if(x<26)banister(F,x,-.381,36.651,deck+.066,deck+.066,0x696e6c,1.027,true,1.704);
  else {
   banister(F,x,-9.211,-3.863,deck+.013,deck+.013,0x696e6c,1.002,true,1.669);
   banister(F,x,-3.861,27.684,deck+.013,-5.032,0x696e6c,1.002,true,1.669)
  }
 }
 // North exit to the service walk. The intermediate landing lies roughly
 // 0.57 m beneath the upper platform and 1.19 m above the service yard.
 const reverse=F.local(0,0,PI);
 const middle=-4.412,end=-5.702;
 B(precast,gray,23.943,-5.371,-13.539,2.794,1.887,5.814,0,.757,5);
 flight(reverse,-25.342,-22.544,9.299,10.637,deck-.022,middle,4);
 walkHeight(F,22.541,25.342,-16.448,-10.632,()=>middle-.008);
 flight(reverse,-25.349,-22.541,16.438,18.932,middle-.018,end,8);
 for(const x of [22.649,25.223]){
  banister(F,x,-18.801,-16.44,end,middle,foot,.921,true,.932);
  banister(F,x,-16.44,-10.611,middle,middle,foot,.921,true,1.327);
  banister(F,x,-10.611,-9.312,middle,deck,foot,.921,true,.938)
 }
 B(precast,pale,25.998,-5.011,-9.248,1.564,2.342,.137,0,.721,5);
 pipeRail(F,25.171,26.727,deck,-9.224,.996,1.51,foot);
 flagstone(F,22.211,35.904,-21.988,-17.598,{step:1.047,base:.048,c:0xc5c4bd});
 // Narrow sidewalk under the stadium's tall east perimeter.
 flagstone(F,28.635,31.235,-17.613,46.768,{step:.85,base:.057,c:0xc5c4bd});
 flagstone(F,24.887,28.645,28.386,33.734,{step:.85,base:.046,c:0xbebeb8});
 barriers.push([22.334,13.847,1.856,46.272],[22.118,-15.297,1.409,12.196],
  [23.869,36.901,5.145,.215],[24.927,18.116,.082,37.26],[26.739,9.081,.073,36.888],
  [25.966,-9.268,1.683,.126],[25.239,-14.054,.068,9.383]);
 // The main walk joins the public footway just before the granite curb.
 const level=(x,v)=>{
  const S=streetLevel+.031;
  const ground=F.at(x,v);
  const k=max(0,min(1,(x+6.661)/9.83,(v-20.741)/6.36));
  const transition=max(0,min(1,max(0,(-x-29.11)/5.787)+max(0,(v-45.7)/9.661)+max(0,(31-v)/9.871)+k));
  return max(ground+.034,S*(1-transition)+(ground+.118)*transition)
 };
 const apron=(l,r,z,Z)=>{
  flagstone(F,l,r,z,Z,{step:.912,scale:5.552,c:0xe9e6df,level,
   shade:(x,v)=>.973-.266*exp(-max(0,Math.max(-x-28.47,(v-45.736)*.872))*.744)-.14*exp(-max(0,v-47.219)*.716)*max(0,min(1,(x+5)*.821))});
  walkHeight(F,l,r,z,Z,level)
 };
 apron(-41.611,-26.399,24.552,41.761);
 apron(-35.07,-26.399,41.761,49.312);
 apron(-26.399,-2.23,44.504,49.312);
 apron(-2.23,29.321,45.781,49.312);
 apron(-42.712,32.172,49.312,55.61);
 for(let i=0;i<54;i++){
  const x=-42.602+i*1.381,X=x+1.372,z=55.609,Z=55.824;
  const y=level(x,z),Y=level(X,z);
  const c=pick([gray,white,stone,pale]);
  const l=[x,y+.012,z],r=[X,Y+.012,z],a=[x,y+.008,Z],b=[X,Y+.008,Z];
  F.quad(precast,c,a,b,r,l,4.91);
  F.quad(precast,c,[x,y-.194,Z],[X,Y-.194,Z],b,a,4.91)
 }
 // The southwest corner meets the same landing. The colonnade casts
 // a warm reflected tint and rectangular recessed soffit light.
 const bridge=line([-27.291,45.563],[-3.058,47.47]);
 for(let j=0;j<6;j++){
  const u=j*4.006+1.338;
  bridge.B(steel,0x8c8c87,u,band-.059,.819,.617,.068,.257);
  bridge.B(lightPanel,0xffe3ba,u,band-.099,.819,.536,.016,.213)
 }
 B(cmu,oxide,-2.763,-2.373,44.263,.296,3.633,6.952,0,.821,3.201);
 B(interior,0x989389,-21.603,-1.956,30.729,16.638,2.942,.109);
 B(interior,0x827668,-20.983,-1.938,35.373,.119,3.11,12.941);
 B(interior,0x7b7369,-11.149,-1.891,40.097,18.371,3.162,.139);
 B(cmu,oxide,-3.112,-2.053,47.529,.289,3.516,.727,0,.837,3.209);
 addWall(bridge,bridge.w-.334,bridge.w+.18,-.046);
 barriers.push([-29.621,21.629,1.335,.331],[0,-1.441,39.316,66.848],
  [6.849,-32.042,55.174,19.736],[-1.749,37.662,46.688,8.482],
  [-8.387,43.009,30.416,3.531],[19.238,44.011,14.261,2.393],
  [-22.021,28.421,12.831,22.244],[-28.31,35.689,1.153,7.463,-.157],
  [-30.121,30.117,.367,.362]);
 passThrough(F,-32.269,36.315,-47.181,49.069,barriers);
 // Garden patches on the uphill edge, leaving the entry and ramp clear.
 const garden=F.local(-37.332,45.398);
 soil(garden,-1.383,1.251,-2.886,2.089,.023);
 shrubs(garden.local(0,0,PI*.5),-2.27,1.943,-.33,.966,.613);
 for(let i=0;i<13;i++){
  const x=-.497-.432*rand(),z=-2.549+i*.361;
  switchgrass(garden,x,z,garden.at(x,z)+.059,.45+.246*rand())
 }
 const frame=F.local(-37.339,26.345);
 rack(frame,-2.081,3.684,.557,null,0x666e6f);
 for(let j=0;j<2;j++){
  const x=j*2.013-.322,v=.634+j*.056;
  parkedCycle(frame,x,v,1.212+.565*j,frame.at(x,v)+.117,j?0x6c4826:0x3b505b)
 }
 clearLights(F,-44.778,31.591,33.667,54.146)
}
