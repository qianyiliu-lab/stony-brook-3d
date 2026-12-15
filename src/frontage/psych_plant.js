// Psychology A. One large centre plenum with two smaller cousins, each on
// visible red-oxide frames. The narrower silver returns are not fan boxes.
{
 const zinc=0xc2c6c7, alum=0x999f9d, rust=0x96634f,boot=0x3e3b39;
 function rack(x,z,w,d,heading,h,width,deck,cab,label){
  const m=F.local(x,z,heading),{B,rod}=m,y=deck-.101;
  const l=-w/2-.147,r=w/2+.14,a=-width*.5,b=d-width*.5;
  const n=max(2,round(w/1.667));
  function beam(x,z,W,D,top){
   B(steel,0x91513c,x,top-.078,z,W,.144,D);
   for(let v of [top-.023,top-.149])B(steel,0xa6664d,x,v,z,W+.069,.032,D+.049)
  }
  for(let j=0;j<=n;j++){
   const q=l+j*(r-l)/n;
   beam(q,(a+b)*.5,.077,d+.198,y);
   for(let u of [a+.11,b-.11]){
    B(paint,boot,q,roof+.026,u,.58,.056,.481);
    B(steel,0x86817a,q,roof+.115,u,.318,.171,.353);
    B(steel,rust,q,(y+roof-.053)*.5,u,.127,y-roof-.145,.118);
    if(j<n&&j%2===0)rod(steel,0x945948,[q,roof+.216,u],[q+(r-l)/n,y-.074,u],.056,.051,4)
   }
  }
  for(let u of [a,b,-a])beam((l+r)*.5,u,r-l+.115,.079,deck);
  for(let i of [-1,1])B(steel,0x494d50,0,deck+.087,i*(width*.5-.129),w+.095,.171,.129);
  coat(m,w,width,deck+.095,h,silver,cab,label,true);
  // Lift pockets, removable doors, strips of weather-seal on the top edges.
  const N=round(w/.95),q=w/N;
  for(let j=0;j<N;j++){
   const u=-w/2+q*(j+.5);
   B(steel,0x45494d,u,deck+.163,width*.5,.218,.082,.031);
   if(j===0||j===N-1){
    B(steel,0x9b9a90,u,h+.083,width*.331,.191,.058,.087);
    B(steel,0x818280,u,h+.083,-width*.331,.191,.058,.087)
   }
  }
  // Return connection sits underneath on the open side of the frame.
  B(steel,0x5e5854,0,roof+.072,0,w*.58,.149,width*.706);
  B(silver,0x939595,0,(roof+deck)*.5+.105,0,w*.54,deck-roof+.015,width*.658)
 }
 rack(-8.17,9.41,5.134,6.551,0,14.959,3.242,12.957,0xe3e3de,5);
 rack(3.611,-6.082,4.726,6.349,PI*.5,14.967,3.185,12.992,0xd9dfdf,2);
 rack(17.889,-10.412,8.407,4.191,0,15.635,3.641,12.95,0xe5e4dc,8);
 rack(19.189,-6.063,2.687,2.617,PI*.5,14.973,2.37,12.902,0xe8e6df,9);
 // The raised trapezoid over the fan room is a separate enclosure.
 F.B(steel,0x757775,18.754,15.824,-12.311,4.274,.495,.478,.042);
 F.B(silver,0xd5d0c4,18.754,16.052,-12.311,4.414,.05,.584);
 F.B(silver,alum,13.864,14.829,-11.062,.409,1.23,2.448,.059);
 function pad(x,z,w,d){
  F.B(paint,0x333439,x,roof+.049,z,w+.336,.12,d+.342);
  F.B(silver,0xadaba6,x,roof+.163,z,w+.149,.122,d+.171)
 }
 // Folded seams on the wide branch ducts. Avoid an isolated vertical brace
 // extending down through a roof where the adjacent service levels differ.
 function trunk(x,z,x1,z1,w,base,ceiling,posts=true){
  const len=hypot(x1-x,z1-z),q=F.local(x,z,atan2(z1-z,x1-x));
  const h=ceiling-base,Y=(base+ceiling)*.5;
  q.B(steelJacket,0xb5b9be,len/2,Y,0,len+.06,h,w,.023,.796,2.84);
  const n=max(1,round(len/1.154));
  for(let j=0;j<=n;j++){
   const l=len*j/n;
   q.B(silver,0xb5b6b1,l,Y,0,.056,h+.055,w+.071);
   if(j<n){
    const L=len/n;
    q.rod(steel,0xbabbbb,[l,ceiling+.001,-w*.485],[l+L*.5,ceiling+.026,.0],.021,.018,4);
    q.rod(steel,0xbabbbb,[l+L,ceiling+.001,w*.485],[l+L*.5,ceiling+.026,.0],.021,.019,4)
   }
   if(!posts||j%3!==1||len-l<.314)continue;
   q.B(steel,0x865c4c,l,base-.037,0,.176,.132,w+.376);
   for(let i of [-1,1]){
    q.B(steel,0x96634e,l,(roof+base)*.5,i*(w/2+.081),.098,base-roof,.123);
    q.B(paint,0x323638,l,roof+.071,i*(w/2+.081),.378,.156,.395)
   }
  }
 }
 function riser(x,z,w,d,top){
  pad(x,z,w,d);
  F.B(steelJacket,0xbec2c5,x,(roof+top)*.5+.069,z,w,top-roof-.119,d,.051,.721,2.8);
  for(let j=roof+.263;j<top-.131;j+=1.04)F.B(silver,0xb4b7b7,x,j,z,w+.095,.055,d+.106)
 }
 trunk(-16.383,9.173,-10.64,9.173,1.686,13.212,14.441);
 riser(-16.40,9.172,1.677,1.689,14.452);
 trunk(3.547,-11.24,3.547,-8.23,1.965,13.276,14.445);
 riser(3.547,-11.553,1.994,1.073,14.469);
 trunk(9.107,-10.735,13.85,-10.735,1.814,13.209,14.511);
 riser(9.265,-10.311,1.416,2.446,14.55);
 trunk(21.749,-10.418,24.52,-10.418,1.13,13.062,14.408);
 trunk(24.347,-10.424,24.347,-5.613,1.234,13.066,14.405);
 riser(24.347,-5.619,1.237,1.341,14.469);
 trunk(16.73,-7.386,7.439,-7.386,.651,12.671,13.225);
 riser(7.479,-7.386,.688,.669,13.255);
 // Twin insulated pipes on shoes and saddles. The short and long axes are
 // fit independently to the LAS and to the north and east perimeter jogs.
 function run(pipe,jacket,rows,y){
  let points=pipe.map(([x,z])=>[x,y,z]);
  const r=jacket*.5,shift=r*1.24;
  const t=points.map(([x,y,z],j)=>{
   const normal=(a,b)=>{
    if(!a||!b)return [0,0];
    const l=hypot(b[0]-a[0],b[2]-a[2]);
    return [-(b[2]-a[2])/l,(b[0]-a[0])/l]
   };
   const [a,b]=normal(points[j-1],points[j]),[c,d]=normal(points[j],points[j+1]);
   return k=>[x+k*shift*(a+c),y,z+k*shift*(b+d)]
  });
  for(let i=1;i<points.length;i++){
   const [x,,z]=points[i-1],[u,,v]=points[i];
   const f=F.local(x,z,atan2(v-z,u-x)),d=hypot(v-z,u-x),n=max(1,round(d/3.23));
   for(let j=0;j<n;j++){
    const q=d*(j+.5)/n;
    f.B(steel,0x383a3b,q,roof+.035,0,.413,.069,.693);
    f.B(steel,0x5b4e48,q,(y+roof-r)*.5,0,.127,y-roof-r,.114);
    f.B(steel,0x6c6662,q,y-r-.027,0,.117,.079,rows*jacket*1.49);
   }
   for(let k of rows===1?[0]:[-1,1]){
    const a=t[i-1](k),b=t[i](k);
    F.rod(silver,zinc,a,b,r,r,10);
    for(let n=1.362;n<d-.06;n+=1.744){
     const p=l=>a.map((v,j)=>v+(b[j]-v)*l/d);
     F.rod(steel,0x939492,p(n-.028),p(n+.021),r*1.072,r*1.07,8)
    }
    if(i<points.length-1)F.rod(silver,alum,[b[0],y-r,b[2]],[b[0],y+r,b[2]],r*1.1,r*1.1,8)
   }
  }
  for(let j of [0,t.length-1]){
   const [x,,z]=points[j];pad(x,z,.387,.528);
   for(let k of rows===1?[0]:[-1,1]){
    const [u,,v]=t[j](k);
    F.rod(silver,zinc,[u,roof+.157,v],[u,y+.056,v],r,r,8)
   }
  }
 }
 run([[-17.5,-8.5],[-17.42,-13.918],[32.165,-13.917],[32.165,-10.244]],.227,2,13.036);
 run([[-6.494,-13.852],[-6.512,-2.713],[-8.552,-2.713]],.188,2,13.081);
 run([[1.467,-7.4],[-10.705,-7.374],[-10.676,6.111]],.233,2,13.062);
 run([[-8.192,6.039],[-15.904,6.033],[-15.916,20.18],[-4.06,20.17],[-4.064,22.47]],.296,2,12.991);
 run([[-11.28,20.18],[-11.232,32.326]],.265,1,13.043);
 run([[3.936,-11.482],[3.935,-16.362],[.546,-16.366],[.54,-14.098]],.266,2,13.116);
 for(let z of [-13.433,5.67,14.821]){
  for(let k of [-.515,.173])F.B(steel,0x9a958b,-12.55+k,roof+.061,z,.542,.078,.729)
 }
 // Service access near the protected south stair.
 for(let [x,z,w,d,h]of [[-19.357,31.865,6.747,2.662,14.177],[-19.703,27.493,3.315,3.817,13.188]]){
  pad(x,z,w,d);
  F.B(steel,0x77787a,x,(h+roof)*.5,z,w,h-roof,d);
  F.B(steel,0x43484c,x,h,z,w+.064,.114,d+.074);
  for(let i of [-1,1])F.B(steel,0x616266,x,h+.091,z+i*d*.49,w+.111,.131,.093)
 }
 for(let x of [-20.522,-18.706,-16.866])F.B(silver,0xa5a6a6,x,13.629,33.209,1.414,1.011,.107);
}
