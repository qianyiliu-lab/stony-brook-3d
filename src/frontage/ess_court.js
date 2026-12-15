// The low university court north of ESS. Lidar resolves a 3.0 metre
// horizontal run from -2.04 to -3.07 on three sides. The terraced lawn
// surface itself sits lower still, around -3.51 in the middle.
{
 const high=-1.969,mid=-2.978,cold=rgb(2.339,2.518,2.782),mortar=0xb0aaa1;
 const pavers=canvas(1024,1024,(ctx,w,h)=>{
  ctx.fillStyle='#777875';ctx.fillRect(0,0,w,h);
  for(let j=0;j<64;j++)for(let i=-1;i<32;i++){
   let x=i*32+(j%2)*16,y=j*16,c=166+floor(34*rand());
   ctx.fillStyle='rgb('+c+','+(c+2)+','+(c+6)+')';ctx.fillRect(x+.64,y+.72,30.78,14.56);
   if(rand()<.284){ctx.fillStyle='#8887803b';ctx.fillRect(x+1.23,y+1.32,28.973,4.072)}
   ctx.fillStyle='#faf8ec6b';ctx.fillRect(x+.51,y+.948,30.76,1.106);
   ctx.fillStyle='#56514d6a';ctx.fillRect(x+.863,y+14.812,31.218,.886)
  }
  for(let j=0;j<48924;j++){
   ctx.fillStyle=j%3?'#55494240':'#fbf9e96c';
   ctx.fillRect(w*rand(),h*rand(),.317+1.983*rand(),.265+rand()*1.572)
  }
 });
 const clinker=std('ESS blue grey bonded pavers',{map:pavers,normalMap:reliefMap(pavers,.736),roughness:.834,normalScale:new T.Vector2(.628,.609)});
 // Maintain one shared world UV origin across every segment. The shade
 // term is baked into the exported mesh so risers ground the paving even
 // at the far shadow limit.
 const hard=(l,r,v,V,y,conf={})=>{
  const {fill=clinker,c=0xdadddf,scale=6.331,s=.91}=conf;
  const fn=typeof y==='function'?y:()=>y;
  const surface=(u,z)=>max(F.at(u,z)+.138,fn(u,z));
  const shade=(u,z)=>{
   const grime=.046*sin(u*1.372+z*.288)*cos(z*.938-u*.486)+.03*sin(u*.616+z*.482);
   const wall=min(abs(z-6.225)+max(0,11-u,u-28),abs(u-17.719)+max(0,-5.235-z,z-6.202),abs(z+5.24)+max(0,1.81-u,u-17.726),abs(z+10.679)+max(0,21-u,u-38));
   return s*(1-.212*exp(-1.47*wall)+grime)
  };
  flagstone(F,l,r,v,V,{step:1.272,m:fill,level:surface,scale,shade,c});
  walkHeight(F,l,r,v,V,surface)
 };
 const footing=(u,v)=>max(-1.922,F.at(u,v)+.102);
 // The eastern wing steps back below the cantilever and has a separate
 // narrow apron. Avoid lapping the stair treads and soil beds.
 hard(-2.21,45.805,-13.264,-5.243,high);
 hard(-2.21,1.849,-5.253,-1.976,high);
 hard(17.721,38.284,-5.253,6.249,(x,z)=>high+.03*max(0,z));
 hard(38.273,44.125,-5.249,-.177,footing);
 hard(29.531,38.219,6.241,12.161,(x,z)=>-1.751+.134*max(0,z-10.361));
 hard(43.896,47.969,-5.248,-1.411,(x,z)=>max(-1.944,-1.944+.113*(x-44)));
 hard(45.799,47.964,-12.416,-5.224,(x,z)=>high-.199*min(1,(x-45.801)*.552));
 // Flight outline A returns around three corners, two concave. Linked
 // strips share an exact tread depth and their mitred lines meet.
 const x0=5.831,x1=20.993,z0=-49.255,z1=-15.194,z2=-13.24,run=2.996;
 const floorA=(x,z)=>high-min(6,max(0,floor(6*max(z0-z,min(x-x0,z1-z),x-x1)/run)))*(high-mid)/6;
 const floorB=(x,z)=>-2.012-min(6,max(0,floor(6*max(38.648-x,-29.411-z)/3.043)))*.1697;
 const dx=run/6,dy=(high-mid)/6;
 function tread(f,l,r,v,V,y,line=true){
  const d=V-v,w=r-l,x=l+w*.5,z=v+d*.5;
  const skin=tint(cold,.897+rand()*.128);
  f.B(precast,skin,x,y-.173,z,w,.338,d+.003,0,.784,5);
  f.B(precast,edge,x,y-.018,V-.039,w+.017,.045,.094,0,.887,5);
  f.B(paint,line?0xe2b63e:0xa8a199,x,y+.01,V-.013,w+.015,.011,.077);
  if(line)f.B(paint,0xe6b635,x,y-.025,V+.011,w+.014,.064,.014);
  const n=max(1,round(w/3.009));
  for(let i=1;i<n;i++)f.B(steel,0x777573,l+i*w/n,y+.004,z,.016,.008,d)
 }
 const eastward=F.local(0,0,-PI*.5),westward=F.local(0,0,PI*.5),northward=F.local(0,0,PI);
 for(let j=0;j<6;j++){
  const a=j*dx,b=a+dx,y=high-j*dy;
  tread(northward,-x0-b,1.486,-z0+a,-z0+b,y);
  tread(eastward,-z1+b,-z0+a,x0+a,x0+b,y);
  tread(northward,-x1-b,-x0-a,-z1+a,-z1+b,y);
  tread(eastward,-z2,-z1+a,x1+a,x1+b,y);
  const c=j*3.043/6,d=(j+1)*3.043/6,h=-2.012-j*.1697;
  tread(westward,-29.411-c,z2,-38.648+c,-38.648+d,h);
  tread(northward,-46.194,-38.648+d,29.411+c,29.411+d,h)
 }
 const westTop=(x,z)=>high-.06*max(0,2.818-x);
 hard(-1.482,x0,z0,z1,westTop);
 hard(-1.482,x1,z1,z2,high);
 walkHeight(F,-1.486,x0+run,z0-run,z0,floorA);
 walkHeight(F,x0,x0+run,z0,z1,floorA);
 walkHeight(F,x0,x1+run,z1-run,z1,floorA);
 walkHeight(F,x1,x1+run,z1,z2,floorA);
 const eastTop=(x,z)=>-2.011-.089*max(0,x-43.973);
 hard(38.647,46.191,-29.411,z2,eastTop);
 walkHeight(F,35.605,38.648,-32.454,z2,floorB);
 walkHeight(F,38.648,46.194,-32.454,-29.411,floorB);
 const lightPavers={fill:tiles,c:0xe3dfda,scale:4.495};
 hard(x0+run,13.889,z0-run,z1-run,mid,lightPavers);
 hard(13.877,35.622,z1-run-3.906,z1-run,mid,lightPavers);
 hard(23.987,35.604,z1-run,z2,mid,lightPavers);
 hard(13.889,36.059,z0-run,-44.991,mid,lightPavers);
 // Close the apron at the outer boundary with a gentle taper onto the
 // terrain. The holes around the mapped trunks are planted, not paving.
 hard(-9.734,-1.477,z0,-15.562,(x,z)=>{
  const t=max(0,min(1,(x+8.183)/6.7));
  return F.at(x,z)*(1-t)+westTop(-1.476,z)*t+.027*(1-t)
 },{fill:flags,c:0xc4c2bd,scale:5.163});
 hard(-1.48,35.798,-55.54,z0-run,(x,z)=>{
  const w=max(0,min(1,(z+55.54)/3.289));
  return mid*w+(1-w)*(F.at(x,z)+.102)
 },lightPavers);
 hard(46.19,49.367,-32.271,-13.258,(x,z)=>{
  const t=max(0,min(1,(x-46.19)/3.177));
  return floorB(42.529,z)*(1-t)+(F.at(x,z)+.118)*t
 },lightPavers);
 // Two broad stone returns drop from the paved perimeter to the grass
 // strip. Limit the last riser to the smoothly surveyed ground level.
 for(let i=0;i<3;i++){
  const a=i*.426,b=a+.426;
  const t=-3.031-i*.116;
  tread(eastward,22.096+b,44.986-a,13.889+a,13.889+b,t,false);
  tread(northward,-35.626,-13.889-a,22.096+a,22.096+b,t,false);
  tread(F,13.889+a,35.595,-44.987+a,-44.987+b,t,false)
 }
 // Where the lidar sees the grass rise inside the stair edge, the
 // survey field is the floor. Otherwise use the cap of each visible step.
 walkHeight(F,13.889,35.604,-44.987,-22.096,(x,z)=>{
  const d=min(x-13.889,z+44.987,-22.096-z);
  if(d>=1.278)return null;
  return max(F.at(x,z),-3.022-.116*min(2,floor(d/.426)))
 });
 // A stepped low wall and empty rectangular basin appear in the older
 // east-facing photo. The lidar depression here falls to -3.83.
 const seat=(x,z,u,v,h=.389,d=.411)=>{
  const W=hypot(u-x,v-z),f=F.local(x,z,atan2(v-z,u-x)),Y=h;
  f.B(precast,stained,W*.5,(Y-4.194)*.5,0,W,Y+4.194,d,0,.681,5);
  f.B(precast,form,W*.5,Y-.036,0,W+.039,.099,d+.042,.013,.891,5);
  for(let a=2.381;a<W-.397;a+=2.381)f.B(steel,0x7e786b,a,Y-.031,0,.018,.088,d+.048)
 };
 seat(35.462,-44.859,35.462,-23.146,-2.987,.341);
 seat(43.219,-43.648,43.219,-34.329,-2.341,.442);
 seat(43.219,-43.469,35.474,-43.469,-2.994,.361);
 seat(35.51,-34.315,43.32,-34.315,-2.973,.361);
 seat(39.391,-34.515,39.391,-40.114,-2.761,.317);
 const t=-3.739;
 const q=[[36.405,-40.992],[36.405,-35.994],[42.348,-35.994],[42.348,-40.992]];
 B(precast,tint(white,.779),39.376,t-.078,-38.493,5.951,.146,5.001,0,.746,5);
 flagstone(F,36.414,42.343,-40.989,-36.004,{step:1.441,m:tiles,level:()=>t,scale:4.913,c:0xbdcfc9});
 rim(q,t+.131,.274,.197,0x89a6a5,paint);
 rim(q,t+.257,.044,.247,mortar);
 B(paint,0x8da6a0,39.392,t+.086,-38.056,.354,.147,4.037);
 passThrough(F,34.696,44.011,-44.937,-22.734,[[35.462,-34.149,.351,21.788],[43.219,-38.981,.456,9.338],[39.346,-43.47,7.757,.372],[39.356,-34.317,7.818,.371],[39.376,-38.917,5.953,5.864]]);
 // The eastern seat wall and a small planting strip sit above the low
 // landing, between the two groups of striped nosings.
 B(precast,stained,32.016,-2.394,-12.145,17.004,1.456,2.259,0,.769,5);
 B(precast,form,32.016,-1.673,-12.145,17.172,.147,2.376,.021,.779,5);
 B(mulch,0xc5bda9,32.016,-1.589,-12.145,16.707,.023,1.977,0,.83,2.764);
 const fake={...F,at:()=>-1.582};
 shrubs(fake,29.916,35.487,-12.146,.712,.574);
 for(let i=0;i<49;i++){
  const m=i%3!==0,x=m?23.973+rand()*5.719:35.56+rand()*4.088;
  switchgrass(F,x,-12.913+1.525*rand(),-1.591,.448+.634*rand(),i%5!==0)
 }
 passThrough(F,23.09,41.02,-13.786,-10.517,[[32.029,-12.147,17.194,2.372]]);
 // The courtyard lamps are small compared with the 4.6 m bay pitch.
 mushroomLamp(F,41.663,-22.378,3.971,-2.015);
 mushroomLamp(F,12.838,-20.829,3.951,-2.987);
}
