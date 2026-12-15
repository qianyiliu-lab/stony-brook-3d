// Continental seating has no center aisle. Rows are divided only by the
// projection booth at W/X; the half-step walks run down both outer edges.
{
 const floorColor=0xbaa994,metallic=0x463632,black=0x1c1918,biscuit=0xb98456;
 const stageZone=lip+.033;
 const at=(a,h,t)=>[Um+a,h,t];
 function risers(a,b,n){
  const count=n===1?29:55,base=rowPitch/n;
  for(let i=0;i<count;i++){
   let y=level(min(26,i/n)),prev=level(min(26,max(0,(i-1)/n)));
   const line=x=>front-rowPitch*.5+i*base-arc(x);
   let nearA=i===0?stageZone:line(a),nearB=i===0?stageZone:line(b);
   let farA=i>=26*n?houseBack:line(a)+base,farB=i>=26*n?houseBack:line(b)+base;
   if(i>26*n)break;
   const u=(a+b)*.5;
   const shade=max(.51,1-.26*(abs(u)/half)**3);
   quad(velvet,at(a,y,farA),at(b,y,farB),at(b,y,nearB),at(a,y,nearA),
         color(floorColor,shade*(n===2?1.19:1)),1,[a,nearA],[.58,.58,1,1]);
   if(i>0){
    quad(velvet,at(b,prev,nearB),at(a,prev,nearA),at(a,y,nearA),at(b,y,nearB),0x988371,1,[a,y],[.51,.51,.91,.91]);
    if(n===2){
     block(iron,0x443e39,Um+u,y+.004,(nearA+nearB)*.5+.022,b-a,.014,.043,atan2(nearB-nearA,b-a));
     if(i%2===0)block(amber,0xe6a249,Um+u+Math.sign(u)*.429,y-.066,(nearA+nearB)*.5-.1,.121,.028,.053)
    }
   }
  }
 }
 for(let i=0;i<32;i++)risers(-edge+2*edge*i/32,-edge+2*edge*(i+1)/32,1);
 risers(-half,-edge,2);risers(edge,half,2);
 // Rear projection enclosure, glazed control booth and desk console.
 block(wood,0x483933,Um,back+1.445,-62.898,6.286,2.912,2.733);
 block(wood,0x59443a,Um,back+1.443,-64.275,5.914,2.729,.081);
 block(iron,black,Um,back+1.946,-64.356,4.626,.956,.108);
 for(let j=-2;j<=2;j++){
  block(piano,j%2?0x2f383a:0x172026,Um+j*.891,back+1.931,-64.423,.823,.852,.04);
  block(brass,0x57443a,Um+j*.891,back+1.487,-64.424,.838,.043,.062)
 }
 collision(Um,-62.887,6.331,2.947);
 block(paint,0x352f2d,Um,back+3.058,-64.139,27.29,.42,5.274);
 block(iron,0x232125,Um,back+3.201,-66.731,27.05,.668,.235);
 block(iron,0x171a1f,Um,back+4.024,-66.648,19.526,1.161,.268);
 for(let j=-6;j<=6;j++){
  block(piano,j%2?0x343639:0x202831,Um+j*1.476,back+4.073,-66.8,1.422,.953,.056);
  block(iron,0x3d3631,Um+j*1.476,back+3.569,-66.872,1.423,.064,.154);
  if(j===1||j===0)block(amber,0xd9a766,Um+j*1.476,back+4.336,-66.839,.746,.038,.019)
 }
 for(let j=-9;j<=9;j++){
  let x=Um+j*1.391;
  block(iron,0x171514,x,back+2.804,-65.578,.237,.125,.269);
  block(bulb,0xffdcad,x,back+2.74,-65.578,.131,.029,.151)
 }
 // Illuminated windows of the light booth, and the mixing position beneath.
 const booth=material('operator windows',{roughness:.19,metalness:.1,emissive:0xacc3bf,emissiveIntensity:.46});
 for(let j of [-2,-3]){
  block(booth,0xb4bbaf,Um+j*1.476,back+4.073,-66.838,1.393,.847,.018);
  for(let k of [-1,1])block(iron,black,Um+j*1.476+k*.246,back+4.073,-66.856,.038,.854,.018);
  block(iron,black,Um+j*1.476,back+4.245,-66.858,1.391,.037,.024)
 }
 for(let f of [-1,1]){
  let x=Um+f*6.363;
  block(wood,0xa48562,x,back+1.35,-61.662,6.456,2.87,.103);
  block(wood,0x673b29,x,back+.511,-63.495,4.998,1.052,.441,0,.018);
  block(iron,black,x,back+1.055,-63.556,5.092,.061,.599);
  collision(x,-63.5,5.03,.45);
  for(let k=-2;k<=2;k++){
   const X=x+k*.847;
   block(iron,black,X,back+1.223,-63.361,.541,.317,.069);
   block(piano,0x3b413d,X,back+1.223,-63.405,.502,.265,.02);
   block(amber,0xbd7932,X+.234,back+1.082,-63.427,.018,.009,.015)
  }
 }
 // Faceted side walls and flush aisle doors. Sconce apertures are modelled
 // separately from the wood wall, including the return and wall base.
 for(let f of [-1,1]){
  const x=Um+half*f;
  block(paint,0x47382f,x+f*.156,2.507,-79.914,.304,16.686,36.916);
  collision(x,-80.188,.245,37.575);
  for(let j=0;j<8;j++){
   let v=-91.834+j*3.911,floorY=floor(Um+f*13.01,v),h=9.863-floorY;
   block(wood,j%2?0x715243:0x785946,x+.066*f,floorY+h/2,v,.32,h,3.894,0,.014,1,.56);
   block(wood,0x613e29,x-.064*f,floorY+h/2,v-1.867,.242,h,.246,0,.011,1,.71);
   block(wood,0x382923,x-.127*f,floorY+1.14,v,.129,2.341,1.679);
   block(iron,0x191716,x-.188*f,floorY+1.057,v,.092,2.111,1.463);
   for(let r of [-1,1]){
    block(wood,0x463329,x-.229*f,floorY+1.072,v+.364*r,.044,2.056,.702);
    block(brass,0x937356,x-.274*f,floorY+.918,v+.366*r,.049,.067,.583);
   }
   block(iron,0x252323,x-.211*f,floorY+2.333,v,.139,.282,.446);
   block(amber,0xffbb5c,x-.276*f,floorY+2.348,v,.055,.139,.325);
   for(let k=0;k<3;k++){
    let z=v+.688+k*.383;
    block(wood,0x7c5235,x-.118*f,floorY+3.344,z,.109,5.88,.204,f*.19,.018,1,.59)
   }
   if(j===2||j===5){
    block(iron,0x1d1b1e,x-.316*f,4.683,v-.833,.652,4.405,.488);
    for(let j=0;j<6;j++){
     let h=3.011+j*.662;
     rod(iron,0x202024,[x-f*.526,h,v-1.02],[x-f*.977,h-.291,v-1.33],.17,.223,10);
     rod(paint,0x706c5b,[x-f*.977,h-.3,v-1.34],[x-f*.997,h-.307,v-1.36],.178,.174,10)
    }
   }
  }
  block(wood,biscuit,x+.026*f,1.927,-95.799,.26,14.723,5.715);
  for(let j=0;j<4;j++)block(wood,0x663f2f,x-.126*f,1.823,-96.731+j*.551,.152,13.933,.205);
 }
 // Black acoustical deck, exposed lighting crossbars, amber pendant cans.
 block(paint,0x131119,Um,10.544,-79.461,27.726,.375,36.812);
 for(let j=0;j<10;j++){
  let v=-96.762+j*3.588;
  block(iron,0x211d21,Um,9.855,v,27.506,.321,.25);
  if(j<3)continue;
  for(let i=-4;i<=4;i++){
   const x=Um+i*2.938,y=6.812+(j-3)*.332;
   rod(iron,0x242126,[x,y+.348,v],[x,9.775,v],.015,.014,5);
   rod(wood,0x81583a,[x,y-.16,v],[x,y+.409,v],.113,.113,12);
   rod(iron,0x2e2823,[x,y-.171,v],[x,y-.126,v],.121,.123,12);
   rod(bulb,0xfaddaa,[x,y-.194,v],[x,y-.17,v],.088,.086,10)
  }
 }
 for(let [v,y]of [[-89.154,5.016],[-82.286,6.047]]){
  block(iron,0x242326,Um,y,v,26.385,.174,1.184);
  for(let f of [-1,1]){
   rod(iron,black,[Um-13.212,y+1.137,v+.526*f],[Um+13.212,y+1.137,v+.526*f],.032);
   for(let j=-9;j<=9;j++)rod(iron,black,[Um+j*1.41,y,v+.526*f],[Um+j*1.41,y+1.134,v+.526*f],.027);
  }
  for(let j=-6;j<=6;j++){
   let x=Um+1.914*j;
   rod(iron,0x262528,[x,y-.06,v],[x,y-.437,v-.491],.18,.216,12);
   rod(paint,0x867c62,[x,y-.439,v-.503],[x,y-.464,v-.53],.167,.168,12)
  }
 }
}
