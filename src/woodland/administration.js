// The Administration Building and parking garage. East / south coordinates, metres.
// See woodland/ADMIN.md for the lidar, site photos and interpretation limits.
D.adminOverride=true;
function addAdministration(T,parent,D){
 const A=.157,ca=cos(A),sa=sin(A),W=-.112,N=-3.414;
 const origin=[224,34.3,A],shell=group('Administration • complex',parent);
 shell.position.set(224,0,34.3);shell.rotation.y=-A;
 const root=group('Administration • public halls',shell),garage=group('Administration • parking',shell);
 const E=new Fabric(T,shell),I=new Fabric(T,root),P=new Fabric(T,garage);
 const walls=[],views=[],lights=[];
 const world=(x,z)=>[224+x*ca-z*sa,34.3+z*ca+x*sa];
 const ground=(x,z)=>D.g(...world(x,z));
 const wall=(x,z,w,d,a=0,lo=-100,hi=100)=>walls.push([x,z,w,d,a,lo,hi]);
 const e=(...a)=>E.block(...a),i=(...a)=>I.block(...a),p=(...a)=>P.block(...a);
 const line=(r,m,c,a,b,w,n=7,d=w,caps=true)=>r.rod(m,c,a,b,w,d,n,caps);
 let seed=700301;function ran(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function map(kind){
  let brick=kind===0;
  return canvas(768,768,(ctx,w,h)=>{
   ctx.fillStyle=brick?'#91837a':kind===1?'#dddbd6':'#acaeb3';ctx.fillRect(0,0,w,h);
   if(brick)for(let j=0;j<51;j++)for(let k=-1;k<=19;k++){
    let x=w*(k+(j%2)*.5)/19,y=j*h/51,b=86+ran()*43;
    ctx.fillStyle='rgb('+b+','+(b*.798+ran()*8)+','+(b*.685+ran()*12)+')';
    ctx.fillRect(x+.82,y+.85,w/19-1.31,h/51-1.43);
    ctx.fillStyle='rgba(60,41,27,.41)';ctx.fillRect(x,y,w/19-.6,1.1)
   }
   for(let j=0;j<1721;j++){
    const x=ran()*w,y=ran()*h;
    ctx.fillStyle='rgba(91,76,65,'+(.037+.105*ran())+')';
    ctx.fillRect(x,y,ran()*1.521,ran()*(kind===1?72:3.2))
   }
   let pix=ctx.getImageData(0,0,w,h);
   for(let j=0;j<pix.data.length;j+=4){
    let x=(j/4)%w,y=Math.floor(j/4/w),q=(ran()+ran()-1)*(brick?21:31)+
      2.1*sin(9*tau*x/w+sin(2*tau*y/h))+
      3.1*cos(3*tau*y/h+sin(6*tau*x/w))+2.01*sin((x+2*y)*tau/w*5.0);
    if(kind===1)q+=6*cos(x*1.309)+3.26*sin(x*2.617);
    if(ran()<.008)q-=54.6*ran();
    for(let k=0;k<3;k++)pix.data[j+k]+=q
   }
   ctx.putImageData(pix,0,0)
  })
 }
 const face=(tag,opts={})=>E.surface('Administration • '+tag,{side:T.DoubleSide,...opts});
 const indoors=(tag,opts={})=>I.surface('Administration • '+tag,{side:T.DoubleSide,...opts});
 const concrete=face('fluted concrete',{map:map(1),roughness:.83});
 const block=face('umber masonry',{map:map(0),roughness:.88});
 const bitumen=face('bituminous roof',{map:map(2),roughness:.87});
 for(let [m,k] of [[concrete,.006],[block,.012],[bitumen,.003]]){
  m.bumpMap=m.map.clone();m.bumpMap.colorSpace=T.NoColorSpace;m.bumpMap.needsUpdate=true;m.bumpScale=k
 }
 const steel=face('anodized metal',{roughness:.32,metalness:.49});
 const coat=face('coated steel',{roughness:.38,metalness:.16});
 const blind=face('bronze tinted glazing',{roughness:.142,metalness:.37,envMapIntensity:1.13});
 const doorGlass=face('entry glazing',{transparent:true,opacity:.198,depthWrite:false,roughness:.093,metalness:.3,envMapIntensity:1.29});
 const lamp=face('desk lamps',{emissive:0xffd4a1,emissiveIntensity:.046,roughness:.4});glows.push(lamp);
 const canopy=face('blue glass canopy',{transparent:true,opacity:.534,roughness:.116,metalness:.118,envMapIntensity:1.156,emissive:0x3da7b9,emissiveIntensity:.151,depthWrite:false});
 const oculusGlass=face('oculus glazing',{transparent:true,opacity:.147,roughness:.131,metalness:.037,envMapIntensity:.946,depthWrite:false});
 const soffit=face('light wells',{roughness:.726});
 const edgeGlass=face('aqua glass edges',{transparent:true,opacity:.792,roughness:.183,metalness:.111,emissive:0x32838c,emissiveIntensity:.092,depthWrite:false});
 const plants=face('ornamental grasses',{roughness:.73});
 const floorM=indoors('terrazzo',{roughness:.333});
 const plaster=indoors('gypsum wall',{roughness:.837});
 const acousticGrain=canvas(256,128,(ctx,w,h)=>{
   ctx.fillStyle='#f9f8f6';ctx.fillRect(0,0,w,h);
   for(let y=2;y<h;y+=4)for(let x=2;x<w;x+=4){
     ctx.fillStyle='rgba(30,29,28,'+(.147+.13*sin(y*174+x*13))+')';
     ctx.fillRect(x,y,.86,1.07)
   }
 });
 const acoustic=indoors('acoustic tile',{map:acousticGrain,roughness:.847});
 const oak=indoors('oak',{roughness:.364});
 const veneer=indoors('veneer',{roughness:.341});
 const metal=indoors('gallery aluminum',{metalness:.433,roughness:.32});
 const seating=indoors('upholstery');
 const display=indoors('glass display',{metalness:.18,roughness:.122,transparent:true,opacity:.149,depthWrite:false,envMapIntensity:1.162});
 const lum=indoors('atrium lighting',{emissive:0xffe4bf,emissiveIntensity:1.48});
 const white=0xede8dd,pale=0xddd4bd,sand=0xd0c6aa,cream=0xded1b4,al=0xb3b8ba,dark=0x2f2b27,black=0x282528,bronze=0x675445;
 const garageM=face('garage aggregate',{map:concrete.map,roughness:.83});
 const roofM=face('garage pavement',{map:bitumen.map,roughness:.719});
 const roadMark=face('weathered lane markings');
 const railP=face('garage aluminum',{metalness:.51,roughness:.396});
 const pLamp=face('parking lights',{emissive:0xffdeb6,emissiveIntensity:.132});glows.push(pLamp);
 function label(parent,str,x,y,z,w,h,a=0,ink='#fef8e9',bg=null,tilt=0,font='600 89px "Segoe UI", Arial'){
  let map=canvas(1536,159,(ctx,W,H)=>{
   if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
   ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
   ctx.fillText(str,W*.5,H*.49,W-16)
  },false);
  const mt=new T.MeshStandardMaterial({color:0xffffff,map,alphaTest:bg?0:.32,side:T.DoubleSide,roughness:.491,emissiveMap:map,emissive:0xffe6ca,emissiveIntensity:.128});
  mt.name='Administration • lettering';
  let o=mesh(parent,str,new T.PlaneGeometry(w,h),mt,false);
  o.position.set(x,y,z);o.rotation.order='YXZ';o.rotation.y=-a;o.rotation.z=tilt
 }
 function plane(r,m,col,x,y,z,w,d,scale=1,ao=[1,1,1,1]){
   r.quad(m,[x-w*.5,y,z+d*.5],[x+w*.5,y,z+d*.5],[x+w*.5,y,z-d*.5],[x-w*.5,y,z-d*.5],col,scale,[x/scale,z/scale],ao)
 }
 // Each local facade runs left to right as seen from outside.
 function front(x,z,a){
  const c=cos(a),s=sin(a);
  const at=(u,y,v)=>[x+u*c-v*s,y,z+v*c+u*s];
  const B=(m,col,u,y,v,w,h,d,b=0)=>e(m,col,...at(u,y,v),w,h,d,a,b,m===block?4.068:3.2,.786);
  B.at=at;B.angle=a;
  B.wall=(u,v,w,d,lo=-100,hi=100)=>{let [x,,z]=at(u,0,v);wall(x,z,w,d,a,lo,hi)};
  B.plate=(str,u,y,v,w,h,col)=>label(shell,str,...at(u,y,v),w,h,a,col);
  return B
 }
 // Recessed fixings and individual extruded letter faces. Letter outlines
 // are drawn in local fabrication coordinates and contain no font assets.
 function letters(B,x,y,z,width,height,bright){
  const V2=T.Vector2;
  function arc(cx,cy,rx,ry,a,b,n=10){
   return Array.from({length:n+1},(_,j)=>[cx+rx*cos(a+(b-a)*j/n),cy+ry*sin(a+(b-a)*j/n)])
  }
  const D0=[[0,0],[0,1],...arc(.297,.5,.497,.5,pi*.5,-pi*.5,14)];
  const D1=[[.142,.126],[.142,.874],...arc(.293,.5,.354,.374,pi*.5,-pi*.5,14)];
  const glyphs={
   A:[.87,[[0,0],[.351,1],[.506,1],[.87,0],[.718,0],[.622,.277],[.234,.277],[.139,0]],[[.276,.404],[.429,.861],[.579,.404]]],
   D:[.794,D0,D1],
   M:[.94,[[0,0],[0,1],[.203,1],[.467,.218],[.742,1],[.94,1],[.94,0],[.802,0],[.802,.779],[.539,0],[.394,0],[.132,.779],[.132,0]]],
   I:[.143,[[0,0],[0,1],[.143,1],[.143,0]]],
   N:[.813,[[0,0],[0,1],[.149,1],[.675,.233],[.675,1],[.813,1],[.813,0],[.664,0],[.139,.765],[.139,0]]],
   S:[.761,[[.715,.765],[.624,.918],[.493,.988],[.349,1.008],[.183,.97],[.072,.886],[.022,.774],[.025,.665],[.065,.571],[.161,.501],[.533,.39],[.604,.339],[.622,.259],[.593,.197],[.532,.144],[.389,.114],[.263,.131],[.173,.193],[.115,.29],[0,.222],[.043,.121],[.151,.029],[.329,-.012],[.487,-.004],[.625,.044],[.725,.141],[.761,.269],[.742,.378],[.657,.477],[.533,.534],[.256,.611],[.181,.646],[.151,.712],[.173,.791],[.248,.851],[.37,.878],[.482,.861],[.567,.801],[.594,.712]]],
   T:[.761,[[0,1],[.761,1],[.761,.871],[.452,.871],[.452,0],[.31,0],[.31,.871],[0,.871]]],
   R:[.834,[[0,0],[0,1],...arc(.439,.713,.312,.287,pi*.5,-1.23,9),[.834,0],[.66,0],[.374,.417],[.142,.417],[.142,0]],[[.142,.542],[.142,.876],...arc(.432,.709,.174,.167,pi*.5,-pi*.5,9)]],
   O:[.863,arc(.432,.5,.431,.51,0,tau,20).slice(0,-1),arc(.432,.5,.288,.382,0,tau,20).slice(0,-1)]
  };
  const text='ADMINISTRATION',track=bright?.139:.281;
  const band=Array.from(text,k=>glyphs[k][0]).reduce((x,y)=>x+y,0)+track*(text.length-1);
  const unit=width/band,tint=bright?0xd6d9d8:0x3c3832;
  let left=x-width*.5;
  for(let letter of text){
   const [advance,...rings]=glyphs[letter];
   const loops=rings.map(poly=>poly.map(([u,v])=>new V2(left+u*unit,y+(v-.5)*height)));
   const tri=T.ShapeUtils.triangulateShape(loops[0],loops.slice(1));
   const points=loops.flat();
   for(let side of [-1,1]){
    const depth=z+(side>0?.049:.008),q=E.part(steel),off=q.p.length/3;
    for(let v of points)E.pt(q,...B.at(v.x,v.y,depth),-sin(B.angle)*side,0,cos(B.angle)*side,tint,v.x,v.y);
    for(let [i,j,k]of tri)q.i.push(off+i,off+(side<0?k:j),off+(side<0?j:k))
   }
   for(let l=0;l<loops.length;l++){
    const ring=loops[l];
    if(T.ShapeUtils.isClockWise(ring)!==(l!==0))ring.reverse();
    for(let q=0;q<ring.length;q++){
     const v=ring[q],w=ring[(q+1)%ring.length];
     E.quad(steel,B.at(v.x,v.y,z+.008),B.at(w.x,w.y,z+.008),B.at(w.x,w.y,z+.049),B.at(v.x,v.y,z+.049),bright?0x797d7f:0x302c29,1,[0,0],[.44,.44,1,1])
    }
   }
   left+=unit*(advance+track)
  }
 }


 function opening(B,u,y,w=1.046,h=1.97,lit=0){
  const frame=0x3d3835,tint=[0x435864,0x494e54,0x536065,0x4a5c69,0x5a5d58,0x465154];
  const glass=tint[Math.floor(ran()*tint.length)];
  B(steel,frame,u,y,.028,w+.117,h+.123,.13);
  B(blind,glass,u,y,.098,w,h,.021);
  B(steel,0x493d33,u,y+.304,.127,w,.031,.028);
  if(ran()<.293)B(coat,0x565854,u,y+h*.399,.119,w-.05,h*.184,.017);
  if(ran()<.29||lit){
   for(let t of [.127,.394])B(lamp,0x615f56,u,y+h*t,.119,w*.628,.019,.018)
  }
  B(steel,bronze,u,y-h*.51,.093,w+.187,.074,.274);
  B(steel,0x88786b,u,y-h*.485,.164,w+.191,.031,.16);
  if(Math.abs(B.angle-pi/2)<.005||Math.abs(B.angle-pi)<.005&&y<8){
   B(steel,0x393534,u,y+h*.5,.113,w+.132,.027,.112);
   B(steel,0x796e67,u,y+.307,.144,w-.043,.011,.013);
   for(let k=0;k<3;k++)B(steel,0x746962,u,y+h*.403-k*.046,.139,w-.084,.017,.013);
   pane(B,doorGlass,0x6d8b95,u,y,.151,w-.026,h-.043)
  }
  for(let h1 of [-1,1])B(steel,dark,u+h1*(w*.5+.035),y,.109,.059,h+.128,.123)
 }
 function facade(B,length,lo,top,sections,heights,skipLower=false){
  let bottom=lo;
  B(block,0xded9cf,0,(bottom+top)*.5,-.244,length,top-bottom,.485);
  const bands=heights.map(y=>y+.749).concat([top-.521]);
  for(let y of bands){
   const height=y>top-1.2?.996:1.344;
   B(concrete,0xfff2da,0,y,-.102,length+.056,height,.387);
   B(steel,0x746658,0,y-height*.5,.045,length+.092,.047,.15);
   if(length>2)for(let j=1;j<Math.ceil(length/3.762);j++){
    const u=length*(j/Math.ceil(length/3.762)-.5);
    B(steel,0x857c70,u,y,.097,.012,height,.011)
   }
  }
  B(steel,0x9f9a94,0,top+.041,-.107,length+.169,.116,.522);
  if(!sections)return;
  const width=(length-.973)/sections;
  for(let h=skipLower?1:0;h<heights.length;h++)for(let j=0;j<sections;j++){
   const v=heights[h]+2.518,x=-length/2+.487+width*(j+.5);
   if(v+1.014>=top-.551)continue;
   if(width>3.82){
    opening(B,x-.911,v);opening(B,x+.781,v,1.284)
   }else opening(B,x,v,Math.min(width*.522,1.155))
  }
 }
 function pane(B,m,col,u,y,v,w,h){
  E.quad(m,B.at(u-w*.5,y-h*.5,v),B.at(u+w*.5,y-h*.5,v),B.at(u+w*.5,y+h*.5,v),B.at(u-w*.5,y+h*.5,v),col,1,[0,0],[.801,.824,1,1])
 }
 function portal(B,width,y,tint,depth=0,open=true){
  // The central pair is open, with a weather strip and panic bar on each leaf.
  const sw=width*.25,h=2.35,isNorth=y===N;
  const finish=isNorth?0x94a1a3:0x8b7e70,seal=0x302e2c;
  B(coat,tint,0,y+h+.073,depth,width+.14,.147,.194);
  B(steel,finish,0,y+h+.133,depth+.067,width+.172,.038,.078);
  B(steel,0x878785,0,y+.01,depth,width+.14,.02,.19);
  for(let u of [-1,1]){
   B(steel,tint,u*(width*.5+.025),y+1.36,depth,.114,2.667,.168);
   B(steel,seal,u*(width*.5+.082),y+1.256,depth+.058,.013,2.52,.073);
   for(let j=0;j<2;j++){
    const opened=!j&&open;
    let x=j?1.5*sw*u:u*sw*(opened?.984:.5),v=depth-(opened?.5*sw:0);
    const [p,,q]=B.at(x,y,v),a=B.angle+(opened?u*pi/2:0);
    const door=front(p,q,a),handle=-u*sw*.332;
    pane(door,doorGlass,0x8aaeb9,0,y+1.222,0,sw-.107,2.175);
    for(let k of [-1,1]){
     door(steel,tint,k*(sw/2-.031),y+1.179,0,.061,2.359,.081);
     door(steel,tint,0,y+(k<0?.111:h-.048),0,sw,k<0?.211:.096,.086);
     door(steel,finish,k*(sw*.5-.044),y+1.18,.045,.018,2.32,.016);
     door(coat,seal,k*(sw*.5-.067),y+1.227,.003,.014,2.082,.027);
     door(coat,seal,0,y+(k<0?.22:h-.101),.003,sw-.125,.013,.028);
     door(steel,al,handle,y+1.056,k*.116,.032,.426,.034,.014);
     for(let dy of [.856,1.258]){
      line(E,steel,al,door.at(handle,y+dy,k*.071),door.at(handle,y+dy,k*.118),.017,8);
      line(E,steel,finish,door.at(handle,y+dy,k*.041),door.at(handle,y+dy,k*.067),.032,9)
     }
     const hinge=u*(sw*.5-.027);
     door(steel,al,hinge,y+(k<0?.237:2.176),.009,.088,.194,.106);
    }
    door(steel,tint,0,y+1.079,.004,sw,.102,.079);
    door(coat,seal,0,y+.019,-.006,sw-.035,.027,.108);
    door(steel,al,0,y+.142,.049,sw-.086,.014,.012);
    door(steel,finish,0,y+1.081,-.097,sw-.227,.062,.075,.013);
    for(let k of [-1,1])door(steel,al,k*(sw*.5-.119),y+1.084,-.077,.056,.071,.104);
    door(steel,finish,0,y+2.273,.076,.438,.073,.103,.008);
    line(E,steel,al,door.at(-u*.144,y+2.333,.088),door.at(u*.217,y+2.394,.072),.011,6);
    door(coat,0x324b59,handle,y+1.533,.027,.143,.178,.012);
    for(let k=0;k<3;k++)door(coat,0xe5d7bc,handle,y+1.577-.034*k,.035,.112-(k%2)*.032,.012,.005);
    for(let k=0;k<6;k++)door(coat,0xd7dfdd,-.302+.118*k,y+1.343,.013,.051,.019,.005);
    door.wall(0,0,sw,.072,y,y+h)
   }
  }
  for(let k=-2;k<=2;k++)B(steel,finish,k*sw,y+2.637,depth,.052,.405,.133);
  for(let k=-2;k<2;k++)pane(B,doorGlass,0x86a2ac,(k+.5)*sw,y+2.633,depth,sw-.055,.328);
  B(coat,seal,0,y+2.842,depth,width+.14,.038,.145);
  for(let p of [0,.038,.076])B(steel,al,0,y+.019,depth+.231+p,width+.024,.019,.022);
  B(coat,0x353334,0,y+.012,depth-.747,width-.092,.018,1.256,.008);
  for(let k=0;k<32;k++)B(coat,0x252423,0,y+.022,depth-1.351+k*.038,width-.131,.007,.017)
 }

 // West side facing the Academic Mall. The lighter lower wing sits one storey above the north forecourt.
 facade(front(-33.59,-12.273,pi/2),13.027,-4.626,11.218,3,[W,3.63,7.393]);
 facade(front(-13.729,25.999,0),23.062,-4.947,7.481,5,[W,3.631]);
 facade(front(-29.57,25.988,0),8.8,-4.411,7.481,2,[W,3.631]);
 facade(front(-10.58,-18.76,pi),46.29,-5.441,11.198,9,[N,W,3.63,7.393]);
 const frontWest=front(-33.856,11.358,pi/2);
 frontWest(concrete,0xfff1df,0,6.371,-.175,29.513,2.141,.524);
 frontWest(steel,0xa9a095,0,7.493,-.158,29.72,.115,.529);
 frontWest(steel,0x73644f,0,6.362,.101,29.584,.038,.047);
 frontWest(block,0xe0d7c7,0,4.253,-.262,29.537,2.177,.521);
 frontWest(concrete,0xffefda,0,2.623,-.152,29.602,1.279,.581);
 for(let j=0;j<7;j++){
  const q=-13.061+j*4.279;
  opening(frontWest,q,4.243,1.169,1.912);
  opening(frontWest,q+1.662,4.243,1.125,1.912);
  frontWest(coat,0x807668,q-.717,6.387,.105,.018,2.101,.02)
 }
 const entrance=front(-33.856,1.406,pi/2);
 letters(entrance,0,2.618,.147,4.781,.315,false);
 entrance(block,0xd3c5b3,-4.213,-.217,-.233,1.243,4.81,.481);
 entrance(block,0xd0c9bd,15.56,-1.257,-.492,18.332,6.928,.62);
 entrance(block,0xcec3aa,4.949,-.398,-.451,3.058,5.28,.56);
 entrance(steel,al,0,2.228,-1.033,7.702,.197,2.162);
 for(let j=0;j<4;j++){
  let u=8.183+4.657*j;
  opening(entrance,u,.809,1.471,1.969,1);
  entrance(block,0xd8c5b5,u-1.877,.179,-.124,.702,4.257,.682)
 }
 for(let s of [-1,1]){
  entrance(concrete,0xf3e5cb,s*3.205,.938,-.538,.348,2.317,1.457);
  pane(entrance,doorGlass,0x8fa1b4,s*2.609,1.013,-1.581,.858,2.367);
  entrance(steel,0x695e4f,s*3.016,1.036,-1.558,.075,2.304,.107);
  entrance(steel,0x908374,s*2.615,.921,-1.565,.825,.097,.114);
  entrance(steel,0xa69983,s*2.615,.037,-1.565,.826,.221,.154);
  entrance.wall(s*2.903,-1.571,1.318,.148);
  entrance.wall(s*4.609,0,2.331,.42)
 }
 portal(entrance,4.428,W,0x948574,-1.53);
 entrance(steel,0x72695e,0,2.045,-.806,6.663,.055,1.773);
 for(let k=0;k<4;k++){
  const x=-2.223+1.481*k;
  entrance(coat,0x342f2d,x,2.011,-.68,.213,.058,.181);
  entrance(lamp,0xffdfac,x,1.974,-.683,.147,.017,.138)
 }
 for(let k=0;k<12;k++)entrance(coat,0x625e5a,0,1.998,-.142-.026*k,5.774,.034,.013);
 for(let j=0;j<11;j++){
  const x=-13.485+j*2.596;
  if(Math.abs(11.358+x-1.406)>2.68)
   frontWest(coat,0x887d6d,x,2.612,.142,.012,1.247,.012)
 }
 for(let s of [-1,1]){
  entrance(coat,0x776d61,s*3.19,1.117,.189,.302,.014,.027);
  entrance(steel,0x958879,s*3.19,.032,.155,.331,.237,.068);
  entrance(coat,0x62574d,s*3.19,1.777,.169,.051,.075,.017)
 }
 wall(-33.597,16.827,.437,18.342);
 wall(-33.627,6.624,.437,4.119);
 wall(-33.806,-7.656,.41,11.775);
 // Tall blank masonry returns at the two stair cores.
 function stairCore(x,z,w,d,y,low=-5.61){
  e(block,0xf1dccc,x,(y+low)*.5,z,w,y-low,d,0,0,4.068,.669);
  e(concrete,0xffedd2,x,y-.563,z,w+.03,1.114,d+.036,0,0,3.91);
  e(steel,0xb5a99a,x,y+.034,z,w+.137,.101,d+.13);
  e(bitumen,0x595a5b,x,y+.097,z,w-.32,.034,d-.32)
 }
 stairCore(-37.119,-4.648,7.691,3.438,11.471);
 stairCore(-1.108,29.433,3.321,7.26,11.661);
 facade(front(33.081,-4.515,-pi/2),28.631,-5.016,11.256,6,[N,W,3.63,7.393]);
 facade(front(22.741,9.647,0),20.372,-5.133,11.267,4,[N,W,3.63,7.393]);
 facade(front(12.863,17.899,-pi/2),16.545,-6.34,11.223,3,[N,W,3.63,7.393]);
 facade(front(5.877,26.041,0),14.096,-5.495,11.223,3,[N,W,3.63,7.393]);
 facade(front(22.763,-18.804,pi),20.711,-.113,11.217,4,[W,3.63,7.393]);
 const tower=[[10.198,-18.71],[9.68,-26.35],[14.733,-29.565],[20.26,-29.61],[20.26,-18.71]];
 for(let k=0;k<4;k++){
  let [x,z]=tower[k],[X,Z]=tower[k+1],u=hypot(X-x,Z-z),B=front((x+X)/2,(z+Z)/2,atan2(z-Z,x-X));
  B(block,0xeddfce,0,2.744,-.211,u+.15,17.431,.445);
  B(concrete,0xfae6cc,0,10.854,-.101,u+.142,1.245,.497,0);
  B(steel,0xa3988a,0,11.513,-.09,u+.144,.116,.509);
 }
 capAdmin(E,bitumen,tower,11.338,0x4a484a);
 function capAdmin(R,m,poly,y,col){
  const coords=poly.map(([u,v])=>new T.Vector2(u,v)),f=T.ShapeUtils.triangulateShape(coords,[]),b=R.part(m),offset=b.p.length/3;
  for(let [x,z]of poly)R.pt(b,x,y,z,0,1,0,col,x/3.677,z/3.677);
  for(let [a,c,d]of f)b.i.push(offset+a,offset+d,offset+c)
 }
 // Projecting north lobby under a turquoise laminated glass canopy.
 const north=front(26.56,-35.454,pi);
 north(block,0xe1cdbe,4.753,-2.795,-.235,3.835,5.522,.479);
 north(block,0xe0cebe,-4.794,-2.795,-.235,3.851,5.523,.479);
 north(concrete,0xe1e3da,0,-.414,-.151,13.57,.727,.638);
 north(steel,al,0,-.094,-.124,13.599,.09,.638);
 letters(north,-4.942,-1.217,.036,3.109,.298,true);
 north(steel,0x305095,-3.153,-1.856,.071,.306,.365,.117);
 north.plate('A I D',-3.153,-1.909,.136,.846,.166,'#ededdf');
 for(let q=0;q<9;q++){
  const a=.45+2.341*q/9,b=.45+2.341*(q+1)/9;
  line(E,coat,0xe6dbbf,north.at(-3.153+.09*cos(a),-1.818+.088*sin(a),.137),north.at(-3.153+.09*cos(b),-1.818+.088*sin(b),.137),.008,5,.008,false)
 }
 for(let k=0;k<3;k++)north(steel,al,-3.172,-1.091-k*.153,.079,.074,.096,.057);
 for(let j=0;j<4;j++)north(coat,0x8f733c,-3.154,-2.339+j*.036,.124,.164,.011,.017);
 north(coat,0xcdb05e,-3.153,-2.272,.057,.247,.229,.108);
 for(let s of [-1,1]){
  pane(north,doorGlass,0xa9bec3,s*2.494,N+1.383,-.245,.723,2.687);
  north(steel,al,s*2.892,N+1.21,-.244,.094,2.519,.141);
  north.wall(s*4.417,-.07,4.634,.413)
 }
 portal(north,4.31,N,0xadb3b2,-.225);
 // Three glazed bays on steel channels. Hangers fork to the two front
 // corners of each pane. Separate laminated edges carry the aqua tint.
 const gTop=-.619,gFront=2.553;
 const Nrod=(c,u,y,v,U,Y,V,r,n=10,r2=r)=>line(E,steel,c,north.at(u,y,v),north.at(U,Y,V),r,n,r2);
 for(let j=0;j<3;j++){
  const center=(j-1)*2.247,l=center-1.087,r=center+1.087;
  const z=.161,F=gFront,h=gTop,t=gTop-.033;
  E.quad(canopy,north.at(l,h,F),north.at(r,h,F),north.at(r,h,z),north.at(l,h,z),0x32bed5);
  E.quad(edgeGlass,north.at(l,t,F),north.at(r,t,F),north.at(r,h,F),north.at(l,h,F),0x3bbec5);
  E.quad(edgeGlass,north.at(l,t,F-.092),north.at(r,t,F-.092),north.at(r,t,F-.01),north.at(l,t,F-.01),0x42dbdc);
  for(let x of [l,r]){
   E.quad(edgeGlass,north.at(x,t,z),north.at(x,t,F),north.at(x,h,F),north.at(x,h,z),0x4aadaf);
   for(let v of [.287,2.389]){
    north(steel,al,x,gTop-.022,v,.153,.017,.101);
    Nrod(0x78848a,x,h-.043,v,x,h+.032,v,.026,8);
    Nrod(al,x,h+.022,v,x,h+.038,v,.043,8)
   }
  }
  north(steel,0x8a9294,center,-.233,.216,.193,.229,.123,.012);
  north(steel,0x5d696d,center,-.237,.31,.107,.161,.163,.008);
  for(let d of [-1,1]){
   const A=center+d*1.083,B=center+d*.039;
   Nrod(0xb3bfc1,B,-.236,.349,A,h+.053,2.4,.019,12);
   Nrod(0xb9c4c4,A,h+.063,2.389,A-d*.106,h+.088,2.168,.031,10,.027);
   north(steel,0x778689,A,h+.006,2.398,.121,.091,.114,.009);
   Nrod(al,B,-.237,.318,B,-.237,.398,.027,8)
  }
  north(steel,0x859094,center,-.741,2.172,2.116,.066,.11);
  north(lamp,0xe9e6d9,center,-.779,2.176,1.854,.017,.062);
  north(steel,0x627578,center,-.674,gFront-.019,2.219,.05,.066)
 }
 for(let j=0;j<4;j++){
  const x=(j-1.5)*2.247;
  north(steel,0x708188,x,-.723,1.332,.044,.152,2.572);
  for(let h of [-.793,-.655])north(steel,0x93a0a1,x,h,1.332,.113,.023,2.593);
  north(steel,0x616f71,x,-.734,2.641,.124,.191,.037);
  north(steel,0x526569,x,-.732,.204,.226,.424,.104);
  for(let d of [-1,1])for(let q of [-1,1])Nrod(al,x+.081*d,-.721+.148*q,.25,x+.081*d,-.721+.148*q,.282,.015,6)
 }
 north(steel,0x949f9e,0,-.509,.214,6.966,.066,.142);
 north(steel,0x627475,0,-.801,.168,6.894,.073,.125);
 north(steel,0x849595,0,-.696,2.634,6.862,.042,.06);
 for(let x of [-2.511,2.511]){
  north(steel,al,x,N+.112,-.25,.756,.217,.154);
  north(steel,al,x,N+1.071,-.25,.751,.09,.101);
  north(steel,al,x,N+2.396,-.25,.768,.092,.154);
  north(steel,al,x,N+2.754,-.25,.768,.065,.127)
 }
 for(let s of [-1,1]){
  north(steel,0x627477,s*2.862,N+1.362,-.153,.048,2.728,.066);
  north(coat,0x827c6f,s*3.385,-.452,.17,.016,.671,.036);
  north(coat,0x9c9788,s*5.39,-.452,.17,.013,.671,.036)
 }
 for(let j=0;j<12;j++)north(steel,0x8c9392,-2.475+.447*j,-.573,-.058,.018,.281,.073);

 e(block,0xe1d9cc,33.131,-2.562,-27.161,.48,5.124,16.64,0,0,4);
 e(block,0xe6d2bd,20.182,-2.505,-32.412,.459,5.10,6.259,0,0,4);
 e(bitumen,0x46474d,26.5,-.18,-27.202,13.48,.228,16.688);
 for(let z of [-31.532,-26.8])e(coat,0x929797,27.092,.093,z,6.452,.368,2.42);
 // Low southeast receiving wing.
 e(block,0xd7c4b5,20.672,-3.453,24.83,15.98,6.16,7.681,0,0,4);
 e(bitumen,0x534f51,20.672,-.386,24.83,16.23,.223,7.85);
 for(let j=0;j<3;j++){
  const u=15.374+j*4.771;
  e(steel,0x817e72,u,-3.053,28.699,3.279,3.269,.17);
  for(let k=0;k<10;k++)e(coat,0x514b45,u,-4.567+.306*k,28.799,3.299,.042,.047)
 }

 // Multi-height roofs from the 2024 bare-ground and first-return surfaces.
 function roof(x,z,w,d,y,c=0x575358){
  e(bitumen,c,x,y-.094,z,w,.188,d);
  for(let j=1;j<w/2.346;j++)e(bitumen,0x777271,x-w*.5+j*2.346,y+.004,z,.036,.008,d-.226);
  for(let s of [-1,1]){
   e(steel,0x615e5b,x+s*(w*.5-.168),y+.063,z,.197,.27,d);
   e(steel,0x615e5b,x,y+.061,z+s*(d*.5-.13),w,.25,.192)
  }
 }
 roof(-.264,-10.83,66.892,15.436,11.165);
 roof(15.704,3.404,34.286,12.813,11.236);
 roof(5.656,17.793,14.516,16.686,11.252);
 e(concrete,0xdfceb6,-1.521,9.216,11.462,.246,3.956,29.23);
 for(let [x,z,w,d]of [[-27.516,11.379,12.693,29.193],[-3.179,11.389,3.364,29.205],[-12.94,-.716,16.491,4.97],[-12.94,20.381,16.51,11.215]])
   e(bitumen,0x555158,x,7.334,z,w,.193,d,0,0,3.723);
 e(steel,0x565454,-17.614,7.551,25.922,31.677,.208,.173);
 // The daylight wells have circular apertures through their square roof bays.
 // Acrylic daylight wells. A flared painted reveal spreads daylight down to
 // the public hall. Metal collars and alternating spacers catch raking sun.
 function oculus(x,z,w,d,r){
  const count=40;
  const point=(a,y,rr=1)=>[x+rr*r*cos(a),y,z+rr*r*sin(a)];
  const outside=(a,y)=>{
   let c=cos(a),s=sin(a),k=.5/Math.max(Math.abs(c),Math.abs(s));
   return [x+c*k*w,y,z+s*k*d]
  };
  for(let j=0;j<count;j++){
   let a=tau*j/count,b=tau*(j+1)/count;
   E.quad(bitumen,outside(a,7.449),point(a,7.449,1.151),point(b,7.449,1.151),outside(b,7.449),0x565154,2.191);
   E.quad(soffit,outside(a,6.912),outside(b,6.912),point(b,6.912),point(a,6.912),0xefefed,2);
   E.quad(soffit,point(a,6.912),point(a,7.493,.866),point(b,7.493,.866),point(b,6.912),0xe6ecec);
   E.quad(steel,point(a,7.412,1.151),point(a,7.546,1.151),point(b,7.546,1.151),point(b,7.412,1.151),0x918a83);
   E.quad(steel,point(a,7.546,1.151),point(a,7.531,.873),point(b,7.531,.873),point(b,7.546,1.151),0xb4aba0);
   E.quad(steel,point(a,7.496,.863),point(a,7.548,.868),point(b,7.548,.868),point(b,7.496,.863),0xbcbfc3);
   E.quad(steel,point(a,6.899,1.034),point(b,6.899,1.034),point(b,6.9,.998),point(a,6.9,.998),0xe2e1de);
   E.quad(steel,point(a,6.897,1.041),point(a,6.919,1.042),point(b,6.919,1.042),point(b,6.897,1.041),0x9a9997);
   for(let h=0;h<4;h++){
    const y=t=>7.53+.395*sin(t*.384);
    const radius=t=>1.096*cos(t*.384);
    E.quad(oculusGlass,point(a,y(h),radius(h)),point(a,y(h+1),radius(h+1)),point(b,y(h+1),radius(h+1)),point(b,y(h),radius(h)),0xe6f4fb);
    if(j%10===0)line(E,steel,0xb1b3b2,point(a,y(h)+.008,radius(h)),point(a,y(h+1)+.008,radius(h+1)),.014,5,.014,false)
   }
   if(j%5===0){
    line(E,steel,0x777673,point(a,7.534,1.121),point(a,7.572,1.121),.018,6);
    line(I,metal,0xd2d6d7,point(a,7.204,.916),[x,6.923,z],.0082,5,.0082,false)
   }
  }
  line(E,steel,al,[x,7.898,z],[x,7.961,z],.062,12);
  line(I,metal,0xf2f2ef,[x,6.868,z],[x,6.965,z],.218,24,.313);
  line(I,lum,0xfaf7ed,[x,6.807,z],[x,6.881,z],.198,24,.214)
 }

 for(let j=0;j<4;j++)for(let k=0;k<3;k++)oculus(-19.114+j*4.127,3.949+k*4.237,4.129,4.242,1.021);
 e(bitumen,0x575351,-12.952,7.407,14.782,16.542,.171,.527);
 e(bitumen,0x4c484c,-17.801,7.377,-2.129,31.435,.264,2.117);
 stairCore(-2.914,-2.631,29.722,9.976,16.842,7.146);
 e(bitumen,0x494649,-2.91,16.898,-2.617,29.08,.124,9.278);
 for(let h of [-1,1]){
  let X=-2.916+h*14.932;
  e(steel,0x43403f,X,13.752,-1.198,.12,4.412,4.127);
  for(let k=0;k<22;k++)e(steel,0x777575,X+h*.125,11.73+.187*k,-1.2,.183,.067,4.008);
  line(E,steel,0x494547,[X,14.91,-5.061],[X+h*.415,14.91,-5.061],.291,12);
  line(E,steel,0x757778,[X,14.078,-5.061],[X+h*.255,14.078,-5.061],.104,9)
 }
 stairCore(29.157,-1.865,7.806,3.748,14.073,10.88);
 for(let j=0;j<13;j++){
  const x=j<=3?21.286+1.644*j:13.421+1.46*(j%4),z=j<=3?.91:-22.713-1.447*Math.floor((j-4)/4);
  e(steel,0x777573,x,11.589,z,1.117,.367,1.166);
  e(concrete,0xb5b4ae,x,11.929,z,1.025,.429,1.06);
  line(E,steel,0x4a4a4b,[x,12.127,z],[x,12.194,z],.401,14);
  for(let d=-2;d<=2;d++)e(steel,0x8d8b88,x,12.209,z+d*.132,.757,.017,.021);
  for(let k=0;k<4;k++)e(steel,0x3e4142,x,11.773+k*.077,z+.538,.914,.026,.043)
 }
 for(let u of [16.82,17.136])line(E,steel,0xb9b8b7,[u,11.589,-20.44],[u,11.589,-26.68],.061,6);
 // Stepped and sloped hardscape on the north side at the parking approach.
 const top=-37.215,end=-39.038,threshold=-4.221;
 e(concrete,0xcbc5b9,26.653,N-.754,-36.369,13.658,1.471,1.787);
 for(let s of [-1,1]){
  const x=26.133+s*5.9;
  e(concrete,0xc8c3b7,x,N-.588,-38.684,1.797,1.227,3.269);
  line(E,steel,al,[x,N+.742,-35.652],[x,N+.742,-40.22],.031,8);
  for(let z of [-35.776,-38,-40.172])line(E,steel,al,[x,N,z],[x,N+.756,z],.027,7)
 }
 for(let j=0;j<6;j++){
  const v=top+(end-top)*(j+.5)/6,y=N+(threshold-N)*(j+1)/6;
  e(concrete,0xd5cfbd,26.124,y-.577,v,10.191,1.154,.309);
  e(steel,0x776e62,26.124,y+.005,v-.102,10.176,.011,.027)
 }
 for(let x of [21.218,24.487,27.757,31.04]){
  let pts=[[x,N+.865,-36.917],[x,N+.865,-37.221],[x,threshold+.86,-39.04],[x,threshold+.86,-39.369]];
  for(let j=1;j<pts.length;j++)line(E,steel,al,pts[j-1],pts[j],.027,8);
  for(let k of [0,.5,1]){
   let z=top+(end-top)*k,y=N+(threshold-N)*k;
   line(E,steel,al,[x,y-.175,z],[x,y+.867,z],.024)
  }
  wall(x,-38.19,.063,2.475)
 }
 for(let j=0;j<8;j++)for(let k=0;k<10;k++){
   const x=20.14+j*1.757,v=-35.59-k*.172;
   plane(E,concrete,(j===1||j===6)?0x8b4c40:0xaaa59f,x,N+.002,v,1.749,.163,2.13)
 }
 // Stair nosings and swept returns of the stainless handrails.
 for(let x of [21.218,24.487,27.757,31.04]){
   const Y=threshold+.86;
   let point=a=>[x,Y-.106+.106*cos(a),-39.369-.106*sin(a)];
   for(let j=0;j<9;j++)line(E,steel,al,point(j*pi/18),point((j+1)*pi/18),.027,10,.027,false);
   line(E,steel,al,point(pi*.5),[x,threshold+.054,-39.475],.027,10);
   for(let k of [0,.5,1]){
     let z=top+(end-top)*k,y=k===1?threshold:k===0?N:mix(N,threshold,k);
     line(E,steel,0x7f8082,[x,y-.023,z],[x,y+.033,z],.071,12,.056)
   }
   line(E,steel,0x888684,[x,threshold+.014,-39.473],[x,threshold+.061,-39.473],.069,14,.058);
   line(E,steel,al,[x,N+.866,-36.915],[x,N+.673,-36.915],.026,12)
 }
 for(let j=0;j<6;j++){
  const v=top+(end-top)*(j+1)/6,y=N+(threshold-N)*(j+1)/6;
  e(steel,0x8b8982,26.125,y-.013,v,10.137,.028,.052);
  e(concrete,0xa9a49f,26.124,y-.036,v+.144,10.181,.032,.317);
  for(let k=-4;k<=4;k++)e(steel,0x837f77,26.124+k*1.101,y+.002,v+.137,.007,.008,.262)
 }
 for(let side of [-1,1]){
   const x=26.133+side*5.9;
   e(steel,0x89837b,x,N+.028,-38.685,1.798,.051,3.273);
   e(concrete,0xd2c9b1,x,N+.069,-38.676,1.821,.064,3.298);
   for(let k=0;k<4;k++)e(steel,0x948d82,x,N+.098,-40.279+k*.803,1.824,.009,.014);
   for(let z of [-35.776,-38,-40.172])line(E,steel,0x858687,[x,N+.062,z],[x,N+.132,z],.074,12,.059)
 }


 // Service entrance ramp with double rails.
 function incline(r,m,c,x1,z1,y1,x2,z2,y2,w,t=.194){
  const a=atan2(z2-z1,x2-x1),d=-sin(a)*w*.5,e=cos(a)*w*.5;
  const A=[x1+d,y1,z1+e],B=[x2+d,y2,z2+e],C=[x2-d,y2,z2-e],D=[x1-d,y1,z1-e];
  r.quad(m,A,B,C,D,c,2.83);
  if(t>0)for(let [a,b] of [[A,B],[B,C],[C,D],[D,A]]){
   r.quad(m,a,[a[0],a[1]-t,a[2]],[b[0],b[1]-t,b[2]],b,c,3.29)
  }
 }
 e(concrete,0xdcd5bd,34.322,N-.788,-37.017,2.188,1.574,1.733);
 incline(E,concrete,0xf0e6d5,34.445,-36.187,N,34.445,-23.179,-4.327,1.826,.523);
 for(let u of [33.578,35.326]){
  for(let h of [.539,.938])line(E,steel,al,[u,N+h,-36.19],[u,-4.327+h,-23.18],.025,7);
  for(let j=0;j<7;j++){let v=-36.19+2.16*j,y=N-.152*j;line(E,steel,al,[u,y-.068,v],[u,y+.942,v],.022)}
 }
 for(let u of [33.574,35.325]){
   incline(E,concrete,0xdcd2be,u,-36.187,N+.066,u,-23.179,-4.261,.097,.539)
 }
 // End of the sloped walk meets the terrain without a step.
 incline(E,concrete,0xdfd8ca,34.445,-23.179,-4.327,34.445,-21.716,ground(34.445,-21.716)+.004,1.829,.412);
 for(let h of [.539,.938]){
   line(E,steel,al,[35.326,N+h,-36.181],[35.326,N+h,-37.804],.025,7);
   line(E,steel,al,[35.326,N+h,-37.804],[33.129,N+h,-37.804],.025,7)
 }
 line(E,steel,al,[35.326,N,-37.804],[35.326,N+.957,-37.804],.026,8);
 line(E,steel,al,[33.136,N,-37.804],[33.136,N+.957,-37.804],.026,8);
 // Warm scalloped path facing the Academic Mall, registered to the roof-free ortho.
 function path(points,w){
  let c=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)),false,'catmullrom',.282);
  let N=Math.ceil(c.getLength()/.387),prev;
  const stops=[-.557,-.50,-.25,0,.25,.5,.557];
  for(let j=0;j<=N;j++){
    let a=c.getPointAt(j/N),b=c.getTangentAt(j/N),row=[];
    for(let t of stops){
     let x=a.x-b.z*w*t,z=a.z+b.x*w*t,y=ground(x,z)+.029;
     if(x>-49&&x< -42&&Math.abs(z-1.578)<4)y=mix(y,W-.153,(x+49)/7);
     row.push([x,y,z])
    }
    if(prev)for(let k=0;k<6;k++)E.quad(concrete,prev[k],prev[k+1],row[k+1],row[k],!k||k===5?0xb17159:((j%25)>12?0xceb9a2:0xe0d5bc),2.72,[0,j*.137]);
    prev=row
  }
 }
 path([[-75.773,10.48],[-68.86,9.409],[-61.9,7.476],[-54.378,4.073],[-49.812,2.752],[-43.367,1.26]],3.223);
 path([[-43.378,4.328],[-46.04,7.88],[-51.92,13.974],[-62.716,21.358]],1.721);
 path([[-39.619,4.697],[-39.873,17.909],[-39.624,30.631]],1.586);
 e(concrete,0xe7dfce,-38.947,W-.735,1.253,9.92,1.458,7.644);
 e(concrete,0xdad1b9,-44.469,W-.41,1.261,1.167,.493,7.627);
 for(let j=0;j<8;j++)e(concrete,j%2?0x8f8475:0xb4a790,-34.605-j*1.189,W-.008,1.255,.031,.015,7.591);
 // The three oblique blades of the Administration marker are oriented to both pathways.
 const px=-62.76,pz=4.323,py=ground(px,pz);
 e(concrete,0xd3cab4,px,py+.061,pz,1.567,.212,2.992,0,.036);
 function blade(m,tone,p,q,w,d){
   let a=V(...p),b=V(...q),up=b.clone().sub(a).normalize();
   let right=V(1,0,0).cross(up);
   if(right.lengthSq()<.0001)right=V(0,0,1);
   right.normalize();const face=right.clone().cross(up).normalize();
   let R=[];
   for(let top of [a,b])for(let [j,k]of [[-1,-1],[1,-1],[1,1],[-1,1]])R.push(top.clone().addScaledVector(right,j*w*.5).addScaledVector(face,k*d*.5).toArray());
   for(let [a,b,c,g] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])E.quad(m,R[a],R[b],R[c],R[g],tone)
 }
 const peak=[px,py+2.92,pz+.048];
 blade(coat,0x204578,[px+.882,py+.179,pz+.353],peak,.319,.132);
 blade(coat,0xffd044,[px-.077,py+.22,pz-1.256],peak,.424,.172);
 blade(coat,0xbf2331,[px-.142,py+.218,pz+1.081],[px-.142,py+2.914,pz+.048],.464,.199);
 e(coat,0x108f83,px-.086,py+.993,pz-.053,.159,.344,1.739);
 label(shell,'Administration',px-.247,py+1.584,pz+.563,2.697,.522,pi/2,'#fff9ef',null,-1.205,'600 129px Georgia');
 // Fine lawn-edge mesh fencing and planting beds.
 for(let [a,b]of [[[-70,7.613],[-63,5.946]],[[-63,5.946],[-59.239,4.532]]]){
  const length=hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(length/.123);
  const pt=(j,h)=>{let x=mix(a[0],b[0],j/n),z=mix(a[1],b[1],j/n);return [x,ground(x,z)+h,z]};
  for(let j=0;j<=n;j++)line(E,coat,0x434534,pt(j,0),pt(j,j%12?.343:.451),j%12?.0036:.019,4);
  for(let k=1;k<5;k++)line(E,coat,0x434534,pt(0,k*.081),pt(n,k*.081),.005,4)
 }

 // Tapered paired leaflets follow the rachis of each frond. The same function scales to indoor pots.
 const leaves=indoors('sago palm',{roughness:.566});
 function cycad(R,m,x,y,z,h,count=12){
  for(let j=0;j<count;j++){
   let a=ran()*tau,u=cos(a),v=sin(a),reach=h*(.196+ran()*.43),sag=h*(.317+ran()*.271),rise=h*(.915+.436*ran());
   const pos=(t,w=0,offset=0)=>[x+u*reach*t*t-v*w,y+rise*t-sag*t*t*t+offset,z+v*reach*t*t+u*w];
   const col=[0x455c29,0x536d39,0x425f45,0x6c782f,0x57734a][Math.floor(ran()*5)];
   let old=pos(0);
   for(let k=1;k<=6;k++){
    let end=pos(k/6);line(R,m,0x736f39,old,end,h*(7-k)*.00219,4,h*(6.31-k)*.00216,false);old=end
   }
   for(let k=0;k<16;k++){
    let t=.356+.041*k;
    for(let side of [-1,1]){
     let d=h*side*(.09+.053*sin((t-.415)*pi/.575))*(1-.86*t*t)*(.91+ran()*.24);
     R.quad(m,pos(t),pos(t+.026,d*.11,h*.0044),pos(t+.093,d,-Math.abs(d)*.683),pos(t+.087,d*.69,-Math.abs(d)*.204),col,.286,[0,0],[.47,.633,1.18,.974])
    }
   }
  }
 }
 for(let [x,z,size]of [[-58.64,9.514,1.83],[-55.21,9.157,2.56],[-52.94,7.473,1.74],[-47.464,7.011,1.192],[-49.786,6.727,1.217],[-46.751,-2.237,1.681],[-39.512,-2.375,1.447],[-60.775,-1.372,1.494]]){
  let y=ground(x,z);
  // Inlaid planting pockets follow each local surface.
  for(let j=0;j<17;j++){
   let spot=(a,r)=>{
    let u=x+size*r*cos(a),v=z+.716*size*r*sin(a);
    return [u,ground(u,v)+.025,v]
   };
   let a=tau*j/17,b=tau*(j+1)/17;
   E.quad(bitumen,spot(a,.018),spot(a,1),spot(b,1),spot(b,.018),0x705540,.421,[0,0],[.55,1,1,.55])
  }
  for(let k=0;k<7;k++){
   const a=tau*k/7,u=x+size*.711*cos(a),v=z+.496*size*sin(a);
   cycad(E,plants,u,ground(u,v),v,.396+ran()*.471,5);
  }
 }
 for(let [x,z,y]of [[-54.495,1.367,0],[-47.986,5.127,0],[-39.03,5.928,0]]){
  y=ground(x,z);
  line(E,steel,al,[x,y,z],[x,y+3.664,z],.056,10,.049);
  line(E,steel,0x6b6559,[x,y+3.45,z],[x,y+3.57,z],.088,10,.159);
  line(E,lamp,white,[x,y+3.566,z],[x,y+3.885,z],.132,16,.245);
  line(E,steel,0x65605a,[x,y+3.864,z],[x,y+3.962,z],.285,16,.234);
  line(E,steel,0x6c665c,[x,y+3.962,z],[x,y+4.007,z],.234,16,.031)
 }
 // Public gallery. Twelve skylights over a two-storey well with a timber cap and a burgundy reveal.
 i(floorM,0xbbb4a8,-18.163,W-.143,7.811,31.922,.286,21.208,0,0,1);
 i(floorM,0xb9b3a1,-4.282,W-.143,-4.998,13.169,.286,4.424,0,0,1);
 i(floorM,0xb9b3a1,.049,W-.143,-2.314,4.507,.286,.967);
 i(plaster,0xd7cbb8,-4.277,3.092,-5.069,13.126,.261,4.554);
 for(let s of [-1,1]){
  for(let [k,col]of [[.892,0x776044],[1.08,0x80533f]]){
   plane(I,floorM,col,-18.644,W+.004,8.144+s*k*5.571,24.699,.124);
   plane(I,floorM,col,-13.017+s*k*9.285,W+.005,8.144,.132,12.091);
  }
 }
 for(let j=0;j<26;j++){
   let x=-33.209+j*1.201;
   plane(I,floorM,0x71655a,x,W+.002,7.771,.006,21.136)
 }
 for(let j=0;j<18;j++)plane(I,floorM,0x71655a,-18.214,W+.0021,-2.34+j*1.204,31.706,.006);
 // A two-sided frieze and acoustic ceiling. Lower edge of balcony at 2.98 m.
 function strip(x,z,w,d){
   let nx=Math.round(w/1.223),nz=Math.round(d/.613);
   i(acoustic,0xe1e0dc,x,3.245,z,w,.51,d);
   i(acoustic,0xebe8de,x,6.911,z,w,.307,d);
   for(let h of [2.983,6.751]){
    for(let s=0;s<=nx;s++)i(metal,0x53524e,x+w*(s/nx-.5),h,z,.014,.019,d);
    for(let s=0;s<=nz;s++)i(metal,0x53524e,x,h,z+d*(s/nz-.5),w,.019,.014);
    for(let k=1;k<nx;k+=3)for(let j=2;j<nz;j+=7){
     let u=x+w*((k+.5)/nx-.5),v=z+d*((j+.5)/nz-.5);
     i(metal,0xa6a397,u,h-.013,v,w/nx-.018,.036,d/nz-.018);
     i(lum,0xfff2cf,u,h-.032,v,w/nx-.058,.015,d/nz-.049)
    }
   }
 }
 strip(-27.432,7.884,12.486,21.348);
 strip(-3.395,7.884,2.565,21.348);
 strip(-12.933,-.48,16.507,4.616);
 strip(-12.933,16.534,16.507,3.975);
 function gallery(x,z,len,a=0){
   const c=cos(a),s=sin(a),count=Math.round(len/1.17);
   const bar=(m,col,v,y,b,w,h,d,bvl=0)=>i(m,col,x+v*c-b*s,y,z+b*c+v*s,w,h,d,a,bvl);
   bar(plaster,0xe8e1d5,0,3.647,0,len,1.378,.183);
   bar(veneer,0xb08a66,0,2.983,.008,len,.076,.218);
   bar(veneer,0x893d37,0,3.946,.018,len,.032,.197);
   bar(oak,0xb58a65,0,4.565,0,len,.131,.203,.019);
   for(let k=0;k<=count;k++)bar(metal,al,len*(k/count-.5),4.398,0,.026,.314,.033)
 }
 gallery(-21.159,8.188,12.791,pi/2);gallery(-4.682,8.188,12.787,pi/2);
 gallery(-12.913,1.86,16.664);gallery(-12.913,14.508,16.664);
 function partition(x,z,w,d,y=W,hi=6.974,solid=true){
   i(plaster,0xddd6cb,x,(hi+y)*.5,z,w,hi-y,d,0,0,1,.591);
   i(veneer,0x493e36,x,y+.065,z,w+.031,.132,d+.031);
   if(solid)wall(x,z,w,d)
 }
 partition(-22.18,-2.65,22.661,.23);
 partition(-10.802,-4.865,.23,4.691);
 partition(-3.162,-7.003,15.271,.23);
 partition(-2.241,8.117,.263,20.54);
 partition(-18.154,18.348,31.524,.325);
 partition(-2.286,-1.584,.248,1.096);
 wall(-32.822,-1.017,.711,2.017);
 wall(-32.822,3.927,.711,2.017);
 i(plaster,0xf2e5ce,-33.046,2.665,1.411,1.484,.648,6.437);
 i(plaster,0xe8d6bf,-33.293,.854,14.977,.416,3.74,18.886);
 i(veneer,0x765f51,-33.139,W+.066,15.004,.313,.129,18.767);
 wall(-33.196,15.01,.377,18.765);
 for(let s of [-1,1])for(let v of [1.859,14.54]){
   let x=-12.915+8.231*s;
   i(plaster,0xd7cbb6,x,1.496,v,.412,3.269,.466,0,.043,1,.627);
   i(veneer,bronze,x,W+.102,v,.431,.208,.484,0,.017);
   wall(x,v,.409,.459)
 }
 // Public windows sit back from the writing ledge. Their clear glazed leaves
 // rest in individual channels above a pass-through tray. A shaded office
 // recess gives the counters depth without constructing private rooms.
 function service(x,z,len,a,num,title){
  const c=cos(a),s=sin(a),span=len/num,cash=title.startsWith('CASHIER');
  const at=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
  const B=(m,col,u,y,v,w,h,d,rad=0)=>i(m,col,...at(u,y,v),w,h,d,a,rad);
  const H=(m,col,u,y,v,U,Y,V,r,n=6)=>line(I,m,col,at(u,y,v),at(U,Y,V),r,n);
  B(plaster,0x9f998c,0,1.348,-.862,len+.117,2.969,.071);
  B(plaster,0xb5aa9b,0,.312,-.198,len,.866,.874);
  B(veneer,0x614139,0,.776,.086,len+.067,.084,.747,.012);
  B(veneer,0x915d4c,0,.824,.099,len+.058,.072,.747,.012);
  B(metal,0x886958,0,.853,.45,len+.062,.014,.034);
  B(veneer,0x543a35,0,.114,.273,len+.043,.251,.084);
  B(veneer,0x785443,0,.716,.291,len+.021,.055,.128);
  B(metal,0x253230,0,2.35,.006,len,.448,.148);
  B(veneer,0x824e3a,0,2.098,.018,len,.066,.186);
  B(veneer,0x805442,0,2.615,.018,len+.027,.074,.191);
  B(metal,0xbb9974,0,2.127,.102,len,.017,.024);
  B(metal,0xbb9974,0,2.578,.094,len,.018,.017);
  B(plaster,0xcebfac,0,2.799,-.317,len+.173,.351,.844);
  B(plaster,0xc7b8a1,0,1.959,-.713,len,.314,.181);
  B(metal,0x3b3429,0,1.948,-.619,len,.041,.056);
  if(!cash)label(root,title,...at(0,2.358,.092),len*.857,.384,a,'#e1d5bb',null,0,'600 103px Georgia');
  for(let j=0;j<=num;j++){
   const u=-len*.5+span*j;
   B(veneer,0x5b3b32,u,1.468,.003,.079,1.382,.207,.009);
   B(metal,0x906a4b,u,1.468,.113,.021,1.202,.014);
   B(veneer,0x633f30,u,.491,.266,.031,.463,.033);
   B(veneer,0x563e35,u,1.467,-.416,.038,1.406,.827);
   if(j>0&&j<num)B(metal,0x987557,u,2.351,.091,.018,.31,.014);
   if(!j||j===num)B(veneer,0x663f34,u,1.252,-.359,.112,2.636,.94)
  }
  for(let q=0;q<num;q++){
   const u=-len*.5+span*(q+.5),kind=(q+(cash?1:title==='Registrar'?2:0))%4;
   const ivory=0xf2eae0,tint=[0x8e5941,0x87563c,0x845347,0x735240][kind];
   const drop=ran()>.742?30:5;
   const closed=cash&&q===2||!cash&&drop===30&&q===0;
   if(cash)label(root,'CASHIER    '+(num-q),...at(u,2.354,.104),span*1.062,.312,a,'#e4decf',null,0,'600 94px Georgia');
   // The sliding sash holds two clear panes.
   const left=u-span*.5+.049,right=u+span*.5-.049,base=closed?.897:1.047;
   const pane=(l,b,r,t,v,col)=>I.quad(display,at(l,b,v),at(r,b,v),at(r,t,v),at(l,t,v),col,1,[0,0],[.93,.93,1,1]);
   pane(left,base,right,1.676,.036,0xbfc8ce);
   pane(left,1.683,right,2.071,.028,0xaec1c8);
   for(let y of [base,1.676,2.038]){
    B(metal,0x81786f,u,y,.034,span-.071,.027,.046);
    B(metal,0xc6bcb2,u,y+.009,.061,span-.084,.009,.016)
   }
   for(let k of [-1,1]){
    const h=u+k*(span*.5-.063);
    B(metal,0x957661,h,1.473,.037,.021,1.187,.098);
    B(metal,0xb68d67,h,base+.135,.072,.017,.169,.026)
   }
   const slats=closed?31:kind===0?8:kind===3?13:4;
   for(let k=0;k<slats;k++)B(metal,closed?0x948d83:0xacaba4,u,2.046-k*.037,-.021,span-.116,.031,.017);
   B(metal,0x6a6d69,u,2.044-slats*.037,-.019,span-.105,.035,.043);
   for(let j of [-1,1]){
    const h=u+j*span*.238;
    B(metal,0x716659,h,2.045-slats*.0185,-.011,.009,.037*slats,.022)
   }
   B(lum,closed?0x88664a:0xffebca,u,2.018,-.372,span*.8,.037,.322);
   B(veneer,0x6f4f3f,u,1.159,-.722,span-.021,.043,.285);
   B(metal,0x44352f,u,.853,.067,.476,.024,.371);
   B(metal,0x9b968b,u,.864,.087,.413,.017,.354);
   B(metal,0x4d443b,u,.874,.094,.397,.009,.289);
   B(plaster,0xd6c8b8,u,.316,.233,span-.035,.639,.044);
   B(veneer,tint,u,.635,.278,span-.064,.031,.037);
   // Ledges carry a terminal, file boxes, stacked forms, and a small pen cradle.
   const sign=q%2===0?1:-1,X=u+.482*sign;
   B(metal,0x414442,X,.958,-.422,.082,.309,.089);
   B(metal,0x333637,X,.87,-.415,.352,.03,.209);
   B(metal,0x25292a,X,1.176,-.476,.536,.318,.066,.017);
   B(metal,0x3a3934,X,1.169,-.437,.281,.184,.033,.007);
   B(metal,0x4b4a48,X,1.176,-.417,.076,.021,.017);
   H(metal,0x343837,X,1.082,-.412,X+.146*sign,.937,-.544,.006);
   B(metal,0x3f3d38,u,.886,-.453,.407,.029,.126);
   for(let j=0;j<3;j++)B(plaster,0x766d61,u,.902,-.497+j*.043,.377,.009,.018);
   for(let j=0;j<6+(q%3);j++){
    const p=u-sign*(.207+.0696*j);
    B(veneer,[0x6c3837,0x435655,0xa69166,0x39516b,0xcbb883][(q+j)%5],p,1.344,-.689,.061,.329-.026*(j%3),.214);
    B(plaster,ivory,p,1.416,-.579,.042,.066,.011);
    B(metal,0x382f25,p,1.258,-.571,.017,.017,.007)
   }
   B(plaster,ivory,u+.338*sign,1.608,-.804,.319,.211,.016);
   for(let j=0;j<3;j++)B(metal,0x757168,u+.323*sign,1.668-.037*j,-.791,.244,.013,.011);
   B(veneer,tint,u-.489*sign,.908,-.336,.331,.099,.344,.006);
   for(let j=0;j<4;j++){
    B(plaster,j%2?0xe7e6de:0xbfc3bd,u-.474*sign,.958+.019*j,-.285,.292,.017,.209);
    B(veneer,j%2?0x6f5643:0x504437,u-.468*sign,.969+.019*j,-.283,.304,.006,.211)
   }
   if(!closed){
    const z=u+.426*sign;
    B(metal,0x3d3832,z,.873,.346,.134,.026,.066);
    H(metal,0x474849,z,.887,.347,z+.058*sign,1.031,.314,.0075);
    B(plaster,0xe9dfcc,u-.369*sign,.867,.277,.198,.008,.123)
   }
  }
  wall(x+.093*s,z-.093*c,len+.091,1.117,a)
 }

 service(-17.148,17.358,6.393,pi,3,'CASHIER  3                     CASHIER  2                     CASHIER  1');
 service(-9.743,17.358,6.318,pi,3,'Bursar');
 service(-3.291,8.098,8.13,pi/2,4,'Registrar');
 service(-13.894,-1.853,4.714,0,2,'Student Accounts');
 function shutDoor(x,z,a,title,level=W){
   const B=(m,col,u,y,v,w,h,d)=>i(m,col,x+u*cos(a)-v*sin(a),y+level,z+u*sin(a)+v*cos(a),w,h,d,a);
   B(veneer,0x4d3b31,0,1.158,0,1.113,2.319,.145);
   B(veneer,0x34423e,0,1.127,.069,.982,2.252,.062);
   B(metal,al,.346,1.008,.139,.178,.028,.069);
   B(metal,al,.393,1.014,.119,.037,.143,.039);
   B(coat,0x222923,0,2.451,.055,1.19,.252,.064);
   label(root,title,x-sin(a)*.098,level+2.452,z+cos(a)*.098,1.095,.217,a)
 }
 for(let u of [-30.751,-22.363,-17.79,-11.921,-6.583])shutDoor(u,-2.482,0,'',3.502);
 shutDoor(-22.693,18.116,pi,'Student Services');
 shutDoor(-24.107,-2.494,0,'Information');
 for(let x of [-20.498,-16.479,-12.443,-8.342]){
   for(let z of [15.583,16.377]){
    line(I,metal,black,[x,W,z],[x,.874,z],.025,8);
    line(I,metal,black,[x,W,z],[x,W+.051,z],.156,14,.085);
    line(I,metal,dark,[x,.853,z],[x,.911,z],.046,8);
   }
 }
 for(let x of [-18.471,-14.463,-10.392])for(let z of [15.584,16.377])i(seating,0x78312b,x,.809,z,4.086,.049,.018);
 wall(-14.454,15.573,12.101,.062);
 wall(-14.454,16.376,12.101,.062);
 
 // A hand-reconstructed cast is mounted beside the registrar windows. Original mesh, no scan or image billboard.
 const skeleton=group('Majungasaurus • Madagascar',root);
 const castX=-13.317,castZ=8.116,castY=W+.82;
 skeleton.position.set(castX,castY-.017,castZ);
 // Mottled, pitted surface on the museum cast. Grain maps at ~0.35 m/UV.
 const resinGrain=canvas(640,640,(ctx,w,h)=>{
  let s=153972;const f=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  const im=ctx.createImageData(w,h);
  for(let j=0;j<w*h;j++){
   let u=(j%w)/w*tau,v=(j/w|0)/h*tau;
   const grain=f()+f()-1,warp=sin(u*5+v*3)+cos(13*v+sin(3*u));
   const mottled=sin(u*3+warp)*cos(v*5-.61*warp)+.49*cos(12*u+warp)*sin(8*v+sin(u*9));
   const striae=sin(v*31+cos(19*u)+sin(v*6)+warp*2.549)*sin(24*u+warp);
   const scar=Math.max(0,cos(43*v+sin(68*u+sin(v*31))+.55*warp))**3*grain;
   const k=213+31.5*mottled+16.9*striae+53.61*grain-49.119*scar;
   im.data[j*4]=k+3;im.data[j*4+1]=k+1+5.921*striae;im.data[j*4+2]=k-4+5.2*grain;im.data[j*4+3]=255
  }
  ctx.putImageData(im,0,0);
  for(let j=0;j<5607;j++){
   const u=w*f(),v=h*f(),r=.356+Math.pow(f(),4)*4.467;
   ctx.save();ctx.translate(u,v);ctx.rotate(.59*f()+.381*sin(u*.124+v*.019));
   ctx.fillStyle='rgba(252,243,227,.242)';ctx.beginPath();ctx.ellipse(.41,.46,r,r*.573,0,0,tau);ctx.fill();
   ctx.fillStyle='rgba(48,36,24,'+(.13+.361*f())+')';ctx.beginPath();ctx.ellipse(0,0,r,r*.427,0,0,tau);ctx.fill();ctx.restore()
  }
 });
 const resin=indoors('Madagascar • mineral resin',{roughness:.784,map:resinGrain});
 resin.bumpMap=resinGrain.clone();resin.bumpMap.colorSpace=T.NoColorSpace;resin.bumpMap.needsUpdate=true;
 resin.bumpScale=.0031;

 function read(s,tp){
   const data=atob(s),bytes=new Uint8Array(data.length);
   for(let k=0;k<data.length;k++)bytes[k]=data.charCodeAt(k);
   return new tp(bytes.buffer)
 }
 for(const [part,encoded,faces]of window.MAJUNGA_FRAME){
   const raw=read(encoded,Int16Array),idx=read(faces,Uint16Array),n=raw.length/7;
   const p=new Float32Array(3*n),norm=new Float32Array(3*n),t=new Float32Array(2*n),col=new Float32Array(3*n),baseColor=C(0x948570);
   for(let k=0;k<n;k++){
    let h=k*7,l=3*k,o=k*2,shade=raw[h+6]/17000;
    const length=hypot(raw[h+3],raw[h+4],raw[h+5]);
    for(let d=0;d<3;d++){
     p[l+d]=raw[h+d]/8000;
     norm[l+d]=length?raw[h+3+d]/length:+(d===1)
    }
    t[o]=p[l]*2.9+.395*p[l+2];t[o+1]=p[l+1]*2.726+1.281*p[l+2];
    const px=p[l],py=p[l+1],pz=p[l+2];
    const relief=clamp(shade,.245,1.52);
    shade=.19+.829*relief*relief+.088*sin(78.17*px+55.836*py+23.33*pz);
    shade*=.921+.136*norm[l+1]+.059*cos(py*38.3+px*17.15+3.14*pz);
    if(part==='Skull and dentition'){
     const t=px+2.711;
     if(px< -2.38&&py>1.826+.195*t&&py<1.966+.16*t)shade*=1.431;
     if(norm[l+2]*pz<-.03)shade*=.729
    }
    col[l]=baseColor.r*shade;
    col[l+1]=baseColor.g*shade;
    col[l+2]=baseColor.b*shade
   }
   const geo=new T.BufferGeometry();
   for(let [name,array,stride] of [['position',p,3],['normal',norm,3],['color',col,3],['uv',t,2]])geo.setAttribute(name,new T.BufferAttribute(array,stride));
   geo.setIndex(new T.BufferAttribute(idx,1));
   const o=mesh(skeleton,part,geo,resin,true);
   o.userData.skipContact=true
 }
 const mid=castX+.302;
 i(veneer,0x635342,mid,W+.088,castZ,7.248,.172,2.14,0,.029);
 i(plaster,0xd3cabd,mid,W+.455,castZ,7.341,.677,2.19,0,.031,1,.69);
 i(metal,0xd6ccbb,mid,castY-.02,castZ,7.371,.052,2.249,0,.011);
 i(seating,0x63666d,mid,castY-.009,castZ,7.297,.041,2.181,0,.011);
 for(let side of [-1,1]){
   let z=castZ+side*1.093,x=mid+side*3.626;
   for(let k=-3;k<=3;k+=1.5)line(I,metal,al,[mid+k,castY+.002,z],[mid+k,castY+.184,z],.012,7);
   line(I,metal,al,[mid-3.627,castY+.177,z],[mid+3.627,castY+.177,z],.019,9);
   line(I,metal,al,[x,castY+.177,castZ-1.09],[x,castY+.177,castZ+1.09],.019,9);
   for(let s of [-1,1])line(I,metal,al,[x,castY,castZ+s*1.09],[x,castY+.177,castZ+s*1.09],.016,7)
 }
 for(let [u,h,v]of [[.147,1.712,.036],[1.925,1.32,-.081],[-1.485,1.964,0]]){
  let x=castX+u,z=castZ+v;
  line(I,metal,0x4d4c48,[x,castY,z],[x,castY+h,z],.008,7);
  line(I,metal,0x484842,[x,castY,z],[x,castY+.021,z],.049,9)
 }
 label(root,'Majungasaurus crenatissimus',mid-2.282,castY-.241,castZ-1.11,1.782,.224,pi,'#432f28','#dfdbd3',0,'italic 111px Georgia');
 label(root,'MADAGASCAR      /      LATE CRETACEOUS',mid-2.282,castY-.407,castZ-1.11,1.782,.109,pi,'#fdf0d1','#884938');
 wall(mid,castZ,7.382,2.257);
 // Original diagram based on the reconstructed bone mesh. Project the actual skull and vertebrae onto the panel.
 const board=canvas(1536,512,(ctx,w,h)=>{
   ctx.fillStyle='#e5dfd4';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#2b4241';ctx.fillRect(0,0,w*.68,h);
   ctx.fillStyle='#a7b7af';
   for(let j=0;j<64;j++)ctx.fillRect(28+j*15.625,425,1,j%10?6:17);
   ctx.fillStyle='#ebdfc7';
   for(let M of skeleton.children){
    let p=M.geometry.attributes.position.array,q=M.geometry.index.array;
    for(let j=0;j<q.length;j+=3){
     ctx.beginPath();
     for(let k=0;k<3;k++){
      let x=3*q[j+k];
      if(!k)ctx.moveTo(473+147*p[x],421-147*p[x+1]);else ctx.lineTo(473+147*p[x],421-147*p[x+1])
     }
     ctx.fill()
    }
   }
   ctx.fillStyle='#986250';ctx.fillRect(1067,53,421,4);
   ctx.fillStyle='#25302c';ctx.font='italic 49px Georgia';ctx.fillText('Majungasaurus',1067,125);
   ctx.font='italic 43px Georgia';ctx.fillText('crenatissimus',1067,179);
   ctx.font='bold 26px Arial';ctx.fillText('MADAGASCAR',1067,248);
   ctx.font='23px Arial';ctx.fillText('Late Cretaceous',1067,287);
   ctx.fillStyle='#985444';
   for(let a=0;a<5;a++)ctx.fillRect(1069+a*86,353,81,10);
   ctx.font='bold 25px Arial';ctx.fillText('STONY BROOK',1067,457)
  },false);
 const boardMat=indoors('Madagascar • display panel',{map:board,vertexColors:false,roughness:.369,emissive:0xffefd3,emissiveMap:board,emissiveIntensity:.257});
 i(metal,0x31312b,-16.371,3.567,14.328,3.378,1.148,.142,0,.029);
 const diagram=mesh(root,'Madagascar • interpretive diagram',new T.PlaneGeometry(3.28,1.091),boardMat,false);
 diagram.position.set(-16.371,3.569,14.251);diagram.rotation.y=pi;
 label(root,'Registrar',-4.783,3.571,8.098,4.097,.781,pi/2,'#f3efe7','#8b222f',0,'600 106px Georgia');
 label(root,'Student Financial Services',-10.288,3.534,14.399,5.038,.821,pi,'#fff0dc','#34474a');
 function planter(x,z,y,h){
   line(I,veneer,0x9d7952,[x,y,z],[x,y+.457,z],.203,13,.269);
   line(I,metal,0x66483d,[x,y+.364,z],[x,y+.455,z],.278,13);
   line(I,plaster,0x412f21,[x,y+.445,z],[x,y+.473,z],.254,13);
   cycad(I,leaves,x,y+.464,z,h,19);wall(x,z,.586,.577)
 }
 for(let [x,z,h]of [[-17.03,6.891,.94],[-16.735,9.483,.934],[-9.243,6.797,1.793],[-9.399,9.391,1.599],[-18.386,13.569,1.609],[-25.755,.521,.783],[-5.885,11.96,1.904]])planter(x,z,W,h);
 function bench(x,z,y,a=0,b=3){
  let c=cos(a),s=sin(a);
  const B=(m,col,u,h,v,w,d,t,r=0)=>i(m,col,x+c*u-s*v,y+h,z+s*u+c*v,w,d,t,a,r);
  const rod=(u,h,v,U,H,V,r=.021)=>line(I,metal,0x474444,[x+c*u-s*v,y+h,z+s*u+c*v],[x+c*U-s*V,y+H,z+s*U+c*V],r,7);
  B(oak,0x5b4436,0,.335,.022,b*.683,.084,.474,.021);
  for(let k=0;k<b;k++){
    let u=(k-.5*(b-1))*.667;
    B(seating,0x6f4042,u,.43,.027,.644,.139,.522,.061);
    B(seating,0x673537,u,.683,-.218,.644,.416,.116,.048);
    B(veneer,0x82644d,u,.704,-.279,.656,.438,.045,.018);
    rod(u-.221,.309,-.254,u-.221,.873,-.278);
    rod(u+.221,.309,-.254,u+.221,.873,-.278);
    B(seating,0x552d32,u,.446,.286,.567,.009,.008);
    B(seating,0x53272b,u,.856,-.164,.566,.008,.008);
    B(seating,0x4a252c,u,.672,-.158,.006,.311,.006)
  }
  for(let j of [-1,1]){
   let u=.332*b*j;
   for(let t of [-1,1])rod(u,.013,.229*t,u,.603,.216*t,.023);
   B(oak,0x94654d,u,.614,.018,.067,.058,.501,.017);
   rod(u,.301,-.212,u,.301,.212,.017);
   for(let a of [-1,1])rod(u,.013,.23*a,u,.042,.23*a,.038)
  }
  wall(x,z,b*.688,.645,a)
 }
 bench(-29.137,4.838,W,pi);
 bench(-29.139,-1.917,W);
 bench(-23.745,8.138,W,-pi/2,4);
 bench(-5.421,13.592,W,pi);
 bench(-25.177,14.937,W,pi);
 // The stair run and connecting passage are an interpretive connection between the two public levels.
 const stairs0=2.302,stairs1=9.182,stairZ=-4.184,num=21;
 const stairH=x=>mix(W,N,clamp((x-stairs0)/(stairs1-stairs0),0,1));
 for(let j=0;j<num;j++){
   let pitch=(stairs1-stairs0)/num,x=stairs0+pitch*(j+.5),y=stairH(x+pitch*.5);
   i(floorM,0xb5ab9b,x,y-.261,stairZ,pitch+.001,.522,4.349);
   i(metal,0x705342,x+.112,y+.003,stairZ,.054,.009,4.262)
 }
 i(plaster,0xd5cbbb,3.751,2.951,stairZ,16.287,.218,6.388);
 for(let side of [-1,1]){
  let v=stairZ+side*2.215;
  partition(5.803,v,7.261,.176,N,2.915);
  v-=side*.275;
  line(I,metal,0xaa9b82,[stairs0-.281,W+.948,v],[stairs0,W+.948,v],.038,9);
  line(I,metal,0xaa9b82,[stairs0,W+.948,v],[stairs1,N+.948,v],.038,9);
  line(I,metal,0xaa9b82,[stairs1,N+.948,v],[stairs1+.31,N+.948,v],.038,9);
  for(let j=0;j<=6;j++){
    let x=mix(stairs0,stairs1,j/6),y=stairH(x);
    line(I,metal,0x645e55,[x,y-.149,v],[x,y+.956,v],.023,8);
    line(I,metal,al,[x,y+.726,v],[x,y+.726,v+side*.241],.019,6)
  }
 }
 partition(.167,-1.948,4.017,.217,W,2.874);
 partition(-4.895,-.999,5.436,.196,W,3.16,false);
 // The gallery-to-stair opening is on the west side of this partition.
 wall(-4.895,-.999,5.436,.196);
 wall(-1.129,-1.542,2.143,.824);
 i(plaster,0xddd3bc,10.487,1.22,stairZ,.244,3.24,4.497);
 i(veneer,0x87634b,10.32,.126,stairZ,.109,.066,4.387);
 for(let j=0;j<8;j++)i(metal,0x68645b,-.128,2.838,-6.35+j*.616,15.296,.018,.011);
 for(let j=0;j<13;j++)i(metal,0x68645b,-3.317+j*1.211,2.836,-4.158,.011,.018,4.43);
 i(plaster,0xe0d9c7,9.371,-.659,-4.186,.411,.237,4.481);
 i(plaster,0xe4dfcf,9.612,-.396,-4.186,.633,.128,4.431);
 i(floorM,0xb3a48c,20.349,N-.114,stairZ,22.353,.228,4.387);
 i(floorM,0xb7ad9d,26.512,N-.118,-20.954,11.98,.236,29.177);
 partition(20.293,-1.968,22.031,.213,N,-.208);
 partition(14.835,-6.314,11.218,.142,N,-.208);
 partition(31.372,-10.584,.207,17.439,N,-.208);
 partition(20.722,-20.807,.286,28.901,N,-.208);
 partition(31.47,-26.796,.209,16.157,N,-.208);
 for(let [x,z,w,d]of [[26.104,-20.852,10.766,29.228],[20.614,-4.18,21.673,4.305]]){
   i(acoustic,0xe1ded7,x,-.452,z,w,.185,d);
   for(let j=1;j<w/1.192;j++)i(metal,0x79776a,x-w/2+j*1.192,-.548,z,.013,.017,d);
   for(let j=1;j<d/.609;j++)i(metal,0x79776a,x,-.546,z-d/2+j*.609,w,.017,.011)
 }
 for(let k=0;k<9;k++){
   i(lum,white,26.121,-.563,-7.991-2.911*k,1.158,.023,.568);
   if(k<4)i(lum,white,11.694+3.561*k,-.563,-4.137,1.136,.023,.561)
 }
 i(lum,white,2.118,2.802,-4.17,1.128,.018,.56);
 i(lum,white,7.594,2.802,-4.17,1.128,.018,.56);
 for(let j=0;j<4;j++){
   i(floorM,j%2?0x874733:0x7b6451,26.118,N+.003,-33.112+j*.344,8.934,.009,.095);
   plane(I,floorM,0x854637,26.123+3.117*(j<2?-1:1)+.24*(j%2),N+.005,-20.311,.064,22.819);
   if(j<3)shutDoor(15.536+4.466*j,-2.131,pi,'',N)
 }
 for(let z of [-27.126,-21.12,-12.47])bench(30.764,z,N,pi/2);
 planter(30.557,-31.482,N,1.713);planter(30.425,-17.874,N,1.58);planter(23.273,-30.032,N,.814);
 shutDoor(20.918,-27.763,-pi/2,'Admissions    118',N);
 shutDoor(20.918,-14.859,-pi/2,'Student Services',N);
 // University red information wall with a bent timber and metal counter.
 i(veneer,0x9b1e33,21.146,N+1.342,-21.193,.496,2.661,7.302);
 label(root,'Undergraduate Admissions',21.414,N+2.101,-21.339,6.185,.53,-pi/2);
 for(let k=0;k<32;k++)i(oak,0xb38357,22.975,N+.534,-23.711+.16*k,.143,1.067,.136,-pi/9,.017);
 i(veneer,0x673c36,22.851,N+.553,-21.271,.143,1.087,5.137);
 i(floorM,0xe6daca,22.861,N+1.108,-21.271,.786,.08,5.256,0,.029);
 for(let z of [-22.665,-20.021]){
  i(metal,0x484340,22.803,N+1.336,z,.073,.364,.561,0,.017);
  i(metal,black,22.803,N+1.198,z,.067,.276,.088);
  i(metal,0x77716c,22.775,N+1.173,z,.186,.041,.291)
 }
 wall(22.88,-21.209,.814,5.282);
 wall(21.12,-21.201,.551,7.31);
 // Wall-mounted directions and the plotted campus board use the same footprints as the city model.
 function panel(x,y,z,a,w,h,material,tag,frame=0x725c48){
   i(veneer,frame,x,y,z,w+.086,h+.086,.074,a,.019);
   i(plaster,0xe7e3d5,x-.038*sin(a),y,z+.038*cos(a),w+.023,h+.023,.011,a);
   const o=mesh(root,tag,new T.PlaneGeometry(w,h),material,false);
   o.position.set(x-.044*sin(a),y,z+.044*cos(a));o.rotation.y=-a
 }
 const campusBoard=canvas(1536,768,(c,w,h)=>{
   c.fillStyle='#e7e6d7';c.fillRect(0,0,w,h);
   c.save();c.beginPath();c.rect(0,0,1041,h);c.clip();
   c.translate(578,335);c.scale(.755,.755);
   c.fillStyle='#c1ceae';
   for(let [x,z,t]of D.trees)if(Math.abs(x)<800&&Math.abs(z)<583){c.beginPath();c.arc(x,z,Math.min(10,t*.568),0,tau);c.fill()}
   c.fillStyle='#b5c6a7';
   for(let [x,z,t,t1]of D.measuredGrove||[]){c.beginPath();c.arc(x,z,t1*.45,0,tau);c.fill()}
   function poly(coords,tint){
     c.fillStyle=tint;c.beginPath();for(let [u,v]of coords)c.lineTo(u,v);
     c.closePath();c.fill()
   }
   for(let p of D.water)poly(p,'#83b2c5');
   for(let b of D.b){
     if(Math.abs(b.x)>801||Math.abs(b.z)>686)continue;
     poly(b.p,b.id===60912000?'#9e2339':'#716f65');
     for(let hole of b.holes||[])poly(hole,'#e8e7d6')
   }
   c.lineWidth=4;c.strokeStyle='#9e2339';c.beginPath();c.arc(224,34.3,53,0,tau);c.stroke();
   c.restore();c.fillStyle='#9c2437';c.fillRect(1040,0,496,768);
   c.fillStyle='#f4ede4';c.font='600 52px Georgia';c.fillText('Stony Brook',1086,121);
   c.font='600 28px Arial';c.fillText('U N I V E R S I T Y',1088,167);
   c.fillRect(1088,223,362,2);c.font='bold 37px Arial';c.fillText('West Campus',1088,303);
   c.font='600 26px Arial';c.fillText('Administration Building',1088,381);
   c.font='24px Arial';
   for(let [k,t]of ['1    Undergraduate Admissions','2    Registrar','2    Student Financial Services'].entries())c.fillText(t,1088,494+61*k);
   c.font='15px Arial';c.fillText('Map data © OpenStreetMap contributors',1088,737)
 },false);
 const guide=indoors('West Campus • visitor guide',{map:campusBoard,vertexColors:false,roughness:.396,emissive:0xffe8ce,emissiveMap:campusBoard,emissiveIntensity:.123});
 panel(-28.074,1.635,-2.467,0,3.626,1.813,guide,'West Campus • gallery map');
 panel(-5.779,1.66,-6.807,0,3.468,1.734,guide,'West Campus • landing map');
 panel(26.624,N+1.463,-2.128,pi,3.023,1.511,guide,'West Campus • admissions map');
 panel(31.207,N+1.68,-15.677,pi/2,3.11,1.555,guide,'West Campus • visitor information');
 function directions(x,y,z,a,title,w=2.676,suspended=false){
   if(suspended)for(let u of [-w*.364,w*.364])line(I,metal,al,[x+u*cos(a),y+.135,z+u*sin(a)],[x+u*cos(a),y+.62,z+u*sin(a)],.012,6);
   i(veneer,0x6b4c37,x,y,z,w+.09,.386,.117,a,.013);
   i(metal,0x293631,x-.059*sin(a),y,z+.059*cos(a),w,.32,.024,a);
   label(root,title,x-.073*sin(a),y,z+.073*cos(a),w-.053,.292,a,'#f9edd2',null,0,'600 108px Arial')
 }
 directions(-8.724,1.611,-6.801,0,'Admissions   →',1.671);
 directions(-4.834,1.583,-.829,0,'←   Admissions',1.987);
 directions(-.814,2.334,-4.16,pi/2,'1    Admissions     ↓',2.107,true);
 directions(14.871,N+2.384,-4.15,-pi/2,'↑   Registrar      2',2.328,true);
 directions(26.661,N+2.348,-12.775,pi,'←   Registrar   /   Financial Services',4.091,true);
 directions(-27.663,2.337,1.061,pi/2,'Registrar    /    Bursar    ↗',2.711,true);
 // Tabletop booking terminal, leaflet racks and LED task lamps.
 for(let [x,z,y,a]of [[-26.221,17.688,W,pi],[-4.493,-6.391,W,0],[21.416,-9.992,N,-pi/2]]){
   let c=cos(a),s=sin(a);
   const B=(m,col,u,h,v,w,H,d,r=0)=>i(m,col,x+c*u-s*v,y+h,z+s*u+c*v,w,H,d,a,r);
   for(let j of [-1,1]){
    B(oak,0x745f46,j*1.196,.529,0,.073,1.059,.622,.015);
    B(metal,0x4f4843,j*1.196,.055,0,.094,.089,.649,.009)
   }
   B(veneer,0x624632,0,.754,-.221,2.329,.488,.038);
   B(veneer,0xa57c55,0,1.046,0,2.563,.078,.695,.018);
   B(metal,dark,.356,1.163,0,.081,.196,.094);
   B(metal,dark,.356,1.107,0,.322,.034,.188,.011);
   B(metal,0x282726,.356,1.389,-.016,.564,.346,.053,.013);
   B(lum,0x7d7e85,.356,1.396,.011,.526,.297,.008);
   B(veneer,0xae3447,.356,1.526,.016,.521,.041,.006);
   B(metal,0x4a4640,.356,1.096,.223,.387,.017,.117,.004);
   for(let k=0;k<4;k++){
    B(plaster,white,-.554,1.107+.023*k,.086-.065*k,.314,.018,.227);
    B(veneer,k%2?0x983745:0x646659,-.554,1.121+.023*k,.076-.065*k,.312,.009,.221)
   }
   wall(x,z,2.577,.719,a)
 }
 // Slim wall lights, acoustic vents and the warm strip below the timber gallery cap.
 for(let x of [20.976,31.159])for(let k=0;k<5;k++){
   let z=-31.409+k*6.181;
   i(metal,0x847969,x,N+2.264,z,.154,.051,.317,0,.016);
   i(lum,0xffdfbf,x,N+2.384,z,.122,.231,.271,0,.025);
   i(metal,0x736458,x,N+2.514,z,.157,.038,.317);
 }
 for(let v of [1.546,14.878])for(let u of [-18.656,-13.2,-7.592]){
   i(metal,0x827c78,u,2.965,v,1.102,.032,.314);
   for(let k=0;k<8;k++)i(metal,0x484236,u,2.946,v-.128+.036*k,1.063,.008,.019)
 }
 for(let v of [1.803,14.602])i(lum,0xedb877,-12.933,4.489,v,16.513,.013,.025);
 for(let [x,z,a,y] of [[-31.017,1.432,-pi/2,W],[26.541,-34.413,0,N]]){
   line(I,metal,al,[x,y+2.582,z],[x,y+3.083,z],.018,6);
   i(metal,0x565556,x,y+2.503,z,.522,.222,.082,a,.016);
   label(root,'EXIT',x-.043*sin(a),y+2.503,z+.043*cos(a),1.079,.181,a,'#64ffcd',null,0,'700 136px Arial')
 }
 // Trim strips and fabric banners tucked under the timber railing.
 for(let s of [-1,1]){
   let z=s>0?14.408:1.96;
   i(veneer,0xa87859,-12.914,3.038,z,16.502,.022,.053);
   i(metal,0x776652,-12.914,3.08,z,16.472,.009,.039);
   for(let j=0;j<14;j++){
    const u=-20.774+1.218*j;
    i(metal,0xbdb7aa,u,4.341,z,.042,.041,.062);
    i(veneer,0x917961,u,4.239,z,.043,.039,.059)
   }
   for(let j=0;j<6;j++){
    const u=-19.901+2.749*j;
    i(veneer,0x8e7c69,u,3.679,z,.006,1.193,.012)
   }
 }
 for(let x of [-21.028,-4.804]){
   i(veneer,0xb28062,x,3.066,8.192,.048,.038,12.612);
   i(metal,0xc2b5ab,x,4.291,8.192,.048,.019,12.608);
   for(let j=0;j<5;j++)i(metal,0xb8a699,x,3.641,2.831+j*2.643,.023,1.115,.011)
 }
 // Seams, desktop tools and storage at the Admissions counter.
 for(let z of [-22.666,-20.021]){
   i(metal,0x313943,22.848,N+1.349,z,.011,.296,.471);
   i(metal,0x3e454a,22.846,N+1.207,z,.018,.017,.476);
   for(let j=0;j<3;j++)i(metal,0x8aa8a4,22.858,N+1.428-j*.036,z-.039,.008,.009,.268);
   i(metal,0x52615f,22.844,N+1.333,z+.168,.021,.048,.042);
   i(metal,0x474442,22.619,N+1.173,z,.147,.037,.441,0,.007);
   for(let t=0;t<3;t++)i(metal,0x656463,22.575+.041*t,N+1.196,z,.026,.009,.398);
   i(metal,0x918879,23.079,N+1.161,z+.362,.139,.021,.093);
   line(I,metal,0x242527,[23.078,N+1.164,z+.361],[23.094,N+1.333,z+.369],.008,6);
   i(plaster,0xece9dc,23.037,N+1.154,z,.221,.01,.287);
   for(let j=0;j<4;j++)i(metal,0x857b72,22.967+.032*j,N+1.163,z+.014,.004,.006,.189)
 }
 i(metal,0x7d694e,23.147,N+.98,-21.266,.077,.091,5.143);
 i(metal,0x493a2d,23.136,N+.089,-21.265,.113,.178,5.136);
 i(lum,0xffdda9,23.175,N+1.02,-21.265,.066,.017,5.116);
 i(veneer,0x6c4433,21.578,N+.628,-21.422,.359,1.234,5.947);
 i(oak,0x9e7a59,21.633,N+1.263,-21.411,.478,.061,6.017,0,.017);
 for(let k=0;k<4;k++){
  const z=-23.692+1.579*k;
  i(oak,0x9f7559,21.76,N+.675,z,.016,1.066,1.497);
  i(metal,0xe5dbce,21.777,N+.937,z+.566,.019,.064,.227)
 }
 for(let j=0;j<3;j++){
  const z=-21.434+j*.164;
  i(veneer,[0x36484c,0x8e3b3e,0x45515b][j],22.86,N+1.297,z,.117,.302,.139,-.104,.01);
  i(plaster,0xe5e6d6,22.925,N+1.411,z+.011,.011,.036,.113,-.104);
  i(oak,0x584133,22.887,N+1.219,z,.174,.147,.151,-.104)
 }
 for(let k=0;k<=5;k++){
  const z=-23.875+1.031*k;
  i(metal,0x674235,23.096,N+.582,z,.036,.723,.009)
 }
 i(metal,0x793123,21.438,N+1.781,-21.303,.051,.021,6.206);
 i(metal,0xa59784,21.445,N+1.754,-21.308,.062,.011,5.905);
 for(let z of [-24.835,-17.532]){
   i(veneer,0x592f30,21.422,N+1.344,z,.104,2.674,.047);
   i(metal,0xa68a79,21.48,N+1.349,z,.025,2.667,.021)
 }
 // Regular optical grain on the aluminium acoustic panels, and actual
 // ventilation slots on the coffer perimeter instead of dark painted squares.
 for(let x of [23.192,29.132])for(let j=0;j<6;j++){
  const z=-31.97+4.351*j;
  i(metal,0xabab9f,x,N+2.838,z,1.119,.027,.359);
  for(let k=0;k<6;k++)i(metal,0x4c4c47,x,N+2.817,z-.124+.049*k,1.063,.016,.019)
 }
 for(let k=0;k<8;k++){
  const h=N+.007,z=-31.846+k*3.633;
  plane(I,floorM,0xa89985,26.13,h,z,10.417,.008);
  for(let s of [-1,1])plane(I,floorM,0xbdac96,26.127+s*2.488,h,z+1.81,.009,3.636)
 }
 for(let x of [21.011,31.103])for(let j=0;j<7;j++){
  const z=-30.975+j*3.698;
  i(metal,0xb8ae95,x,N+.338,z,.034,.112,.197);
  for(let s of [-1,1])i(metal,0x534e49,x+(x>25?-.019:.019),N+.348,z+s*.049,.026,.058,.028)
 }
 // Restore the thin channels in the skylight galleries and the glass railing clamps.
 for(let x of [-20.479,-16.478,-12.443,-8.343]){
   for(let z of [15.584,16.377]){
    line(I,metal,0xa49b8d,[x,.805,z],[x,.823,z],.041,8);
    line(I,metal,0x3d3e3b,[x,W+.039,z],[x,W+.079,z],.089,10,.051)
   }
 }
 for(let z of [castZ-1.093,castZ+1.093]){
  for(let j=-3;j<=3;j+=1.5){
   line(I,metal,0x7d7a70,[mid+j,castY+.012,z],[mid+j,castY+.037,z],.034,8);
   line(I,metal,0xaca699,[mid+j,castY+.144,z],[mid+j,castY+.204,z],.019,8)
  }
  for(let i1=0;i1<6;i1++){
   const u=mid-3.609+i1*1.443;
   i(metal,0x9b9486,u,castY-.38,z,.009,.626,.031)
  }
 }
 for(let s of [-1,1]){
   const x=mid+s*3.677;
   i(metal,0xaaa99e,x,castY-.363,castZ,.034,.667,2.189);
   i(plaster,0xccc6b9,x+s*.023,castY-.343,castZ,.022,.576,2.022)
 }
 // Feet of the mount are secured on dark support pads.
 for(let [u,v]of [[.002,-.304],[-.411,.303]]){
  const x=castX+u,z=castZ+v;
  i(metal,0x625e56,x,castY+.013,z,.444,.017,.429,0,.008);
  for(let a of [-1,1])for(let f of [-1,1])
   line(I,metal,0xb5ad96,[x+a*.176,castY+.018,z+f*.188],[x+a*.176,castY+.028,z+f*.188],.011,6)
 }


 // Split-level parking structure. A through ramp rises between two rows of bays in the centre.
 const cross=[40.53,59.34,77.66,96.904],halfDeck=3.114,length=69.407;
 D.garageMaterials={roofM,roadMark};
 const apronThreshold=x=>{
   const X=clamp(x,cross[0],cross[3]),j=X<cross[1]?0:X<cross[2]?1:2;
   const lip=t=>ground(t,-27.422)+.052;
   return mix(lip(cross[j]),lip(cross[j+1]),(X-cross[j])/(cross[j+1]-cross[j]))
 };
 const Y=(x,z,rise,level=0)=>{
   const plane=1.352-.03339*(x-69)+.01084*z+halfDeck*(level+rise);
   if(level===-2&&z<0){
    const mid=1.352-.03339*(x-69)+halfDeck*level;
    return mix(mid,apronThreshold(x),clamp(-z/27.422,0,1))
   }
   return plane
 };
 const topHeight=(x,z)=>Y(x,z,x>=59.34&&x<=77.66?clamp(z/length,0,1):+(z>=length));
 function lane(x0,x1,z0,z1,r,a,L=0){
  const height=(x,z)=>Y(x,z,r+(a-r)*(z-z0)/(z1-z0),L);
  const at=(x,z,h)=>[x,height(x,z)+h,z];
  function bed(m,c,left,right,start,end,lo,hi,scale=3.72){
   const corners=[[left,end],[right,end],[right,start],[left,start]];
   let top=corners.map(([x,z])=>at(x,z,hi)),bottom=corners.map(([x,z])=>at(x,z,lo));
   if(m===roofM&&L<0&&hi===0&&z0<0){
    const parts=12,strips=17;
    const point=(i,j)=>at(mix(left,right,i/parts),mix(start,end,j/strips),0);
    const light=(i,j)=>{
      const side=.495+.211*Math.abs(i-parts*.5)/parts;
      const beam=Math.cos((i-2)*Math.PI/4)**4;
      const pool=Math.cos((j-2)*Math.PI/5.56)**4;
      return side+.263*beam+.569*beam*pool+.5*Math.max(0,1-j/4)
    };
    for(let i=0;i<parts;i++)for(let j=0;j<strips;j++){
     const l=point(i,j+1),r=point(i+1,j+1),R=point(i+1,j),L0=point(i,j);
     P.quad(m,l,r,R,L0,0x999795,4.173,[l[0]/4.173,-l[2]/4.173],[light(i,j+1),light(i+1,j+1),light(i+1,j),light(i,j)])
    }
   }else P.quad(m,...top,c,scale);
   if(hi>lo){
    P.quad(m,...bottom.slice().reverse(),c,scale,[0,0],[.43,.43,.43,.43]);
    for(let t=0;t<4;t++){
     let n=(t+1)%4;
     P.quad(garageM,bottom[t],bottom[n],top[n],top[t],0xd6d0bd,3.006,[0,0],[.548,.548,1,1])
    }
   }
  }
  bed(roofM,L<0?0x777572:0xb4b2ad,x0,x1,z0,z1,-.371,0);
  for(let s of [-1,1]){
   const x=s<0?x0:x1,edge=s<0?x0<41:x1>96,inside=z0===0&&!edge&&s>0;
   if(edge){
    bed(garageM,cream,x-.131,x+.131,z0,z1,-.124,.768);
    bed(railP,al,x-.163,x+.163,z0,z1,.727,.792);
    bed(railP,0x6e6758,x-.033,x+.033,z0,z1,1.038,1.106)
   }else if(inside){
    const y=L===0&&x>70?.912:.453;
    bed(garageM,sand,x-.082,x+.082,z0,z1,0,y);
    if(L===0)for(let h of [y+.142,y+.265,y+.382])line(P,railP,al,at(x,z0,h),at(x,z1,h),.018,5)
   }
  }
  const opening=z0<0&&L===-2&&x0===cross[1];
  if((z0<0||z1>106)&&!opening){
   let v=z0<0?z0:z1;
   bed(garageM,0xc0b7a2,x0,x1,v-.109,v+.109,-.186,.799);
   bed(railP,al,x0,x1,v-.139,v+.139,.76,.8);
   bed(railP,0x807768,x0,x1,v-.033,v+.033,1.061,1.118);
   for(let x=x0+.822;x<x1-.7;x+=2.881)line(P,railP,al,at(x,v,.72),at(x,v,1.107),.026,5)
  }
  if(z1===length&&x0!==59.34)bed(garageM,cream,x0,x1,z1-.11,z1+.09,0,.949);
  if(z0===length&&x0!==59.34)bed(garageM,sand,x0,x1,z0-.104,z0+.139,-.353,.863);
  for(let z=z0;z<z1-.71;z+=5.34){
    bed(garageM,0xb2a991,x0,x1,z,z+.293,-.632,-.366);
    if(L<0)continue;
    bed(roofM,0x777778,x0,x1,z+.022,z+.039,.009,.009);
    if(x0===cross[0]||x1===cross[3]){
     let x=x0===cross[0]?x0:x1;
     for(let k=0;k<2;k++)line(P,railP,al,at(x,z+k*2.629,.777),at(x,z+k*2.629,1.099),.023,4)
    }
  }
  if(L<0){
   if(L===-2&&z0<0){
    const mid=.5*(x0+x1);
    for(let z=-26.311;z< -1.28;z+=3.872){
     bed(roadMark,0xdbc37e,mid-.041,mid+.041,z,z+.984,.021,.021)
    }
    for(let s of [-1,1]){
     const x=s<0?x0+.541:x1-.511;
     for(let k=0;k<=5;k++){
      const z=-15.014+k*2.682;
      bed(roadMark,0xc5c0b6,Math.min(x,x-s*4.977),Math.max(x,x-s*4.977),z,z+.084,.018,.018)
     }
    }
   }
   if(z1>0&&L>=-2&&x0!==cross[1]){
    const west=x0===cross[0],x=west?x0+.51:x1-.51;
    const u=west?x+5.081:x-5.081;
    const begin=z0<1?.116:80.22,end=z1>110?103.11:67.21;
    for(let z=begin;z<end;z+=2.682)bed(roadMark,0xbcb7a6,Math.min(x,u),Math.max(x,u),z,z+.084,.018,.018)
   }
   return
  }
  // The orthophoto shows little occupancy on the open deck. Leave the ramp and cross aisles clear.
  const creamPaint=0xf1edce;
  let start=z0<0?-15.014:z0<1?.116:80.22;
  let end=z0<0?-.6:z1>110?103.11:67.21;
  for(let s of [-1,1]){
    let x=s<0?x0+.492:x1-.45;
    for(let j=0;j<44&&start+2.682*j<=end;j++){
     let z=start+j*2.682;
     for(let d of [0,.145]){
      let tone=ran()<.33?0xd7d2b6:creamPaint;
      bed(roadMark,tone,Math.min(x,x-s*5.002),Math.max(x,x-s*5.002),z+d,z+d+.084,.018,.018)
     }
    }
    for(let z=start;z<end;z+=4.11)bed(roadMark,0xe4cd81,(x1+x0)*.5-.027,(x1+x0)*.5+.027,z,z+.76,.017,.017)
  }
  for(let z of z0<0?[-19.01]:z0===0?[12.23,54.91]:[75.764,97.98]){
    for(let s of [-1,1]){
     let x=(x0+x1)*.5+s*1.877,h=.023;
     let az=(u,t)=>at(x+u,z+s*t,h);
     P.quad(roadMark,az(-.12,-1.032),az(.12,-1.032),az(.12,.392),az(-.12,.392),creamPaint);
     P.quad(roadMark,az(-.554,.216),az(.554,.216),az(.038,1.182),az(-.038,1.182),creamPaint)
    }
  }
  if(z0<0||z1>106){
    let z=z0<0?z0+.324:z1-5.453;
    for(let x=x0+.54;x<x1;x+=2.677)bed(roadMark,creamPaint,x,x+.103,z,z+5.129,.018,.018)
  }
 }
 for(let k=0;k<3;k++)for(let L=-3;L<=0;L++){
   let x=cross[k],X=cross[k+1];
   lane(x,X,-27.422,0,0,0,L);
   lane(x,X,0,length,0,k===1?1:0,L);
   lane(x,X,length,112.341,1,1,L)
 }
 for(let x of cross){
   for(let [z0,z1,n]of [[-27.365,-.011,5],[0,length,13],[length,112.277,8]]){
    for(let j=0;j<=n;j++){
     if(j===n&&n<8)continue;
     let z=mix(z0,z1,j/n),y=topHeight(x,z)+1.16,g=ground(x,z)-.66;
     p(garageM,cream,x,.5*(g+y),z,.43,y-g,.498,0,0,3.103,.551);
     p(garageM,sand,x,y+.018,z,.47,.089,.547);
     for(let k=0;k<3;k++)p(garageM,cream,x,y-1.571-k*halfDeck,z,.738,.433,.701);
     if(n===13&&x>50&&x<92&&j>0){
      for(let t of [0,-1,-2])p(roadMark,0xdcac41,x,y-1.119+t*halfDeck,z,.471,.208,.546)
     }
    }
   }
 }
 for(let x of [59.343,77.66])for(let z of [-15.088,1.114,22.041,43.357,64.741,75.127,96.721]){
   let y=topHeight(x,z);
   line(P,garageM,cream,[x,y,z],[x,y+1.317,z],.318,9,.246);
   line(P,railP,0x5c5850,[x,y+.197,z],[x,y+7.157,z],.097,7,.063);
   p(railP,0x665f59,x,y+7.114,z,2.317,.099,.147);
   for(let k of [-1,1]){
    p(railP,0x535251,x+k*1.189,y+7.146,z,.831,.159,.348);
    p(pLamp,white,x+k*1.189,y+7.063,z,.767,.018,.323)
   }
 }
 for(let [x,z,w,d]of [[43.61,-28.688,5.349,4.179],[39.742,74.135,4.211,5.421],[97.467,4.811,3.977,4.91],[97.872,95.553,4.227,5.177]]){
   let y=topHeight(x,z)+3.115;
   p(garageM,0xf1e5cf,x,(y-7.82)/2,z,w,y+7.82,d,0,0,3.3,.773);
   p(roofM,0x676463,x,y+.047,z,w+.149,.136,d+.176);
   for(let k=0;k<3;k++){
    let g=y-k*halfDeck;
    p(concrete,0x928f8a,x,g-.441,z,w+.051,.073,d+.062);
    for(let s of [-1,1]){
     if(g-1.69<ground(x+s*w*.5,z)+2.781)continue;
     p(blind,0x434541,x+s*(w*.5+.025),g-1.69,z,.112,2.236,d*.41);
     p(steel,0x8b8582,x+s*(w*.5+.074),g-1.69,z,.041,2.291,.044);
     p(steel,0x8b8582,x+s*(w*.5+.076),g-1.312,z,.042,.031,d*.433)
    }
   }
   p(garageM,cream,x,y+.282,z,1.067,.405,1.186);
   for(let j=0;j<3;j++)p(railP,0x86796b,x,y+.262+j*.069,z,1.139,.034,1.228)
 }
 // Shirley Kenny Drive forecourt. The aerial image shows three lanes
 // around two narrow raised islands. Approach to the first full floor
 // follows the open ground to the threshold instead of a hanging link.
 {
  const left=64.381,right=77.495,F=-27.422,T0=-47.071;
  const machine=face('parking enamel',{roughness:.39,metalness:.26});
  const amber=0xe1ad43,red=0x972c36;
  const surface=(x,z)=>{
   const t=clamp((z+29.26)/1.838,0,1);
   return mix(ground(x,z)+.042,apronThreshold(x)+.003,t)
  };
  function at(x,z,h=0){return [x,surface(x,z)+h,z]}
  function paint(l,r,a,b,c,dy=.018){
   const N=Math.max(1,Math.ceil((b-a)/1.103));
   for(let j=0;j<N;j++){
    let t=mix(a,b,j/N),u=mix(a,b,(j+1)/N);
    P.quad(roadMark,at(l,t,dy),at(l,u,dy),at(r,u,dy),at(r,t,dy),c)
   }
  }
  function leg(x,z,r,h,c){
   line(P,machine,c,at(x,z,-.018),at(x,z,h),r,10);
   line(P,machine,white,at(x,z,h-.177),at(x,z,h-.11),r+.003,10);
   line(P,machine,0x4e5456,at(x,z,h),at(x,z,h+.026),r+.006,10,r-.015)
  }
  const across=(u,z)=>{
   const b=clamp((-z-44.181)/2.89,0,1);
   return mix(left-b*b*2.283,right+b*b*2.278,u)
  };
  const paver=(u,z)=>at(across(u,z),z);
  for(let j=0;j<27;j++){
   const z=mix(T0,F,j/27),Z=mix(T0,F,(j+1)/27);
   for(let k=0;k<14;k++){
    const a=k/14,b=(k+1)/14;
    P.quad(roofM,paver(a,z),paver(a,Z),paver(b,Z),paver(b,z),0x797b7f,4.125,[a*3,z*.25])
   }
   for(let k of [0,1]){
    const x=across(k,z),X=across(k,Z);
    const offset=k?.19:-.19;
    const q=at(x,z,.143),Q=at(X,Z,.143);
    P.quad(garageM,at(x,z,-.047),at(X,Z,-.047),Q,q,0xa59d8d);
    P.quad(garageM,q,Q,at(X+offset,Z,.143),at(x+offset,z,.143),0xd9d2c3)
   }
  }
  const islands=[68.532,72.972];
  for(let n=0;n<2;n++){
   const x=islands[n],z=n?-41.568:-41.601;
   const shape=[];
   for(let s of [-1,1])for(let j=0;j<=8;j++){
    const a=j*pi/8;
    shape.push([x+s*.534*cos(a),z+s*(2.639+.523*sin(a))])
   }
   for(let j=0;j<shape.length;j++){
    const q=shape[j],r=shape[(j+1)%shape.length];
    const A=at(...q,.169),B=at(...r,.169);
    P.quad(garageM,at(...q,-.029),at(...r,-.029),B,A,0xcab081);
    const cap=P.part(garageM);
    const index=q=>P.pt(cap,...q,0,1,0,0xcac2ad,q[0],q[2]);
    const center=at(x,z,.169);
    if((B[2]-A[2])*(x-A[0])>(B[0]-A[0])*(z-A[2]))cap.i.push(index(A),index(B),index(center));
    else cap.i.push(index(B),index(A),index(center));
    P.quad(roadMark,at(...q,.173),at(...r,.173),at(mix(r[0],x,.176),mix(r[1],z,.034),.18),at(mix(q[0],x,.176),mix(q[1],z,.034),.18),amber)
   }
   for(let d of [-2.491,2.389])leg(x,z+d,.086,.946,amber);
   const yy=surface(x,z);
   for(let d of [-1,1]){
    const a=z+d*1.528,y=surface(x,a);
    p(machine,0x555c60,x,y+.731,a,.46,1.126,.482);
    p(machine,0xd6d6ce,x,y+1.308,a,.504,.083,.507);
    p(machine,red,x,y+.963,a,.469,.124,.493);
    p(machine,0x343537,x,y+.886,a-.258,.288,.31,.077);
    p(pLamp,0xc9d8c7,x,y+.938,a-.299,.154,.087,.012)
   }
   if(n===1){
    p(machine,0x878a89,x,yy+.691,z,.941,1.042,1.421);
    p(blind,0x505f67,x,yy+1.653,z,.894,1.061,1.381);
    for(let u of [-1,1])for(let v of [-1,1])p(railP,0xb1b0a8,x+u*.433,yy+1.704,z+v*.671,.066,1.156,.066);
    p(machine,0xbfbeba,x,yy+2.236,z,1.233,.127,1.729);
    p(machine,0xefeadb,x,yy+2.327,z,1.146,.076,1.652)
   }else{
    p(railP,0x606669,x,yy+1.586,z,.081,2.885,.078);
    p(machine,white,x,yy+2.935,z,.847,.061,.383);
    p(pLamp,white,x,yy+2.891,z,.781,.021,.331)
   }
   paint(x-.061,x+.061,z+3.186,-27.583,0xd5bb65)
  }
  for(let n=0;n<3;n++){
   const a=[66.384,70.731,75.183][n],s=n===2?1:-1;
   const z=n===1?-43.105:-40.07,y=surface(a,z)+1.072;
   p(machine,0xe5ddd0,a+.162*s,y,z,3.412,.093,.06);
   for(let i=0;i<5;i++)p(machine,0xb44841,a+.162*s+(i-2)*.682,y,z,.341,.098,.064);
   paint(a-1.54,a+1.54,z-1.311,z-1.084,0xe1dcce);
   const b=-34.392;
   paint(a-.093,a+.093,b-1.567,b+.662,0xded9ca);
   const V=(u,v)=>at(a+u,b+s*v,.021);
   P.quad(roadMark,V(-.416,.56),V(.416,.56),V(.037,1.388),V(-.037,1.388),0xe3ded2)
  }
  // The fascia and wayfinding lettering are an interpretation of the
  // public approach. Omit operational instructions and real rates.
  const hx=69.77,hy=Y(hx,F,0,-1)-.472;
  p(machine,0x41484c,hx,hy,-27.725,14.029,.936,.287);
  p(machine,0x982934,hx,hy+.392,-27.894,13.947,.098,.047);
  label(garage,'ADMINISTRATION   PARKING   GARAGE',hx,hy-.032,-27.911,12.764,.574,pi,'#f8f4e9',null,0,'600 114px Arial');
  for(let x of [63.056,76.508]){
   p(railP,al,x,hy-.225,-27.88,.099,1.411,.061);
   p(pLamp,white,x,hy-.584,-27.971,.243,.062,.189)
  }
  for(let x of [63.497,77.34])leg(x,-29.002,.119,1.136,amber);
  D.garageBarrier=(x,z,r)=>{
   if(x<286||x>315||z< -3||z>24)return false;
   const u=(x-224)*ca+(z-34.3)*sa,v=(z-34.3)*ca-(x-224)*sa;
   if(v> -38.116+r||v< -44.824-r)return false;
   if(Math.abs(u-68.532)<.538+r||Math.abs(u-72.972)<.538+r)return true;
   const lane=u<68.53?0:u<72.97?1:2;
   return Math.abs(u-[66.222,70.569,75.345][lane])<1.743+r&&Math.abs(v+(lane===1?43.105:40.07))<.049+r
  };
 }

 // Edge detailing is visible in oblique passes, even from the plaza.
 // Fronts follow the compound deck pitches instead of a horizontal box.
 {
   const edgeTone=face('parking edge coping',{metalness:.265,roughness:.41});
   const shadow=face('garage recessed joints',{roughness:.917});
   const deckLight=face('parking soffit lights',{emissive:0xffefd7,emissiveIntensity:.763,roughness:.367});
   const rows=[[-27.396,0,5,0],[0,length,13,0],[length,112.338,8,1]];
   const delta=(x,z,r,k)=>Y(x,z,r,k);
   for(let s of [-1,1]){
    const x=s<0?40.53:96.904;
    for(let [a,b,N,r] of rows)for(let j=0;j<N;j++){
     const z0=mix(a,b,j/N)+.231,z1=mix(a,b,(j+1)/N)-.232;
     const Z=(z0+z1)*.5;
     for(let k=0;k>=(r===1?-3:-2);k--){
      const at=(d,z,v)=>[x+d*s,delta(x,z,r,k)+v,z];
      const run=(m,c,d,lo,hi,a=z0,b=z1,ao=[1,1,1,1])=>P.quad(m,at(d,a,lo),at(d,b,lo),at(d,b,hi),at(d,a,hi),c,2.891,[a*.38,lo],ao);
      run(shadow,0x665f55,.139,-.143,-.087);
      run(garageM,0xd8cfb8,.144,-.327,-.149,z0,z1,[.71,.697,.927,.912]);
      run(garageM,0xe7decb,.137,-.071,.685,z0,z1,[.643,.716,.968,.987]);
      run(edgeTone,0x9e978a,.173,.684,.721);
      for(let d of [z0+.069,z1-.069]){
       run(shadow,0x7a7260,.151,.064,.649,d-.012,d+.012,[.824,.843,.952,.968])
      }
      if(k===0)run(garageM,0xe0d2b3,.141,.006,.647,Z-.017,Z+.017);
      if(k<0){
       const lower=delta(x,Z,r,k)+1.564;
       for(let v of [.716,.956])line(P,railP,0x7b776d,at(.124,z0,v),at(.124,z1,v),.017,4,.017,false);
       if((j+k)%2===0){
        p(edgeTone,0x6f6c64,x-s*5.61,lower+.987,Z,.339,.071,1.369);
        p(deckLight,0xe6ddcd,x-s*5.61,lower+.932,Z,.241,.037,1.217)
       }
      }
      // Small dark drip runs terminate before the lower reveal.
      const mid=mix(z0,z1,.19+.442*((13*j+17*N+4*s)%23)/23);
      run(garageM,0xb7ad99,.142,.391,.683,mid,mid+.066,[.699,.751,.933,.889]);
      run(garageM,0xd7cbb5,.142,.19,.397,mid+.008,mid+.031,[.721,.744,.936,.941])
     }
    }
    for(let v of [-20.487,16.051,53.39,87.41]){
     const rise=v>length?1:0,yy=Y(x,v,rise)+.651;
     const bottom=ground(x+s*.423,v)+.142;
     line(P,edgeTone,0x8f8980,[x+s*.341,bottom,v],[x+s*.341,yy,v],.07,7,.07,false);
     for(let h=bottom+.43;h<yy;h+=1.872)p(railP,0x665e52,x+s*.271,h,v,.191,.049,.16);
     line(P,edgeTone,0x787266,[x+s*.341,bottom,v],[x+s*.52,bottom-.082,v],.07,7)
    }
   }
   // Low guard rails cross the ends of the upper deck.
   for(let f of [-1,1]){
    const z=f<0?-27.419:112.34,b=f<0?0:1;
    for(let j=0;j<3;j++){
     const u=cross[j],U=cross[j+1];
     for(let level=0;level>=(f>0?-3:-2);level--){
      if(level===-2&&f===-1&&j===1)continue;
      const at=(x,h,w)=>[x,Y(x,z,b,level)+h,z+f*w];
      const edge=(m,c,l,r,a,d,w)=>P.quad(m,at(l,a,w),at(r,a,w),at(r,d,w),at(l,d,w),c,3.542,[l*.39,a],[.752,.758,.991,.988]);
      const x0=u+.232,x1=U-.232;
      edge(garageM,0xdfd5c1,x0,x1,-.401,.659,.127);
      edge(shadow,0x655f5b,x0,x1,-.083,-.058,.143);
      edge(edgeTone,0x9f958c,x0,x1,.689,.766,.146);
      for(let t=1;t<7;t++){
       const x=mix(x0,x1,t/7);
       edge(shadow,0xaea18c,x-.014,x+.015,-.371,.636,.142)
      }
      if(level<0)for(let n=0;n<3;n++){
       const x=mix(x0,x1,(n+.5)/3);
       const y=Y(x,z,b,level)+2.516;
       p(edgeTone,0x676461,x,y,z-f*3.491,1.261,.09,.227);
       p(deckLight,0xe4ddc8,x,y-.052,z-f*3.491,1.156,.023,.193)
      }
     }
    }
   }
   // Cabinet doors, cast thresholds and parapet kerbs at the stair towers.
   for(let [x,z,w,d,s]of [[43.61,-28.688,5.349,4.179,-1],[39.742,74.135,4.211,5.421,-1],[97.467,4.811,3.977,4.91,1],[97.872,95.553,4.227,5.177,1]]){
    const cap=topHeight(x,z)+3.115;
    for(let side of [-1,1]){
     p(garageM,cream,x+side*(w*.5-.074),cap+.161,z,.176,.222,d+.124);
     p(edgeTone,al,x+side*(w*.5-.074),cap+.286,z,.203,.038,d+.137);
     p(garageM,cream,x,cap+.16,z+side*(d*.5-.094),w-.249,.231,.172);
     p(edgeTone,al,x,cap+.282,z+side*(d*.5-.094),w-.207,.041,.213)
    }
    const t=x+s*(w*.5+.031),F=ground(t+s*.781,z)+.019;
    for(let side of [-1,1]){
     const U=z+side*(d*.5+.017);
     const h=cap-F-.286;
     for(let k of [-1,1]){
      p(shadow,0xb3a78f,x+.292*w*k,F+h*.5,U,.026,h,.03);
      p(garageM,0xdacdb3,x+(.292*w+.041)*k,F+h*.5,U,.051,h,.041)
     }
     for(let j=0;j<4;j++)p(edgeTone,0x817868,x,cap-.527-.121*j,U,.94,.069,.103);
     p(garageM,0xb7af9f,x,F+.101,U,w-.118,.38,.108)
    }
    const door=(h,dx,dz,ww,hh,dd,m,c)=>p(m,c,t+s*dx,F+h,z+dz,ww,hh,dd);
    door(1.194,.011,0,.111,2.388,1.611,steel,0x66655f);
    for(let side of [-1,1]){
     door(1.149,.092,.378*side,.064,2.274,.694,coat,0x41464b);
     door(1.48,.139,.378*side,.049,1.432,.574,blind,0x586064);
     door(.301,.131,.378*side,.033,.307,.669,railP,0x8e9190);
     door(1.524,.172,.378*side,.018,.034,.598,edgeTone,0xb9b7ab);
     door(1.038,.197,.113*side,.056,.487,.036,railP,0xbabbb5)
    }
    door(-.013,.633,0,1.271,.219,2.177,garageM,0xbcb3a2);
    door(.076,1.258,0,.036,.027,2.148,railP,0x90867a);
    door(2.581,.399,0,.973,.034,2.297,edgeTone,0x777265);
    door(2.493,.398,0,.926,.162,2.262,garageM,0xcec5af);
    door(2.391,.396,0,.089,.033,.734,deckLight,white);
    door(1.412,.047,1.043,.083,.421,.32,coat,0x514e48);
    door(1.489,.092,1.043,.026,.138,.221,edgeTone,0x898b82);
    door(1.302,.093,1.043,.029,.052,.108,railP,0xb4b1a3)
   }
   for(let j=0;j<3;j++){
    const b=cross[j];
    for(let z of [-23.269,-17.937,-12.597,-7.257,-1.917]){
     for(let d of [3.541,14.863]){
      const x=b+d,t=Y(x,z,0,-1)-.736;
      p(edgeTone,0x47494a,x,t,z,1.522,.097,.251);
      p(deckLight,0xefdfc4,x,t-.059,z,1.379,.024,.199);
      for(let s of [-1,1])p(railP,0x72736d,x+s*.569,t+.165,z,.027,.269,.041)
     }
    }
   }
 }

 // A sparse upper occupancy follows metre-high return clusters in the
 // 2024 survey. Lower levels are a deliberately inferred visual sample.
 D.garageVehicles=[];
 {
  const near=Array.from({length:6},()=>[]);
  near[0]=[1.516,41.746,49.792,55.156,60.52,84.302];
  near[1]=[-10.932,-5.568,39.064,49.792,63.202,65.884];
  near[2]=[-2.886];
  near[4]=[89.666];
  near[5]=[44.428,52.474,60.52,103.076];
  let fleetSeed=163641;
  const jitter=()=>{fleetSeed=(Math.imul(1664525,fleetSeed)+1013904223)>>>0;return fleetSeed/4294967296};
  function parked(j,z,level,rank){
   const wing=Math.floor(j*.5),beg=cross[wing],end=cross[wing+1],s=j%2?1:-1;
   const u=(s>0?end:beg)-s*2.973+(jitter()-.5)*.106,v=z+(jitter()-.5)*.175;
   const h=(x,z)=>Y(x,z,wing===1?clamp(z/length,0,1):+(z>=length),level);
   if(level<0&&h(u,v)<ground(u,v)-.022)return;
   const [x,Z]=world(u,v),a=(s>0?0:pi)+(jitter()<.348?pi:0)+(jitter()-.5)*.048;
   const model=[1,2,4,0,3,1,7,2,5,4,6,0][Math.floor(jitter()*12)];
   const color=[0,2,1,3,1,4,0,5,9,3,6,0,7,4,2,8][Math.floor(jitter()*16)];
   const y=h(u,v);
   const du=h(u+cos(a)*.364,v+sin(a)*.364)-y;
   const dv=h(u-sin(a)*.364,v+cos(a)*.364)-y;
   D.garageVehicles.push([x,Z,A+a,model,color,.988+.019*jitter(),y,du/.364,dv/.364,rank])
  }
  for(let j=0;j<6;j++)for(let z of near[j])parked(j,z,0,j===0&&z>48&&z<58?2:1);
  for(let level of [-1,-2]){
   for(let j of [0,5])for(let n=0;n<25;n++){
    const z=1.516+n*2.682;
    if(j===5&&z<8.16||jitter()>(level===-1?.494:.421))continue;
    parked(j,z,level,j===0&&level===-1?1:0)
   }
   for(let j of [0,5]){
    for(let n=0;n<8;n++){
     const z=81.62+n*2.682;
     if(j===5&&Math.abs(z-95.55)<4.07||jitter()>.527)continue;
     parked(j,z,level,level===-1?1:0)
    }
    for(let n=0;n<5;n++)if(jitter()>.466)parked(j,-13.614+n*2.682,level,1)
   }
   for(let j of [1,2,3,4])for(let n=0;n<5;n++)if(jitter()>.738)parked(j,-13.614+n*2.682,level,0)
  }
 }
 function point(x,y,z,color,intensity,distance){
  let lamp=new T.PointLight(color,intensity,distance,2);
  lamp.position.set(x,y,z);lamp.name='Administration • diffuse bounce';root.add(lamp);lights.push(lamp)
 }
 point(-15.511,4.488,6.076,0xfff1e3,41,10.7);
 point(-10.732,4.569,10.066,0xeaf4ff,38,9.93);
 point(-26.593,2.692,2.27,0xffeee1,18,6.87);
 point(25.071,-.815,-23.161,0xffede1,28,11.45);
 function person(u,v,floor,yaw,avatar,activity='phone',seat){
   let [x,z]=world(u,v);
   D.interiorPeople.push({x,z,yaw:yaw-A,floor,seat,activity,avatar})
 }
 person(-23.726,8.459,W,-pi/2,2,'read',W+.493);
 person(-18.571,11.446,W,2.158,8,'talk');
 person(-18.281,10.727,W,-.719,1,'talk');
 person(-14.139,16.647,W,.245,4);
 person(30.722,-21.12,N,-pi/2,5,'read',N+.493);
 person(23.93,-22.333,N,-1.557,9,'talk');
 person(28.946,-31.736,N,3.011,3);
 // Walkable surfaces at actual mesh heights, including both approaches and the internal stair.
 wall(33.578,-29.683,.079,13.083);
 wall(35.326,-30.464,.079,14.769);
 wall(34.233,-37.799,2.276,.077);
 wall(32.061,-38.679,1.752,3.262);
 wall(20.239,-38.679,1.777,3.262);
 wall(31.771,-35.376,3.316,.156);
 function floor(u,v,y){
   if(u>=33.486&&u<=35.397&&v>-36.187&&v< -21.716){
     if(v>-23.179)return mix(-4.327,ground(34.445,-21.716)+.004,(v+23.179)/1.463);
     return mix(N,-4.327,(v+36.187)/13.008)
   }
   if(u>=33.221&&u<=35.399&&v>=-37.857&&v<=-36.187)return N;
   if(u>=-45.92&&u<-33.471&&v>=-2.516&&v<5.062){
     if(u<-45.048)return mix(ground(u,v)+.034,W-.163,clamp((u+45.92)/.872,0,1));
     if(u<-43.907)return W-.163;
     return W
   }
   if(v>=-2.718&&v<=18.478&&u>=-33.604&&u<=-2.18)return W;
   if(u>=-10.83&&u<=stairs0&&v>=-7.061&&v< -2.097)return W;
   if(u>=-2.581&&u<=stairs0&&v>=-2.106&&v<=-1.823)return W;
   if(u>stairs0&&u<=stairs1&&v>=-6.412&&v<=-1.891)return mix(W,N,Math.min(1,Math.ceil(num*(u-stairs0)/(stairs1-stairs0))/num));
   if(u>=stairs1&&u<=31.476&&v>=-6.419&&v<=-1.882)return N;
   if(u>=20.562&&u<=31.549&&v>=-35.55&&v< -6.411)return N;
   if(u>=19.927&&u<=33.292&&v>=top&&v< -35.35)return N;
   if(u>=20.993&&u<=31.424&&v>=end&&v<top)return mix(N,threshold,Math.min(6,1+Math.floor(6*(v-top)/(end-top)))/6);
   if(u>=20.993&&u<=31.424&&v<end&&v>end-.69)return mix(ground(u,v),threshold,clamp(1-(end-v)/.69,0,1));
   return null
 }
 views.push(
  {name:'行政楼 · 玛君龙展厅',en:'Administration • Majungasaurus',eye:[-17.913,1.547,4.415],aim:[-13.849,1.985,8.145],fov:51},
  {name:'行政楼 · 招生大厅',en:'Administration • Admissions',eye:[27.614,-1.735,-31.379],aim:[22.817,-1.943,-21.643],fov:52}
 );
 // Small broadleaf shrubs at the scalloped walk. Alternating axes, real paired leaflets, soft tip colour.
 const twig=canvas(256,256,(c,w,h)=>{
   c.clearRect(0,0,w,h);
   c.strokeStyle='#a89b74';c.lineWidth=4;
   c.beginPath();c.moveTo(128,255);c.bezierCurveTo(126,204,109,113,153,59);c.stroke();
   function leaflet(x,y,angle,len,r){
    c.save();c.translate(x,y);c.rotate(angle);
    let g=c.createLinearGradient(-r,0,r,0);
    g.addColorStop(0,'#edebe0');g.addColorStop(.433,'#bdbcb5');g.addColorStop(.528,'#fdfdfa');g.addColorStop(1,'#bcbab1');
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-r,-len*.256,-r*.944,-len*.685,0,-len);
    c.bezierCurveTo(r*.89,-len*.792,r,-len*.296,0,0);c.fill();
    c.strokeStyle='#939380';c.beginPath();c.moveTo(0,0);c.lineTo(0,-len*.863);c.lineWidth=1.8;c.stroke();c.restore()
   }
   leaflet(124,228,-1.234,97,44);leaflet(125,204,1.237,105,41);
   leaflet(122,166,-.996,123,39);leaflet(124,139,1.008,129,39);
   leaflet(128,113,-.692,102,36);leaflet(136,93,.722,104,37);
   leaflet(142,81,.103,75,31)
  },false);
 const shrubs=face('dogwood and boxwood',{map:twig,alphaTest:.36,roughness:.627});
 function bough(x,z,w,h,tint){
   const y=ground(x,z)-.062,count=8+Math.ceil(w*4),tone=C(tint);
   for(let j=0;j<count;j++){
    const angle=2.3999*j+ran()*.292,run=w*(.345+.463*ran());
    let rise=h*(1-.403*run*run/w/w)*(.768+ran()*.341);
    let v0=V(x,y,z),v1=V(x+.166*run*cos(angle),y+rise*.374,z+.166*run*sin(angle));
    let tip=V(x+run*cos(angle),y+rise,z+run*sin(angle));
    line(E,plants,0x5f4a32,v0.toArray(),v1.toArray(),.012,4,.008,false);
    line(E,plants,0x65543d,v1.toArray(),tip.toArray(),.008,4,.003,false);
    for(let k=0;k<5;k++){
      let step=.42+.145*k,v=v1.clone().lerp(tip,step);
      let angle2=angle+2.39996*k,d=.12+.07*ran();
      let spike=v.clone().add(V(d*cos(angle2),d*(.32+.47*ran()),d*sin(angle2)));
      line(E,plants,0x776248,v.toArray(),spike.toArray(),.004,4,.002,false);
      for(let q=0;q<5;q++){
        let p=v.clone().lerp(spike,.26+q*.176),az=angle2+2.31*q;
        const width=.051+ran()*.061,side=V(-sin(az),0,cos(az)).multiplyScalar(width);
        let end=p.clone().add(V(width*cos(az),width*(.45+1.216*ran()),width*sin(az)));
        let color=tone.clone().lerp(C(q%3?0xb4a639:0x88492a),.037+.133*ran()).multiplyScalar((.494+.751*ran())*(.66+.433*step));
        const a=p.clone().sub(side),b=p.clone().add(side),c=end.clone().add(side),d=end.clone().sub(side);
        // Full UV square, independent of each twig aspect.
        let n=V().crossVectors(side,end.clone().sub(p)).normalize(),B=E.part(shrubs),o=B.p.length/3;
        for(let [pt,u,v]of [[a,0,0],[b,1,0],[c,1,1],[d,0,1]])E.pt(B,pt.x,pt.y,pt.z,n.x,n.y,n.z,color,u,v,v?1:.637);
        B.i.push(o,o+1,o+2,o,o+2,o+3)
      }
    }
   }
 }
 for(let [x,z,w,h,t]of [
   [-58.824,9.42,.632,.616,0x53662e],[-56.607,9.639,.792,.521,0x6c712a],[-55.121,9.918,1.298,1.331,0x7c3426],
   [-54.207,8.55,.763,.718,0x7e561a],[-53.113,7.987,.872,.958,0x64372c],[-52.48,7.013,.598,.598,0x687a28],
   [-50.18,6.848,1.138,1.182,0x596321],[-47.817,7.338,.879,.615,0x3d6431],[-46.816,-2.217,1.177,.895,0x6d732b],
   [-45.712,-1.814,.641,.706,0x434e27],[-60.417,-1.412,1.249,1.585,0x6a331d],[-59.711,-1.731,.877,1.087,0x953927],
   [-38.884,-2.481,.596,.692,0x3e632f],[-56.288,8.488,.522,.624,0x4c6d24]
 ])bough(x,z,w,h,t);
 E.flush();I.flush();P.flush();
 D.adminRoom=D.rooms.add({id:'admin',origin,root,drawDistance:83,floor,walls,views,lights});
 D.adminRoom.box.expandByScalar(9)
}
