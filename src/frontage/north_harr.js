// W. Averell Harriman Hall. Hip planes fitted separately, retaining the
// measured difference in slope between the north/south and end hips.
// Windows and the projecting glass vestibule follow the southwest photo.
{
 const F=start('W. Averell Harriman Hall',60912004,.1594970531);
 const {B,lid,rim,rod}=F;
 const walls=rgb(2.286,2.282,2.319),reddish=rgb(2.038,1.924,1.819),darkBrick=rgb(1.593,1.763,1.781);
 const trim=0xd2d2c6,frame=0xbdbdb6,pipe=0x6b5549,edge=rgb(3.41,3.83,4.261);
 const L=-23.484,E=54.351,V=-5.034,S=14.659,base=-2.937,eaves=9.285;
 const porch={L:-23.883,E:-5.897,V:14.629,S:18.796};
 // Backing cores never extend into the window recesses.
 B(brick,darkBrick,15.414,2.236,4.815,75.911,13.257,17.411,0,.685,5);
 B(brick,darkBrick,-19.813,2.377,-21.195,12.883,12.409,29.698,0,.638,5);
 const zinc=std('weathered zinc standing seams',{metalness:.324,roughness:.481});
 const roofHue=0x888e8b;
 const l=-23.989,r=54.809,n=-5.484,s=15.159,p=-13.193,q=44.013,z=4.857,t=12.8148;
 const A=[l,eaves,n],C=[r,eaves,n],G=[r,eaves,s],J=[l,eaves,s],P=[p,t,z],U=[q,t,z];
 for(let corners of [[A,C,U,P],[C,G,U],[G,J,P,U],[J,A,P]])facet(F,zinc,roofHue,corners,6.147);
 for(let pair of [[A,P],[C,U],[G,U],[J,P],[P,U]])rod(zinc,0x939a98,...pair,.068,.066,6);
 // Standing seams remain visible close to the roof but use only one
 // double strip per run. The eaves have a return, fascia and gutter.
 function hem(a,b,d=.022){
  const [x,y,z]=a,[u,h,v]=b;
  if(hypot(x-u,y-h,z-v)<.104)return;
  const phi=atan2(v-z,u-x),dx=d*sin(phi),dz=-d*cos(phi);
  facet(F,zinc,0x767d79,[[x-dx,y+.006,z-dz],[u-dx,h+.006,v-dz],[u,h+.035,v],[x,y+.035,z]]);
  facet(F,zinc,0x9b9f99,[[x,y+.035,z],[u,h+.035,v],[u+dx,h+.006,v+dz],[x+dx,y+.006,z+dz]])
 }
 for(let i=1;i<149;i++){
  const x=l+(r-l)*i/149,k=min(1,(x-l)/(p-l),(r-x)/(r-q));
  for(let v of [n,s])hem([x,eaves,v],[x,eaves+k*(t-eaves),v+k*(z-v)])
 }
 for(let j=1;j<40;j++){
  const v=n+(s-n)*j/40,k=min(1,(v-n)/(z-n),(s-v)/(s-z));
  for(let [x,X]of [[l,p],[r,q]])hem([x,eaves,v],[x+k*(X-x),eaves+k*(t-eaves),v])
 }
 const out=[[l,n],[l,s],[r,s],[r,n]];
 rim(out,eaves-.077,.166,.161,0xaaa9a0,zinc);
 rim(out,eaves-.208,.103,.137,0xebe8dc,steel);
 B(precast,edge,(l+r)/2,eaves-.177,(n+s)/2,r-l-.074,.241,s-n-.096,0,.776,5);
 B(steel,0x817c73,-14.864,10.273,-2.637,4.117,1.819,5.311);
 B(zinc,0x949593,-14.867,11.207,-2.638,4.276,.095,5.454);
 B(steel,0x777673,-14.866,11.269,-.111,4.391,.119,.147);
 // Fine grilles distinguish sash units from wall louvers. The mounting
 // brackets, backing insert and drain are real profiles at street level.
 const screenMap=canvas(256,128,(ctx,w,h)=>{
  ctx.fillStyle='#424849';ctx.fillRect(0,0,w,h);
  for(let j=0;j<=18;j++){
   ctx.fillStyle=j%4?'#696960':'#a7a99e';ctx.fillRect(j*14.22,0,2.147,h)
  }
  for(let i=0;i<14;i++){
   ctx.fillStyle='#95978e';ctx.fillRect(0,i*9.144,w,2.451);
   ctx.fillStyle='#282b29';ctx.fillRect(0,i*9.144+2.767,w,1.882)
  }
  ctx.fillStyle='#b4b6af';ctx.fillRect(0,0,w,4);ctx.fillRect(0,h-4,w,4)
 });
 const screen=std('casement heat exchanger',{map:screenMap,normalMap:reliefMap(screenMap,.83),normalScale:new T.Vector2(.491,.593),metalness:.271,roughness:.566});
 function cooler(f,x,y,large,west=false){
  const p=f.local(x,0),W=large?.846:.678,H=large?.493:.407,D=large?.564:.503;
  const colour=pick([0xb3b4ab,0xbdc0bf,0xadb3af,0xccc6b8,0xbdbeae]);
  p.B(steel,colour,0,y,D*.5-.089,W,H,D+.081);
  p.B(steel,0xd4d2ca,0,y+H*.5-.002,D*.5-.064,W+.041,.034,D+.056);
  p.decal(screen,0xd2d2c9,-W*.458,W*.458,y-H*.426,y+H*.429,D-.044);
  for(let sign of [-1,1]){
   const side=p.local(sign*W*.5,0,-sign*PI*.5);
   side.decal(screen,0xbfc1b8,...(sign>0?[-D+.153,-.043]:[.043,D-.153]),y-H*.313,y+H*.341,.009);
   const q=W*.427*sign;
   if(!west||large){
    p.B(steel,0x686b66,q,y-H*.5-.033,D*.321,.036,.039,D-.014);
    p.rod(steel,0x817c71,[q,y-H*.5-.47,.048],[q,y-H*.5-.032,D*.714],.022,.022,4)
   }
  }
  if(large&&rand()<.347){
   p.rod(paint,0x6e6257,[W*.42,y-.106,.012],[W*.46,y-.52,.043],.013,.013,4)
  }
 }
 const acSouth=[
  '0000001001001011011111',
  '0011101101111110001110',
  '0101001011011110101011'
 ];
 function side(f,w,n,options={}){
  const {B,panel,slab}=f;
  const {pitch=(w-.838)/n,start=(w-(n-1)*pitch)/2,south=false,east=false,west=false,wing=false,short=false,long=false}=options;
  const top=wing?8.826:9.126;
  const color=wing?reddish:walls;
  let last=0;
  for(let i=0;i<n;i++){
   const x=start+i*pitch,width=wing?1.379:1.456,l=x-width*.5,r=x+width*.5;
   const c=tint(color,.968+.064*rand());
   slab(brick,c,last-.018,l+.008,-4.536,top+.035,.008,.691);
   let b=-4.532;
   const first=south&&x<17.801||west?1:0;
   for(let j=first;j<3;j++){
    const h=-1.791+j*3.684,t=h+(wing?2.147:2.238);
    slab(brick,c,l-.019,r+.019,b,h+.016,.002,.688);
    windowBay(f,l,r,h,t,.022,1,{inset:.165,edge:.065,lip:false,cross:h+1.22,color:frame,frameDepth:false,blind:.504,lit:.126,m:south?skyglass:glass});
    B(precast,edge,x,h-.042,-.047,width+.193,.091,.316,0,.807,5);
    B(steel,0xa9a89e,x,h+.015,-.071,width-.037,.024,.209);
    panel(steel,trim,l+.059,r-.059,h+.663,h+.718,-.108);
    panel(damp,0x988377,l-.045,r+.046,t,t+.042,.013,2.048);
    const unit=south?acSouth[j][i]==='1':rand()<(wing?.273:east?.463:.382);
    if(unit){
     const high=j===1&&!east||(!south&&rand()<.258);
     const Y=h+(high?1.779:.655);
     cooler(f,x+(rand()-.5)*.223,Y,rand()>.443,!long)
    }
    if((i+j)%4===1)f.decal(damp,0x9c533e,l-.111,r+.094,h-.78,h-.091,.015,[.194,.225,.561,.673]);
    b=t-.014
   }
   slab(brick,c,l-.02,r+.02,b,top+.017,.005,.686);
   if(!short&&i%4===1){
    const u=x+.504*pitch;
    B(steel,pipe,u,2.728,.079,.119,top+3.011,.156);
    for(let j=0;j<=4;j++)B(steel,0x54433b,u,-2.143+j*2.541,.12,.22,.044,.123);
    f.rod(steel,pipe,[u,-2.616,.082],[u,-2.817,.394],.067,.068,6);
    f.rod(steel,pipe,[u,top-.024,.071],[u,top+.132,.369],.074,.083,6)
   }
   last=r-.009
  }
  if(last<w-.01)slab(brick,color,last,w+.015,-4.567,top+.027,0,.688);
  slab(precast,shade,0,w,-4.572,-2.724,.056,.352,.663);
  if(wing)slab(precast,pale,-.007,w+.006,top-.132,top+.114,.133,.362)
 }
 const street=F.local(L,S),north=F.local(E,V,PI);
 side(street,E-L,22,{start:5.626,pitch:3.33,south:true,long:true});
 side(north,E+12.48,20,{start:2.352,pitch:3.269,long:true});
 side(F.local(E,S,-PI*.5),S-V,6,{east:true});
 side(F.local(L,V,PI*.5),S-V,6,{west:true});
 // Historically attached three-storey north wing connects into the
 // existing Physics bridge. Keep a narrow cap over the joint.
 const wing=[[-27.22,-37.181],[-27.22,V],[-12.674,V],[-12.674,-37.181]];
 lid(wing,8.848,rgb(1.107,1.144,1.206));
 rim(wing,8.941,.24,.19,0x8f8578);
 side(F.local(-27.219,-37.181,PI*.5),32.155,9,{wing:true});
 side(F.local(-12.673,V,-PI*.5),32.155,9,{wing:true});
 B(brick,reddish,-19.95,2.516,-36.912,14.584,12.713,.643,0,.811,5);
 B(brick,reddish,-25.247,5.321,V-.266,3.917,7.001,.569,0,.808,5);
 B(steel,0x686558,-19.949,8.798,-37.169,14.762,.174,.391);
 for(let i=0;i<4;i++){
  const v=-31.784+i*6.719;
  B(steel,0x5a5751,-17.129,8.998,v,.433,.266,.613);
  rod(steel,0x716d65,[-17.138,9.073,v],[-17.135,9.318,v],.114,.126,7)
 }
 // Auditorium wing with an offset higher roof inside the perimeter curb.
 const outer=[[-43.029,-5.524],[-43.029,17.833],[-23.384,17.833],[-23.384,-5.524]];
 B(brick,darkBrick,-33.217,-1.469,6.153,19.617,5.801,23.352,0,.793,5);
 lid(outer,1.451,rgb(1.071,1.115,1.146));rim(outer,1.489,.169,.231,0xa69f94);
 const cap=[[-39.87,-.115],[-39.87,17.763],[-26.378,17.763],[-26.378,-.115]];
 B(brick,darkBrick,-33.124,1.809,8.828,13.492,1.014,17.882,0,.757,5);
 lid(cap,2.327,rgb(1.229,1.297,1.326));rim(cap,2.371,.151,.183,0xa39e97);
 for(let i=0;i<5;i++){
  const x=-41.693+i*4.165;
  B(steel,pipe,x,-.871,17.864,.147,4.929,.129)
 }
 const sideDoor=F.local(-43.049,4.551,PI*.5);
 sideDoor.B(steel,0x4f514e,0,-2.154,.019,2.938,2.713,.127);
 for(let j of [-1,1]){
  sideDoor.B(steel,0x827d71,j*.691,-2.149,.086,1.341,2.605,.096);
  sideDoor.B(steel,0x999689,j*.113,-2.25,.187,.057,.312,.052)
 }
 // Cast-metal identification between the two lower sash courses.
 cast(F,'W. AVERELL',48.439,1.434,S+.041,2.418,.293,0x4d4943,.081);
 cast(F,'HARRIMAN HALL',49.379,.982,S+.043,4.665,.411,0x454444,.082);
 B(brick,reddish,14.826,8.323,4.326,76.089,.809,18.731,0,.711,5);
 // Six bays at the southwest entrance. Integral glazing, shallow lintel,
 // narrow lower mullions and a pair of metal panic bars inside the door.
 const hall=F.local(porch.L,porch.S),w=porch.E-porch.L,pitch=w/6;
 const doorU=porch.L+pitch*1.5;
 for(let i=0;i<=6;i++){
  const x=i*pitch;
  hall.B(precast,white,x,-.887,-.165,.328,4.227,.562,.021,.845,5);
  hall.B(precast,shade,x,base+.066,-.151,.349,.197,.566,0,.694,5);
  if(i===6)continue;
  const a=x+.15,b=x+pitch-.15,c=x+pitch*.5;
  if(i===1){
   recessed(hall,a+.386,b-.386,base+.026,-.391,-.069);
   for(let sign of [-1,1]){
    const x=sign<0?a:b-.423;
    windowBay(hall,x,x+.42,base+.044,-.365,-.071,1,{inset:.061,blind:0,lit:true,m:wallglass,edge:.041,color:trim})
   }
  }else{
   windowBay(hall,a,b,base+.163,-.364,-.078,2,{edge:.066,inset:.051,color:trim,frameDepth:true,m:wallglass,blind:.172,lit:true,rear:2.447,base:base+.279});
   if(i===0)for(let j of [-1,1]){
    hall.B(steel,0x35494d,c+j*.401,base+.739,-.781,.674,1.469,.713);
    hall.B(steel,0x586a79,c+j*.401,base+1.386,-.39,.513,.144,.193)
   }
   if(i===4||i===5)cooler(hall,c,base+.561,true)
  }
  windowBay(hall,a,b,-.396,1.041,-.078,2,{edge:.069,inset:.051,color:trim,frameDepth:true,m:wallglass,blind:.073,lit:false,rear:2.154});
  hall.B(steel,trim,c,-.369,-.015,pitch-.287,.076,.154);
  hall.B(precast,pale,c,base+.038,-.122,pitch-.293,i===1?.043:.209,.326,0,.75,5)
 }
 B(precast,shade,-14.891,1.082,16.841,18.037,.211,4.384,0,.633,5);
 B(steel,0xc6c8c4,-14.881,1.209,16.881,18.426,.147,4.818);
 B(steel,0x989790,-14.881,1.279,16.867,18.409,.055,4.767);
 B(precast,edge,-14.881,1.369,16.889,18.499,.141,4.951,.017,.817,5);
 B(roofmem,rgb(1.781,1.79,1.87),-14.889,1.428,16.888,18.173,.123,4.746,0,.795,5);
 B(brick,darkBrick,porch.L-.048,-.684,16.893,.288,4.283,4.257,0,.741,5);
 B(precast,pale,porch.E,-.873,16.805,.246,4.208,4.183,0,.811,5);
 const ret=F.local(porch.E,18.634,-PI/2);
 windowBay(ret,.05,3.763,base+.141,1.023,.422,3,{color:trim,edge:.069,inset:.089,blind:.084,m:glass,lit:.313,cross:-.346});
 // Level threshold joined to a shallow ramp. The surrounding grid
 // undulates by up to 0.20 m, so the apron eases into local grade.
 const pad=(x,z)=>{
  const ground=F.at(x,z)+.088;
  const slope=.5+.5*sin(PI*min(.5,max(-.5,(z-23.161)/5.124)));
  return max(ground,(1-slope)*(base+.059)+slope*ground)
 };
 flagstone(F,-23.813,-6.332,18.597,21.418,{step:.736,m:flags,level:pad,c:0xd2cfca,scale:6.172});
 flagstone(F,-22.023,-10.726,21.403,26.274,{step:.732,m:flags,level:pad,c:0xebe7db,scale:5.421});
 walkHeight(F,-23.819,-6.329,18.598,21.419,pad);
 walkHeight(F,-22.032,-10.718,21.415,26.278,pad);
 B(precast,shade,-14.992,-3.213,20.034,17.573,.632,2.869,0,.686,5);
 // Close both edges of the ramp below the sloping finish.
 for(let x of [-21.994,-10.764]){
  for(let k=0;k<12;k++){
   const v=21.404+k*.406,t=v+.406,y=pad(x,v),h=pad(x,t);
   const side=F.local(x,0,x<-20?PI/2:-PI/2);
   const sign=x<-20?1:-1,L=sign*(sign>0?v:t),R=sign*(sign>0?t:v);
   side.quad(precast,shade,[L,-3.646,.019],[R,-3.646,.019],[R,(sign>0?h:y)-.005,.019],[L,(sign>0?y:h)-.005,.019],5);
   side.rod(precast,pale,[L,(sign>0?y:h)-.027,.008],[R,(sign>0?h:y)-.027,.008],.039,.039,5)
  }
 }
 const rail=0x8d9391;
 for(let x of [doorU-1.291,doorU+1.288,doorU+4.488]){
  banister(F,x,19.518,24.102,base+.054,pad(x,24.102),rail,.897,false,1.459);
  for(let v of [19.52,24.1]){
   const h=pad(x,v);
   rod(silver,rail,[x,h+.706,v],[x,h+.891,v],.021,.021,6)
  }
 }
 rack(F,-23.406,-21.231,19.75,base+.051,0x92928e);
 rack(F,-14.071,-11.743,19.641,base+.053,0x92928e);
 parkedCycle(F,-13.608,19.819,PI*.515,base+.05,0x395172);
 parkedCycle(F,-12.188,19.723,-PI*.483,base+.05,0x474944);
 // Enamel sign on two posts to the left of the entry. Depict the
 // observed colours and type without mapping the photograph to a mesh.
 const sign=F.local(-30.017,21.978,.479);
 const h=sign.at(0,0);
 sign.B(paint,0x132851,0,h+.961,0,1.573,1.173,.109,.023);
 for(let x of [-.74,.74])sign.B(steel,0x26376d,x,h+.782,.011,.077,1.527,.117);
 sign.rod(paint,0xb5333a,[0,h+1.317,.057],[0,h+1.317,.082],.09,.09,16);
 sign.rod(silver,trim,[-.057,h+1.389,.086],[.058,h+1.248,.086],.012,.012,4);
 cast(sign,'College of',0,h+1.047,.061,1.106,.171,0xf2eeea,.016);
 cast(sign,'Business',0,h+.763,.061,1.023,.178,0xedece9,.016);
 soil(F,-31.947,-23.946,18.139,24.771);
 shrubs(F,-34.571,-24.225,18.894,.876,.68);
 shrubs(F,-26.241,-24.611,20.177,.876,.731);
 shrubs(F,-8.263,-2.79,17.513,.758,.633);
 shrubs(F,-8.488,-6.11,19.487,.793,.692);
 shrubs(F,1.783,15.337,16.007,1.038,.546);
 mushroomLamp(F,3.38,19.886,3.687);
 mushroomLamp(F,49.997,18.771,3.812);
 const binY=F.at(-8.49,22.729);
 rod(steel,0x2b5f9b,[-8.49,binY,22.729],[-8.49,binY+.849,22.729],.312,.321,14);
 rod(steel,0x4574ac,[-8.49,binY+.847,22.729],[-8.49,binY+.952,22.729],.351,.289,14);
 rod(steel,0x152128,[-8.49,binY+.952,22.729],[-8.49,binY+.971,22.729],.239,.239,14);
 for(let j=0;j<14;j++){
  const t=j*PI/7;
  B(steel,0x224268,-8.49+.317*cos(t),binY+.461,22.729+.317*sin(t),.037,.771,.047,0,.797,1,t)
 }
 passThrough(F,-31.481,-5.376,18.218,24.891,[[-14.869,18.409,18.282,.626],[-30.017,21.978,1.572,.172,.479],
  [-22.41,19.75,2.026,.791],[-12.978,19.632,2.287,.817],[-8.49,22.729,.684,.684]]);
 finish()
}
