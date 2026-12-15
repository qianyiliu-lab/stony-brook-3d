// Low building between Physics, Chemistry and Harriman. The survey supports
// three distinct exterior roof elevations. Secondary wall colours, louvers
// and plain door leaves are approximations. No interior volume is shown.
{
 const F=start('Van de Graaff • exterior',60912005,.1587825451);
 const {B,rod,lid,rim}=F;
 const main=[[-10.167,23.958],[16.474,23.958],[16.474,19.188],[22.316,19.188],
  [22.316,-18.791],[-10.166,-18.791]];
 const lower=[[-29.18,1.136],[-10.121,1.136],[-10.122,-19.177],[-29.146,-19.171]];
 const side=[[16.428,23.938],[22.27,23.938],[22.27,19.092],[16.428,19.092]];
 const copper=0x7a7468,metal=0x645e58;
 const wallcolor=rgb(1.967,2.031,2.106);
 const capColor=rgb(1.282,1.524,1.688);
 function plate(poly,h,top,tone){
  lid(poly,h,tone);rim(poly,top,.101,.287,metal);
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[X,Z]=poly[(i+1)%poly.length];
   const width=hypot(X-x,Z-z),f=F.local(x,z,atan2(Z-z,X-x));
   const base=Math.min(-.669,f.at(0,0),f.at(width,0),f.at(width*.5,0));
   f.slab(brick,wallcolor,0,width,base-.684,top-.071,0,.289);
   f.slab(precast,capColor,0,width,h-.185,h-.119,.043,.177);
   f.slab(folds,0x666563,0,width,h-.082,top-.023,-.236,.081);
   for(let j=2.683;j<width-1.041;j+=5.616){
    const g=f.at(j,.216);
    f.B(brick,tint(wallcolor,.88),j,(top+base)*.5,.023,.146,top-base-.273,.163,0,.774,5);
    if(j>6&&j<width-6){
     f.B(steel,metal,j,g+.743,.119,.066,1.683,.094);
     f.B(steel,metal,j,(h+g+1.586)*.5,.122,.071,Math.max(.145,h-g-1.534),.083)
    }
   }
   for(const x of [.11,width-.113]){
    const u=f.at(x,0);
    if(h-u<1.573)continue;
    f.B(precast,tint(capColor,1.411),x,(h+u)*.5,.016,.201,h-u+.067,.094,0,.653,5)
   }
   if(i===0&&poly===main||i===3&&poly===main){
    const x=i===0?14.71:5.871;
    const g=Math.min(-.753,f.at(x,.377))+.035,w=1.931;
    f.B(steel,0x343535,x,g+1.124,.043,w+.167,2.294,.087);
    for(let s of [-1,1]){
     f.B(steel,0x676968,x+s*w*.25,g+1.091,.097,w*.487,2.176,.068);
     f.B(silver,0x878880,x+s*.123,g+1.128,.154,.052,.257,.077);
     f.B(steel,0x83847f,x+s*w*.25,g+.074,.141,w*.484,.114,.039)
    }
    f.B(precast,white,x,g+2.344,.117,w+.347,.148,.504,0,.738,5);
    markerLight(f,x,g+2.537,.121);
    flagstone(f,x-1.561,x+1.561,.002,2.63,{step:.736,base:.057})
   }
   if(width>18)for(let x of [width*.176,width*.727]){
    f.B(steel,metal,x,h-.724,.057,1.413,.748,.089);
    f.decal(fins,0x8e8982,x-.654,x+.645,h-1.052,h-.391,.108)
   }
  }
 }
 plate(main,2.373,2.674,rgb(.721,.822,.903));
 plate(lower,1.019,1.127,rgb(.997,1.126,1.218));
 plate(side,1.581,1.684,rgb(.784,.852,.923));
 // Exterior box outlines occupy the measured plateaux on the dark membrane.
 const cabinet=(x,z,w,d,h,top,nx,nz)=>{
  roofPlant(F,x,z,w,d,h,top-.091,false);
  const r=Math.min(w/(2*nx),d/(2*nz))*.791;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const u=x-w*.5+w*(i+.5)/nx,v=z-d*.5+d*(j+.5)/nz;
   rod(steel,0x575650,[u,top-.032,v],[u,top+.092,v],r,r,9);
   for(let k=0;k<4;k++)B(silver,0x929796,u,top+.103,v,r*1.932,.017,.037,0,.758,1,k*PI*.25)
  }
 };
 cabinet(5.748,11.314,2.644,5.361,2.373,5.423,2,4);
 cabinet(9.131,11.696,1.76,7.414,2.373,4.014,1,5);
 cabinet(-21.674,-13.961,3.506,3.079,1.019,2.79,1,1);
 B(silver,0x999e9e,-22.226,1.956,-11.128,1.781,1.666,3.103);
 roofPlant(F,13.211,8.54,1.842,1.886,2.373,3.811,false);
 roofPlant(F,8.177,5.479,1.935,2.492,2.373,3.884,false);
 redLine(F,6.989,8.037,9.689,8.037,3.279,.581,.664);
 redLine(F,9.707,8.037,12.788,8.037,3.257,.581,.536);
 redLine(F,5.819,7.679,5.819,10.519,3.197,.617,.543);
 for(let x of [18.073,20.948]){
  B(silver,0x958e84,x,1.669,22.74,1.632,.183,1.539);
  rod(steel,0x878884,[x,1.704,22.74],[x,2.024,22.74],.63,.597,12);
  rod(silver,0xbbb8ab,[x,1.991,22.74],[x,2.166,22.74],.726,.196,12)
 }
 clearLights(F,-28.772,21.792,-18.981,1.146);
 finish()
}
