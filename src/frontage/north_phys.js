// Graduate Physics. Measured main roof at 20.42 m, service wings at
// 23.08 m and a long central enclosure reaching 26.36 m.
{
 const F=start('Physics and Astronomy',60912003,.1576311952);
 const {B,rod,lid,rim}=F;
 const clay=rgb(1.71,2.171,2.486),aged=rgb(1.559,2.103,2.505),highlight=rgb(2.13,2.81,3.133);
 const main=20.424,top=21.157,floorY=-2.513;
 const boxes=[[-.818,-.46,71.648,33.671],[13.833,17.594,19.638,2.412]];
 const height=j=>3.386+j*4.2672;
 const roof=[[-38.226,-15.98],[-38.236,-8.867],[-35.838,-8.908],[-35.853,-2.726],[-39.363,-2.716],
 [-39.348,15.904],[-35.651,15.887],[-35.641,17.816],[-33.594,17.836],[-33.597,19.411],[3.788,19.416],
 [3.788,22.383],[23.288,22.391],[23.284,19.417],[34.767,19.422],[34.782,16.915],[37.313,16.919],
 [37.314,10.038],[34.778,10.03],[34.779,3.857],[38.349,3.861],[38.351,-15.713],[34.773,-15.717],
 [34.769,-17.816],[25.713,-17.813],[25.709,-21.313],[17.381,-21.325],[17.383,-15.611],
 [-17.443,-15.61],[-17.45,-18.57],[-36.329,-18.575],[-36.328,-15.965]];
 B(brick,clay,-.572,8.777,.266,61.735,22.97,26.284,0,.712,5);
 B(precast,shade,-.152,2.816,.67,68.763,.289,34.652,0,.681,5);
 B(steel,0x5b524b,-.364,20.084,1.619,61.327,.366,34.927);
 lid(roof,main,rgb(2.398,2.442,2.512));
 rim(roof,20.836,.671,.278,0x887665);
 rim(roof,21.176,.093,.341,0x7d7368);
 function strip(f,l,r,n,kind='broad',z=0){
  const {B,slab}=f;
  let d=(r-l)/n,margin=kind==='lab'?.279:.186;
  const hue=kind==='lab'?highlight:clay;
  for(let i=0;i<n;i++){
   let L=l+d*i,R=L+d,a=L+margin,b=R-margin,x=(a+b)/2;
   const col=tint(hue,.97+.068*rand());
   slab(brick,col,L-.117,a+.023,2.714,top,z+.039,.749);
   slab(brick,col,b-.023,R+.083,2.714,top,z+.037,.736);
   let y=2.755;
   for(let k=0;k<4;k++){
    let h=height(k),t=h+3.143;
    slab(brick,col,a-.029,b+.032,y,h+.008,z,.578);
    let narrow=kind==='lab'||kind==='horizontal';
    const N=kind==='lab'?2:max(1,round((b-a)/2.018));
    if(narrow){
     const split=kind==='lab'?1.295:1.915;
     windowBay(f,a,b,h,h+.342,z,N,{blind:.03,lip:false,inset:.197,edge:.031,color:0x494848,lit:.069});
     slab(brick,col,a-.023,b+.027,h+.325,h+split,z-.014,.52);
     windowBay(f,a,b,h+split-.006,t,z,N,{blind:.361,lit:.152,lip:false,inset:.23,edge:.045,color:0x403f3d});
     B(steel,0x615247,x,h+.37,z-.072,b-a,.066,.294);
     B(silver,0x756861,x,h+split-.018,z-.093,b-a,.061,.317)
    }else{
     windowBay(f,a,b,h,t,z,N,{blind:.44,lit:.226,lip:false,inset:.196,color:0x4e4844,
      edge:.057,cross:kind==='rear'?h+.734:0,frameDepth:kind==='rear'&&i%2===0});
    }
    B(steel,0x54433b,x,h-.039,z-.07,b-a+.087,.054,.281);
    B(steel,0x44372e,x,t-.027,z-.125,b-a+.081,.079,.347);
    B(brick,highlight,x,t+.17,z-.216,b-a+.086,.389,.629,0,.718,5);
    y=t+.312
   }
   slab(brick,col,a-.049,b+.041,y,top,z,.637);
   if(kind==='lab')B(steel,0x72645d,x,top-.027,z+.016,d,.05,.166);
   f.decal(damp,0xc8bdad,L,R,18.921,top-.047,z+.058)
  }
 }
 function low(f,l,r,n,entrances=[],z=0){
  const {slab,B}=f,d=(r-l)/n;
  for(let j=0;j<=n;j++){
   let x=l+d*j;
   B(brick,highlight,x,.041,z-.557,.421,5.957,1.163,0,.683,5);
   if(j===n)continue;
   let a=x+.193,b=x+d-.192,u=(a+b)*.5,W=b-a;
   slab(brick,highlight,a-.043,b+.031,.375,1.591,z,.672);
   slab(brick,highlight,a-.047,b+.051,2.508,3.087,z,.724);
   slab(brick,aged,a-.087,b+.079,1.43,2.637,z-.317,.218);
   f.panel(grate,0xb4aba2,a,b,1.576,2.526,z-.144,1.434);
   B(steel,0x514942,u,1.553,z-.081,W+.011,.071,.264);
   if(entrances.includes(j)){
    lobby(f,u,floorY,z-.911,min(3.127,W-.152),2.632);
    windowBay(f,a,b,.106,.582,z-.925,3,{m:wallglass,blind:0,lit:.94,lip:false,inset:.156,edge:.043});
    B(bulbs,0xe7c894,u,.268,z-.267,.524,.056,.212)
   }else if(j%4!==1){
    windowBay(f,a,b,floorY-.248,.478,z-.389,max(1,round(W/1.728)),{m:wallglass,blind:.228,cross:-.438,frameDepth:true,edge:.07,inset:.221})
   }else slab(brick,highlight,a-.08,b+.082,-3.929,.667,z-.216,.57)
  }
 }
 // South: five recessed lecture openings project ahead of the longer wall.
 const south=F.local(0,19.387);
 strip(south,-33.64,-16.701,3,'broad');
 strip(south,-13.596,.844,2,'horizontal');
 strip(south,.764,3.886,1);
 strip(south,23.266,34.881,2);
 low(south,-33.522,-16.49,3);
 low(south,-13.788,3.875,4,[1]);
 low(south,23.167,34.729,2);
 for(let x of [3.835,23.301]){
  B(brick,clay,x,11.517,20.889,.39,18.975,3.254,0,.708,5);
  B(brick,clay,x,.011,20.441,.338,5.671,2.384,0,.747,5);
  boxes.push([x,20.441,.338,2.384])
 }
 const field=F.local(0,22.339);
 strip(field,3.828,23.307,5,'lab');
 field.B(brick,clay,13.558,21.624,-.314,19.529,1.016,.729,0,.778,5);
 field.B(steel,0x7e746b,13.558,22.146,-.314,19.568,.116,.769);
 for(let x of [3.878,23.258])field.B(brick,clay,x,21.568,-1.54,.176,1.111,3.109,0,.707,5);
 for(let j=0;j<=5;j++){
  let x=3.949+j*3.843;
  field.B(brick,highlight,x,.089,-.877,.439,6.429,1.877,0,.658,5);
  boxes.push([x,21.523,.439,1.877]);
  if(j===5)continue;
  const c=x+1.926,a=x+.201,b=x+3.641;
  field.slab(brick,highlight,a-.044,b+.043,.567,1.785,.017,1.975);
  field.slab(brick,aged,a-.039,b+.043,1.653,3.284,-.44,.339,.723);
  field.panel(grate,0xaaa9a4,a,b,1.787,3.052,-.37,1.844);
  field.B(silver,0x7c7168,c,1.791,-.197,b-a,.051,.479);
  if(j===2||j===4)lobby(field,c,floorY,-1.687,3.256,2.682);
  else if(j===3)windowBay(field,a,b,-2.723,.716,-1.561,2,{m:wallglass,inset:.216,cross:-.498,blind:0,lit:.672,frameDepth:true});
  else field.slab(brick,highlight,a-.094,b+.092,-3.457,.744,-1.616,.527);
  field.B(steel,0x53483d,c,.49,-1.074,3.573,.125,1.329);
  field.B(bulbs,0xe6d49f,c,.406,-1.069,.737,.038,.143);
  if(j===3)markerLight(field,c,1.126,.103)
 }
 rack(field,6.188,10.684,1.137,null,0x655b55);
 // Four isolated vertical stair cores carry the clerestory shutters.
 for(let [x,z,d,sign] of [[-14.899,23.095,1,0],[28.153,23.279,1,1],[-29.428,-21.656,-1,0],[28.264,-21.591,-1,0]]){
  const w=3.827,D=7.598,t=23.893;
  B(brick,clay,x,10.305,z,w,27.096,D,0,.796,5);
  B(steel,0x776d67,x,t-.009,z,w+.077,.104,D+.085);
  B(roofmem,rgb(2.541,2.593,2.622),x,t+.069,z,w-.176,.097,D-.169,0,.711,5);
  boxes.push([x,z,w,D]);
  const f=F.local(x,z+d*D*.5,d>0?0:PI);
  f.slab(brick,clay,-1.867,1.894,-3.884,1.364,.102,.521);
  f.panel(grate,0x817c71,-1.496,1.496,-1.962,-1.357,.124,1.123);
  windowBay(f,-1.483,1.481,1.34,3.103,.243,2,{inset:.113,rear:.101,blind:.087,frameDepth:true,lip:false});
  windowBay(f,-1.534,1.542,21.573,22.73,.261,1,{inset:.177,rear:.068,blind:0,lit:.05,frameDepth:true,lip:false});
  f.B(steel,0x5b5048,0,22.784,.113,3.243,.11,.316);
  f.B(precast,pale,0,21.533,.096,3.205,.076,.333,0,.776,5);
  f.decal(damp,0xbcb5a7,-1.779,1.863,19.948,21.421,.023);
  if(sign)cast(f,'PHYSICS',0,6.445,.033,2.447,.436,0xe1d9ca,.061)
 }
 // Grass court to the north. The clerestory identifies the D/C/B/A
 // laboratory floors. Towers at either side of the centre sit over doors.
 const north=F.local(0,-15.641,PI);
 strip(north,-25.244,29.236,11,'rear');
 low(north,-25.145,29.347,11,[1,4,7,10]);
 strip(F.local(0,-17.739,PI),-35.101,-25.22,2,'rear');
 strip(F.local(0,-18.492,PI),29.198,36.481,1,'rear');
 low(F.local(0,-17.736,PI),-34.591,-25.237,2);
 low(F.local(0,-18.49,PI),29.163,36.106,1);
 for(let k=0;k<4;k++){
  const f=F.local(31.755,-17.718,PI);
  const y=height(k);
   cast(f,'ABCD'[k],-.759,y+1.383,-.184,1.816,1.928,0x71919c,.013)
 }
 for(let [x,z,w,d,b,t]of [[-.615,-18.339,5.046,10.192,-3.416,29.382],[-15.072,-18.413,4.883,6.947,1.767,26.86],[13.891,-18.482,5.179,7.127,1.735,26.704],
 [18.725,-18.271,4.321,6.229,-3.187,25.854],[23.286,-18.438,4.806,6.219,-3.238,23.201]]){
  B(brick,clay,x,(b+t)*.5,z,w,t-b,d,0,.731,5);
  B(steel,0x727572,x,t+.013,z,w+.101,.161,d+.123);
  B(roofmem,rgb(2.487,2.51,2.628),x,t+.096,z,w-.164,.073,d-.191,0,.792,5);
  if(b<0)boxes.push([x,z,w,d]);
  const wall=F.local(x,z-d*.5,PI);
  wall.decal(damp,0xc4bdad,-w*.472,w*.478,t-2.692,t-.112,.028);
  if(t>28){
   cast(wall,'PHYSICS',0,6.548,.043,2.717,.416,0xdad4c8,.062);
   for(let a of [-1,1]){
    let q=F.local(x+a*w*.5,z,-a*PI/2);
    q.panel(grate,0x9e998e,-.582,2.971,t-2.661,t-1.236,.037,1.681)
   }
  }else if(b>0){
   B(brick,aged,x,-.641,z+.644,w-.381,5.017,d-1.529,0,.721,5);
   lobby(wall,0,floorY,-.471,2.757,2.703);
   windowBay(wall,-1.546,1.562,.159,1.677,-.574,2,{inset:.161,edge:.067,lit:.793,blind:0});
   boxes.push([x,z+.644,w-.381,d-1.529])
  }
 }
 B(brick,clay,21.283,19.734,-17.218,7.786,2.913,4.367,0,.754,5);
 B(brick,clay,-31.934,19.14,-17.234,8.581,3.854,2.65,0,.771,5);
 // The flanking façades have glazed outer stairwells and linked shafts.
 for(let [x,l,r,n]of [[38.327,-15.788,3.766,4],[34.733,3.879,10.126,1],
  [37.219,10.014,16.916,1],[-39.279,-2.695,15.89,4],[-35.874,-8.981,-2.703,1],[-38.126,-15.967,-8.899,1]]){
  const s=x>0?1:-1,W=r-l;
  const f=F.local(x,s===1?r:l,-s*PI/2);
  strip(f,0,W,n,'rear');
  low(f,0,W,n,[]);
  boxes.push([x-s*.414,(l+r)*.5,1.048,W]);
  for(let v of [l,r]){
   const X=x>0?33.803:-34.231;
   B(brick,clay,(x+X)/2,8.973,v,abs(x-X)+.304,24.449,.312,0,.72,5)
  }
 }
 for(let [x,z,w,d]of [[-35.039,16.871,3.997,3.168],[-34.73,-16.999,3.659,3.468],[33.608,-16.662,2.713,2.819],[33.533,17.567,2.617,3.573]]){
  B(brick,clay,x,8.774,z,w,24.881,d,0,.718,5)
 }
 // The deck of the Physics–Harriman bridge has a distinct return near
 // 7.08 m. Its underside clears the public walkway.
 passage(F,36.809,14.012,62.77,13.967,5.107,2.616,7.097,14,brick,highlight,0x514843);
 B(brick,clay,61.079,3.673,9.251,3.594,13.67,6.456,0,.728,5);
 B(steel,0x7a7573,61.071,10.563,9.233,3.689,.167,6.584);
 B(brick,clay,57.917,2.104,15.768,11.772,9.845,2.791,0,.726,5);
 passThrough(F,-39.763,38.869,-26.184,27.542,boxes);
 passThrough(F,38.848,64.824,5.702,15.501,[[61.079,9.251,3.594,6.456],[57.917,15.768,11.772,2.791]]);
 clearLights(F,-39.418,38.637,-19.291,22.82);
 clearLights(F,33.172,63.365,10.887,17.927);
 clearLights(F,-.583,24.371,22.374,49.758);
 // Plenum roof, two low machine rooms and vertical screen louvres.
 function plant(x,z,w,d,b,t,sides){
  B(brick,clay,x,(b+t)*.5,z,w,t-b,d,0,.73,5);
  B(roofmem,rgb(2.678,2.711,2.764),x,t-.051,z,w+.129,.117,d+.149,0,.816,5);
  B(steel,0x817f76,x,t-.241,z,w+.167,.162,d+.176);
  if(sides){
   for(let j of [-1,1]){
    const r=F.local(x,z+j*d*.5,j>0?0:PI);
    r.panel(folds,0xe2ddd0,-w*.501,w*.501,b+.014,t-.178,.047,4.17);
    r.B(steel,0x81786d,0,b+.187,.026,w,.314,.161);
    if(j<0)continue;
    const t1=F.local(x+j*w*.5,z,-j*PI/2);
    t1.panel(folds,0xe4dfda,-d*.5,d*.5,b+.034,t-.156,.037,4.17)
   }
  }
 }
 plant(-.426,-2.316,34.125,26.286,20.327,26.333,true);
 plant(-28.89,.303,9.141,31.821,20.327,23.074,false);
 plant(28.101,.338,9.374,32.27,20.327,23.082,false);
 for(let x of [-5.057,3.459])roofPlant(F,x,-10.304,3.542,2.513,26.287,26.646,false);
 for(let [x,z,X,Z,Y]of [[-32.26,17.217,31.199,17.29,20.944],
  [-.936,-16.916,-.956,11.608,26.568],[-14.653,-15.337,-14.613,-8.786,26.572],[-28.679,-16.184,-28.672,16.661,23.289]])
  redLine(F,x,z,X,Z,Y,.317,.256);
 for(let x of [-1.349,.133])for(let z of [12.065,13.461]){
  rod(silver,0x989b98,[x,20.416,z],[x,23.646,z],.277,.216,8);
  rod(steel,0x6d6965,[x,23.638,z],[x,23.852,z],.289,.262,9)
 }
 // Existing plaza, before the proposed 2028 landscaping. The painted
 // stair edges and parallel ramp follow the longitudinal survey profile.
 const approx=(x,z)=>max(F.at(x,z)+.069,-2.581-min(1,max(0,(z-23.383)/8.421))*.091);
 flagstone(F,-33.981,24.191,17.846,34.733,{m:tiles,level:approx,step:1.311,scale:4.891});
 flagstone(F,-37.639,-26.117,17.185,49.864,{m:tiles,base:.079,step:1.037,scale:4.891});
 flagstone(F,-26.133,11.817,34.712,48.576,{m:tiles,base:.084,step:1.096,scale:4.891});
 flagstone(F,-38.136,37.527,-28.447,-16.084,{step:1.386,base:.084});
 flagstone(F,37.303,55.458,9.917,17.212,{m:tiles,base:.078,step:1.068,scale:4.891});
 walkHeight(F,-33.981,24.191,17.846,34.733,approx);
 const link=(x,z)=>max(F.at(x,z)+.069,-2.552+.104*(z-34.731)/2.621);
 flagstone(F,16.202,20.185,34.682,37.359,{step:.658,level:link});
 walkHeight(F,16.202,20.185,34.682,37.359,link);
 flight(F,16.245,20.064,37.337,38.838,-2.444,-2.923,4,true,stone);
 const slope=(x,z)=>max(F.at(x,z)+.079,-2.523-min(1,max(0,(z-34.666)/14.673))*.951);
 flagstone(F,13.241,16.213,34.65,49.469,{level:slope,step:.611});
 flagstone(F,16.198,20.244,38.873,51.238,{base:.078,step:.618});
 walkHeight(F,13.241,16.185,34.64,49.47,slope);
 B(precast,shade,13.159,-3.274,42.087,.214,2.232,14.842,0,.66,5);
 B(precast,pale,13.159,-2.149,42.087,.246,.066,14.864,0,.877,5);
 slopeWall(F,16.19,-2.079,-3.165,34.655,49.49,.263,-3.991);
 banister(F,16.19,34.977,49.174,-2.523,-3.477,0x505452,.94,false);
 banister(F,13.297,34.967,48.992,-2.523,-3.448,0x505452,.94,false);
 B(precast,shade,4.735,-3.261,48.793,17.039,2.154,.293,0,.666,5);
 B(precast,pale,4.732,-2.163,48.79,17.068,.095,.315,0,.789,5);
 passThrough(F,-3.859,22.061,32.761,49.913,[[13.159,42.087,.214,14.842],[16.19,42.087,.214,14.842],[4.735,48.793,17.039,.293]]);
 finish()
}
