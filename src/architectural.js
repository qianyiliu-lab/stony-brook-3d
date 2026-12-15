// Details based on NYS orthophotography. Dimensions are in local metres.
function roofDetails(){
 const a=.156,black=0x3a4148,steel=0xacaeab;
 function local(x,z,y,theta=a){
 return (u,v,t,w,h,d,col,mt=plain,rot=0,geo=cube)=>box(detail,x+cos(theta)*u-sin(theta)*t,y+v,z+cos(theta)*t+sin(theta)*u,w,h,d,theta+rot,col,mt,geo)
 }
 let glass=mat('Glass skylight',0x91b7c1,{metalness:.18,roughness:.35,emissive:0xffd8aa,emissiveIntensity:.06});glows.push(glass)
 if(!D.wangOverride){
 // Reflecting roof garden and atria at Wang
 const west=local(229,-104,-6.45),east=local(307,-99,-6.45);
 for(let w of [west,east]){
 w(0,9.34,0,14,5.55,28,0x807c78);
 w(0,12.23,0,14.6,.38,28.5,0x42434a);
 w(0,12.58,0,9,.64,25.1,0x799298,glazing);
 for(let x=-4.35;x<4.6;x+=1.44)w(x,12.93,0,.095,.13,25.08,black);
 for(let z=-12.5;z<13;z+=1.87)w(0,12.96,z,9.16,.125,.11,black)
 }
 const roof=local(277,-96,-6.45);
 roof(-4,7.59,-39,43,1.3,18,0x405950);roof(-4,8.28,-39,41,.11,16.42,0x325859,glazing);
 for(let u of [-24,16])roof(u,8.36,-39,.32,.27,17.2,0xc3bfb1);
 for(let d of [-47,-31])roof(-4,8.36,d,40.85,.28,.29,0xc3bfb1);
 for(let i=-5;i<=4;i++){
 roof(i*3.1,7.45,-11,2.9,1.6,6.9,0x838379);roof(i*3.1,8.41,-11,2.6,.47,6.5,0x637981,glazing)
 }
 let apex=new T.CylinderGeometry(.01,.71,1,4);
 for(let row=0;row<2;row++)for(let j=0;j<4;j++){
 roof(40+3.9*j,7.55,row*3.86+4.5,3.97,1.65,3.97,0xffffff,glass,pi/4,apex);
 roof(40+3.9*j,6.74,row*3.86+4.5,3.96,.32,3.96,0x465866)
 }
 for(let i of [-1,1]){
 for(let j=0;j<5;j++){
 let z=31.9-.32*j;
 roof(2.78*i,1.35+.079*j,z,.05,.055,.4,steel,solid);
 if(j%2==0)roof(2.78*i,.7+.079*j,z,.06,1.3,.06,steel,solid)
 }}
 }
 // Rolling fan banks, equipment enclosures and supply pipes on Chemistry
 if(!(typeof replacesQuad==='function'&&replacesQuad(60911995))){
 const chem=local(-59.9,-154.3,34.92);
 for(let u of [-31,-11,9,29]){
 chem(u,1.73,0,12,3.5,16,0xd2d2cb);chem(u,3.55,0,12.46,.2,16.4,black);
 for(let j=0;j<8;j++){
 let x=u+(j%2-.5)*4.6,z=(Math.floor(j/2)-1.5)*3.5;
 chem(x,4.26,z,2.02,1.45,2.02,0xbac3c4,solid,0,pole);
 chem(x,5.01,z,1.38,.072,1.38,0x4b5257,solid,0,pole)
 }
 for(let d of [-1,1])for(let j=0;j<7;j++)chem(u,1+j*.29,d*8.1,10,.121,.19,0x7d8080,solid)
 }
 for(let j=-3;j<4;j++)chem(-1,1.2,11+j*.46,77,.29,.29,0x939597,solid);
 }
 // Administration and its split-level garage now use measured heights in woodland/administration.js.
 // Distinct cooling pipes on research buildings
 for(let b of D.b)if([54722289,60911991,60912003,60922581,60922582,60911990].includes(b.id)&&!(typeof replacesQuad==='function'&&replacesQuad(b.id))){
 const vents=local(b.x,b.z,b.y+b.h);if(!inside(b.x,b.z,b.p))continue;
 for(let f of [-1,1])for(let j=0;j<6;j++){
 let x=j*2.9-7.3,z=f*3.91;
 if(!inside(x+b.x,z+b.z,b.p))continue;
 vents(x,1.39,z,1.14,2.96,1.14,0xc6c4be,solid,0,pole);
 vents(x,2.96,z,1.27,.27,1.27,0x889592,solid,0,pole);
 vents(x,3.117,z,.92,.07,.92,black,solid,0,pole)
 }}
 // Brick piers and concrete sills break the uninterrupted glazed bands.
 const acad=D.b.filter(v=>v.id===54719325&&!(typeof replacesRoth==='function'&&replacesRoth(v.id)));
 for(let b of acad){
 let {p,h,y}=b,l=Math.max(2,Math.round((h-.5)/3.72)),dy=(h-.54)/l;
 for(let i=0;i<p.length;i++){
 let [x,z]=p[i],[xx,zz]=p[(i+1)%p.length],n=hypot(x-xx,z-zz),ang=atan2(zz-z,xx-x);
 if(n<7)continue;
 let f=local(x,z,y,ang),count=Math.round((n-.7)/3.45),sw=(n-.55)/count;
 for(let j=0;j<count;j++)for(let k=0;k<l;k++){
 let u=.275+(j+.5)*sw;
 f(u,k*dy+.26*dy-.065,0,.69*sw,.14,.5,0xc6ada0);
 f(u,k*dy+.548*dy,0,.061,.575*dy,.21,black);
 f(u,k*dy+.856*dy,0,.63*sw,.144,.34,0x81524b);
 }
 for(let j=0;j<=count;j+=3)f(.275+sw*j,h*.5,0,.29,h-.43,.55,0x965846)
 }}
}
