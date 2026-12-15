// Educational Communications Center. The university's 2025 north facade
// photograph fixes the split-level door and its four-plus-three slot pattern.
{
 const F=start('Educational Communications Center',835679665,.159623043),q=F.q;
 const {B,rod,lid}=F;
 const wall=rgb(1.309,1.886,2.088),dirt=0x533d2d,iron=0x333335;
 const weather=0xb7b5a6;
 function slot(f,u,b,t,w=.51){
  opening(f,u-w/2,u+w/2,b,t,.031,1,{recess:.092,vision:glass,brown:0x373739,divider:0,light:rand()<.099});
  f.B(silver,0x8b887c,u,b-.036,.012,w+.059,.077,.306);
  if(rand()<.226)f.panel(pleats,0x97918a,u-w*.472,u+w*.473,t-.818,t-.039,-.317,1.274)
 }
 function sign(f,x,z){
  const info=std('Tech Support Central marker',{roughness:.538,map:canvas(768,440,(ctx,w,h)=>{
   ctx.fillStyle='#11234c';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#efefea';ctx.beginPath();
   for(let [x,y]of [[51,90],[118,46],[118,70],[163,70],[163,107],[118,107],[118,135]])ctx.lineTo(x,y);
   ctx.fill();ctx.font='italic bold 108px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
   for(let [i,t] of ['Tech','Support','Central'].entries())ctx.fillText(t,w*.517,89+i*129)
  },false)});
  const y=f.at(x,z),J=f.local(x,z,-.29);
  for(let s of [-1,1])J.B(silver,0xbbbbb9,s*.573,y+.769,0,.054,1.696,.064);
  J.B(steel,0xb3b4b1,0,y+1.247,0,1.142,.672,.056);
  J.decal(info,0xf5f7ff,-.545,.545,y+.936,y+1.568,.036)
 }
 function north(f,w){
  const {slab,B,decal,rod}=f;
  const x=w-1.62,h=f.at(x,.841)+.063,z=-.052,head=h+2.271;
  const L=x-.971,Rt=x+.971;
  for(let [l,r]of [[-.035,L],[Rt,w+.049]]){
   slab(precast,gray,l,r,-1.137,1.497,.054,.381);
   f.panel(aggregate,weather,l,r,-1.016,1.517,.069,1.883);
   slab(brick,wall,l,r,1.493,head,.021,.349)
  }
  slab(brick,wall,-.036,w+.057,head,6.647,.023,.334);
  opening(f,L,Rt,h,head,z,2,{vision:wallglass,divider:0,brown:0x282828,back:2.396,recess:.063});
  for(let s of [-1,1]){
   B(silver,0xb4b5b3,x+s*.482,h+.991,z+.066,.757,.093,.087);
   B(steel,0x292927,x+s*.48,h+.062,z+.01,.961,.126,.084);
   rod(silver,0xbabcb6,[x+s*.104,h+.842,z+.117],[x+s*.104,h+1.091,z+.117],.025)
  }
  for(let [u,v,w,c]of [[-.45,1.363,.213,0xdbdacb],[.113,1.568,.214,0xededed],[.312,1.202,.119,0xb3b4ad]]){
   B(paint,c,x+u,h+v,z+.051,w,.302,.009);
   for(let j=0;j<5;j++)B(paint,0x777d7a,x+u,h+v+.081-j*.024,z+.057,w*.698,.009,.003)
  }
  B(paint,0x33446e,x+.167,h+1.138,z+.061,.168,.177,.021);
  rod(steel,0xdbb84d,[x+.561,h+1.616,z+.021],[x+.561,h+1.616,z+.045],.094,.094,11);
  const walkY=walk(f,x,-1.393,1.427,-.151,1.861,h,.795);
  B(steel,iron,w+.233,h+.52,1.227,.132,1.196,.137);
  f.B(paint,dirt,3.863,h-.022,.733,6.827,.123,1.48);
  f.B(precast,tan,3.814,h+.053,1.423,6.586,.133,.197,0,.806,5);
  for(let j=0;j<7;j++){
   let u=.357+rand()*5.515,v=.428+rand()*.746;
   rod(precast,shade,[u,h+.009,v],[u+.051,h+.077+rand()*.146,v],.217,.147,6)
  }
  sign(f,w-1.462,6.799)
 }
 for(let i=0;i<q.length;i++){
  const [f,w]=F.edge(i),{B,slab}=f;
  const high=i===0||i===3||i===6||i===7||i===8||i>=21;
  const roof=high?9.091:8.017;
  const low=i>=15&&i<=24?1.507:1.966,head=low+2.453;
  slab(precast,gray,-.093,w+.121,roof-1.387,roof,.065,.346);
  f.panel(aggregate,0xf2efe1,-.043,w+.035,roof-1.387,roof-.034,.087,3.248,[rand(),rand()]);
  slab(steel,0x767575,-.147,w+.147,roof-.041,roof+.071,.131,.413);
  if(i===19){north(f,w);continue}
  let openings=[];
  const line=(a,n,spacing=.941)=>{for(let j=0;j<n;j++)openings.push(a+j*spacing)};
  if(i===21){line(2.954,4);line(8.837,3)}
  else if(i===22){for(let v of [3.238,14.421,27.292,44.186,56.197])line(v,4)}
  else if(i===4){line(1.917,3);line(14.367,4);line(23.419,4)}
  else if(i===15){line(1.734,3);line(8.215,4);line(18.225,4)}
  else if(i===9||i===10||i===24)line(2.417,3);
  else if(i===7||i===17||i===25||i===5){line(2.166,3);line(9.312,3)}
  if(i===12||i===1||i===18){
   const x=w/2,h=f.at(x,1.113)+.075;
   slab(precast,gray,-.063,w+.092,-1.065,h,.032,.411);
   slab(brick,wall,-.077,w+.087,h+2.755,roof-1.356,.018,.419);
   for(let [l,r]of [[-.074,x-1.897],[x+1.897,w+.055]]){
    slab(precast,gray,l,r,h-.035,low,.042,.453);
    slab(brick,wall,l,r,low,h+2.801,.042,.414)
   }
   recessed(f,x-1.031,x+1.031,h,h+2.307,-.21);
   opening(f,x-1.879,x+1.871,h+2.307,h+2.771,-.142,4,{divider:0,brown:0x454441});
   for(let s of [-1,1])opening(f,x+s*1.459-.431,x+s*1.459+.431,h,h+2.331,-.156,1,{divider:h+.917,brown:0x474441});
   B(steel,0x373638,x,h+2.892,.502,4.271,.186,1.891);
   if(i===12){
    cast(f,'EDUCATIONAL COMMUNICATIONS CENTER',x,h+3.616,.096,6.684,.264,0xc5c2af,.051);
    walk(f,x,-2.31,2.31,-.291,6.511,h,1.538)
   }else apron(f,x,-1.691,1.691,-.297,4.728,h);
   continue
  }
  slab(precast,gray,-.074,w+.069,-1.68,low,.057,.388);
  f.panel(aggregate,weather,-.036,w+.042,-1.264,low,.068,2.581,[rand(),rand()]);
  slab(brick,wall,-.071,w+.064,head,roof-1.348,.023,.351);
  let u=-.037;
  for(let x of openings){
   if(x+.249>w)continue;
   slab(brick,wall,u,x-.241,low-.021,head+.014,.018,.354);
   slot(f,x,low+.005,head,.484);u=x+.239
  }
  slab(brick,wall,u,w+.048,low-.017,head+.022,.015,.346);
  if(i===21){
   B(steel,0x666964,1.534,4.074,.084,.079,.215,.216);
   B(paint,0xdae1e3,1.544,4.102,.194,.161,.161,.093);
   B(steel,0x53575a,w-.119,roof+.166,.116,.047,.49,.096);
   B(steel,0x746f6a,w-.118,roof+.399,.192,.427,.14,.337);
   B(glow,0xb2b1a1,w-.118,roof+.337,.243,.354,.04,.244);
   const floorY=f.at(w*.5,.469);
   B(paint,dirt,w/2,floorY+.063,.429,w-.157,.101,.832);
   B(precast,tan,w/2,floorY+.082,.893,w-.099,.174,.156,0,.82,5)
  }
  if([7,10,15].includes(i))shrubs(f,.559,w-.712,1.628,1.219,.446);
  for(let x=.015;x<w-1;x+=5.271){
   f.decal(damp,0xffffff,x,min(w,x+5.217),low-.57,low-.02,.078);
   f.decal(damp,0xf8f5ef,x,min(w,x+5.132),roof-1.354,roof-.074,.107)
  }
 }
 lid(q,7.732,rgb(2.762,2.781,2.851));
 for(let [x,z,w,d]of [[-15.068,1.141,14.233,62.886],[-14.869,36.854,16.168,9.644],
  [-7.689,21.813,18.78,17.627],[23.764,-5.149,15.202,11.623]]){
  B(precast,tan,x,8.194,z,w,1.194,d,0,.719,5);
  const edge=[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]];
  lid(edge,8.878,rgb(2.729,2.746,2.769));
  F.rim(edge,8.921,.124,.196,0xa4a19a)
 }
 for(let j=0;j<4;j++)roofPlant(F,-14.176,-.229+j*2.207,7.624,1.911,8.834,10.317);
 redLine(F,-15.993,-24.429,-15.993,-1.069,9.694,.967,.539);
 redLine(F,-20.411,-24.039,-8.987,-24.101,9.655,.876,.549);
 roofPlant(F,5.517,-12.125,2.293,2.604,7.694,8.779,false);
 finish()
}
