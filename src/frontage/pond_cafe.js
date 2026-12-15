// Roth dining. The survey shows one long hip over the north dining room
// and two smaller hips on the end pavilions. The service roof is flat.
{
 start('Roth Café');
 const F=origin(theBlocks.get(60922575),.14522594);
 const zinc=std('standing seam roof',{metalness:.36,roughness:.457,side:T.DoubleSide});
 const darkZinc=0x414349;
 const base=4.957,loft=9.186,roof=13.36,roofSide=14.624;
 const {B,rod,quad}=F;
 F.lid(F.q,roof,0x756f68);
 F.rim(F.q,roof+.124,.199,.211,cap);
 function hip(u,v,w,d,h0,h1){
  const f=F.local(u,v,w>d?0:PI/2),W=max(w,d),D=min(w,d),A=W*.5,B=D*.5,H=max(.019,(W-D)/2);
  f.B(precast,tan,0,(h0+roof)*.5-.016,0,W-.21,h0-roof+.082,D-.22,0,.815,5);
  f.B(steel,0x2d2c2f,0,h0-.032,0,W,.143,D);
  for(let s of [-1,1]){
   const t=f.local(0,0,s===1?0:PI);
   const a=[-A,h0,B],b=[A,h0,B],c=[H,h1,0],d=[-H,h1,0];
   t.quad(zinc,darkZinc,a,b,c,d,2.38,[0,0],[.797,.797,1,1]);
   t.quad(zinc,0x45484f,b,[A,h0,-B],[H+.003,h1,0],c);
   for(let j=0,n=round(W/.484);j<=n;j++){
    const x=(j/n-.5)*W,t0=min(1.,(A-abs(x))/B);
    if(t0<.01)continue;
    t.rod(steel,0x696967,[x,h0+.017,B],[x,h0+(h1-h0)*t0+.024,B*(1-t0)],.029,.025,5)
   }
   for(let j=1,n=round(D/.451);j<n;j++){
    const z=D*(j/n-.5),t0=1-abs(z/B);
    t.rod(steel,0x656665,[A,h0+.013,z],[A-B*t0,h0+(h1-h0)*t0+.023,z],.026,.025,5)
   }
   for(let j of [-1,1])t.rod(steel,0x292c32,[j*A,h0+.027,B],[j*H,h1+.038,0],.074,.062,7)
  }
  f.rod(steel,cap,[-H,h1+.026,0],[H,h1+.026,0],.094,.094,7)
 }
 hip(.055,-13.88,28.448,10.589,14.57,17.416);
 hip(-18.681,-2.811,11.356,11.525,14.496,17.543);
 hip(18.769,-1.956,10.998,11.917,14.49,17.418);
 for(let i=0;i<F.q.length;i++){
  let [f,w]=F.edge(i);
  const {B,slab,panel,decal,rod}=f;
  if([0,12,15].includes(i)){
   const count=i===15?3:1,doorway=i===12;
   const dx=w/count;
   slab(precast,shade,-.121,w+.121,.462,base-.023,-.041,1.033);
   panel(boards,0xebe8dc,-.002,w+.002,base-2.42,base-.073,-.033,2.672);
   for(let j=0;j<=count;j++){
    const u=dx*j;
    B(precast,stone,u,8.261,-.857,.424,12.871,2.249,0,.708,5);
    panel(boards,0xeee9d9,u-.19,u+.19,base-.195,roofSide+.084,.275,2.672);
    B(steel,cap,u,roofSide+.175,-.794,.448,.104,2.17)
   }
   for(let j=0;j<count;j++){
    const x=dx*(j+.5),l=dx*j+.198,r=dx*(j+1)-.197;
    let top=roofSide-.713;
    slab(precast,tan,l,r,loft-.378,loft+.421,.117,2.631);
    slab(precast,stone,l,r,top,roofSide,.121,1.25);
    decal(damp,0xffffff,l,r,loft-.369,loft+.423,.122);
    decal(damp,0xffffff,l,r,top+.002,roofSide,.126);
    B(steel,0x272327,x,roofSide+.026,.053,r-l,.119,.162);
    if(doorway)sign(f,'ROTH CAFETERIA',x,loft+.024,.269,5.962,.661,'dark');
    for(let k=0;k<2;k++){
     let h=k?loft+.407:base+(doorway?0:.376),t=k?top+.013:loft-.373;
     let z=k?0:-1.896;
     let zones=doorway&&!k?[[l,x-1.07],[x+1.07,r]]:[[l,r]];
     if(doorway&&!k){
      door(f,x,base,z,2.17,2.569);
      opening(f,x-1.081,x+1.081,base+2.569,t,z,2,{sheers:false,divider:t-.567,vision:wallglass})
     }
     for(let [a,b]of zones){
      const n=round((b-a)/1.417);
      opening(f,a,b,h,t,z,n,{sheers:k===0&&!doorway,vision:wallglass,divider:t-.674,recess:.068,light:k===1&&j%2===1});
      B(steel,black,(a+b)/2,h+.517,z-.053,b-a,.067,.11);
      for(let q=0;q<n;q++){
       let ux=a+(q+.5)*(b-a)/n;
       B(steel,black,ux,h+.257,z-.042,.046,.486,.086);
       if(q%2===0){
        B(steel,black,ux-.237,t-.366,z-.479,.016,.738,.016);
        rod(glow,0xd1c285,[ux-.237,t-.731,z-.479],[ux-.237,t-.562,z-.479],.172,.052,9)
       }
      }
      if(!k&&!doorway)slab(precast,tan,a,b,base-.07,h+.013,-1.726,.734)
     }
    }
    for(let k=-2;k<=2;k++){
     let u=x+(r-l)*.179*k;
     rod(silver,0x899293,[u,loft-.653,-.476],[u,loft-.363,-.476],.091,.101,10);
     rod(glow,0xe2c789,[u,loft-.672,-.476],[u,loft-.65,-.476],.073,.073,10)
    }
    if(i===0)paving(f,x,-1.65,5.44,w);
    else if(i===15){
     for(let t=l+.848;t<r-.485;t+=1.381)shrubs(f,t-.338,t+.338,.739,1,.784);
     paving(f,x,-1.71,.331,r-l-.118);
     if(j===1){
      const u=x+2.42,v=4.486,y=f.at(u,v);
      B(precast,tan,u,y-.033,v,1.464,.19,.914,0,.767,5);
      B(steel,0x48564a,u,y+.498,v,1.314,.919,.797);
      B(steel,0x586257,u,y+.983,v,1.35,.096,.82);
      B(steel,0x2f3931,u,y+.53,v+.405,.02,.884,.015);
      for(let k of [-1,1]){
       B(silver,0xacae9d,u+k*.052,y+.481,v+.419,.021,.163,.029);
       B(paint,0xdbdbc6,u+k*.323,y+.793,v+.406,.148,.084,.008)
      }
     }
    }
    else{
     B(precast,shade,x,base-.127,-.814,w-.39,.254,2.404,0,.862,5);
     paving(f,x,.334,10.61,6.927)
    }
   }
   continue
  }
  let high=[3,11,13,14,16,17].includes(i)?roofSide:roof;
  let rear=[4,5,6,7,8,9,10].includes(i);
  slab(rear?brick:precast,rear?cocoa:tan,-.145,w+.139,1.348,high,.004,.526,.718);
  if(!rear)panel(boards,0xf1f1de,.004,w-.004,base-.31,high-.021,.026,2.672);
  slab(precast,tan,-.112,w+.112,high-.388,high,.072,.545);
  if(w>3.22&&[3,11,13,14,16].includes(i)){
   let l=i===3||i===11?.363:1.317,r=w-1.85;
   opening(f,l,r,loft+.075,roof-.377,.202,max(1,round((r-l)/1.418)),{vision:wallglass,sheers:false,divider:roof-1.059,recess:.109});
   B(silver,0x858079,(l+r)*.5,roof-.123,.765,r-l+.409,.156,1.708);
   if(i===3||i===11)door(f,(l+r)*.5,loft+.005,.326,2.251,2.711)
  }else if(rear&&w>3.020){
   let count=round(w/4.57);
   for(let j=0;j<count;j++){
    let x=(j+.5)*w/count;
    if(i===7||i===9)door(f,x,8.813,.216,2.315,2.566);
    else{
     opening(f,x-1.376,x+1.376,10.282,12.151,.174,2,{divider:11.63,sheers:false,recess:.139});
     B(precast,stone,x,10.217,.058,2.891,.147,.431,0,.838,5)
    }
   }
  }
  B(steel,cap,w*.5,high+.086,.043,w+.184,.146,.164)
 }
 // Connecting steel decks at upper level and retaining walls below them.
 for(let d of [-1,1]){
  const u=18.991*d,start=d>0?4.06:3.176;
  let last=loft;
  for(let j=0;j<13;j++){
   const z=start+j*1.173,s=9.147-j*.056;
   B(steel,0x302f30,u,s-.164,z+.537,3.036,.328,1.192);
   B(paint,0x77756d,u,s+.002,z+.537,2.941,.068,1.19);
   if(j%4===0){
    B(steel,0x393735,u,s/2+1.121,z,2.979,.169,.192);
    for(let r of [-1,1])B(steel,black,u+1.274*r,s*.5+.743,z,.156,s-1.677,.161)
   }
   for(let r of [-1,1]){
    let x=u+r*1.411;
    B(steel,black,x,s+.565,z,.064,1.12,.062);
    for(let h of [.189,.403,.611,.816,1.123])rod(steel,black,[x,s+h,z],[x,s+h-.056,z+1.183],h>1?.041:.009)
   }
   last=s
  }
 }
 // Measured equipment pairs and fans on the lower service roof.
 for(let u of [-7.19,5.859]){
  B(steel,0x514b44,u,roof+.299,3.269,3.121,.631,6.158);
  B(silver,0xbcbcb4,u,roof+1.491,3.269,2.881,1.817,5.876);
  B(paint,0xc6c3bc,u,roof+2.416,3.269,2.978,.076,5.947);
  for(let j=0;j<3;j++)for(let k of [-1,1]){
   let x=u+.66*k,z=1.541+j*1.476;
   rod(steel,0x222221,[x,roof+2.432,z],[x,roof+2.563,z],.476,.492,12);
   for(let i=0;i<5;i++)B(silver,0x555654,x,roof+2.569,z,.859,.014,.042,0,.791,1,i*PI*.4)
  }
 }
 for(let i=0;i<19;i++){
  let x=(i%2===0?1:-1)*(9.33+1.86*(i%3)),z=8.761+floor(i/4)*1.56;
  B(silver,0x8b8884,x,roof+.497,z,.747,1.119,.826);
  B(paint,0xafa99e,x,roof+1.092,z,.963,.147,1.032)
 }
 finish()
}
