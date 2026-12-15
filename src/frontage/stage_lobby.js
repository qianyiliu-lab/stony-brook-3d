// The atrium connects the plaza, the separate exterior stair and the upper
// rear entrances. Interior stairs are reconstructed, not a circulation survey.
{
 const beige=0xc0b7a7,lintel=0xd3c5af,rail=0x846b4c,shadow=0x392e29,black=0x261f21;
 const stepMat=honed;
 function wallB(x,v,w,d){
  block(clay,0xfde9d6,x,1.51,v,w,11.82,d,0,0,5,.78);
  collision(x,v,w,d)
 }
 // Floor infill follows the two glazing returns, without projecting outside.
 for(let [x,z,w,d] of [[Um,-57.961,27.82,7.03],[30.775,-53.596,18.668,1.71]]){
  block(limestone,0x574d43,x,floor0-.119,z,w,.236,d,0,0,1,.74);
  const s=9*.229,a=x-w*.5,b=z+d*.5,h=floor0+.001;
  quad(quarry,[a,h,b],[a+w,h,b],[a+w,h,b-d],[a,h,b-d],0x75645c,s,[(a-33.548)/s,-(b+56.674)/s]);
 }
 for(let q of [-56.67,-58.86]){
   block(limestone,0xdacbb3,Um,floor0+.002,q,27.549,.007,.507,0,.0025);
   for(let j=0;j<17;j++)block(iron,0x554438,Um+(j-8)*1.603,floor0+.006,q,.006,.001,.508)
 }
 for(let q of [21.24,26.315,34.825,39.234]){
   block(limestone,0xdacbb3,q,floor0+.004,-55.973,.508,.007,6.441,0,.0025);
   for(let j=0;j<4;j++)block(iron,0x4b4032,q,floor0+.008,-53.98-j*1.56,.508,.001,.005)
 }
 block(velvet,0x41272a,30.52,floor0+.01,-53.624,4.192,.016,1.655);
 block(brass,0x8c7961,30.52,floor0+.017,-54.42,4.122,.015,.029);
 block(paint,0x796c57,Um,6.934,-57.924,27.88,.256,7.02);
 for(let k=-6;k<=6;k++){
  block(iron,0x49382a,Um+k*2.033,6.782,-57.844,.052,.065,6.918);
  for(let v of [-55.75,-58.11,-60.16]){
   block(iron,0x49382a,Um+k*2.033,6.706,v,.248,.145,.248);
   block(bulb,0xfdf4d8,Um+k*2.033,6.636,v,.193,.029,.194)
  }
 }
 for(let f of [-1,1]){
  let x=Um+13.747*f;
  wallB(x,-57.942,.243,7.119);
  wallB(Um+f*12.342,-54.546,2.91,.202);
  block(wood,0x604131,x-f*.16,-3.446,-56.84,.162,1.449,4.658);
  block(brass,0x947252,x-f*.16,-2.701,-56.84,.168,.045,4.658);
 }
 collision(21.45,-53.61,.154,1.834);collision(40.1,-53.61,.154,1.834);
 collision(18.87,-54.43,5.25,.154);collision(42.13,-54.43,4.12,.154);
 collision(25.437,-52.75,7.948,.151);collision(35.823,-52.75,8.562,.151);
 for(let f of [-1,1])collision(30.5+f*1.115,-53.27,.117,1.15);
 for(let v of [-51.892,-49.489])collision(17.035,v,7.822,.235);
 collision(23.38,-49.482,5.42,.229);collision(25.986,-50.841,.284,2.433);
 collision(17.68,-47.453,1.846,1.615,.04);
 collision(16.298,-48.656,1.231,.619);
 collision(23.717,-48.44,4.301,.239,0,-4.253,-1.42);
 // Balustrades on the stepped garden side of the upper gallery. Their
 // collision starts at deck height so the undercroft remains traversable.
 for(const [u,v,w,d] of [[39.483,-34.495,.098,13.36],[44.042,-3.247,.098,49.14],
   [45.281,-41.176,11.596,.098],[41.781,-27.814,4.60,.098]]){
   collision(u,v,w,d,0,.328,1.692)
 }
 // Stone stair and two return runs. Each handrail is a continuous swept rod.
 /* @stair */
 block(limestone,beige,Um,-2.721,-60.347,4.56,3.442,2.213);
 for(let f of [-1,1]){
  block(limestone,beige,Um+11.842*f,(back+floor0)/2-.125,-60.349,3.785,back-floor0+.25,2.217);
  for(let j=0;j<22;j++){
   let n=7.67/22,x=Um+(2.28+(j+.5)*n)*f,top=-1+(j+1)*(back+1)/22;
   block(stepMat,beige,x,(top+floor0)*.5-.092,-60.347,n+.003,top-floor0+.184,2.215,0,.006,1,.72);
   block(iron,0x5b4d45,x-f*(n*.5-.031),top+.005,-60.319,.031,.011,2.033);
   if(j%2===0)rod(iron,black,[x,top,-59.324],[x,top+.891,-59.324],.024)
  }
  rod(brass,rail,[Um+2.247*f,-.046,-59.324],[Um+9.994*f,back+.953,-59.324],.042);
  rod(brass,rail,[Um+9.993*f,back+.952,-59.324],[Um+13.535*f,back+.952,-59.324],.042);
  for(let j=0;j<9;j++)rod(iron,black,[Um+(10.08+j*.437)*f,back,-59.324],[Um+(10.08+j*.437)*f,back+.936,-59.324],.023);
  collision(Um+7.95*f,-59.225,11.275,.122);
  let x=Um+11.464*f;
  // Main entrances are left clear all the way into the auditorium.
  block(clay,0xffe8d6,x,5.98,houseBack,3.062,1.658,.279,0,0,5);
  block(clay,0xffe8d6,x+f*1.922,1.47,houseBack,.806,11.99,.279,0,0,5);
  block(wood,0x64402d,x,back+2.573,houseBack+.134,3.123,.23,.279);
  for(let k of [-1,1]){
   block(wood,0x67422b,x+k*1.403,back+1.244,houseBack+.036,.15,2.514,.321);
   block(brass,0x8c755d,x+k*1.328,back+1.164,houseBack+.18,.019,2.316,.056);
   collision(x+k*1.46,houseBack,.242,.366)
  }
  doorLabel(x,back+2.604,houseBack-.162,PI);
  textPanel('MAIN STAGE',x,back+2.879,houseBack+.175,2.188,.357,0,'#302625','#f9e6ca',.34)
 }
 block(clay,0xffe6d2,Um,1.38,houseBack,19.931,12.134,.377,0,0,5);
 collision(Um,houseBack,20.018,.406);
 /* @plaque */
 for(let f of [-1,1]){
  block(wood,0x51372b,Um+f*7.96,-3.881,-59.177,11.254,.55,.143);
  block(wood,0x664237,Um+f*7.96,-2.409,-59.177,11.254,.101,.143)
 }
 // Mezzanine over the ticket office, with a view of the public stair.
 block(limestone,lintel,23.824,-1.174,-56.001,4.178,.348,6.494);
 for(let x of [21.811,25.85]){
  block(limestone,lintel,x,-.605,-56.001,.196,.968,6.494);
  block(brass,rail,x,-.09,-56.001,.236,.065,6.505);
  collision(x,-56.015,.232,6.352,0,-1.16,.023)
 }
 collision(23.843,-52.777,4.258,.256,0,-1.29,1.13);
 collision(23.848,-59.187,4.19,.276,0,-1.29,1.18);
 // Ticket and coat check counters under the west and east galleries.
 for(let f of [-1,1]){
  let x=Um+f*9.285,w=5.479,v=-57.988;
  block(wood,0x674632,x,-3.639,v,w,1.071,.744,0,.017);
  block(wood,0x724836,x,-3.963,v+.391,w-.082,.351,.079);
  block(limestone,0xb9aa92,x,-3.084,v,w+.195,.103,.932,0,.022);
  for(let i=-15;i<=15;i++)block(wood,0x936343,x+i*.17,-3.541,v+.378,.073,.867,.054);
  collision(x,v,w,.989);
  for(let k=-1;k<=1;k++){
   let q=x+k*1.77;
   if(f===-1){
    block(pane,0x84959d,q,-2.344,v,1.769,1.099,.015);
    block(iron,0x302923,q-.884,-2.376,v,.047,1.417,.082);
    block(iron,0x17181b,q,-2.909,v-.131,.482,.282,.06,0,.014);
    block(iron,0x282d31,q,-3.021,v-.159,.287,.086,.162);
    block(brass,0x9b7951,q,-3.022,v+.199,.268,.024,.066);
    block(wood,0x84533b,q,-1.597,v,1.78,.481,.384);
    textPanel(String(k+2),q,-1.608,v+.201,.266,.364,0,'#4c3022','#edd9ba')
   }else{
    block(wood,0x6d462d,q,-2.763,v,.262,.57,.079);
    for(let j=0;j<4;j++)block(paint,0xd5c7a1,q-.103+.048*j,-2.764,v+.046,.031,.427,.016)
   }
  }
  block(wood,0x49291e,x,-1.611,v-.37,w+.27,.738,.618,0,.037);
  textPanel(f<0?'T I C K E T S':'C O A T S',x,-1.638,v+.314,w,.695,0,'#291d19','#f8e9d3',.19);
 }
 for(let x of [17.09,27.349,33.83,43.94]){
  block(iron,0x262125,x,-2.155,-58.999,.19,.688,.153);
  block(amber,0xffe1bf,x,-1.852,-58.947,.235,.142,.202);
 }
 for(let x of [19.69,41.82]){
  let z=-55.378;
  block(iron,0x3a3030,x,-3.849,z,2.73,.132,.711,0,.026);
  block(felt,0x703736,x,-3.743,z,2.774,.125,.778,0,.046);
  for(let dx of [-1.11,1.11])block(iron,0x302723,x+dx,-3.998,z,.093,.357,.644);
  collision(x,z,2.83,.766)
 }
 actor(26.23,-56.624,floor0,undefined,-2.34,'phone',4);
 actor(41.46,-56.921,floor0,undefined,2.48,'talk',8);
 actor(42.079,-56.648,floor0,undefined,-.92,'talk',3);
 actor(41.41,-55.369,floor0,floor0+.488,.19,'read',6)
}
