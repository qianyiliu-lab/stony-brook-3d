// Curved lamp and grille bands are seated on the body. The first eight
// columns describe each design by aperture, inner and outer lens height,
// outer width, corner sweep, colour of bezel and length of the return.
const headStyles=[
 [.496,.567,.812,.691,.942,.982,.94,0x526069],
 [.434,.691,.804,.741,.923,.992,1,0x414853],
 [.538,.548,.861,.561,.913,.995,.92,0x2b3540],
 [.451,.628,.874,.681,.915,.986,1,0x52616c],
 [.52,.511,.842,.527,.913,.988,.922,0x38444a],
 [.608,.433,.911,.471,.946,.984,.863,0x3f464d],
 [.393,.614,.819,.733,.94,.991,1,0x52626f],
 [.268,.622,.709,.788,.91,.996,1,0x35424f]];
const aftStyles=[
 [.563,.426,.736,.573,.927,.991,.751],
 [.342,.696,.823,.629,.931,.99,1],
 [.424,.599,.841,.614,.948,.994,.987],
 [.544,.511,.862,.416,.936,.982,.996],
 [.611,.376,.762,.425,.936,.976,.962],
 [.736,.324,.928,.329,.94,.978,.977],
 [.644,.423,.893,.389,.957,.981,.996],
 [.184,.719,.818,.698,.938,.996,.959]];
const grilles=[
 [.368,.55,.113,.449,.37,.719,.819],
 [.46,.613,.142,.561,.428,.719,.838],
 [.483,.582,.183,.463,.547,.581,.884],
 [.499,.473,.133,.412,.425,.633,.88],
 [.531,.468,.172,.422,.511,.513,.874],
 [.538,.392,.137,.316,.62,.473,.932],
 [.453,.522,.163,.478,.395,.616,.831],
 [.339,.497,.124,.526,.286,.678,.742]];
