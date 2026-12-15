// Frey Hall. The hip roof and flat dormers belong to Old Chemistry.
// The offset auditorium wing uses a second local grid, rotated 9.27°.
{
 const F=start('Frey Hall and Old Chemistry',60911996,.15328),{B,rod,rim,lid}=F;
 const clay=rgb(2.329,1.883,1.763),warm=rgb(2.144,2.173,2.296),slip=rgb(2.443,2.427,2.459);
 const cream=rgb(3.57,5.551,5.776),joinery=0x464447;
 const oldDeck=-1.421,eave=10.344,lo=-24.113,hi=-3.633,N=-41.263,S=33.326;
 const newRoof=6.258,parapet=6.853;
 const c=0x686f73,lead=0x535b60;
 B(brick,warm,-13.881,4.114,-3.967,17.954,12.224,72.533,0,.779,5);
 hipped(F,-24.493,-3.223,-41.555,33.758,eave,13.872,shingles,0xd1d6dc,5.027,.246,lead);
 // Two T-shaped flat-roof dormers interrupt the western hip.
 for(let z of [-20.643,12.864]){
  const shape=[[-24.111,z-6.889],[-13.882,z-6.889],[-13.882,z-3.556],[-8.765,z-3.556],[-8.765,z+3.53],[-13.882,z+3.53],[-13.882,z+6.899],[-24.111,z+6.899]];
  const Y=x=>14.566-(x+24.111)*.021;
  for(let k=0;k<8;k++){
   let [u,v]=shape[k],[x,y]=shape[(k+1)%8];
   const w=hypot(x-u,y-v),f=F.local(u,v,atan2(y-v,x-u));
   const a=Y(u),b=Y(x);
   f.slab(k===7?brick:folds,k===7?clay:0xbec1c2,-.034,w+.032,10.115,(a+b)*.5,.03,.219);
   f.B(steel,0x9b9d9d,w/2,(a+b)*.5+.034,-.053,w+.17,.136,.246)
  }
  for(let [l,r,b,t]of [[-24.111,-13.862,z-6.889,z+6.891],[-13.892,-8.765,z-3.561,z+3.53]]){
   facet(F,roofmem,rgb(2.674,2.702,2.799),[[l,Y(l),b],[r,Y(r),b],[r,Y(r),t],[l,Y(l),t]],5.633);
   redLine(F,l+.258,b+.194,r-.131,b+.191,Y(r)+.081,.096,.069)
  }
  const screen=F.local(lo,z,PI*.5);
  screen.panel(grate,0xd0c8c3,-6.073,6.079,10.877,13.585,.077,1.822);
  for(let j=0;j<=7;j++)screen.B(steel,0x888487,-6.069+j*1.732,12.235,.093,.077,2.823,.168);
  screen.B(steel,lead,.008,10.864,.093,12.146,.113,.219)
 }
 function oldBand(f,l,r,n,first=0,hue=warm,bottom=-2.354){
  const pitch=(r-l)/n,w=min(1.286,pitch*.541);
  const {slab,B}=f;
  for(let k=0;k<n;k++){
   const u=l+(k+.5)*pitch,a=u-w/2,b=u+w/2,L=u-pitch/2,R=u+pitch/2;
   let col=tint(hue,.963+rand()*.086);
   slab(brick,col,L-.031,a+.014,bottom,10.288,.014,.643);
   slab(brick,col,b-.016,R+.032,bottom,10.284,.017,.65);
   let y=bottom;
   for(let j=first;j<3;j++){
    const h=-.976+j*3.935,t=h+2.895;
    slab(brick,col,a-.029,b+.041,y,h+.018,0,.609);
    windowBay(f,a,b,h,t,.017,1,{color:joinery,edge:.061,frameDepth:j<1,inset:.169,blind:.467,cross:h+.886,lit:.194,lip:true});
    B(steel,0x9c9b94,u,h-.047,-.082,w+.137,.093,.307);
    if(j===0&&k%6===2){
     B(paint,0xb0aba2,u,h+.414,.161,w-.133,.603,.456);
     f.panel(grate,0xd9d7cf,a+.109,b-.106,h+.16,h+.635,.393,.746)
    }
    y=t-.016
   }
   slab(brick,col,a-.036,b+.044,y,10.267,.014,.685);
   if(k%3===0)f.decal(damp,0xa87861,L,R,8.501,10.007,.031);
   if(k%6===0){
    f.rod(steel,0x544943,[L,bottom+.168,.077],[L,10.332,.077],.057,.058,7);
    for(let j=0;j<3;j++)B(steel,0x4e4745,L,.583+j*3.912,.062,.193,.044,.112)
   }
  }
 }
 oldBand(F.local(lo,N,PI*.5),0,S-N,25,0,warm,-3.162);
 oldBand(F.local(hi,-25.283,-PI*.5),0,-N-25.283,5,0,clay,-2.827);
 oldBand(F.local(hi,31.943,-PI*.5),0,57.311,16,2,clay,-2.828);
 const back=F.local(0,N,PI);
 back.slab(brick,warm,3.571,24.18,-2.938,10.213,-.243,1.474);
 for(let x of [6.347,10.237,15.594,20.761]){
  for(let h of [3.014,6.977]){
   windowBay(back,x-.731,x+.722,h,h+2.702,.102,1,{inset:.113,blind:.34,lit:.128,rear:.137,cross:h+.851})
  }
 }
 const front=F.local(0,S);
 front.slab(brick,clay,lo-.063,hi+.106,-2.998,10.271,.038,.811);
 for(let x of [-22.34,-15.562,-9.19]){
  front.B(steel,0x6d5045,x,4.433,.091,.124,11.753,.118);
  for(let y of [1.843,5.698,9.431])front.B(steel,0x514238,x,y,.114,.148,.065,.168)
 }
 front.decal(damp,0x99755d,-23.878,-4.016,7.343,10.084,.073);
 // The low service annex sits underneath the glazed Chemistry connector.
 const base=3.099;
 B(brick,warm,-16.327,.216,-47.423,21.81,5.364,10.809,0,.742,5);
 B(roofmem,rgb(1.461,1.503,1.542),-16.327,3.052,-47.423,21.836,.094,10.866,0,.769,5);
 const eq=[[-27.216,-52.871],[-27.217,-42.033],[-5.468,-42.033],[-5.468,-52.872]];
 rim(eq,3.247,.342,.207,0x847461,brick);
 rim(eq,3.421,.088,.248,0xb1aca3);
 B(brick,warm,-14.042,.144,-41.714,17.434,5.702,1.166,0,.751,5);
 const face=F.local(0,-52.86,PI);
 for(let j=0;j<4;j++){
  const x=8.185+j*5.114;
  face.panel(grate,0x938c82,x-1.854,x+1.854,.148,1.748,.065,1.659);
  face.B(steel,0x655a56,x,1.738,.037,3.799,.066,.172)
 }
 const turn=F.local(-5.399,-42.051,-PI/2);
 turn.slab(paint,0x463e39,-.194,8.339,-2.051,2.711,.226,.285);
 for(let i=0;i<36;i++)turn.B(steel,0x7b6960,4.08,-1.311+i*.111,.341,8.534,.061,.143);
 for(let x of [0,2.824,5.623,8.308])turn.B(steel,0x594b46,x,.586,.298,.092,4.343,.114);
 B(precast,shade,-26.481,-1.387,-36.047,.387,1.198,13.788,0,.786,5);
 B(precast,pale,-26.481,-.793,-36.051,.424,.089,13.829,0,.854,5);
 soil(F,-31.591,-26.724,-41.583,-30.412);
 for(let k=0;k<3;k++)shrubs(F.local(-26.972-.917*k,-41.018,PI/2),0,9.481,0,.984,.894-.098*k);
 passThrough(F,-27.691,-4.477,-53.273,-40.571,[[-16.29,-47.391,21.964,10.846],[-13.687,-41.688,17.888,1.273]]);
 clearLights(F,-27.612,-4.111,-53.087,-30.124);
 // Red lecture-room masonry steps gradually toward the Academic Mall.
 // Parapet caps and recessed dark bands follow every change of direction.
 const pit=F.q.slice(4,14),roof=[...pit,[5.647,-28.927],[-4.263,-28.792],[-4.263,35.276]];
 lid(roof,newRoof,rgb(2.487,2.524,2.576));
 rim(roof,6.571,.584,.181,0xb8b8b7);
 rim(roof,6.876,.076,.212,0xd4d3cf);
 const redTile=rgb(2.447,2.401,2.315);
 const band=(f,l,r,b=-3.987,t=parapet)=>{
  let y=b;
  for(let h of [-.911,.976,2.886,4.795,6.791]){
   if(h<=y+.071||h>t)continue;
   f.slab(brick,tint(redTile,.968+.057*rand()),l-.026,r+.026,y,h-.039,.027,.581);
   f.slab(brick,tint(redTile,.623),l-.017,r+.013,h-.049,h+.04,-.031,.391);
   f.B(brick,clay,(l+r)*.5,h+.057,.012,r-l+.077,.079,.103,0,.723,5);
   y=h+.071
  }
  f.B(steel,0x8f9391,(l+r)*.5,t-.016,-.087,r-l+.137,.134,.312)
 };
 for(let i=5;i<=12;i++){
  const [f,w]=F.edge(i);
  if(i===7||i===9){
   band(f,0,w,-.634);
   f.slab(brick,redTile,-.023,.738,-3.728,.316,.027,.676);
   f.slab(brick,redTile,w-.739,w+.023,-3.716,.422,.027,.591);
   f.slab(paint,0x343f42,.734,w-.731,-3.699,-.346,-.23,.177);
   recessed(f,.792,w-.799,-2.849,-.509,-.116);
   markerLight(f,w*.5,-.231,.107)
  }else band(f,0,w);
  if(i%2===1){
   f.decal(damp,0xe3b299,0,w,4.947,6.684,.062);
   f.rod(steel,0x866451,[.192,-2.615,.083],[.192,6.771,.083],.049,.049,7)
  }
 }
 const [south,w]=F.edge(4);
 band(south,3.719,w,-2.653,6.853);
 south.slab(brick,cream,-1.986,.019,-2.414,6.783,.173,1.275);
 south.slab(brick,cream,-.096,3.934,2.045,6.784,.157,1.268);
 south.slab(brick,cream,-1.902,w+.188,3.847,6.865,1.143,1.842);
 south.B(precast,white,(w-1.524)*.5,6.927,.264,w+2.165,.161,1.961,0,.885,5);
 south.B(brick,cream,-.198,.413,-.773,.427,3.983,2.313,0,.786,5);
 south.B(brick,redTile,3.795,.366,-.854,.217,3.821,2.028,0,.783,5);
 south.slab(steel,0x42372c,.002,3.722,-1.661,2.36,-1.227,.388);
 lobby(south,1.894,-1.192,-.712,3.373,2.518);
 windowBay(south,.079,3.683,1.304,1.903,-.709,4,{m:wallglass,lit:.891,blind:0,inset:.093,edge:.046});
 south.B(steel,0x4a4e4f,1.883,1.884,.473,3.754,.221,3.124);
 south.B(folds,0xc8cbcb,1.986,2.406,1.111,4.322,1.378,1.984,0,.739,2.716);
 south.B(steel,0x706967,1.982,1.704,1.116,4.367,.099,2.055);
 cast(south,'FREY HALL',1.978,2.467,2.131,2.123,.294,0x363437,.061);
 for(let i of [-1,1])south.B(bulbs,0xffe4b0,2.013+i*1.1,1.633,1.143,.253,.039,.114);
 markerLight(south,5.315,1.794,.142);
 const ground=(u,v)=>max(south.at(u,v)+.082,-1.198-.023*min(5.736,max(0,v)));
 flagstone(south,-4.621,w+.347,-1.104,5.231,{step:.813,level:ground});
 walkHeight(south,-.176,w+.348,-1.099,5.237,ground);
 passThrough(south,-.468,4.193,-1.381,.531,[[-.284,-.418,.562,2.288],[3.9,-.412,.372,2.241],[1.881,-1.011,3.729,.316]]);
 rack(south,4.912,8.493,2.206,-1.221,0x847f7c);
 mushroomLamp(south,11.474,5.314,4.831);
 const on=F.local(0,35.348,.094);
 on.slab(brick,cream,-13.766,-5.357,-2.764,3.6,.216,2.341);
 on.slab(brick,cream,-7.547,-4.663,-2.494,6.872,.094,2.618);
 on.slab(steel,0x56402b,-13.115,-7.921,-1.402,3.209,.262,.244);
 for(let j=0;j<37;j++)on.B(paint,0x855e39,-10.51,-1.298+j*.117,.326,5.13,.063,.112);
 for(let x of [-13.061,-11.356,-9.66,-7.961])on.B(steel,0x573a2b,x,.916,.364,.053,4.554,.081);
 B(brick,cream,-9.394,1.157,33.193,8.354,4.677,1.558,0,.727,5);
 flagstone(F,-15.342,-3.715,33.35,40.651,{step:.661,base:.113});
 soil(F,-12.661,-6.658,35.593,37.213);
 shrubs(F,-12.109,-6.668,36.152,.722,.524);
 B(precast,pale,-9.676,-1.287,37.181,6.239,.463,.171,0,.76,5);
 clearLights(F,-14.232,14.577,31.668,38.716);
 // Northern entrance. Six glazed door leaves, transoms and silver posts.
 const gate=F.local(0,-28.731,PI);
 const gateFloor=-1.258,skin=0xcdd0d0;
 gate.slab(paint,0x181c1f,-5.78,3.826,-2.259,3.421,-.696,.379);
 const uL=-5.641,uR=3.371;
 for(let i=0;i<3;i++){
  const a=uL+(uR-uL)*i/3;
  recessed(gate,a+.064,a+1.467,gateFloor,1.132,.033);
  recessed(gate,a+1.48,a+2.937,gateFloor,1.132,.037)
 }
 windowBay(gate,uL,uR,1.13,2.167,.152,9,{inset:.119,m:wallglass,lit:.736,blind:0,edge:.053,frameDepth:true});
 gate.B(steel,0x45494e,-1.121,1.098,.164,9.04,.117,.169);
 B(folds,skin,1.31,2.474,-31.801,10.143,1.442,5.47,0,.767,2.771,.169);
 B(steel,0x545b5c,1.324,1.745,-31.747,10.193,.129,5.561,0,.749,1,.169);
 B(steel,0x888d92,1.326,3.211,-31.804,10.185,.13,5.57,0,.819,1,.169);
 B(roofmem,rgb(1.871,1.921,2.024),1.326,3.309,-31.804,10.077,.132,5.376,0,.891,5,.169);
 // Join the splayed canopy to the straight curtain wall. Four returns
 // at y3.14 sit on this lower tongue of roof flashing.
 B(steel,0x686e6f,.025,3.073,-29.386,7.163,.139,1.751);
 B(folds,skin,.015,2.397,-29.377,7.138,1.311,1.673,0,.759,2.839);
 const post=F.local(1.768,-34.57,PI+.169);
 for(let i of [-1,1]){
  const x=i*4.263;
  post.rod(silver,skin,[x,-1.857,-.564],[x,1.832,-.564],.223,.221,12);
  post.rod(steel,0x797b7c,[x,-1.558,-.564],[x,-1.159,-.564],.255,.248,12);
  for(let v of [-1.613,-3.818])post.rod(bulbs,0xf5e8c8,[x*.617,1.633,v],[x*.617,1.725,v],.119,.119,9)
 }
 post.B(folds,0xd8d8da,0,2.47,.068,10.191,1.469,.188,0,.848,3.279);
 cast(post,'FREY HALL',1.288,2.426,.191,2.355,.396,0x333337,.05);
 windowBay(post,-4.943,4.867,3.312,4.953,-1.879,10,{edge:.063,lip:false,color:0x9b9e9e,inset:.105,rear:.27,blind:0,frameDepth:true});
 post.B(steel,0x989c9c,-.038,4.978,-2.054,9.963,.073,.397);
 for(const x of [-4.949,4.867])post.B(steel,0x91978f,x,4.085,-2.813,.085,1.763,1.958);
 const bar=F.local(0,-28.654,PI);
 windowBay(bar,-5.689,3.531,3.305,5.101,0,9,{edge:.066,lip:false,color:0xb1b3b4,inset:.127,blind:0,frameDepth:true,cross:4.103});
 bar.B(steel,0x878d8b,-1.062,5.186,-.161,9.441,.173,.358);
 bar.B(steel,0x6d7476,-1.072,3.156,-.288,9.416,.261,.684);
 bar.B(steel,0xc1bfbf,-1.054,2.588,-.147,9.444,1.141,.521);
 B(brick,redTile,5.568,1.713,-29.837,1.148,10.197,2.453,0,.694,5);
 B(steel,0x4d5757,1.339,3.079,.539,8.592,5.908,56.531);
 B(paint,0x4f4b41,1.018,6.148,1.094,5.898,.21,57.741);
 B(steel,0x595750,.741,5.954,-28.456,8.321,1.489,.288);
 // The 18 alternating clerestories are visible in the ortho and LAS.
 for(let i=0;i<18;i++){
  const v=-26.751+i*3.218;
  const f=F.local(-.811,v);
  f.B(steel,0x939698,0,6.767,.51,4.863,1.156,1.277);
  f.B(roofmem,rgb(2.272,2.415,2.604),0,7.352,.509,4.966,.158,1.381,0,.764,5);
  f.B(steel,0x9da4a7,0,6.722,2.126,4.877,1.059,2.041);
  const side=f.local(2.485,3.021,-PI/2);
  windowBay(side,0,1.427,6.442,7.178,.07,2,{inset:.049,edge:.039,lit:.224,blind:0,rear:.056,lip:false});
  f.B(steel,0xc3c5bf,0,7.316,2.121,4.991,.124,1.976)
 }
 // Roof-top mechanical deck is rotated with the auditorium grid.
 const plant=F.local(0,0,.16177);
 plant.B(folds,0xc3c6c6,12.527,8.535,4.961,10.933,4.821,15.945,0,.734,4.086);
 plant.B(roofmem,rgb(2.422,2.445,2.519),12.544,10.912,4.96,11.067,.094,16.118,0,.814,5);
 const ring=[[6.947,-3.041],[6.947,24.448],[18.124,24.448],[18.124,-3.041]];
 plant.rim(ring,11.175,.413,.158,0xc5c7c8);
 plant.rim(ring,11.416,.133,.28,0xe0dfdb);
 for(let x of [6.989,18.101])plant.B(folds,0xced0d2,x,8.588,18.618,.259,4.907,11.67,0,.78,4.228);
 plant.B(folds,0xc3c6c8,12.546,8.608,24.403,11.056,4.834,.241,0,.743,4.042);
 plant.B(roofmem,rgb(1.199,1.243,1.364),12.567,7.433,18.566,10.811,.239,11.312,0,.787,5);
 for(let j of [0,1])roofPlant(plant,10.834+j*3.459,19.991,3.133,5.218,7.443,10.468,true);
 redLine(plant,7.839,15.156,16.468,15.172,8.611,.872,.728);
 redLine(plant,15.557,13.039,15.596,22.211,8.351,1.022,.939);
 for(let x of [7.667,17.378])pipeRail(plant.local(x,18.921,PI/2),-5.122,4.781,7.572,0,.958);
 // The lower square is on a different level from the entrance.
 const level=(u,v)=>max(F.at(u,v)+.073,-1.238-.033*min(3.077,max(0,-v-34.772)));
 flagstone(F,-4.241,5.986,-35.892,-28.253,{step:.524,level,scale:3.368});
 walkHeight(F,-4.232,5.97,-35.888,-28.264,level);
 const walkLevel=(x,z)=>max(F.at(x,z)+.069,-1.299-.018*min(5.739,max(0,-z-38.761)));
 flagstone(F,-4.452,1.557,-49.217,-35.881,{step:.644,level:walkLevel});
 walkHeight(F,-4.449,1.572,-49.235,-35.891,walkLevel);
 const stairs=F.local(0,-45.778,-PI/2);
 flight(stairs,-1.317,1.442,1.507,7.788,-1.193,-3.14,13,false,stone);
 const obs=[];
 for(let x of [-1.386,1.516]){
  slopeWall(stairs,x,-.891,-2.879,1.451,7.939,.196,-3.747,stone);
  banister(stairs,x,1.617,7.656,-1.119,-3.029,0x727479,.903,false);
  obs.push([x,4.687,.229,6.745])
 }
 passThrough(stairs,-1.914,1.884,1.261,8.118,obs);
 const bottom=(x,z)=>max(F.at(x,z)+.079,-3.125-.194*max(0,x-7.792));
 flagstone(F,7.719,10.994,-49.332,-42.693,{step:.571,level:bottom});
 walkHeight(F,7.72,10.994,-49.332,-42.693,bottom);
 flagstone(F,9.432,13.051,-42.78,-37.311,{step:.624,base:.079});
 pipeRail(F,1.867,5.822,-1.278,-35.749,.906,1.51,0x959b9d);
 pipeRail(F.local(5.824,-35.766,PI/2),-.027,3.246,-1.268,0,.907,1.127,0x8f9495);
 B(precast,shade,3.709,-2.272,-35.688,4.274,1.866,.182,0,.781,5);
 B(precast,shade,5.824,-2.396,-34.091,.194,2.126,3.351,0,.768,5);
 mushroomLamp(F,-1.863,-38.519,4.253,-1.313);
 mushroomLamp(F,7.118,-40.383,4.213);
 rack(F.local(9.578,-42.434,PI*.5),-.017,4.216,0);
 // Shift the service walk below the square, avoiding the main landings.
 clearLights(F,-6.144,24.478,-37.761,-25.984);
 passThrough(F,-3.912,6.785,-36.642,-28.969,[[-3.558,-32.871,.449,8.166],[5.867,-31.458,.758,5.279],[3.766,-35.688,4.188,.194],[5.81,-34.178,.151,3.136],[1.141,-28.704,9.827,.529],[-2.571,-34.601,.476,.476],[5.866,-33.225,.471,.471]]);
 finish()
}
