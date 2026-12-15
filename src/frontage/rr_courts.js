// The daylight lantern carries the three-court room above the surrounding
// red plate. Roof and service cores follow the observed high laser returns.
{
 const lantern=[[-19.768,-29.54],[-19.768,-6.64],[-12.43,-6.64],[-12.43,37.617],
  [21.44,37.61],[21.338,-22.286],[-6.351,-22.278],[-6.351,-29.531]];
 const roofTop=10.67,tube=0x9c9e99;
 const fibre=canvas(512,256,(ctx,w,h)=>{
  for(let i=0;i<16;i++){
   const x=i*32,s=ctx.createLinearGradient(x,0,x+32,0);
   for(const [p,c]of [[0,'#858487'],[.031,'#a5acaf'],[.098,'#e8ecee'],[.428,'#f7f7fa'],[.831,'#e4e8ee'],[.94,'#ccd0d3'],[1,'#92999d']])s.addColorStop(p,c);
   ctx.fillStyle=s;ctx.fillRect(x,0,32,h);
   for(let j=0;j<13;j++){
    ctx.fillStyle=j%2?'#606a721a':'#c3c6c82e';ctx.fillRect(x+32*rand(),0,.921,h)
   }
  }
 });
 const diffused=std('channel glass diffusing panels',{map:fibre,normalMap:reliefMap(fibre,.393),normalScale:new T.Vector2(.456,.333),
  roughness:.284,metalness:.193,emissive:0xbdbfc6,emissiveIntensity:.157});
 const litRib=std('illuminated channel glass',{map:fibre,emissive:0xffc4b4,emissiveIntensity:.631,roughness:.231,metalness:.176});
 const redRib=std('ruby channel glass',{map:fibre,emissive:0xd73a3a,emissiveIntensity:.393,roughness:.257,metalness:.199});
 lid(lantern,track,chalk);
 lid(lantern,9.788,0xafa89d,shadow);
 rim(lantern,roofTop-.015,.083,.275,0x9da3a3);
 for(let j=0;j<lantern.length;j++){
  const f=line(lantern[j],lantern[(j+1)%lantern.length]);
  const N=round(f.w/3.134),step=f.w/N;
  const base=j===4?4.214:roof-.182;
  f.slab(folds,0x999995,0,f.w,base,7.202,-.018,.233,.754);
  f.B(silver,0x949e9e,f.w*.5,7.207,-.041,f.w+.023,.069,.222);
  f.B(folds,0xa5a9a8,f.w*.5,10.226,-.121,f.w+.118,.818,.104,0,.739,1.427);
  const sticks=4;
  for(let i=0;i<N;i++){
   const u=i*step;
   f.B(steel,tube,u,8.916,-.042,.053,3.389,.143);
   f.panel(diffused,pick([0xb9bebd,0xaeb3b3,0xa6b2bb,0xbcc4c3]),u+.013,u+step+.013,8.976,10.621,.013,1.832,[0,0],[.678,.734,1,.951]);
   for(let k=0;k<sticks;k++){
    const x=u+step*k/sticks,red=rand()<.292;
    f.panel(red?redRib:litRib,red?0xb22229:0xe2e3e4,x,x+step/sticks+.003,7.223,8.989,.009,1.832,[0,0],[.839,.7,.951,.94])
   }
  }
  f.B(steel,tube,f.w*.5,8.984,-.041,f.w,.047,.108)
 }
 const riser=(x,z,y,h)=>{
  B(silver,tube,x,y+.096,z,1.258,.214,1.271);
  rod(steel,0x9e9f98,[x,y+.163,z],[x,h-.171,z],.321,.392,12);
  rod(steel,0x696c6f,[x,h-.324,z],[x,h-.081,z],.426,.454,12);
  rod(silver,0xbfc2b6,[x,h-.099,z],[x,h+.042,z],.573,.12,12)
 };
 for(const v of [1.327,17.11])riser(4.36,v,track,11.494);
 for(const v of [-22.441,-8.768])riser(-17.287,v,track,11.172);
 for(const u of [7.704,18.46])riser(u,-38.966,mac,5.167);
 // A black open screen encloses the air-handling units. Its paired
 // layers of square rails reveal the plant behind in an oblique view.
 for(const v of [-4.374,-.087,3.685,7.912,14.45]){
  for(const x of [-17.101,-15.014])roofPlant(F,x,v,1.953,3.363,roof,7.621)
 }
 redLine(F,-18.982,-5.087,-18.982,16.531,6.275,.727,.623);
 for(let v of [-4.374,-.087,3.685,7.912,14.45])redLine(F,-19.207,v,-17.43,v,6.682,.676,.537);
 const screenPos=[[-19.61,-6.666],[-19.61,18.972],[-12.501,18.972]];
 for(let i=0;i<2;i++){
  const f=line(screenPos[i],screenPos[i+1]),N=max(2,round(f.w/1.176));
  for(let j=0;j<17;j++)f.B(steel,0x393b42,f.w*.5,roof+.531+j*.261,-.021,f.w+.143,.116,.111);
  for(let j=0;j<=N;j++){
   f.B(steel,0x43434b,f.w*j/N,7.876,-.151,.122,4.879,.157);
   if(j%4===1)f.rod(steel,0x565658,[f.w*j/N,10.144,-.195],[f.w*j/N,5.487,-1.053],.052,.052,4)
  }
  f.B(silver,0x4f4f54,f.w*.5,10.239,-.073,f.w+.182,.139,.322)
 }
 for(const i of [0,1,2,4,5,6,7,8,9,10,11]){
  const f=faces[i],high=[4,5,6].includes(i)?4.716:parapet;
  const low=[4,5,6].includes(i)?mac:roof;
  f.B(folds,0x868a89,f.w*.5,(high+low)*.5,-.102,f.w+.093,high-low+.073,.156,0,.837,2.273)
 }
 B(folds,0x9a9a97,-6.663,4.518,-36.455,.279,1.974,14.494);
 // East elevation. Perforated vertical blades stand forward of an
 // actual recess, leaving clear oblique sight lines into the courts.
 const east=F.local(21.371,36.973,-.5*PI),len=58.413;
 const glassBase=-3.546,sunTop=-.434,deck=-3.836;
 const weave=canvas(256,256,(ctx,w,h)=>{
  ctx.fillStyle='#c9cbcc';ctx.fillRect(0,0,w,h);
  for(let i=-1;i<=16;i++)for(let j=0;j<16;j++){
   const x=16*i+8+(j%2)*8,y=16*j+8;
   ctx.fillStyle='#f3f4f4';ctx.beginPath();ctx.arc(x,y+1.71,5.54,0,2*PI);ctx.fill();
   ctx.fillStyle='#343639';ctx.beginPath();ctx.arc(x,y,5.365,0,2*PI);ctx.fill();
   ctx.fillStyle='#17181a';ctx.beginPath();ctx.arc(x,y-.77,4.626,0,2*PI);ctx.fill()
  }
 });
 const punch=std('punched steel blades',{map:weave,normalMap:reliefMap(weave,.727),normalScale:new T.Vector2(.352,.352),metalness:.466,roughness:.391});
 darkWall(east,0,len,-6.623,glassBase,.531,.671);
 east.B(cmu,oxide,len*.5,glassBase-.043,.309,len,.104,.712,0,.786,3.201);
 // Special double doors align with the high landing of the long ramp.
 const door=43.129;
 for(let [l,r,n]of [[.052,door-1.117,29],[door+1.084,len,10]])glazed(east,l,r,glassBase,sunTop+.049,n,.374,{thick:true});
 recessed(east,door-1.129,door+1.099,deck+.026,-1.246,.41,wallglass);
 glazed(east,door-1.131,door+1.11,-1.261,sunTop,2,.344);
 east.B(steel,0xb7b7b0,len*.5,sunTop+.021,.993,len,.182,1.942);
 east.B(folds,0x777773,len*.5,4.378,.892,len,.221,2.189,0,.77,2.163);
 east.B(steel,0x737676,len*.5,4.668,1.935,len,.102,.246);
 for(let j=0;j<19;j++){
  const l=j*len/19,r=l+len/19,edge=(j===12||j===13||j===15);
  const split=pick([1,2,3]);
  darkWall(east,l,r,sunTop,4.625,1.958,.263);
  for(let k=0;k<split;k++){
   const x=l+(k+.5)*(r-l)/split;
   const c=pick([0x808283,0x7a8085,0x787c80,0x777979,0x9b9d9b]);
   east.panel(cmu,c,x-(r-l)/split*.496,x+(r-l)/split*.496,sunTop+.021,4.611,1.979,3.217)
  }
  if(!edge){
   east.B(steel,0x484d52,l,2.098,1.961,.104,5.037,.207)
  }
 }
 for(let i=0;i<=38;i++){
  const u=i*len/38;
  if(abs(u-door)<1.237)continue;
  const angle=-.237;
  east.B(punch,i%3?0xa3a8a7:0xb7b6ae,u,(sunTop+deck+.173)*.5,1.214,.056,sunTop-deck-.172,1.371,0,.807,.171,angle);
  east.B(steel,0x989c9d,u+.161,(sunTop+deck+.197)*.5,1.878,.076,sunTop-deck-.181,.063);
  east.rod(silver,tube,[u+.117,deck-.133,1.694],[u+.117,deck+.36,1.694],.055,.042,7);
  if(i%3===1){
   east.B(lightPanel,0xd4c9ad,u-.17,-2.093,.654,.021,2.763,.136);
   east.B(steel,0x636869,u-.147,-2.091,.682,.021,2.791,.074)
  }
  east.B(steel,0x8d8e8b,u,sunTop-.079,1.196,.039,.031,1.48)
 }
 for(const [z,Z] of [[-21.48,-21.132],[36.766,37.183]])B(cmu,oxide,22.198,-.437,(z+Z)*.5,2.276,10.121,Z-z,0,.709,3.204);
 // Three half-visible courts. Graphics are drawn on a material in metres,
 // with separated glass, white trusses and hanging basket frames.
 const maple=canvas(1024,1024,(ctx,w,h)=>{
  ctx.fillStyle='#b08760';ctx.fillRect(0,0,w,h);
  for(let i=0;i<64;i++)for(let j=-1;j<3;j++){
   const x=(j+(i%4)*.251)*(w/3),y=16*i;
   const k=floor(rand()*32);
   ctx.fillStyle='rgb('+(205+k)+','+(167+k)+','+(114+k)+')';ctx.fillRect(x,y,w/3-.691,15.577);
   for(let r=0;r<7;r++){
    ctx.fillStyle=r%2?'#d5985e26':'#e1c79728';ctx.fillRect(x+rand()*228,y+15*rand(),25+81*rand(),.35+rand())
   }
  }
 });
 const timber=std('maple gym floor',{map:maple,roughness:.206,emissive:0xda9968,emissiveIntensity:.118});
 const level=-3.694;
 const whitepaint=0xe7e2d7;
 B(timber,0xe2e2d5,4.449,level-.052,7.497,34.606,.104,59.339,0,.828,4.94);
 B(interior,whitepaint,-12.031,.556,7.761,.493,9.482,58.983);
 for(const V of [-21.657,37.001]){
  B(interior,whitepaint,5.199,.551,V,34.884,9.879,.254);
  B(interior,clay,4.19,level+1.256,V-(V<0?-1:1)*.146,22.977,2.414,.107)
 }
 for(const s of [-1,1]){
  B(paint,whitepaint,4.621+s*14.823,.498,7.701,3.714,.529,58.991);
  B(paint,0x9c3535,4.621+s*14.823,.783,7.701,3.608,.081,58.791);
  const w=F.local(4.62+s*12.952,7.656,-s*PI*.5);
  pipeRail(w,-29.415,29.163,.741,.007,1.139,2.654,0x4f5454)
 }
 for(const V of [-10.239,7.499,25.021]){
  const c=F.local(4.441,V);
  for(const s of [-1,1]){
   c.B(interior,0xb73833,-16.136,level+1.323,s*3.114,.19,2.572,6.202);
   c.B(paint,0x87312b,0,level+.01,s*7.433,28.285,.012,.067);
   c.B(paint,0x773932,s*14.103,level+.011,0,.067,.012,14.974);
   c.B(paint,0x922c25,s*11.176,level+.013,0,.074,.012,4.338);
   for(let t of [-1,1])c.B(paint,0x853932,s*12.575,level+.013,t*2.159,2.966,.012,.061);
   const basket=c.local(s*12.926,0,-s*PI*.5);
   basket.B(steel,0x343a3e,0,1.696,0,.16,4.482,.171);
   basket.B(steel,0x343a3e,0,1.024,-.871,.114,.11,1.897);
   for(let p of [-1,1])basket.rod(steel,0x353739,[0,1.036,-1.642],[p*.702,.103,.091],.034,.034,5);
   for(let v of [-.659,.374])basket.B(steel,0x414241,0,v,.064,1.791,.078,.072);
   for(let X of [-.863,.863])basket.B(steel,0x444440,X,-.139,.064,.073,1.094,.073);
   basket.panel(wallglass,0xb9cac6,-.853,.853,-.616,.333,.075);
   basket.B(steel,0xbe3c25,0,-.619,.184,.218,.081,.231);
   for(let j=0;j<12;j++){
    const pt=(i,r=.231,y=-.647)=>[r*cos(i*PI/6),y,.478+r*sin(i*PI/6)];
    basket.rod(steel,0xce482b,pt(j),pt(j+1),.014,.014,4);
    basket.rod(paint,0xebe5db,pt(j),pt(j+1,.141,-1.032),.006,.007,3)
   }
  }
  c.B(paint,0x87332b,0,level+.011,0,.068,.01,14.936);
  for(let j=0;j<32;j++){
   const P=i=>[1.832*cos(i*PI/16),level+.018,1.832*sin(i*PI/16)];
   c.rod(paint,0x9e3430,P(j),P(j+1),.026,.026,3);
  }
 }
 for(let k=0;k<11;k++){
  const z=-19.502+5.477*k;
  for(let y of [4.751,6.052])B(interior,whitepaint,5.116,y,z,33.001,.167,.158);
  for(let j=0;j<12;j++){
   const x=-11.116+2.636*j;
   rod(interior,whitepaint,[x,j%2===0?4.771:6.041,z],[x+2.647,j%2===0?6.041:4.771,z],.063,.072,4)
  }
  for(let j=0;j<5;j++)B(lightPanel,0xf2e2cb,-8.321+j*6.197,4.571,z,2.651,.096,.324)
 }
}