const [mt,mb,bottom,top,upper,cut,lip]=grilles[index];
const ePoint=(e,u,h,d)=>endFace(e,h,u,d);
function membrane(P,T,c,p=0,q=1,a=0,b=1,N=high?4:1,n=front){
 for(let j=0;j<N;j++){
  const u=mix(p,q,j/N),v=mix(p,q,(j+1)/N);
  T.q(P(u,a),P(v,a),P(v,b),P(u,b),c,n)
 }
}
function band(e,T,c,p,q,a,b,d,N=high?4:1){
 membrane((u,t)=>ePoint(e,u,t,d),T,c,p,q,a,b,N,[e,0,0])
}
function intake(e,t,b,l,r,depth=.034){
 return (u,v,d=0)=>{
  const y=mix(l,r,v);
  return ePoint(e,mix(b,t,v)*u,y,depth+d)
 }
}
const lower=intake(1,mt,mb,bottom,top);
const upperGap=intake(1,upper,upper*(pickup?.934:.792),cut,lip);
membrane(lower,trim,0x171b1e,-1,1);
if(!low){
 membrane(upperGap,trim,0x202428,-1,1);
 const B=high?8:2;
 // A small shadow below a projecting front lip and the rear diffuser.
 const frontLip=intake(1,.899,.794,.008,.077),aftLip=intake(-1,.913,.798,.011,utility?.211:.114);
 membrane(frontLip,trim,0x25292c,-1,1,0,1,B);
 membrane(aftLip,trim,0x303439,-1,1,0,1,B,rear);
 if(high){
  for(let f of [upperGap,lower]){
   const count=f===upperGap?[1,2,4,2,5,4,3,1][index]:utility?5:4;
   const base=f===upperGap?0x697277:0x424951;
   const at=(u,v)=>f(u,v,.022);
   for(let j=0;j<count;j++){
    const p=(j+.53)/count,q=p+(f===upperGap?.224:.161)/count;
    membrane(at,trim,base,-.966,.966,p,q,5)
   }
   if(f===upperGap||utility||index===1)membrane(at,shine,0xabb0ae,-.988,.988,.916,.997,7)
  }
  membrane((u,v)=>frontLip(u,v,.021),shine,utility?0x6a6e70:0x404649,-.729,.729,.032,.385,5);
  if(utility)membrane((u,v)=>aftLip(u,v,.022),shine,0x727878,-.642,.642,.155,.604,4,rear)
 }
}
for(let s of [-1,1]){
 if(!low){
  const A=index===7?.554:utility?.706:.689;
  const pocket=(u,v,add=0)=>ePoint(1,s*mix(A-.06*v,.896+.012*v,u),mix(.127,.381,v)-u*.039,.047+add);
  membrane(pocket,trim,0x23272a);
  const fog=(u,v)=>pocket(u,v,.027);
  membrane(fog,shine,0xd6d9d4,.116,.867,.338,.534,high?2:1);
  if(high){
   membrane(fog,trim,0x798183,.822,.966,.101,.831,1);
   if(index===1||index===7)membrane(fog,shine,0x929b9e,.026,.814,.75,.869,2)
  }
  band(-1,shine,0xaa171f,.739*s,.918*s,.224,.279,.049,high?2:1)
 }
 for(let e of [-1,1]){
  const face=[e,0,0],frontLamp=e>0;
  const [u0,h0,H0,h1,H1,u1,w,frame]=frontLamp?headStyles[index]:aftStyles[index];
  function shapeAt(u,v,depth){
   const U=mix(u0,u1,u),a=mix(h0,h1,u),b=mix(H0,H1,u);
   const y=mix(a,b,v)+(frontLamp?-.018:.011)*sin(PI*u);
   const nose=frontLamp&&(index===0||index===7)?.087:pickup?.021:.035;
   return ePoint(e,s*(U+nose*max(0,1-u*4)*(1-v)),y,depth)
  }
  if(low){
   membrane((u,v)=>shapeAt(u,v,.041),shine,frontLamp?lens:red,0,1,0,1,1,face);
   continue
  }
  const pad=(u,v)=>shapeAt(u,v,.028);
  const glaze=(u,v)=>shapeAt(u,v,.046);
  const light=(u,v)=>shapeAt(u,v,.064);
  const bank=high?5:1;
  membrane(pad,trim,frontLamp?frame:0x69121a,0,1,0,1,bank,face);
  membrane(glaze,shine,frontLamp?0x6e808e:0x991620,.026,.994,.072,.94,bank,face);
  if(frontLamp){
   const edgeY=utility?.761:index===7?.262:.68;
   membrane(light,shine,0xefede8,.04,.928,edgeY,edgeY+.141,bank,front);
   membrane(light,shine,0xd88a34,.952,.997,.266,.714,1,front);
   if(high){
    if(utility||index===7)membrane(light,shine,0xf6f4e9,.035,.137,.111,edgeY,1,front);
    if(index===1||index===2||index===6)membrane(light,shine,0xd8e4ed,.124,.857,.13,.237,4,front);
    // Projector optics sit inside the main housing, not on stalks.
    const lights=index===7?0:pickup||index===2||index===3||index===4?2:1;
    for(let j=0;j<lights;j++){
     const x=.357+.324*j,cy=.445,center=shapeAt(x,cy,.084);
     const n=unit([1,.036,s*(.079+x*.196)]),R=unit(cross(n,up)),Q=unit(cross(R,n));
     const radius=clamp((mix(H0,H1,x)-mix(h0,h1,x))*(belt(L)-rocker-.109)*.308,.021,.059);
     const ring=(i,r,d)=>vadd(vadd(center,mult(n,d)),vadd(mult(R,r*radius*cos(i)),mult(Q,r*radius*sin(i))));
     for(let k=0;k<10;k++){
      const i=k*.2*PI,I=i+.2*PI;
      shine.q(ring(i,1,.001),ring(I,1,.001),ring(I,.689,.004),ring(i,.689,.004),0x505860,front);
      shine.tri(ring(i,.711,.004),ring(I,.711,.004),vadd(center,mult(n,.011)),k<5?0xc3d6e3:0x8d9dab,front)
     }
    }
   }
  }else{
   const t=pickup||index===6?.441:.246;
   membrane(light,shine,0xd9d6c9,.053,pickup?.834:.449,t,t+.138,high?2:1,rear);
   if(high){
    membrane(light,shine,0xd52d2c,.054,.96,.702,.883,5,rear);
    if(!sedan)membrane(light,shine,0xd22824,.768,.963,.153,.716,1,rear);
    if(s>0&&(index===7||index===1))band(-1,shine,0x8b181d,-.362,.362,.747,.781,.049,3)
   }
  }
  // Continue the lens over the corner using the same section as the
  // lofted body. This keeps the upper return attached even in profile.
  const tip=e*(L-cheek),base=rocker+(e>0?.044:.059);
  const seam=v=>{
   const h=mix(h1,H1,v);
   return vadd(endFace(e,h,s,.037),[0,0,.011*s])
  };
  const returnPoint=(r,v,offset=0)=>{
   const a=mix(h1,H1,v),b=mix(mix(h1,H1,.593),a,1-r*.798);
   const end=atSide(tip,b,s,base,.012+offset);
   const start=seam(v);
   const t=r*w;
   const P=lerp(start,end,t);
   P[2]+=s*(offset+.014*sin(PI*t));return P
  };
  const normal=[.473*e,0,s];
  const bridge=frontLamp?0x697b89:0x821620;
  shine.q(pad(.982,0),seam(0),seam(1),pad(.982,1),bridge,normal);
  membrane(returnPoint,shine,frontLamp?0x768692:0x931922,0,1,0,1,high?3:1,normal);
  if(high){
   const clear=(r,v)=>returnPoint(r,v,.0054);
   membrane(clear,shine,frontLamp?0xc7742b:0xb72424,.084,.878,.327,.578,2,normal);
   membrane(clear,shine,frontLamp?0xd8e1e1:0xd92632,.028,.937,.689,.827,2,normal);
   // Return thin outer edges into the painted sheet metal. Lens plates
   // should retain thickness in a close horizontal walk-by.
   for(const v of [0,1])for(let j=0;j<bank;j++){
    const a=j/bank,b=(j+1)/bank;
    trim.q(shapeAt(a,v,-.008),shapeAt(b,v,-.008),pad(b,v),pad(a,v),frontLamp?frame:0x69121a,[0,v?1:-1,0])
   }
  }
 }
 if(high&&(pickup||index===7||s<0)){
  const y=rocker+.079,A=[-L+.493,y,s*W*.605],B=[-L+.078,y,s*W*.605];
  shine.tube(A,B,.049,0x939697,10,.044,true);
  trim.tube(B,vadd(B,[-.007,0,0]),.038,0x27292a,10,.038,true)
 }
}
if(!low){
 // Unreadable plate inserts. Dark embossed strokes over a light warm
 // ground convey the scale without reproducing identifying information.
 for(let e of [-1,1]){
  const y=e>0?.438:pickup?.311:.471;
  const h=.073/(belt(e*L)-rocker-.109),n=[e,0,0];
  const mid=endFace(e,y,0,.074);
  const P=(u,v,d=0)=>vadd(mid,[e*d,.073*v,u*.157]);
  const badge=(skin,c,x,X,a,b,d)=>skin.q(P(x,a,d),P(X,a,d),P(X,b,d),P(x,b,d),c,n);
  badge(trim,black,-1.081,1.081,-1.137,1.108,0);
  badge(shine,index%3?0xe4e2d7:0xd3a957,-.983,.983,-.94,.942,.003);
  if(high){
   const backing=vadd(mid,[-e*.017,0,0]);
   trim.box(...backing,.03,.144,.311,0x32363a);
   badge(trim,0x334964,-.983,.983,.739,.931,.0041);
   badge(trim,0x647477,-.982,.982,-.922,-.819,.0042);
   for(let j=-3;j<=3;j++){
    let u=j*.211-.016;
    if(j===0)badge(trim,0x546452,-.047,.05,-.232,.193,.0047);
    else{
     badge(trim,0x3a4c64,u-.066,u-.019,-.304,.366,.0052);
     badge(trim,0x35435b,u-.021,u+.075,j%2?.191:-.32,j%2?.372:-.168,.0052);
     if(j%3)badge(trim,0x41526a,u+.037,u+.076,-.227,.36,.0053)
    }
   }
   for(const side of [-1,1])badge(trim,0x43454a,side*.747-.023,side*.747+.023,.543,.651,.0052);
   if(e<0)band(-1,shine,0x939b9e,-.31,.31,y+h+.074,y+h+.106,.047,3)
  }
 }
}
