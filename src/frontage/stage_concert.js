// Concert setup within the published stage box. Open aperture 46′4″ by
// 29′10″; rear wall 34′ behind the plaster line; apron projects 12′2″.
{
 const deck=stageFloor,black=0x161418,ap=7.0612,H=9.0932;
 const rear=plaster-10.3632;
 block(iron,0x252124,Um,deck-.706,(lip+rear)*.5,27.436,1.361,lip-rear);
 let pitch=(lip-rear)/105;
 for(let j=0;j<105;j++){
  let v=rear+(j+.5)*pitch,breakpoint=-5.095+rand()*10.191,l=Um-13.633;
  for(let [a,b]of [[-13.633,breakpoint],[breakpoint,13.633]]){
   let x=Um+(a+b)*.5,k=choose([0xc98854,0xba8556,0xd49561,0xcb9063,0xd79b65]);
   let pool=.82+.15*exp(-(((v+98)/4.111)**2));
   block(deckwood,color(k,pool),x,deck-.027,v,b-a-.001,.054,pitch-.0012,0,.0008,1.461)
  }
 }
 block(wood,0x5c3828,Um,deck-.584,lip-.021,15.859,1.131,.089);
 for(let j=-31;j<=31;j++)block(wood,0x382724,Um+j*.249,deck-.581,lip+.028,.011,1.071,.031);
 block(wood,0x915234,Um,deck-.055,lip+.026,15.883,.093,.119,0,.013);
 block(brass,0xb8884e,Um,deck-.123,lip+.056,15.855,.029,.054);
 collision(Um,lip,13.248,.11);
 for(let f of [-1,1]){
  const x=Um+7.31*f;
  for(let j=0;j<6;j++){
   let v=lip+(j+.5)*.238,t=deck-.19*(j+1);
   block(iron,0x282223,x,t-.155,v,1.273,.315,.236);
   block(wood,0xb17e4d,x,t-.019,v,1.268,.041,.24);
   block(brass,0xdbb675,x,t+.003,v+.108,1.265,.012,.034)
  }
  collision(Um+7.995*f,lip-3.19,.077,9.305);
  rod(brass,0x95704a,[Um+7.99*f,deck+.913,lip-.43],[Um+7.99*f,pit+.832,lip+1.459],.034);
  for(let j=0;j<3;j++){
   let v=lip-.24+j*.751,h=deck-j*.57;
   rod(brass,0x987958,[Um+7.99*f,h-.189,v],[Um+7.99*f,h+.844,v],.024)
  }
  // Side returns around the proscenium. Folding wall joints and suspended
  // line arrays correspond to the concert-shell photographs.
  let cx=Um+f*(ap+half)*.5;
  block(wood,0x9c6844,cx,deck+H*.5,plaster-.126,half-ap,H,.291,0,.009);
  block(wood,0x75422a,Um+f*(ap+.079),deck+H*.5,plaster+.043,.216,H+.122,.652);
  block(wood,0xb47748,cx,deck+4.446,plaster+.237,half-ap-.208,8.913,.435,0,.015);
  for(let k of [-1,1]){
   block(iron,0x36231b,cx+f*1.749*k,deck+1.889,plaster+.468,.021,3.779,.038);
   for(let j=0;j<5;j++){
    let h=deck+4.125+j*.491,off=(j%2?.22:0);
    let x=cx+k*.368+off;
    quad(wood,[x-.379,h,plaster+.459],[x,h-.286,plaster+.739],[x+.325,h,plaster+.459],[x,h+.296,plaster+.567],0xa77245);
   }
  }
  block(iron,0x302622,cx,deck+3.77,plaster+.466,3.512,.027,.03);
  let dx=Um+8.459*f;
  rod(iron,black,[dx,8.643,plaster+.846],[dx,deck+7.613,plaster+.846],.032);
  for(let i=0;i<9;i++){
   let t=i/8,y=deck+7.58-i*.343,z=plaster+.89+.496*t*t;
   block(iron,black,dx,y,z,.937,.324,.518,.104*f,.026);
   block(iron,0x292929,dx,y,z+.266,.854,.282,.026,.104*f);
   for(let h of [-.076,.019,.114])block(iron,0x131316,dx,y+h,z+.286,.856,.018,.024,.104*f)
  }
 }
 block(iron,black,Um,deck+H+2.378,plaster,27.316,4.764,.321);
 block(wood,0x6c432c,Um,deck+H+.152,plaster+.172,2*ap+.617,.354,.482);
 // Concrete stage grid is above the suspended clouds. The ceiling of the
 // concert shell hides the loft from most audience views.
 let grid=deck+19.0246;
 block(iron,black,Um,grid,(rear+plaster)*.5,27.334,.165,10.33);
 for(let i=0;i<17;i++){
  let v=plaster-.172-i*.47;
  rod(iron,0x373536,[Um-9.14,grid-.814,v],[Um+9.14,grid-.814,v],.031,.032,7)
 }
 const backPlane=plaster-7.85;
 collision(Um,backPlane+.109,15.153,.217);
 function acoustic(x1,z1,x2,z2,n){
  const len=hypot(x2-x1,z2-z1),a=atan2(z2-z1,x2-x1),dx=cos(a),dz=sin(a);
  function p(x,h,d){return [x1+dx*x-dz*d,deck+h,z1+dz*x+dx*d]}
  block(wood,0xb69774,...p(len/2,4.211,-.128),len,8.449,.252,a);
  const pitch=len/n,rise=1.157;
  for(let j=0;j<=n;j++)block(wood,0xe3cea6,...p(j*pitch,4.098,.142),.062,8.195,.397,a,.006);
  for(let k=0;k<=7;k++){
   let y=k*rise;
   block(wood,0xdbc7a3,...p(len/2,y+.057,.111),len,.072,.448,a,.009);
   if(k===7)continue;
   for(let i=0;i<n;i++){
    let x=i*pitch+.026,w=pitch-.061;
    let h0=y+.063,h1=h0+rise-.044;
    const f=(i+k)%2,d0=f?.389:.02,d1=f?.02:.389;
    quad(wood,p(x,h0,d0),p(x+w,h0,d1),p(x+w,h1,d1),p(x,h1,d0),choose([0xe2caa1,0xd6b994,0xe9cd9f,0xd5bd96]),1,[i*pitch,k*rise],f?[.91,.57,.78,1]:[.61,.94,1,.78])
   }
  }
 }
 acoustic(Um-6.025,backPlane,Um+6.025,backPlane,8);
 acoustic(Um-7.034,plaster,Um-6.025,backPlane,5);
 acoustic(Um+6.025,backPlane,Um+7.034,plaster,5);
 for(let f of [-1,1])collision(Um+6.327*f,plaster-3.766,.23,8.471,.117*f);
 for(let j=0;j<6;j++){
  let v=backPlane+.815+1.608*j;
  for(let i=-3;i<=3;i++){
   let x=Um+i*1.861,h=deck+7.976;
   block(wood,0xd4b78e,x,h,v,1.816,.124,1.542,0,.014);
   block(iron,0x473931,x,h-.075,v,.827,.026,.346);
   rod(iron,0x28241f,[x,h-.176,v],[x,h-.087,v],.174,.213,14);
   rod(bulb,0xffdfa3,[x,h-.191,v],[x,h-.163,v],.113,.115,12);
   for(let f of [-1,1])block(wood,0x76513a,x,h-.071,v+.588*f,1.379,.028,.041)
  }
 }
 for(let [z,h] of [[plaster+1.34,7.981],[plaster+4.98,9.73],[plaster+7.131,10.246]]){
  block(wood,0xd7b99a,Um,deck+h,z,14.157,.196,2.093);
  for(let i=-4;i<=4;i++){
   let x=Um+1.58*i;
   rod(iron,0x251f1c,[x,deck+h-.171,z],[x,deck+h-.093,z],.129,.144,10);
   rod(bulb,0xffdfa9,[x,deck+h-.18,z],[x,deck+h-.16,z],.079,.079,10);
   if(i%3===0)rod(iron,0x241e19,[x,deck+h,z],[x,10.63,z],.02)
  }
 }
 // An original concert grand. The keyboard, bridge, two string registers,
 // bent rim, raised lid, lyre, pedals and stool are independent geometry.
 {
  const angle=1.397,cs=cos(angle),sn=sin(angle),X=Um-.06,Z=plaster-.81;
  const pos=(x,y,z)=>[X+x*cs-z*sn,deck+y,Z+x*sn+z*cs];
  const B=(mat,col,x,y,z,w,h,d,bev=0)=>block(mat,col,...pos(x,y,z),w,h,d,angle,bev);
  const line=(mat,c,x,y,z,u,v,k,r,r2=r,n=8)=>rod(mat,c,pos(x,y,z),pos(u,v,k),r,r2,n);
  const ebony=0x101117,gold=0xc48c37;
  collision(X,Z-.237,1.607,2.701,angle);
  let outline=new T.Shape();
  outline.moveTo(-.764,-.665);outline.lineTo(.764,-.665);outline.lineTo(.764,-.136);
  outline.bezierCurveTo(.76,.38,.49,.464,.338,.74);
  outline.bezierCurveTo(.169,1.046,.286,1.368,.056,1.546);
  outline.bezierCurveTo(-.119,1.723,-.429,1.784,-.626,1.631);
  outline.bezierCurveTo(-.767,1.514,-.764,1.344,-.764,1.15);outline.closePath();
  function deckShape(name,mat,col,height,thick,tilt){
   let g=new T.ExtrudeGeometry(outline,{depth:thick,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2,curveSegments:15});
   g.rotateX(-PI*.5);g.translate(.764,0,0);g.rotateZ(tilt);g.translate(-.764,height,0);
   const a=g.attributes.position,c=new T.Color(col),rgb=new Float32Array(a.count*3);
   for(let i=0;i<a.count;i++)c.toArray(rgb,3*i);
   g.setAttribute('color',new T.BufferAttribute(rgb,3));
   let o=new T.Mesh(g,mat);o.name='Staller • piano '+name;o.position.set(...pos(0,0,0));o.rotation.y=-angle;
   o.castShadow=o.receiveShadow=true;root.add(o)
  }
  deckShape('sound box',piano,ebony,.636,.225,0);
  deckShape('cast frame',brass,0x895727,.863,.026,0);
  deckShape('concert lid',piano,0x17161b,.974,.041,.54);
  const path=outline.getPoints(19);
  for(let j=1;j<path.length;j++){
   let a=path[j-1],b=path[j];
   const p=(v,h)=>pos(v.x,h,-v.y);
   quad(piano,p(a,.8),p(b,.8),p(b,.99),p(a,.99),ebony);
   rod(piano,ebony,p(a,.977),p(b,.977),.019,.019,7)
  }
  /* @grand_scale */
  // Folding music desk and lyre-shaped brass fittings.
  B(piano,ebony,0,1.013,.478,.785,.032,.102,.013);
  for(let j of [-1,1]){
   line(piano,ebony,j*.352,1.009,.461,j*.352,1.245,.37,.018,.016,8);
   line(piano,ebony,j*.294,1.012,.373,j*.294,1.182,.413,.008,.007,7);
   B(brass,gold,j*.347,1.031,.49,.038,.028,.016,.006)
  }
  B(piano,ebony,0,1.245,.37,.724,.037,.037,.008);
  for(let j=-3;j<=3;j++)line(piano,ebony,j*.079,1.009,.461,j*.084,1.245,.37,.009,.01,7);
  /* @grand_keyboard */
  for(let [x,z]of [[-.634,.584],[.633,.584],[-.284,-1.4]]){
   line(piano,ebony,x,.629,z,x,.09,z,.072,.04,10);
   line(brass,gold,x,.117,z,x,.055,z,.048,.037,9);
   line(brass,gold,x-.029,.045,z,x+.029,.045,z,.043,.043,9)
  }
  line(piano,ebony,.561,.985,.097,.374,1.664,.018,.019,.013,9);
  for(let f of [-1,1])line(piano,ebony,.121*f,.638,.596,.115*f,.122,.631,.021,.017);
  B(piano,ebony,0,.123,.643,.306,.059,.115,.012);
  for(let f of [-1,0]){
    B(brass,gold,f*.082,.146,.737,.035,.019,.188,.008);
    B(brass,0xdbab5a,f*.082,.149,.808,.0427,.0234,.075,.0103)
  }
  B(piano,ebony,0,.437,1.392,.721,.084,.399,.031);
  /* @grand_stool */
  collision(...[pos(0,0,1.39)[0],pos(0,0,1.39)[2]],.754,.417,angle)
 }
}
