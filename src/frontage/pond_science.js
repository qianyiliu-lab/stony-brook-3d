// Computer Science buildings close both northern sight lines across Roth
// Pond. Old CS is the two-storey brick building. New CS is Mitchell Giurgola's
// L-shaped 2015 building with a glass stair and timber canopy facing the pond.
{
 start('New Computer Science • 2015');
 const F=origin(theBlocks.get(529707497),.149854181);
 const {B,rod,lid,rim,quad}=F;
 const ochre=rgb(1.843,1.423,1.263),iron=0x454749,ash=0xe3e0d5;
 const wood=std('cedar sunshade',{roughness:.759});
 const veneer=[0xb07749,0x986038,0xa67545,0xb47d54,0xbf8955,0xaf7442];
 const canopy=std('entrance downlights',{roughness:.22,emissive:0xffd291,emissiveIntensity:2.16});
 const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]];
 function roofBox(x,z,w,d,y,bottom,color,trim=cap){
  const ring=rect(x,z,w,d);
  B(steel,0x403d3d,x,bottom+.043,z,w,.121,d);
  lid(ring,y,color);rim(ring,y+.039,.107,.227,trim)
 }
 function enclosure(x,z,w,d,h0,h,grille=true){
  let edge=rect(x,z,w,d);
  B(silver,0x959697,x,(h+h0)/2,z,w,h-h0,d);
  lid(edge,h+.022,rgb(1.39,1.38,1.465));
  rim(edge,h+.052,.107,.089,0x444342);
  for(let side of [-1,1]){
   let f=F.local(x+side*w/2,z,-side*PI*.5);
   if(grille){
    f.decal(fins,0x777b7e,-d/2+.562,d/2-.562,h-1.237,h-.59,.013);
    for(let j=1;j<d-1;j+=3.121)f.B(steel,0x898e93,-d/2+j,(h+h0)*.5,.025,.056,h-h0,.059)
   }
   let end=F.local(x,z+side*d/2,side>0?0:PI);
   if(grille)end.decal(fins,0x87888a,-w/2+.22,w/2-.22,h-1.12,h-.46,.014);
  }
 }
 function office(f,w,n,start=0,floors=2,first=0,base=.068){
  const {slab,B}=f,pitch=4.21,step=w/n;
  const top=base+pitch*floors+.692;
  slab(brick,ochre,start-.054,start+w+.044,-2.281,base+.853,.012,.413);
  for(let k=0;k<floors;k++){
   let h=base+pitch*k,low=h+.851,high=h+2.958;
   if(first===2&&k===0){
    slab(brick,ochre,start-.05,start+w+.051,.832,.973,.012,.441);
    slab(brick,ochre,start-.05,start+w+.051,3.649,high+pitch-2.10,.012,.451);
    const trim=0xaea996;
    for(let j=0;j<n;j++){
     const m=start+step*(j+.5),l=m-step*.367,r=m+step*.367;
     slab(paint,trim,m-step*.5,l,.969,3.649,.097,.387);
     slab(paint,trim,r,m+step*.5,.969,3.649,.097,.387);
     slab(paint,trim,l,r,.968,1.043,.103,.372);
     slab(paint,trim,l,r,3.372,3.651,.103,.387);
     opening(f,l,r,1.041,3.382,.097,2,{divider:2.832,recess:.164,sheers:false,brown:0xbab8ae,light:j%3===0});
     B(silver,0xbebaae,m,1.026,.072,r-l+.074,.086,.311)
    }
    continue
   }
   slab(brick,tint(ochre,.973+.057*rand()),start-.05,start+w+.051,high,high+pitch-2.10,.012,.451);
   for(let j=0;j<n;j++){
    let m=start+step*(j+.5),a=start+step*j;
    let width=min(2.198,.629*step),l=m-width/2,r=m+width/2;
    for(let [x,y]of [[a-.02,l+.005],[r-.005,a+step+.02]])slab(brick,ochre,x,y,low-.009,high+.008,.012,.436);
    if(first===1&&k===0&&j===1){
     opening(f,l,r,low,high,0,2,{divider:high-.532,sheers:false,brown:0xc2c1b6})
    }else{
     const protrude=first===2&&(j===5||j===10)&&k>0;
     opening(f,l,r,low,high,protrude?.46:0,2,{divider:high-.581,sheers:false,brown:0x9c9790,light:rand()<.219,recess:.127});
     if(protrude){
      for(let x of [l,r])B(steel,0x343739,x,h+1.903,.172,.093,2.282,.701);
      B(steel,0x313034,m,high+.012,.165,width+.145,.108,.685);
      B(steel,0x414343,m,low-.034,.165,width+.165,.113,.727)
     }
    }
    B(silver,0xb8b2a3,m,low-.018,.013,width+.083,.081,.319);
    if(k>0&&first===2){
     if(![5,10].includes(j))B(silver,0xbcbcb5,m+.502,h+1.928,.139,.031,2.74,.421);
     if(j%6===1)f.decal(fins,0xc3c3b8,m-.275,m+.275,high+.417,high+.683,.043)
    }
   }
  }
  slab(steel,cap,start-.06,start+w+.06,top-.058,top+.12,.127,.42);
 }
 // The long research wing has three storeys. Orthos locate two independent
 // mechanical boxes, and a narrow strip of clerestory glazing on the roof.
 roofBox(-3.701,-15.423,25.424,57.853,13.485,13.091,rgb(2.596,2.581,2.647));
 // Ground returns show the tall louvered spine continues beyond the
 // rectangular plant in both directions, leaving both west corners open.
 enclosure(-10.431,-11.144,7.753,33.888,13.46,18.866,true);
 enclosure(-4.294,-12.806,4.973,54.524,13.46,18.858,true);
 enclosure(-10.539,-34.023,4.021,3.107,13.46,16.689,true);
 enclosure(.936,-13.151,5.344,46.472,13.404,16.041,false);
 for(let u of [-1.778,3.624]){
  let f=F.local(u,-13.146,u<0?PI/2:-PI/2);
  opening(f,-23.176,23.176,13.687,15.968,.158,33,{sheers:false,divider:0,vision:wallglass});
 }
 for(let j=0;j<6;j++){
  let z=-34.746+j*8.687;
  B(silver,0x9f9e9c,-.045,16.773,z,.87,1.284,.852);
  B(steel,0x424342,-.045,17.457,z,1.103,.154,1.081)
 }
 for(let u of [-11.046,-5.492])for(let j=0;j<5;j++){
  let z=-23.622+2.372*j;
  B(silver,0xb4b5af,u,19.325,z,3.028,.838,1.932);
  for(let k of [-1,1]){
   let x=u+.694*k;
   rod(steel,0x30333a,[x,19.71,z],[x,19.824,z],.545,.572,13);
   for(let t=0;t<5;t++)B(silver,0x7a7978,x,19.853,z,1.121,.029,.042,0,.79,1,t*PI/5)
  }
 }
 let west=F.local(-16.26,-44.116,PI*.5),east=F.local(9.018,13.285,-PI*.5);
 west.slab(brick,ochre,-.09,57.558,-2.013,.918,0,.329);
 west.slab(brick,ochre,-.09,57.558,3.069,5.517,0,.329);
 west.slab(brick,ochre,-.09,57.558,11.413,13.547,0,.329);
 west.slab(steel,cap,-.118,57.567,13.528,13.681,.113,.416);
 for(let j=0;j<13;j++){
  let x=7.624+j*3.463;
  west.slab(brick,ochre,j===0?-.09:x-3.463+1.085,x-1.085,.918,3.069,0,.329);
  opening(west,x-1.085,x+1.085,.918,3.069,.019,2,{sheers:false,brown:0xb5b1a8,recess:.138,divider:2.488});
  if(j===12)west.slab(brick,ochre,x+1.085,57.558,.918,3.069,0,.329)
 }
 // Deep horizontal sun-shade ladders stand off the west-facing lab windows.
 const louvers=std('lab louvers',{metalness:.217,roughness:.319});
 for(let j=0;j<8;j++){
  let x=8.039+5.293*j;
  west.slab(brick,ochre,j===0?-.09:x-5.293+2.61,x-2.61,5.517,11.417,0,.329);
  opening(west,x-2.61,x+2.61,5.517,11.417,.019,4,{sheers:true,brown:0xb0afa9,recess:.141,divider:8.54});
  if(j===7)west.slab(brick,ochre,x+2.61,57.558,5.517,11.417,0,.329);
  for(let e of [x-2.62,x+2.62]){
   west.B(silver,0xb4b2b4,e,8.514,.426,.095,6.603,.979);
   for(let h of [6.317,10.367])west.B(silver,0x979b97,e,h,.813,.17,.153,.936)
  }
 }
 for(let z of [5.822,10.149])for(let j=0;j<4;j++)
  west.B(louvers,0xc7c8c1,26.588,z+j*.324,1.126,42.512,.111,.285);
 office(east,54.376,15,3.128,3,2);
 opening(east,-.01,3.139,.253,13.113,.027,2,{vision:wallglass,divider:0,sheers:false});
 for(let y of [3.887,8.136,12.489])east.B(steel,0x423e3c,1.559,y,.077,3.204,.861,.249);
 const north=F.local(9.086,-44.352,PI);
 office(north,25.432,7,0,3);
 const inner=F.local(-16.27,13.412,0);
 inner.slab(brick,ochre,0,25.369,-1.709,13.466,0,.576);
 opening(inner,3.562,20.292,.018,10.798,.166,11,{vision:wallglass,divider:4.24,sheers:false});
 // Atrium passage between north-south and east-west wings.
 B(steel,0x373638,-3.71,9.148,14.251,17.608,.29,2.21);
 B(brick,ochre,-3.554,11.306,15.106,18.177,4.269,4.149,0,.773,5);
 roofBox(-3.598,15.013,18.398,4.513,13.481,13.177,rgb(2.493,2.472,2.528));
 B(steel,0x585955,5.197,9.078,19.54,.633,.579,8.196);
 for(let [u,s]of [[-12.53,1],[5.071,-1]]){
  let f=F.local(u,14.124,s*PI*.5);
  opening(f,-1.044,1.044,.161,9.171,.012,2,{sheers:false,divider:4.198,vision:wallglass})
 }
 // Brick classroom bar at the right of the projecting entrance.
 roofBox(18.771,23.156,26.803,15.691,9.238,8.852,rgb(2.516,2.56,2.61));
 enclosure(20.944,23.744,20.876,9.643,9.181,13.353,true);
 const south=F.local(5.362,30.956);
 office(south,26.88,7);
 office(F.local(32.24,30.987,-PI/2),15.742,4);
 office(F.local(32.24,15.251,PI),26.88,7);
 const westBar=F.local(-18.29,15.128,PI/2);
 westBar.slab(brick,ochre,0,16.067,-1.763,4.897,0,.356);
 westBar.slab(steel,cap,-.067,16.151,4.821,4.967,.062,.259);
 opening(westBar,9.241,12.193,1.131,2.779,.204,2,{sheers:false,divider:0,recess:.128});
 const terrace=F.local(-18.289,31.192);
 terrace.slab(brick,ochre,-.051,14.241,-1.872,4.888,0,.435);
 terrace.slab(steel,cap,-.083,14.289,4.815,4.964,.065,.289);
 roofBox(-11.137,23.209,14.222,16.094,4.857,4.506,rgb(2.183,2.24,2.181));
 B(brick,ochre,-11.121,2.096,15.268,14.354,5.537,.329,0,.77,5);
 // Upper timber pergola wraps around two sides of an enclosed lounge.
 roofBox(-9.167,22.569,10.658,12.422,9.232,8.817,rgb(2.401,2.412,2.418));
 B(paint,0xaa9e8e,-9.189,9.154,22.579,10.461,.131,12.281);
 for(let [x,z,a,w]of [[-14.422,28.031,0,10.301],[-14.444,15.726,PI/2,12.32],[-4.143,15.679,PI,10.46]]){
  let f=F.local(x,z,a);
  opening(f,0,w,4.874,8.934,.041,round(w/1.263),{sheers:false,divider:8.064,vision:wallglass});
  for(let j=0;j<round(w/2.847);j++)f.B(wood,pick(veneer),1.153+j*2.847,6.951,.311,.186,4.092,.178)
 }
 for(let j=0;j<29;j++){
  let x=-17.941+j*.4934;
  B(wood,pick(veneer),x,8.203,29.768,.119,.209,4.801)
 }
 for(let j=0;j<26;j++)B(wood,pick(veneer),-15.941,8.218,15.066+j*.491,4.676,.21,.114);
 for(let x of [-18.041,-14.698,-11.37,-8.03,-4.679])B(wood,0x9b653b,x,6.398,30.832,.215,3.658,.208);
 B(wood,0x875637,-11.285,8.084,30.853,13.982,.228,.208);
 // The upper glass volume leans outward seven degrees toward the lake.
 // Its folded canopy reaches the LAS high point of 12.65 m at the front.
 const tower=F.local(.719,34.83);
 const h0=3.986,h1=11.415,width=8.842;
 const rake=y=>(y-h0)*.096;
 const transom=std('atrium painted beams',{metalness:.265,roughness:.397});
 const atriumGlass=wallglass;
 tower.B(steel,0x303035,0,h0+.171,-2.318,width,.529,4.707);
 tower.B(paint,ash,0,h0+.471,-5.702,width,.18,11.45);
 for(let j=0;j<5;j++){
  let x=width*(j/5-.5),end=x+width/5;
  tower.quad(atriumGlass,0x8cabb4,[x,h0,0],[end,h0,0],[end,h1,rake(h1)],[x,h1,rake(h1)]);
 }
 for(let j=0;j<=5;j++){
  let x=width*(j/5-.5);
  tower.rod(transom,0x4e5359,[x,h0,.048],[x,h1,rake(h1)+.043],j===0||j===5?.116:.053,j===0||j===5?.116:.053,7)
 }
 for(let j=0;j<=8;j++){
  let h=h0+(h1-h0)*j/8;
  tower.B(transom,0x525961,0,h,rake(h)+.035,width+.271,.072,.224)
 }
 for(let s of [-1,1]){
  let r=tower.local(width/2*s,-3.977,-PI/2*s);
  let l=s===1?-4.707:-.036,u=s===1?.036:4.707;
  opening(r,l,u,.157,h1,.023,3,{sheers:false,divider:h0,vision:wallglass});
  for(let j=0;j<12;j++)r.B(steel,0x424951,(l+u)*.5,1.03+j*.87,.062,u-l,.076,.127)
 }
 // A recessed vestibule, perimeter flashings and two rows of metal panels.
 tower.B(transom,0x49505a,0,3.926,-.182,width,.787,.514);
 tower.B(transom,0x3c4048,0,4.312,-.105,width,.054,.554);
 tower.B(transom,0x494f56,0,3.557,-.174,width,.082,.52);
 tower.B(transom,0x515457,-3.721,1.91,-.632,1.284,3.812,.371);
 tower.B(transom,0x515457,1.163,1.909,-.632,1.389,3.811,.371);
 tower.B(steel,0x53565a,-1.293,3.522,-.821,3.519,.937,.364);
 for(let u of [-3.74,1.164])for(let y of [.836,1.759,2.681])
  tower.B(steel,0x262627,u,y,-.433,1.255,.027,.057);
 door(tower,-1.293,.113,-.442,3.496,2.891);
 opening(tower,-3.053,.467,3.021,3.527,-.422,3,{divider:0,recess:.103,back:.071,sheers:false});
 opening(tower,1.811,4.381,.13,3.886,-.229,2,{sheers:false,divider:2.064,vision:wallglass});
 for(let x of [-4.343,4.343])tower.B(transom,0x3c4248,x,1.894,.016,.187,3.858,.192);
 tower.B(silver,0x6a737a,-1.179,3.547,.568,5.713,.214,3.259);
 for(let j of [-1,1])tower.rod(canopy,0xe8ddbf,[-1.179+1.36*j,3.421,1.147],[-1.179+1.36*j,3.448,1.147],.361,.362,18);
 for(let z of [-2.846,-5.638]){
  for(let k=0;k<4;k++){
   let x=-3.28+k*2.073,y=4.611;
   tower.B(paint,0x9d3031,x,y,z,1.188,.514,.733,0,.784);
   tower.B(paint,0x862528,x,y+.322,z-.302,1.154,.618,.149);
   tower.rod(canopy,0xf2ebcd,[x,7.318,z],[x,9.164,z],.055,.057,9)
  }
 }
 tower.B(paint,0xb9b7a8,0,7.451,-8.414,8.874,7.246,.232);
 for(let j=0;j<=4;j++)tower.rod(silver,0xb7b9b8,[-3.809+1.917*j,4.471,-.581],[-3.809+1.917*j,5.572,-.581],.021);
 tower.B(wood,0x976138,0,5.559,-.585,7.67,.053,.064);
 const L=-3.91,U=5.291,V=16.418,E=39.482,ht=z=>11.081+(z-V)*.0684;
 for(let j=0;j<62;j++){
  let x=L+(U-L)*j/62,X=L+(U-L)*(j+1)/62;
  quad(wood,pick(veneer),[x,ht(V)-.287,V],[X+.0008,ht(V)-.287,V],[X+.0008,ht(E)-.287,E],[x,ht(E)-.287,E],1,[x,0]);
 }
 tower.B(wood,0xb48b57,0,11.614,-1.009,width,.426,3.613);
 tower.B(transom,0x42484d,0,11.607,.718,width,.403,.133);
 for(let s of [-1,1])tower.B(transom,0x4c5054,s*(width/2-.029),11.527,-1.57,.134,.34,4.602);
 quad(steel,0x989899,[L,ht(E),E],[U,ht(E),E],[U,ht(V),V],[L,ht(V),V]);
 for(let x of [L,U]){
  const side=F.local(x,0);
  for(let j=0;j<3;j++)rod(silver,0x817f7f,[x,ht(V)-.073-j*.089,V],[x,ht(E)-.073-j*.089,E],.072,.073,6);
 }
 for(let z of [V,E])B(silver,0x666c72,(L+U)/2,ht(z)-.143,z,U-L,.294,.084);
 paving(tower,-1.267,-.411,9.119,6.644);
 const threshold=.107;let strip=tower.at(-1.31,1.54);
 tower.B(precast,tan,-1.267,threshold-.067,-.14,5.833,.133,.971,0,.781,5);
 tower.quad(precast,tan,[-4.18,strip+.049,1.592],[1.594,strip+.049,1.592],[1.594,threshold+.004,.331],[-4.18,threshold+.004,.331],5);
 shrubs(south,.751,11.981,.813,.841,.612);shrubs(south,14.241,25.245,.841,.842,.561);
 shrubs(west,2.421,50.412,1.318,1.482,.66);
 shrubs(terrace,1.398,12.862,1.156,1.172,.492);
 // Courtyard paving and curved low-seat edging alongside the research bar.
 paving(east,23.291,.192,10.051,38.617);
 shrubs(east,4.548,42.328,.934,1.261,.69);
 for(let j=0;j<16;j++){
  let a=(j-7.5)*.104,x=24.151+11.879*sin(a),z=4.779+11.879*(cos(a)-.651);
  let y=east.at(x,z);
  east.B(brick,ochre,x,y+.179,z,1.273,.54,.694,0,.772,5,-a);
  east.B(precast,stone,x,y+.473,z,1.272,.096,.762,0,.783,5,-a)
 }
 for(let s of [-1,1]){
  let f=F.local(-10.412+s*4.268,39.834);
  let h=f.at(0,0);
  f.B(precast,tan,0,h+.467,0,2.752,.097,.645,0,.852,5);
  for(let u of [-.891,.891])f.B(precast,shade,u,h+.196,0,.46,.48,.554,0,.798,5)
 }
 finish()
}
// The older Computer Science wing has running spandrels, grouped slot
// windows, a recessed first storey and an orthogonal duct network on top.
{
 start('Computer Science • original wing');
 const F=origin(theBlocks.get(54719325),.163439413);
 const {B,lid,rim,rod}=F,brown=rgb(1.298,1.558,1.753);
 const floorY=.542,h=7.958;
 lid(F.q,h,0x95979b);rim(F.q,h+.102,.221,.198,0x6f6d6c);
 for(let i=0;i<F.q.length;i++){
  let [f,w]=F.edge(i);
  let over=[2,4,6,11,13,16,20,25,27,28,30].includes(i);
  const {B,slab}=f,d=over?.97:.03;
  const hue=tint(brown,.91+.136*rand());
  slab(precast,shade,-.156,w+.156,-2.018,1.272,-d+.091,.449);
  slab(precast,tan,-.081,w+.081,3.692,4.337,.136,d+.746);
  slab(precast,stone,-.061,w+.061,7.359,8.037,.118,.59);
  if(w<7.09||[22,23,29,33].includes(i)){
   slab(brick,hue,-.136,w+.136,.833,7.377,.012,1.382);
   if(w>2.682&&[8,14,17,23].includes(i))door(f,w/2,f.at(w/2,.812)+.064,.208,1.978,2.383);
   continue
  }
  let count=max(1,round(w/7.426)),pitch=w/count;
  for(let j=0;j<count;j++){
   const x=pitch*(j+.5),n=j%4===1?3:4;
   let group=(n-1)*.731+.435;
   const entry=(i===11&&j===count-2)||(i===27&&j===1)||(i===6&&j===0)||(i===30&&j===2);
   for(let k=0;k<2;k++){
    const low=k?4.338:floorY,high=k?7.377:3.697,sill=k?5.023:1.286,head=k?6.923:3.163;
    const out=k?.014:-d;
    slab(brick,hue,x-pitch/2-.018,x+pitch/2+.018,low,sill+.026,out,.278);
    slab(brick,hue,x-pitch/2-.018,x+pitch/2+.018,head-.011,high,out,.283);
    if(k===0&&entry){
     door(f,x,max(floorY,f.at(x,.639))+.04,out+.139,2.391,2.568);
     for(let dir of [-1,1])B(brick,hue,x+dir*(pitch*.25+.586),2.222,out-.147,pitch*.5-1.137,2.996,.315,0,.82,5);
     B(silver,0x7e8489,x,3.38,.461,3.834,.151,1.396);
     B(glow,0xf9eacd,x,3.296,.619,1.643,.043,.123);
     paving(f,x,.288,4.177,2.98);continue
    }
    const nn=k?n:(j%3===1?0:3);
    if(!nn){
     slab(brick,hue,x-pitch/2-.019,x+pitch/2+.019,sill-.015,head+.017,out,.318);
     continue
    }
    let last=x-pitch*.5-.011;
    for(let a=0;a<nn;a++){
     let c=x+(a-(nn-1)/2)*.738,l=c-.229,r=c+.229;
     if(l>last)slab(brick,hue,last,l,sill-.014,head+.018,out,.313);
     opening(f,l,r,sill,head,out,1,{divider:0,sheers:j%3===0,recess:.18,brown:0x626064});
     last=r
    }
    slab(brick,hue,last,x+pitch*.5+.013,sill-.014,head+.018,out,.313)
   }
   if(over&&(j===0||j===count-1)){
    const u=j===0?.148:w-.143;
    B(brick,hue,u,2.06,-d*.541,.32,3.352,d+.119,0,.721,5)
   }
  }
  if(i===11||i===25||i===27)for(let j=0;j<count;j++){
   if(j%4!==3&&!(i===11&&j===count-2)){
    let x=pitch*j;shrubs(f,x+.513,x+pitch-.361,.674,1.237,.47)
   }
  }
 }
 // Following the orthophoto's actual rectangular duct runs.
 function line(x1,z1,x2,z2,y,d){
  let a=atan2(z2-z1,x2-x1),len=hypot(x2-x1,z2-z1);
  const f=F.local(x1,z1,a);
  f.B(silver,0x888786,len/2,y,0,len,d*.758,d);
  for(let x=1.083;x<len;x+=2.461){
   f.B(steel,0x58585a,x,y,0,.063,d*.781,d+.041);
   if(x%4.926<2.461)f.B(steel,0x373635,x,(y+h)*.5-.047,0,.112,y-h+.117,.417)
  }
 }
 // The low eastern wing has a secondary service deck below the ducts.
 B(brick,brown,10.911,8.292,12.485,22.826,.723,13.844,0,.824,5);
 lid([[-.51,5.611],[-.51,19.418],[22.357,19.418],[22.337,5.611]],8.734,0x939398);
 B(steel,0x716962,10.908,8.729,19.437,22.913,.118,.123);
 for(let v of [[-54,5.441,51.266,5.359,9.204,1.559],[-53.538,-46.82,-53.484,6.146,9.235,1.438],
  [-49.221,-43.773,-49.432,-13.031,9.165,1.294],[25.36,5.415,25.82,13.12,9.514,1.451],[25.12,11.95,51.479,11.777,9.308,1.592],
  [-47.84,-10.391,-47.847,5.514,9.216,1.435],[-53.861,-7.244,-38.686,-7.283,9.211,1.063],
  [-44.222,-36.19,-44.186,-15.997,9.36,1.148],[8.641,6.767,8.621,13.272,9.711,.899]])line(...v);
 for(let j=0;j<7;j++)line(-52.47,-43.944+j*5.161,-46.591,-44.47+j*5.161,9.146,.619);
 for(let j=0;j<6;j++)line(-44.069+7.412*j,5.724,-44.533+7.412*j,12.519,8.769,.872);
 for(let [u,v,w,d,y]of [[-51.723,-3.701,4.962,14.267,11.341],[-58.112,-3.393,4.348,12.727,11.201],
    [-42.61,-36.491,6.017,3.928,11.749],[44.569,6.48,15.471,2.117,11.162],
    [21.143,9.888,3.961,10.183,10.284],[-13.491,12.322,5.517,3.889,10.289]]){
  B(silver,0x929391,u,(h+y)/2,v,w,y-h,d);
  B(steel,0x666662,u,y+.053,v,w+.169,.113,d+.123);
  for(let i of [-1,1]){
   let f=F.local(u,v+i*d/2,i<0?PI:0);
   f.decal(fins,0x949a96,-w*.462,w*.462,y-1.151,y-.272,.028)
  }
  for(let i of [-1,1])rod(steel,0x505351,[u+i*w*.246,y+.103,v],[u+i*w*.246,y+.359,v],.775,.771,13)
 }
 finish()
}
