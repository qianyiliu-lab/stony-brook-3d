// ASH dome. The horizontal centre, drum elevation and radius are the
// robust fit to 44 points (north_geoscience.py), not guessed standard sizes.
{
 const dome=F.local(-7.193,20.271,-.036),e=16.663,r=2.3134;
 const ash=std('observatory enamel',{roughness:.309,metalness:.387});
 const offWhite=0xe4e5e2;
 const hoop=(m,c,b,t,ra,rb=ra,n=48)=>dome.rod(m,c,[0,b,0],[0,t,0],ra,rb,n);
 hoop(steel,0x626867,high-.121,high+.317,2.511,2.412);
 hoop(folds,0xd9dbd7,high+.175,e-.093,2.261);
 hoop(steel,0x969c9d,e-.173,e-.037,2.324,2.368);
 hoop(ash,offWhite,e-.067,e+.033,2.373,2.357);
 // A thin folded metal drum under a deep roller rail.
 for(let j=0;j<36;j++){
  const a=j*PI/18;
  const face=dome.local(2.263*cos(a),2.263*sin(a),a-PI*.5);
  face.B(ash,0xc9c9c3,0,15.129,0,.045,2.749,.039)
 }
 const Q=R.part(ash),o=Q.p.length/3,M=64,N=15;
 const tp=(a,b,t=r)=>[cos(b)*cos(a)*t,e+sin(b)*t,cos(b)*sin(a)*t];
 for(let i=0;i<=M;i++){
  const a=PI*2*i/M;
  for(let j=0;j<=N;j++){
   const b=(j/N)*(PI*.5-.0001),angle=dome.a+a;
   R.pt(Q,...dome.p(...tp(a,b)),cos(b)*cos(angle),sin(b),cos(b)*sin(angle),offWhite,i/M,j/N,.931+sin(b)*.062);
   if(i<M&&j<N){
    const k=o+i*(N+1)+j;
    Q.i.push(k,k+1,k+N+2,k,k+N+2,k+N+1)
   }
  }
 }
 // Closed sliding shutter, plus ribs on the 16 pressed panels. The ribs
 // narrow naturally toward the opening at the crown.
 for(let i=0;i<16;i++){
  const a=i*PI/8;
  for(let j=0;j<10;j++){
   const b=PI*j/20,t=PI*(j+1)/20;
   const p=tp(a,b,r+.011),q=tp(a,t,r+.011);
   if(abs(q[0])<.472||abs(p[0])<.502)continue;
   dome.rod(ash,0xc7c7c4,p,q,.019,.019,4)
  }
 }
 const sx=.611,curve=sqrt(r*r-sx*sx);
 const capT=(a,s,ext=0)=>[s*sx,e+(curve+.136+ext)*sin(a),(curve+.136+ext)*cos(a)];
 const closeMap=std('observatory leaf',{roughness:.389,metalness:.371,side:T.DoubleSide});
 for(let j=0;j<32;j++){
  const a=PI*j/32,t=PI*(j+1)/32;
  dome.quad(closeMap,j%16===0?0xd0d0ca:offWhite,capT(a,-1),capT(a,1),capT(t,1),capT(t,-1));
  for(let sign of [-1,1]){
   dome.quad(closeMap,0x949ea0,capT(a,sign),capT(a,sign,-.173),capT(t,sign,-.173),capT(t,sign));
   dome.rod(ash,offWhite,capT(a,sign,.022),capT(t,sign,.022),.034,.034,5)
  }
  if(j%5===3)dome.rod(ash,0xc7c7cd,capT(a,-1),capT(a,1),.017,.017,5)
 }
 dome.B(steel,0x787d7f,0,14.936,2.287,1.125,2.091,.151);
 dome.B(ash,0xc3bfb5,0,14.902,2.387,1.013,1.99,.059);
 dome.rod(silver,0x737876,[.311,14.883,2.442],[.459,14.883,2.442],.027);
 // Gridded roof strips from the orthophoto. Their laser heights nearly
 // coincide with the membrane, so keep these dark insets flush.
 function modules(l,u,z,v,n,m,h){
  const du=(u-l)/n,dz=(v-z)/m;
  B(steel,0x939594,(l+u)/2,h+.005,(z+v)/2,u-l,.082,v-z);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const k=l+i*du+.014,b=z+j*dz+.014;
   const hue=pick([0x474c4f,0x41484c,0x475158,0x545962,0x454c4f]);
   F.quad(steel,hue,[k,h+.056,b+dz-.055],[k+du-.055,h+.056,b+dz-.055],[k+du-.055,h+.056,b],[k,h+.056,b])
  }
 }
 modules(-10.519,-8.279,-10.294,15.996,3,34,high);
 modules(-11.459,-3.826,15.974,24.124,10,11,high+.003);
 modules(-3.788,14.421,17.179,19.414,24,3,high);
 modules(-19.611,-18.648,-10.471,15.187,1,26,high);
 modules(-10.659,-2.833,20.444,22.562,9,3,high+.071);
 modules(19.987,50.884,21.024,21.991,33,1,low);
 modules(42.171,43.112,5.441,20.918,1,16,low);
 // Three long utility enclosures. Each chamber has an independent seam,
 // outlet, short pedestal and capped fan, arranged in the surveyed rows.
 function chamber(f,l,r,v,V,n,h,t){
  const d=V-v,dx=(r-l)/n;
  f.B(precast,form,(l+r)/2,(h+t)*.5,(v+V)/2,r-l,t-h,d,0,.814,5);
  for(let i=0;i<n;i++){
   const x=l+(i+.5)*dx,z=v+d*.473;
   f.B(steel,0xb4ac9f,x,t-.064,v+d*.5,dx-.028,.127,d+.076);
   f.B(steel,0x877f74,x-dx*.5,t+.043,v+d*.5,.091,.163,d+.201);
   f.B(precast,stained,x-dx*.5,(h+t)*.5,V,.134,t-h,.173,0,.691,5);
   f.panel(grate,0xa59d8e,x-dx*.316,x+dx*.316,h+.457,t-.356,V+.045,1.843);
   f.B(steel,0x635c53,x,t+.089,z,.866,.153,.73);
   f.rod(steel,0x514f4d,[x,t+.145,z],[x,t+.327,z],.254,.319,8);
   f.rod(steel,0x8b857e,[x,t+.319,z],[x,t+.375,z],.36,.342,8);
   if(i%5===3)f.B(steel,0x646361,x+.386,t+.317,z-.447,.274,.619,.309)
  }
 }
 chamber(F,-22.581,15.113,26.431,31.447,10,high-.048,15.746);
 chamber(F,15.419,51.77,26.541,31.412,9,low-.079,12.236);
 chamber(F.local(-28.034,0,PI*.5),-59.313,-12.046,-5.058,.002,13,low-.073,12.259);
 chamber(F.local(57.803,0,-PI*.5),-17.377,1.128,-4.867,.031,5,low-.063,12.267);
 // Air handlers and exhausts by the roof hatch.
 roofPlant(F,-15.321,18.571,5.651,3.166,high,17.423,true);
 roofPlant(F,47.899,18.967,5.836,3.435,low,13.829,true);
 roofPlant(F,45.303,2.182,2.963,5.767,low,12.919,true);
 redLine(F,-12.647,18.58,-11.641,18.58,15.061,.693,.862);
 redLine(F,-11.641,18.58,-11.641,25.117,15.061,.691,.839);
 redLine(F,45.487,5.021,45.487,17.298,11.252,.683,.523);
 for(const x of [-.89,-.176])rod(steel,0x777c7d,[x,high,14.117],[x,high+1.441,14.117],.036,.036);
 for(let k=0;k<4;k++)rod(silver,0x8a8d8a,[-.897,high+.377+k*.351,14.117],[-.173,high+.377+k*.351,14.117],.026,.026)
}
