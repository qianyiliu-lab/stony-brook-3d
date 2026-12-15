from enhance_util import amend
amend("world.js",("lib&&!top?6","lib&&!top?5"),("lib?2.10","lib?6.12"),("0x65636a" if False else "if(near&&id!=54509111)roofcolor=0x5f6169;", """if(near&&id!=54509111)roofcolor=0x5f6169;
 if([60911995,551685386,54723530,884030734,509971885,510000932,60911996].includes(id))roofcolor=0xe6e5df;
 if(id===60912004)roofcolor=0x8c9f94;
 if(id===54509111)roofcolor=0xb6ad9f;
 if(id===54721788)col=0xc79876;"""),
("if(wang&&!top&&ax>257", """if(lib&&!top){
  if(len<4.6)continue;
  let bays=Math.max(1,Math.round(len/5.85)),space=len/bays;
  for(let j=0;j<=bays;j++){
   let t=j*space;ledge(t,.50,Y+8.03,16.06,1.12,.42,0xdcd1bd);
   if(j===bays)continue;
   for(let k=0;k<3;k++){
    let q=t+space*(k+.5)/3;
    ledge(q,.87,Y+18.91,2.55,.13,.08,0x686862);
    strip(q-.348,q+.348,Y+17.76,Y+20.07,.158,windows[2],0xe0e6eb,.0625,1,Math.floor(rnd()*16)/16)
   }
   for(let l=0;l<4;l++){
    let low=Y+[.11,4.99,9.08,13.2][l],high=Y+[3.49,7.07,11.18,15.36][l];
    ledge(t+space*.5,space-.43,(high+low)*.5,high-low+.18,.1,.094,0x272f35);
    strip(t+.28,t+space-.28,low,high,.159,windows[0],l?0xe5f5ff:0xabbcbf,3/16,1,Math.floor(rnd()*16)/16)
    for(let m=1;m<3;m++)ledge(t+space*m/3,.085,(high+low)/2,high-low,.13,.175,0x42464c,solid)
   }
  }
  for(let y of [3.47,7.16,11.27,15.46])ledge(len/2,len,Y+y,.19,.61,.18,0xcfc3aa);
  ledge(len/2,len,Y+16.24,.62,1.04,.26,0xd5c9b3);
  continue
 }
 if(staller&&!top){
  if(len<13)continue;
  if(az<-92&&bz<-87&&ax>88&&bx<=148)continue;
  for(let k=0;k<3;k++){
   let y=Y+4.1*k+2.32;
   if(k<2&&az<-82)continue;
   let nb=Math.max(1,Math.round(len/6.01));
   for(let j=0;j<nb;j++){
    let u=len/nb;strip(j*u+.34,(j+1)*u-.34,y,y+1.52,.085,windows[0],0xdef1f7,4/16)
   }
  }
  ledge(len/2,len,Y+13.6,.18,.34,.09,0x857563);
  continue
 }
 if(wang&&!top&&ax>257"""),
("strip(0,len,bottom,h,0,wall[+rock],col,len/5,(h-bottom)/5);","strip(0,len,bottom,h,0,wall[staller?0:+rock],col,len/5,(h-bottom)/5);"),
("if(!wang&&!lib&&!staller&&H>4&&!top)", "if(!wang&&!lib&&!staller&&!sac&&H>4&&!top&&id!==54509111)"))
amend('features.js',
("door(0,2.48,.35,22,4.96,1.36,0x293b41,glazing);door(0,5.1,1.69,23,.72,3.6,0x9c8875)","""door(0,1.72,.14,15.5,3.43,1.32,0x293b41,glazing);door(0,4.12,.93,16.2,1.62,1.14,0xc3b397)"""),
("for(let i=-5;i<=5;i++)door(i*2,2.47,1.14,.13,4.96,.15,zinc);","""for(let i=-5;i<=5;i++)door(i*1.48,1.62,.85,.095,3.24,.15,0x303235);
 for(let i=-2;i<=2;i++){door(i*1.48+.34,1,.98,.041,.62,.042,ivory);door(i*1.48,2.63,.93,1.46,.088,.1,black)}
 door(0,.043,1,18,.123,5.64,0xb8ad95);
 for(let j=0;j<11;j++)door(0,.108,1+j*.25,8,.016,.034,0x87786c);"""),
("for(let i of [-1,1])door(i*10,2.51,3.06,.51,5.1,.51,0xbeb6a8)","for(let i of [-1,1])door(i*7.82,1.64,1.33,.56,3.35,.63,0xbeb6a8)"),
("sign(detail,'FRANK MELVILLE JR. MEMORIAL LIBRARY',9-3.56*s,5.11,5.8+3.56*c,18,.61,a);","""sign(detail,'Frank  Melville  Jr.  Memorial',9-1.53*s,4.52,5.8+1.53*c,8.2,.42,a,'#201f21');
 sign(detail,'L I B R A R Y',9-1.53*s,3.92,5.8+1.53*c,6.5,.63,a,'#14191e');"""),
("stall(-3,3.3,.4,30,6.6,2.4,0x3f5968,glazing);","""stall(-3,5.2,.5,31,8.1,2.6,0x405260,glazing);
 stall(-3,11.98,1.57,33,6.1,2.65,0xb58d6a);
 stall(-3,15.14,1.57,33.45,.25,2.94,0x544339);
 stall(-3,6.38,1.91,31,.14,.2,0x35373b);
 for(let i=-8;i<=6;i++)stall(i*2,5.49,2.06,.132,7.1,.211,0x353a40);
 for(let i=-4;i<5;i++){
 stall(i*1.42-.71,3.23,2.3,1.27,2.87,.12,0x253238,glazing);
 stall(i*1.42,3.23,2.41,.098,2.87,.15,0x181f29);
 stall(i*1.42-.71,2.93,2.47,1.25,.064,.094,zinc)
 }
 stall(-4,4.96,3.35,24,1.33,3.22,0xddd3ba);
 for(let j=0;j<16;j++){
 stall(-16.5-j*.33,1.78+(15-j)*.091,3.23,.35,3.5+(15-j)*.182,3.37,0xe0d6c3);
 stall(-16.5-j*.33,4.04+(15-j)*.182,4.99,.38,1.18,.22,0xd7cab2)
 }
 stall(0,4.99,5.01,10.9,1.34,.094,0xa02d26);
 sign(detail,'S T A L L E R     /     L I V E',134-s*5.1,4.99,-94+c*5.1,9.68,.91,a);
 for(let j=-3;j<=2;j++)stall(j*5,10.27,3.26,.3,.22,1.09,0x34363a);
 """),
("for(let j=-9;j<7;j++)stall(j*1.91,3.3,1.67,.15,6.6,.22,zinc)","stall(-1,1.6,6.33,34,.38,8.53,0xbcb299)"),
("stall(-3,6.53,2.4,31,1.06,4,0x524946)","stall(0,1.75,6.09,32,.21,1.04,0x8f6152)"),
("130.35,6.58,-90.05,24,.94,a","130.55,11.87,-91.49,19,.86,a"))
amend('index.html',('<script src="light.js">','<script src="botany.js"></script><script src="light.js">'))
amend('light.js',('let air,updateOptics','let branches,air,updateOptics'),('updateOptics=await optics();','updateOptics=await optics();branches=addCanopies(flora);'),('air?.update(t,night);','air?.update(t,night);branches?.update(t);'))
amend('film.js',('air?.update(t,night);','air?.update(t,night);branches?.update(t);'))
amend('export.cjs',('lm.update(2,.04);','lm.update(2,.04);branches.woods.visible=false;for(let m of branches.original)m.visible=true;'))
