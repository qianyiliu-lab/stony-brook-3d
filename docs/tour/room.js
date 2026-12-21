// S-1450, Melville Library. Approximate dimensions in metres. Origin on the lounge floor.
// Reconstructed from architectural cues in the 2025 campus reference photography.
function studentCenter(scene, invalidate, author=false,linked=false){
 const T=THREE, PI=Math.PI, {sin,cos}=Math, root=new T.Group(), solids=[], V=(...a)=>new T.Vector3(...a);
 root.name='S-1450 • International Student Center';scene.add(root);
 let seed=1450;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 function texture(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d');draw(c,w,h);let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function noise(c,w,h,k){
   const v=c.getImageData(0,0,w,h);
   for(let i=0;i<v.data.length;i+=4){let a=(rand()-.5)*k;for(let j=0;j<3;j++)v.data[i+j]+=a}
   c.putImageData(v,0,0)
 }
 const mats=new Map();
 function paint(n,col,map=null,rough=.78,metal=0,basic=false){
   const opts={color:col,map,side:T.DoubleSide};
   const m=basic?new T.MeshBasicMaterial(opts):new T.MeshStandardMaterial({...opts,roughness:rough,metalness:metal});
   m.name=n;return m
 }
 function material(v){
   if(typeof v!=='number')return v;
   if(!mats.has(v))mats.set(v,paint('Finish '+v.toString(16),v));return mats.get(v)
 }
 function place(g,x,y,z,m,ry=0,rx=0,parent=root){
   let a=new T.Mesh(g,material(m));a.position.set(x,y,z);a.rotation.order='YXZ';a.rotation.set(rx,ry,0);parent.add(a);return a
 }
 function box(x,y,z,w,h,d,m,ry=0,rx=0,p){return place(new T.BoxGeometry(w,h,d),x,y,z,m,ry,rx,p)}
 function panel(x,y,z,w,h,m,ry=0,rx=0){return place(new T.PlaneGeometry(w,h),x,y,z,m,ry,rx)}
 function cyl(x,y,z,r,h,m,rt=r,rx=0,p=root,n=32){return place(new T.CylinderGeometry(rt,r,h,n),x,y,z,m,0,rx,p)}
 function strut(a,b,r,m,p=root){
   let v=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(v,.5),o=cyl(...mid.toArray(),r,v.length(),m,r,0,p,10);
   o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
 }
 function block(x,z,w,d){solids.push([x-w/2,x+w/2,z-d/2,z+d/2])}
 function glow(c,x,y,r,col){
   let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 const ao=paint('Contact shadows',0xffffff,texture(128,128,c=>glow(c,64,64,64,'#170c05cd')),1,0,true);
 ao.transparent=true;ao.depthWrite=false;
 function shadow(x,z,w,d,y=.004){panel(x,y,z,w,d,ao,0,-PI/2)}
 function timber(c,w,h,planks){
   c.fillStyle='#b79878';c.fillRect(0,0,w,h);
   const tw=planks?32:w;
   for(let x=0;x<w;x+=tw){
     for(let y=-rand()*270;y<h;){
       let a=planks?160+rand()*165:h*2;
       if(planks){let k=116+rand()*54;c.fillStyle='rgb('+k+','+(k*.89)+','+(k*.795)+')';c.fillRect(x,y,tw,a);c.strokeStyle='#49382b8c';c.lineWidth=.7;c.strokeRect(x,y,tw,a)}
       y+=a
     }
     for(let i=0;i<tw*5;i++){
       let u=x+rand()*tw,v=rand()*h;c.strokeStyle=rand()<.45?'#4217031b':'#fff4d61e';c.lineWidth=.25+rand()*1.8;
       c.beginPath();c.moveTo(u,v);c.bezierCurveTo(u+2,v-53,u-2,v-103,u,v-180);c.stroke()
     }
   }
   noise(c,w,h,planks?14:10)
 }
 const oak=paint('White oak veneer',0xffecd4,texture(512,512,(...a)=>timber(...a,false)),.52);
 const dark=paint('Powder coated aluminium',0x312f2c,null,.36,.45),metal=paint('Brushed stainless steel',0xada9a3,null,.32,.54);
 const lamp=paint('Opal glass',0xfff9ec,null,.32,0,true);
 const white=0xe3ded3,trim=0x4b433d;
 const floor=texture(1024,2048,(c,w,h)=>{
  timber(c,w,h,true);
  const gradient=c.createLinearGradient(0,0,0,h);for(const [k,v] of [[0,'#ffffe466'],[.37,'#fffceb0b'],[.96,'#27190e18'],[1,'#27190e88']])gradient.addColorStop(k,v);c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(let i=0;i<34;i++){c.strokeStyle='#2413000b';c.lineWidth=i*2;c.strokeRect(0,0,w,h)}
  for(let x=0;x<6;x++){c.save();c.translate(100+x*170,0);c.scale(.26,1);glow(c,0,30,740,'#fffde841');c.restore()}
 });
 panel(0,0,0,7.5,13.6,paint('Staggered ash plank',0xffffff,floor,.46),0,-PI/2);
 const ceiling=texture(768,1360,(c,w,h)=>{
  c.fillStyle='#ddd8cb';c.fillRect(0,0,w,h);noise(c,w,h,14);
  for(let x=0;x<12;x++)for(let z=0;z<22;z++){
   c.lineWidth=1;c.strokeStyle='#887d71';c.strokeRect(x*64,z*h/22,64,h/22);
   c.strokeStyle='#fff8ea';c.strokeRect(x*64+1,z*h/22+1,62,h/22-2)
  }
  for(let j=0;j<5;j++)for(let k=0;k<3;k++)glow(c,128+256*k,124+247*j,109,'#fff2c6cc');
 });
 panel(0,3.17,0,7.5,13.6,paint('Acoustic ceiling tiles',0xffffff,ceiling,.8,0,true),0,PI/2);
 for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
   const x=k*2.5,z=j*2.47;box(x,3.158,z,.198,.025,.198,metal);box(x,3.141,z,.152,.015,.152,lamp);
   for(let i=-1;i<=1;i+=2)box(x+i*.034,3.132,z,.009,.006,.15,white)
 }
 for(let z of [-4.02,.3,4.02]){box(-.92,3.15,z,.56,.025,.56,0x77716a);for(let k=0;k<5;k++)box(-.92,3.14-k*.005,z,.51-.08*k,.014,.51-.08*k,white)}
 const dots=[[.75,2.36,.29],[1.92,2.28,.154],[3,2.58,.214],[.52,1.48,.17],[1.7,1.56,.22],[2.84,1.84,.26],[3.72,1.77,.14],[.84,.62,.154],[2.05,.75,.177],[3.43,.97,.2]];
 const red=texture(1536,640,(c,w,h)=>{
   c.fillStyle='#701c1a';c.fillRect(0,0,w,h);const grad=c.createLinearGradient(0,0,0,h);
   for(const [k,v] of [[0,'#230600a0'],[.25,'#60100233'],[.85,'#4801012a'],[1,'#1003009f']])grad.addColorStop(k,v);c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(const [x,y,r]of dots)glow(c,x/7.6*w,(1-y/3.17)*h,r*520,'#ffb76acc');
   glow(c,0,235,600,'#ffd5af33');noise(c,w,h,11)
 });
 box(3.82,1.59,0,.13,3.18,13.6,white);
 panel(3.745,1.585,-3,7.6,3.17,paint('Claret statement wall',0xffffff,red),-PI/2);
 for(const [x,y,r]of dots){for(const [p,rr,m]of [[3.704,r+.014,0x4f3530],[3.656,r,lamp]]){
   let o=cyl(p,y,x-6.8,rr,.065,m,rr,0,root,48);o.rotation.z=PI/2
 }}
 box(0,1.58,6.875,7.54,3.2,.15,white);
 box(-3.83,1.58,2.76,.16,3.2,8.1,0xd8d2c8);
 for(let i of linked?[1]:[-1,1])box(3.721*i,.065,0,.044,.13,13.55,trim);
 box(0,.065,6.755,7.5,.13,.05,trim);
 // Recessed shopfront and courtyard, with a rendered exterior from this campus.
 const outside=new T.TextureLoader().load('tour/court.webp',invalidate);outside.colorSpace=T.SRGBColorSpace;
 const view=paint('Campus outside the glazing',0xffffff,outside,1,0,true);
 if(linked){
   panel(0,1.57,-6.856,7.6,3.25,view);
   box(0,1.59,-6.91,7.62,3.2,.065,0xb6aa99);
 }else{
   panel(0,1.16,-14,32,19,view);panel(-11,1.16,-4,34,20,view,PI/2);
   box(-4,-.07,-7,26,.12,14,0xaba590);
 }
 for(let i=-3;i<=3;i++){let x=i*1.25;box(x,1.58,-6.76,.064,3.17,.136,dark);box(x,1.6,-6.684,.014,3.1,.007,metal)}
 for(let y of [.1,3.08])box(0,y,-6.75,7.52,.19,.15,dark);
 box(0,.165,-6.55,7.4,.33,.25,0xd9d4cd);
 for(let i=0;i<4;i++)box(0,.334,-6.63+i*.052,7.25,.02,.019,trim);
 for(let z of [-6.73,-5.15,-3.7,-2.37,-1.27])box(-3.72,1.59,z,.14,3.17,.075,dark);
 for(let y of linked?[2.47,3.11]:[.064,2.47,3.11])box(-3.72,y,-4.02,.14,.12,5.52,dark);
 for(let z of [-3.65,-2.44])box(-3.71,1.26,z,.115,2.33,.071,dark);
 if(!linked){box(-3.595,1.05,-2.58,.04,.48,.038,metal);box(-3.64,1.06,-3.04,.037,.04,1.15,metal)}
 const sign=texture(768,480,(c,w,h)=>{
  c.fillStyle='#a00f26';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='900 79px Arial';['INTERNATIONAL','STUDENT','CENTER'].forEach((s,i)=>c.fillText(s,40,126+111*i))
 });
 panel(-3.69,2.05,-1.83,1.065,.752,paint('Entrance sign',0xffffff,sign,1,0,true),PI/2);
 if(linked){
   // A clear threshold, a fixed sidelight and an open door leaf against the return.
   box(-3.72,.064,-5.24,.14,.12,3.02,dark);
   box(-3.73,.009,-3.04,.29,.017,1.21,metal);
   box(-3.75,1.57,-1.785,.08,3.14,1.037,0xeee5d7);
   for(let a of [-3.62,-2.46])box(-3.75,1.22,a,.21,2.44,.064,dark);
   for(let y of [.073,2.381])box(-3.115,y,-3.631,1.168,.071,.054,dark);
   box(-2.565,1.229,-3.629,.058,2.354,.054,dark);
   box(-2.685,1.141,-3.567,.036,.442,.045,metal);
   block(-3.115,-3.631,1.168,.054);
   const plaque=texture(1536,290,(c,w,h)=>{
     c.fillStyle='#851b31';c.fillRect(0,0,w,h);c.fillStyle='white';
     c.font='bold 90px Arial';c.fillText('International Student Center',49,125);
     c.font='bold 67px Arial';c.fillText('S-1450    /    国际学生中心',51,236)
   });
   box(-3.838,2.798,-4.029,.104,.645,5.49,dark);
   panel(-3.895,2.79,-3.23,2.49,.473,paint('Library entrance lettering',0xffffff,plaque,1,0,true),-PI/2);
   panel(-3.819,1.887,-1.837,.88,.551,paint('Center door sign',0xffffff,sign,1,0,true),-PI/2);
 }
 const exhibit=texture(960,540,(c,w,h)=>{
    c.fillStyle='#f2efe6';c.fillRect(0,0,w,h);c.fillStyle='#a01c32';c.fillRect(0,0,15,h);
    c.font='bold 24px Arial';c.fillText('STONY BROOK     /     INTERNATIONAL STUDENT CENTER',58,68);
    c.font='bold 78px Georgia';c.fillText('Courts of Light',54,225);
    c.fillStyle='#182e3d';c.font='34px Georgia';c.fillText('Where would you go first?',57,295);
    c.font='bold 18px Arial';c.fillText('WEST CAMPUS     /     A 3D WALK BY QIANYI LIU',58,493);
    for(let k=0;k<5;k++){c.fillStyle=['#db703d','#ebad72','#c5c994','#087881','#264d62'][k];c.beginPath();c.arc(931,530,300-k*51,PI,PI*1.5);c.lineTo(931,530);c.fill()}
 });
 box(3.64,1.969,-1.08,.18,1.2,2.08,0x1c1c20);
 panel(3.54,1.97,-1.08,2.01,1.129,paint('Lounge display',0xffffff,exhibit,.5,0,true),-PI/2);
 box(3.528,1.402,-.15,.01,.01,.023,lamp);
 const atlas=texture(1536,768,(c,w,h)=>{
   c.fillStyle='#294d62';c.fillRect(0,0,w,h);
   for(let i=0;i<24;i++){c.fillStyle='#ffffff16';c.fillRect(i*64,0,1,h);c.fillRect(0,i*64,w,1)}
   for(let a of continents){
    c.beginPath();a.forEach(([lon,lat])=>c.lineTo((lon+180)/360*w,(90-lat)/180*h));c.closePath();c.shadowColor='#0e1d29';c.shadowOffsetX=4;c.shadowOffsetY=5;
    c.fillStyle='#d7af7a';c.fill();c.shadowOffsetX=c.shadowOffsetY=0;
   }
   noise(c,w,h,17);
   c.fillStyle='#faf3db';c.font='bold 20px Arial';c.fillText('WHERE IS HOME?',40,715)
 });
 const ocean=paint('World pin board',0xffffff,atlas);
 for(let i=0;i<3;i++){
  let z=3.35+(i-1)*.98;box(3.691,1.67,z,.11,1.48,.969,0x221e1a);
  let board=panel(3.63,1.67,z,.95,1.435,ocean,-PI/2),uv=board.geometry.attributes.uv;
  for(let j=0;j<4;j++)uv.setX(j,(uv.getX(j)+i)/3)
 }
 function pin(lon,lat,m){
  const z=3.35+lon/360*2.93,y=1.67+lat/180*1.435;
  strut([3.635,y,z],[3.578,y+.009,z],.003,metal);
  place(new T.SphereGeometry(.013,9,6),3.576,y+.009,z,m)
 }
 for(let [lon,lat] of [[-73,41],[-78,38],[-115,35],[-43,-22],[-95,19],[116,40],[114,23],[122,31],[127,37],[140,36],[79,22],[75,28],[9,49],[3,52],[32,31],[151,-33],[104,1],[28,-26]])pin(lon,lat,0xc91a2c);
 const wallPin=place(new T.SphereGeometry(.033,16,12),3.54,1.67,3.35,lamp);wallPin.visible=false;
 // Upholstered lounge shells. Four eased contours curl up from the arms to the back.
 function lounge(x,z,angle,m){
   const p=new T.Group();p.name='Swivel lounge';p.position.set(x,0,z);p.rotation.y=angle;root.add(p);
   const pts=[],indices=[],u=36,v=12;
   for(let side of [0,1])for(let i=0;i<=u;i++){
     const a=(i/u-.5)*4.8,s=Math.max(0,cos(a)),height=.665+.46*s*s+.051*Math.exp(-((Math.abs(a)-1.57)**2)*8)-.20*(Math.abs(a)/2.4)**6;
     for(let j=0;j<=v;j++){
       const q=j/v,r=.365+.068*q+.032*sin(q*Math.PI*1.8)+(side?.046+.029*Math.sin(PI*q):0);
       pts.push(sin(a)*r,.323+(height-.323)*q,-cos(a)*(r*.97)-q*q*.086*s);
       if(i&&j){let n=pts.length/3-1;indices.push(n-v-2,n-1,n,n-v-2,n,n-v-1)}
     }
   }
   const cap=(a,b)=>{let o=(u+1)*(v+1);indices.push(a,b,a+o,b,b+o,a+o)};
   for(let i=0;i<u;i++){let t=i*(v+1);cap(t,t+v+1);cap(t+v,t+v+v+1)}
   for(let j=0;j<v;j++){cap(j,j+1);cap(j+u*(v+1),j+1+u*(v+1))}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);g.computeVertexNormals();
   place(g,0,0,0,m,0,0,p);
   for(let k of [0,1]){let o=place(new T.SphereGeometry(1,24,12),0,.343+k*.092,.019,m,0,0,p);o.scale.set(.392,.098,.408)}
   const back=place(new T.SphereGeometry(1,24,12),0,.753,-.336,m,0,-.16,p);back.scale.set(.305,.339,.098);
   cyl(0,.19,0,.037,.28,metal,.033,0,p);
   for(let i=0;i<4;i++){let t=i*PI*.5+.46;strut([0,.105,0],[.38*cos(t),.028,.38*sin(t)],.021,metal,p)}
   shadow(x,z,1.45,1.45);block(x,z,.87,.87)
 }
 function desk(x,z,w,d,h=.765){
    box(x,h-.035,z,w,.07,d,oak);
    for(let i of [-1,1]){box(x+(w/2-.059)*i,h/2-.03,z,.097,h-.06,d-.022,oak);shadow(x+(w/2-.059)*i,z,.53,d*1.7)}
    shadow(x,z,1.52*w,2*d);block(x,z,w,d)
 }
 function stool(x,z,rot,m,h=.45){
   let p=new T.Group();p.position.set(x,0,z);p.rotation.y=rot;root.add(p);
   box(0,h,0,.442,.063,.431,m,0,0,p);box(0,h+.197,-.21,.441,.433,.047,m,0,-.15,p);
   for(let a of [-1,1])for(let b of [-1,1])strut([a*.201,.013,b*.20],[a*.176,h,b*.16],.014,metal,p);
   if(h>.5)strut([-.19,.26,.186],[.19,.26,.186],.011,metal,p);
   shadow(x,z,.855,.824);block(x,z,.45,.44)
 }
 function mug(x,y,z,col){
    cyl(x,y+.078,z,.037,.155,col,.052);cyl(x,y+.157,z,.055,.014,0xfaf4ea);cyl(x,y+.17,z,.049,.014,0xe9e2da);
    cyl(x,y+.068,z,.044,.055,0xc19e75,.048)
 }
 function laptop(x,y,z,ang){
   const p=new T.Group();p.position.set(x,y,z);p.rotation.y=ang;root.add(p);box(0,.012,0,.351,.016,.237,metal,0,0,p);
   box(0,.021,-.036,.323,.006,.117,dark,0,0,p);box(0,.125,-.138,.35,.219,.012,dark,0,-.225,p);
   box(0,.125,-.130,.334,.201,.002,0x526e82,0,-.225,p);
   for(let i=0;i<7;i++)box(-.05+rand()*.025,.188-.016*i,-.109-.0036*i,.086+rand()*.11,.004,.004,white,0,0,p)
 }
 function coffee(x,z,color,r){
   cyl(x,.218,z,.555,.421,oak,.555,0,root,56);cyl(x,.422,z,.559,.032,oak,.559,0,root,56);
   block(x,z,1.08,1.08);shadow(x,z,1.94,1.94);mug(x+.281,.439,z-.1,0xffffff);
   box(x-.15,.464,z+.155,.299,.044,.218,0x2c4b5a,.15);box(x-.13,.504,z+.173,.263,.037,.196,0xa4262d,-.16);
   for(let i=0;i<4;i++){let a=i*PI/2+r;lounge(x+1.15*sin(a),z+1.15*cos(a),a+PI+(i%2?.076:-.06),color)}
 }
 desk(1.26,-5.8,4,.72,1.02);
 for(let j=0;j<5;j++)stool(-.32+.774*j,-5.084,PI,0xd45416,.699);
 laptop(.397,1.022,-5.8,.04);mug(.71,1.022,-5.7,0xf1d7ad);
 for(let x of [-.43,1.39,2.88]){
   cyl(x,1.039,-5.98,.091,.036,dark);strut([x,1.043,-5.98],[x,1.503,-6.078],.011,dark);
   strut([x,1.503,-6.078],[x+.13,1.659,-5.8],.012,dark);
   cyl(x+.133,1.605,-5.8,.082,.103,dark,.037,-.26);cyl(x+.133,1.554,-5.79,.075,.006,lamp,.074,-.26)
 }
 coffee(1.366,-2.922,0x207794,.741);
 desk(1.36,.498,3.43,1.14);
 for(let j of [-1,1])for(let i=0;i<4;i++)stool(.14+i*.815,.498+j*.888,j===1?PI:0,0xf1ead9);
 laptop(.293,.766,.832,.08);laptop(2.46,.766,.185,3);mug(1.991,.766,.117,0xba7664);
 for(let k=0;k<3;k++)box(1.123,.783+k*.025,.647,.28,.022,.226,[0x364555,0xe2dfd1,0x5c3434][k],.135*k);
 coffee(-.41,4.12,0xa63439,.614);
 // Rear opening, games cupboard, bunting and ceiling fixtures.
 box(-1.14,1.596,6.739,2.93,1.606,.08,dark);box(-1.14,1.596,6.687,2.83,1.5,.018,0x536068);
 for(let i=0;i<16;i++){
   let x=-2.477+.177*i,y=2.366-.36*sin(i/15*PI);
   box(x,y,6.641,.157,.11,.012,[0xb7292f,0xdaa332,0x3e8ba2,0xe0daba,0x38644c][i%5]).rotation.z=-.36*cos(i*PI/15)
 }
 box(-3.443,.447,2.296,.56,.89,5.75,oak);
 box(-3.16,.437,2.296,.016,.75,5.6,0x574135);box(-3.127,.449,2.296,.074,.044,5.6,oak);block(-3.433,2.296,.639,5.72);
 for(let i=0;i<8;i++){
   box(-3.121,.441,-.461+i*.789,.08,.76,.04,oak);
   for(let j=0;j<5&&i<7;j++)box(-3.113,.117+.065*j,-.079+i*.789,.109,.061,.41+rand()*.157,[0xbcb3a3,0xa9352b,0xb48a4e,0x566e7b,0x497354][Math.floor(rand()*5)])
 }
 for(let j=0;j<3;j++){
    const x=-3.38,z=.1+j*1.831;
    cyl(x,1.05,z,.109,.33,0xf5edd3,.18);cyl(x,1.21,z,.165,.018,0x403123);
    for(let i=0;i<17;i++){
      let a=i*2.4,l=.3+rand()*.26;const leaf=place(new T.SphereGeometry(1,10,6),x+l*.35*sin(a),1.295+rand()*.187,z+l*.35*cos(a),i%2?0x456439:0x78833d,a,rand()*.7+.52);
      leaf.scale.set(.059,l*.55,.017)
    }
 }
 // The web version merges static primitives by finish. Authoring keeps individual meshes.
 if(!author){
   root.updateMatrixWorld(true);
   const bins=new Map();
   root.traverse(o=>{
     if(!o.isMesh||o===wallPin)return;
     const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
     const a=bins.get(o.material)||{p:[],n:[],uv:[],i:[]};let offset=a.p.length/3;
     for(let i of g.index.array)a.i.push(i+offset);
     a.p.push(...g.attributes.position.array);a.n.push(...g.attributes.normal.array);
     if(g.attributes.uv)a.uv.push(...g.attributes.uv.array);else for(let i=0;i<g.attributes.position.count;i++)a.uv.push(0,0);
     bins.set(o.material,a);o.geometry.dispose();g.dispose()
   });
   root.clear();root.add(wallPin);
   for(let [m,a] of bins){let g=new T.BufferGeometry();g.setIndex(a.i);
    for(let [k,b,n]of [['position',a.p,3],['normal',a.n,3],['uv',a.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(b,n));
    let o=place(g,0,0,0,m);o.name=m.name
   }
 }
 const ambient=new T.HemisphereLight(0xfff4df,0xe4d1c6,1.68),sun=new T.DirectionalLight(0xfff4e8,1.16);
 sun.position.set(-3,5,-5);scene.add(ambient,sun);
 for(let [x,z,color,intensity] of [[2.89,-4.8,0xffdbb1,5],[-.6,-5.8,0xcbdfff,9],[.32,.66,0xffead4,8],[.86,4.1,0xffead4,9]]){
    let l=new T.PointLight(color,intensity,6,1.76);l.position.set(x,2.79,z);scene.add(l)
 }
 return {root,solids,clearPin:()=>{wallPin.visible=false;invalidate()},pin:(u,v)=>{wallPin.visible=true;wallPin.position.set(3.555,1.67+(.5-v)*1.43,3.35+(u-.5)*2.925);invalidate()}}
}
