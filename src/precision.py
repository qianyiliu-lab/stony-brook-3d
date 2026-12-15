from enhance_util import amend
amend("features.js",
("stall(-3,11.98,1.57,33,6.1,2.65,0xb58d6a);","""stall(-3,11.98,1.57,33,6.1,2.65,0xf7d8bc,brickVeneer);
 for(let i=-8;i<=6;i++){
 stall(i*2-.91,7.49,1.974,1.84,2.16,.095,i%3===0?0x6d8391:0x536d76,glazing);
 stall(i*2,8.54,2.12,.12,.16,.15,0x313b40)
 }
 for(let i=-4;i<=4;i++){
 stall(i*1.42-.69,2.81,2.49,1.21,.056,.045,0xadb5ba,solid);
 stall(i*1.42-.69,4.21,2.49,1.25,.104,.076,0x161b22);
 }
 for(let k=0;k<3;k++){
 let u=7.9+k*1.5;
 stall(u,7.33,2.095,1.38,2.052,.07,0x312b28);
 stall(u,7.33,2.139,1.21,1.89,.065,[0xc9442e,0xb6a658,0x4a6f73][k]);
 for(let j=0;j<4;j++)stall(u,7.92-j*.09,2.18,.94-j*.062,.056,.018,0xf2e7cf)
 }
 for(let i of [-1,1]){
 stall(-2+i*12,3.13,3.5,.58,2.78,.67,0xd2c7a9);
 stall(-2+i*12,2.21,5.6,.574,1.03,.574,0x445963,solid,pole);
 stall(-2+i*12,2.765,5.6,.65,.074,.65,black,solid,pole)
 }
 for(let k=0;k<22;k++)stall(10.73+k*.18,6.99,3.3,.056,1.24,.058,zinc,solid);
 stall(12.73,7.66,3.3,4.22,.065,.113,zinc,solid);
 stall(12.73,6.33,2.88,4.55,.439,1.81,0xb19983);
 """),
 ("stall(-1,1.6,6.33,34,.38,8.53,0xbcb299)","""stall(-1,.73,6.33,34,2.12,8.53,0xbcb299)
 for(let j=0;j<11;j++)stall(-1,.05+j*.076,13.96-j*.303,34,.105+j*.152,.346,0xb8b0a5)
 for(let x of [-17,-4,7.8,15.95]){
 for(let j=0;j<11;j++)stall(x,1.06+j*.152,13.96-j*.303,.054,.066,.35,zinc,solid)
 for(let j=0;j<3;j++)stall(x,.58+j*.76,13.96-j*1.515,.054,1.12,.068,zinc,solid)
 }"""),
 ("stall(-4,4.96,3.35,24,1.33,3.22,0xddd3ba);","stall(-4,4.96,3.35,24,1.33,3.22,0xd9cbb2);"),
 ("0x3a4148" if False else "for(let j=-7;j<=7;j++)","for(let j=-6;j<=6;j++)"),
 ("let brickVeneer=mat", "let brickVeneer=mat"),
 ("Wang(0,5.24,12,30,10.5,11,0xffffff", "Wang(0,5.24,12,30,10.5,11,0xc2b6ab"),
 ("Wang(0,3.3,17.52,28,6.6,.4,0xffffff", "Wang(0,3.3,17.52,28,6.6,.4,0xc2b6ab"))
amend('ui.js',("const floor=(x,z)=>g(x,z)+lm.groundHeight(x,z)+1.73;", """function floor(x,z){
 let u=(x-134)*.9877+(z+94)*.1564,v=(z+94)*.9877-(x-134)*.1564;
 let f=lm.groundHeight(x,z);
 if(u>-18&&u<16&&v>0&&v<14.1)f=Math.max(f,clamp((14.11-v)*.52,.04,1.8));
 return g(x,z)+f+1.73
 }"""))
amend('daylight.js',('m.map=d;m.normalMap=n;',"""m.map=d;m.normalMap=n;"""),('if(nm===\'Brick bond\')',"""if(nm==='Wang • struck masonry'){
   const wall=tex['red_brick_03-Diffuse'].clone(),relief=tex['red_brick_03-nor_gl'].clone();
   wall.repeat.set(29,9);wall.needsUpdate=true;relief.repeat.copy(wall.repeat);relief.needsUpdate=true;
   m.color.set(0xffffff);m.map=wall;m.normalMap=relief;m.normalScale.setScalar(.33)
  }
  if(nm==='Brick bond')"""))
