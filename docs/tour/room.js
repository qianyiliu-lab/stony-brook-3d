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
 // Edge bands are only used within reach, to catch the window on tabletops and stools.
 function bevel(x,y,z,w,h,d,rad,m,ry=0,rx=0,parent=root){
   const g=new T.BoxGeometry(w,h,d,3,3,3),a=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
   const half=V(w/2,h/2,d/2),p=V(),b=V();
   for(let i=0;i<a.count;i++){
     p.fromBufferAttribute(a,i);
     for(const k of ['x','y','z']){
        const side=half[k],sign=Math.sign(p[k]);
        b[k]=sign*(side-rad);
        p[k]=Math.abs(p[k])<side*.5?b[k]:sign*side
     }
     const normal=p.sub(b).normalize();
     n.setXYZ(i,normal.x,normal.y,normal.z);
     p.multiplyScalar(rad).add(b);
     a.setXYZ(i,p.x,p.y,p.z);
     uv.setXY(i,p.x/w+.5,p.z/d+.5);
     if(Math.abs(n.getY(i))<.5)uv.setXY(i,p.x/w+p.z/d+.5,p.y/h+.5)
   }
   return place(g,x,y,z,m,ry,rx,parent)
 }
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
 function shadow(x,z,w,d,y=.004,rot=0){panel(x,y,z,w,d,ao,rot,-PI/2)}
 // Floor contact and projected penumbra are baked at local floor coordinates.
 // A single canvas and material keep the distance to the feet unambiguous.
 function pool(x,z,w,d,alpha,angle=0){
   const c=floor.image.getContext('2d');
   c.save();c.scale(1024/7.5,2048/13.6);c.translate(x+3.75,z+6.8);
   c.rotate(-angle);c.scale(w*.5,d*.5);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(21,11,7,'+alpha+')');
   g.addColorStop(.55,'rgba(22,12,8,'+alpha*.65+')');g.addColorStop(1,'rgba(22,12,8,0)');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function foot(x,z,ex,ez,r){
    const dx=ex-x,dz=ez-z;
    pool((x+ex)*.5,(z+ez)*.5,Math.hypot(dx,dz)+r*2,r*2,.44,-Math.atan2(dz,dx));
    pool(x,z,r*1.85,r*1.85,.85)
 }
 function timber(c,w,h,planks){
   c.fillStyle='#b79878';c.fillRect(0,0,w,h);
   const tw=planks?32:w;
   for(let x=0;x<w;x+=tw){
     for(let y=-rand()*270;y<h;){
       let a=planks?160+rand()*165:h*2;
       if(planks){let k=112+rand()*51;c.fillStyle='rgb('+k+','+(k*.89)+','+(k*.795)+')';c.fillRect(x,y,tw,a);c.strokeStyle='#49382b8c';c.lineWidth=.7;c.strokeRect(x,y,tw,a)}
       y+=a
     }
     for(let i=0;i<tw*5;i++){
       let u=x+rand()*tw,v=rand()*h;c.strokeStyle=rand()<.45?'#4217031b':'#fff4d61e';c.lineWidth=.25+rand()*1.8;
       c.beginPath();c.moveTo(u,v);c.bezierCurveTo(u+2,v-53,u-2,v-103,u,v-180);c.stroke()
     }
   }
   noise(c,w,h,planks?14:10)
 }
 const oak=paint('White oak veneer',0xffecd4,texture(512,512,(...a)=>timber(...a,false)),.53);
 const deskOak=oak.clone();deskOak.name='Bookmatched oak';
 deskOak.map=oak.map.clone();deskOak.map.center.set(.5,.5);deskOak.map.rotation=PI/2;
 deskOak.map.wrapS=deskOak.map.wrapT=T.RepeatWrapping;deskOak.map.repeat.set(1.4,1);
 deskOak.map.needsUpdate=true;
 const stainless=texture(32,64,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,0);
   for(const [f,v] of [[0,'#554d48'],[.14,'#d1c7b9'],[.23,'#fffcf7'],[.36,'#ada49b'],[.62,'#666462'],[.74,'#d3d6db'],[.9,'#f1f6ff'],[1,'#554d48']])g.addColorStop(f,v);
   c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 const dark=paint('Powder coated aluminium',0x312f2c,null,.36,.45),metal=paint('Brushed stainless steel',0xf4f3f2,stainless,.31,.27);
 const lamp=paint('Opal glass',0xfff9ec,null,.32,0,true);
 const shade=paint('Opal glass diffuser',0xffffff,texture(128,128,(c,w,h)=>{
   let g=c.createRadialGradient(64,62,0,64,64,65);g.addColorStop(0,'#fff');g.addColorStop(.84,'#fffbed');g.addColorStop(.96,'#ffefcb');g.addColorStop(1,'#eec79a');c.fillStyle=g;c.fillRect(0,0,w,h)
 }),.42,0,true);
 const white=0xe3ded3,trim=0x4b433d;
 const floor=texture(1024,2048,(c,w,h)=>{
  timber(c,w,h,true);
  const gradient=c.createLinearGradient(0,0,0,h);for(const [k,v] of [[0,'#ffffe466'],[.37,'#fffceb0b'],[.96,'#27190e18'],[1,'#27190e88']])gradient.addColorStop(k,v);c.fillStyle=gradient;c.fillRect(0,0,w,h);
  c.fillStyle='#32160227';c.fillRect(0,0,22,h);c.fillRect(w-23,0,23,h);
  // Oblique light through the six panes casts a broad, feathered pool beyond the sill.
  c.save();c.transform(1,0,.18,1,-18,0);
  for(let i=-1;i<6;i++){
    const glow=c.createLinearGradient(0,0,0,749);
    glow.addColorStop(0,'#fff4d73a');glow.addColorStop(1,'#ffdec100');
    c.fillStyle=glow;c.fillRect(8+i*171,0,154,749)
  }
  c.restore();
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
   for(const [x,y,r]of dots){
      const u=x/7.6*w,v=(1-y/3.17)*h;
      glow(c,u,v,r*690,'#ff996369');glow(c,u,v,r*346,'#ffe3b5fc')
   }
   c.save();c.shadowColor='#1e0905ad';c.shadowBlur=25;c.shadowOffsetX=7;c.shadowOffsetY=15;
   c.fillStyle='#35100f';c.fillRect(951,127,411,237);c.restore();
   glow(c,0,235,600,'#ffd5af33');noise(c,w,h,11)
 });
 box(3.82,1.59,0,.13,3.18,13.6,white);
 panel(3.745,1.585,-3,7.6,3.17,paint('Claret statement wall',0xffffff,red),-PI/2);
 for(const [x,y,r]of dots){for(const [p,rr,m]of [[3.704,r+.009,0x4f3530],[3.656,r,shade]]){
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
 // Faint streaks at the top of each pane suggest the indoor ceiling reflection.
 const glass=paint('Window film',0xeeffff,texture(768,320,(c,w,h)=>{
   const grad=c.createLinearGradient(0,0,0,h);
   for(let [f,a] of [[0,.34],[.27,.16],[.6,.05],[1,.21]])grad.addColorStop(f,'rgba(66,103,133,'+a+')');
   c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(let j=0;j<6;j++){
     const x=j*128;c.fillStyle='#f4f6ff3e';c.fillRect(x+5,0,2,h);
     c.fillStyle='#11182730';c.fillRect(x+120,0,8,h);
   }
   for(let [x,y,r]of dots.slice(0,7)){
      c.save();c.translate(723-x*57,170-y*39);c.scale(.7,1);
      glow(c,0,0,r*93,'#fff7e540');c.beginPath();c.arc(0,0,r*42,0,PI*2);c.fillStyle='#fff0d632';c.fill();c.restore()
   }
   for(let i=0;i<7;i++){c.fillStyle='#fff7d948';c.fillRect(i*115+25,19+3*i,16,4)}
 }),1,0,true);
 glass.transparent=true;glass.depthWrite=false;
 panel(0,1.57,-6.75,7.49,3.13,glass);
 for(let i=-3;i<=3;i++){let x=i*1.25;box(x,1.58,-6.76,.064,3.17,.136,dark);box(x,1.6,-6.684,.014,3.1,.007,metal)}
 for(let x of [-2.5,-1.25,0,1.25,2.5]){
   box(x,2.817,-6.646,.118,.038,.082,metal);
   box(x,2.888,-6.668,.031,.159,.047,dark)
 }
 for(let y of [.1,3.08])box(0,y,-6.75,7.52,.19,.15,dark);
 box(0,.165,-6.55,7.4,.33,.25,0xd9d4cd);
 for(let i=0;i<4;i++)box(0,.334,-6.63+i*.052,7.25,.02,.019,trim);
 for(let z of [-6.73,-5.15,-3.7,-2.37,-1.27])box(-3.72,1.59,z,.14,3.17,.075,dark);
 for(let y of linked?[2.47,3.11]:[.064,2.47,3.11])box(-3.72,y,-4.02,.14,.12,5.52,dark);
 for(let z of [-3.65,-2.44])box(-3.71,1.26,z,.115,2.33,.071,dark);
 if(!linked){box(-3.595,1.05,-2.58,.04,.48,.038,metal);box(-3.64,1.06,-3.04,.037,.04,1.15,metal)}
 const sign=texture(768,480,(c,w,h)=>{
  c.fillStyle='#a00f26';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='900 79px Arial';['INTERNATIONAL','STUDENT','CENTER'].forEach((s,i)=>c.fillText(s,40,126+111*i,688))
 });
 panel(-3.69,2.05,-1.83,1.065,.752,paint('Entrance sign',0xffffff,sign,1,0,true),PI/2);
 if(linked){
   // A clear threshold, a fixed sidelight and an open door leaf against the return.
   box(-3.72,.064,-5.24,.14,.12,3.02,dark);
   box(-3.73,.009,-3.04,.29,.017,1.21,metal);
   box(-3.75,1.57,-1.785,.08,3.14,1.037,0xeee5d7);
   for(let a of [-3.62,-2.46])box(-3.75,1.22,a,.21,2.44,.064,dark);
   // Pivot hardware and fixed glazing use the same clear finish as the windows.
   const pane=panel(-3.116,1.224,-3.633,1.102,2.266,glass);
   const paneUV=pane.geometry.attributes.uv;
   for(let i=0;i<paneUV.count;i++)paneUV.setX(i,.773+.147*paneUV.getX(i));
   pane.name='Open glass door';
   panel(-3.737,1.261,-5.22,2.961,2.284,glass,PI/2);
   for(const y of [.137,1.271,2.327]){
     cyl(-3.649,y,-3.619,.021,.121,metal,.021,0,root,12);
     box(-3.589,y,-3.627,.101,.066,.036,metal)
   }
   for(let y of [.073,2.381])box(-3.115,y,-3.631,1.168,.071,.054,dark);
   box(-2.565,1.229,-3.629,.058,2.354,.054,dark);
   for(let y of [.961,1.321])strut([-2.685,y,-3.702],[-2.685,y,-3.561],.012,metal);
   for(let z of [-3.565,-3.696])cyl(-2.685,1.141,z,.019,.443,metal,.019,0,root,14);
   box(-3.711,1.061,-2.503,.082,.138,.011,metal);
   pool(-3.122,-3.619,1.65,.139,.34);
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
 // Soft occlusion behind the board and along the ceiling reveal.
 const mapWall=texture(768,408,(c,w,h)=>{
    c.fillStyle='#e5e0d5';c.fillRect(0,0,w,h);
    const g=c.createLinearGradient(0,0,0,h);
    for(const [t,color] of [[0,'#3a28225c'],[.09,'#2e201b13'],[.29,'#ffedd715'],[.81,'#4026160a'],[1,'#23130a6b']])g.addColorStop(t,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    const a=c.createLinearGradient(0,0,w,0);
    for(const [t,col] of [[0,'#891f1442'],[.04,'#68342a19'],[.43,'#fff4e100'],[.89,'#5131240a'],[1,'#44291961']])a.addColorStop(t,col);
    c.fillStyle=a;c.fillRect(0,0,w,h);
    c.shadowColor='#2115088f';c.shadowBlur=23;c.shadowOffsetX=5;c.shadowOffsetY=10;
    c.fillStyle='#503e30';
    for(let i=0;i<3;i++)c.fillRect(142+i*125.44,98,118,186);
    noise(c,w,h,10)
 });
 panel(3.747,1.585,3.8,6.0,3.17,paint('Ivory wall finish',0xffffff,mapWall,.85),-PI/2);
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
 // Woven covers. Yarn directions and subtle fibre height are shared by both colours.
 const weave=texture(128,128,(c,w,h)=>{
   c.fillStyle='#e8e5df';c.fillRect(0,0,w,h);noise(c,w,h,20);
   for(let j=0;j<32;j++)for(let i=0;i<32;i++){
      c.fillStyle=(i+j)%2?'#433e3516':'#ffffff7c';
      c.fillRect(4*i,4*j,3,2);
   }
 });
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(7,3);
 const blue=paint('Teal wool',0x238fb2,weave,.89),carmine=paint('Vermilion wool',0xb3383d,weave,.89);
 for(const cover of [blue,carmine]){
   cover.vertexColors=true;
   if(!author){cover.bumpMap=weave;cover.bumpScale=.0008}
 }
 function shadeCloth(g,factor){
    const a=g.attributes.position,colors=[];
    for(let i=0;i<a.count;i++){
      const f=factor(a.getX(i),a.getY(i),a.getZ(i),i);
      colors.push(f,f,f)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g
 }
 // Upholstered lounge shells. Four eased contours curl up from the arms to the back.
 function lounge(x,z,angle,m){
   const p=new T.Group();p.name='Swivel lounge';p.position.set(x,0,z);p.rotation.y=angle;root.add(p);
   const pts=[],indices=[],uv=[],rim=[],u=34,v=10;
   for(let side of [0,1])for(let i=0;i<=u;i++){
     const a=(i/u-.5)*4.8,s=Math.max(0,cos(a)),height=.665+.46*s*s+.051*Math.exp(-((Math.abs(a)-1.57)**2)*8)-.20*(Math.abs(a)/2.4)**6;
     for(let j=0;j<=v;j++){
       const q=j/v,r=.365+.068*q+.032*sin(q*Math.PI*1.8)+(side?.046+.029*Math.sin(PI*q):0);
       const radial=r+(side?-1:1)*.012*Math.pow(q,18);
       const xx=sin(a)*radial,yy=.323+(height-.323)*q,zz=-cos(a)*(radial*.97)-q*q*.086*s;
       pts.push(xx,yy,zz);uv.push(i/u,q*(height-.323)/.68);
       if(side&&j===v)rim.push(V(xx,yy-.002,zz))
       if(i&&j){let n=pts.length/3-1;if(!side)indices.push(n-v-2,n-1,n,n-v-2,n,n-v-1);else indices.push(n-v-2,n,n-1,n-v-2,n-v-1,n)}
     }
   }
   const cap=(a,b)=>{let o=(u+1)*(v+1);indices.push(a,b,a+o,b,b+o,a+o)};
   for(let i=0;i<u;i++){let t=i*(v+1);cap(t+v+1,t);cap(t+v,t+v+v+1)}
   for(let j=0;j<v;j++){cap(j,j+1);cap(j+1+u*(v+1),j+u*(v+1))}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices);
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.computeVertexNormals();
   shadeCloth(g,(x,y,z,i)=>Math.max(.19,Math.min(1.06,.11+(y-.22)*1.56))*(i<(u+1)*(v+1)?.76:1));
   place(g,0,0,0,m,0,0,p);
   const welt=new T.TubeGeometry(new T.CatmullRomCurve3(rim),34,.0051,5,false);
   place(shadeCloth(welt,()=>.51),0,0,0,m,0,0,p);
   const fabric=(e=1)=>{const mesh=new T.SphereGeometry(1,20,10),pts=mesh.attributes.position;
     for(let j=0;j<pts.count;j++){let y=pts.getY(j);pts.setY(j,Math.sign(y)*Math.pow(Math.abs(y),e))}
     mesh.computeVertexNormals();
     return shadeCloth(mesh,(x,y,z)=>.41+.56*Math.max(0,(y+1)*.5)-.19*Math.max(0,-z))
   };
   for(let k of [0,1]){let o=place(fabric(.54),0,.343+k*.092,.019,m,0,0,p);o.scale.set(.392,.081,.408)}
   const back=place(fabric(.97),0,.753,-.336,m,0,-.16,p);back.scale.set(.305,.339,.098);
   cyl(0,.19,0,.037,.28,metal,.033,0,p);
   cyl(0,.24,0,.112,.033,dark,.18,0,p,16);
   for(let i=0;i<4;i++){
      const t=i*PI*.5+.46,dx=.38*cos(t),dz=.38*sin(t);
      strut([0,.105,0],[dx,.028,dz],.021,metal,p);
      cyl(dx,.008,dz,.022,.016,dark,.021,0,p,8);
      foot(x+.38*cos(t-angle),z+.38*sin(t-angle),x,z,.061)
   }
   pool(x+.036,z+.158,1.24,1.48,.43);pool(x,z,1.1,1.04,.41);block(x,z,.87,.87)
 }
 function desk(x,z,w,d,h=.765){
    bevel(x,h-.035,z,w,.07,d,.008,deskOak);
    for(let i of [-1,1]){
      let X=x+(w/2-.059)*i;
      bevel(X,h/2-.038,z,.097,h-.066,d-.022,.006,oak);
      box(X,.014,z,.081,.028,d-.049,dark);
      pool(X,z,.245,d*1.58,.75);pool(X,z+.077,.63,d*1.94,.37)
    }
    pool(x,z+.11,1.47*w,2.2*d,.49);block(x,z,w,d)
 }
 function stool(x,z,rot,m,h=.45){
   let p=new T.Group();p.position.set(x,0,z);p.rotation.y=rot;root.add(p);
   bevel(0,h,0,.442,.047,.431,.017,m,0,0,p);bevel(0,h+.209,-.223,.441,.431,.042,.018,m,0,-.15,p);
   box(0,h-.036,0,.35,.033,.34,dark,0,0,p);
   for(let a of [-1,1])for(let b of [-1,1]){
     strut([a*.201,.013,b*.20],[a*.176,h,b*.16],.014,metal,p);
     cyl(a*.201,.009,b*.20,.016,.018,dark,.016,0,p,6);
     foot(x+a*.201,z+b*.20,x+a*.176+.035,z+b*.16+.12,.044)
   }
   if(h>.5)strut([-.19,.26,.186],[.19,.26,.186],.011,metal,p);
   pool(x,z+.047,.84,.76,.43);block(x,z,.45,.44)
 }
 function mug(x,y,z,col){
    shadow(x,z+.015,.134,.168,y+.001);
    cyl(x,y+.078,z,.037,.155,col,.052);cyl(x,y+.157,z,.055,.014,0xfaf4ea);cyl(x,y+.17,z,.049,.014,0xe9e2da);
    cyl(x,y+.068,z,.044,.055,0xc19e75,.048)
 }
 const keys=paint('Low profile keycaps',0xffffff,texture(512,192,(c,w,h)=>{
    c.fillStyle='#202126';c.fillRect(0,0,w,h);c.font='bold 9px Arial';
    for(let j=0;j<6;j++)for(let i=0;i<16;i++){
       const k=(j===5&&i===4)?7:1;
       c.fillStyle='#565862';c.fillRect(i*32+2,j*32+2,32*k-5,27);
       c.fillStyle='#373842';c.fillRect(i*32+3,j*32+4,32*k-7,24);
       c.fillStyle='#dddbd5';c.fillText(('1234567890-+    QWERTYUIOP      ASDFGHJKL       ZXCVBNM         ')[j*16+i]||'–',i*32+6,j*32+14);
       if(k>1)i+=k-1
    }
 }),.76);
 const screen=paint('Desktop study',0xffffff,texture(512,300,(c,w,h)=>{
    c.fillStyle='#213445';c.fillRect(0,0,w,h);
    c.fillStyle='#1a2731';c.fillRect(0,0,96,h);
    c.fillStyle='#0e1e2b';c.fillRect(0,0,w,21);
    c.fillStyle='#be3946';c.fillRect(0,h-13,w,13);
    c.fillStyle='#efeee2';c.font='bold 11px Arial';c.fillText('WEST CAMPUS     /     studio',14,14);
    for(let i=0;i<10;i++){
       c.fillStyle=i===2?'#fcf4d6':'#8b9ca9';c.fillRect(13,41+i*14,33+19*cos(i*7),3)
    }
    for(let i=0;i<16;i++){
       let x=124+Math.floor(4*sin(i*.52)**2)*11;
       for(let j=0;j<4+(i%3);j++){
          c.fillStyle=['#ffdb9f','#d6dfdf','#81d4e4','#f48b89'][(i+j)%4];
          const d=9+19*cos((j*.86+i*.74))**2;c.fillRect(x,36+i*15,d,4);x+=d+5
       }
    }
    c.fillStyle='#132633';c.fillRect(366,37,132,226);
    c.fillStyle='#dfd9af';c.font='bold 14px Georgia';c.fillText('Courts of Light',379,63);
    c.fillStyle='#bf493e';c.beginPath();c.arc(435,141,43,0,PI*2);c.fill();
    for(let j=0;j<7;j++){c.fillStyle='#b4d8e3';c.fillRect(375,155+8*j,116,3)}
 }),.69,0,true);
 function laptop(x,y,z,ang){
   shadow(x,z,.47,.31,y+.002,ang);
   const p=new T.Group();p.position.set(x,y,z);p.rotation.y=ang;root.add(p);
   bevel(0,.012,0,.351,.016,.237,.005,metal,0,0,p);
   box(0,.021,-.036,.323,.005,.117,dark,0,0,p);
   place(new T.PlaneGeometry(.321,.115),0,.024,-.036,keys,0,-PI/2,p);
   box(0,.0208,.068,.121,.001,.078,trim,0,0,p);
   box(0,.0215,.068,.118,.001,.075,0xada8a2,0,0,p);
   bevel(0,.125,-.138,.35,.219,.012,.004,dark,0,-.225,p);
   place(new T.PlaneGeometry(.334,.198),0,.126,-.131,screen,0,-.225,p);
 }
 function book(x,y,z,w,h,d,cover,angle){
   const p=new T.Group();p.name='Hardcover';p.position.set(x,y,z);p.rotation.y=angle;root.add(p);
   box(0,0,0,w-.009,h-.005,d-.01,0xf3e4c5,0,0,p);
   for(let i of [-1,1])box(0,i*(h-.003)*.5,0,w,.003,d,cover,0,0,p);
   box(-w*.5+.002,0,0,.006,h,d,cover,0,0,p);
   for(let j of [0,1])box(-w*.095,(h+.001)*.5,d*(-.176+.05*j),w*(j?.44:.608),.0009,j?.003:.006,0xe6ce9c,0,0,p)
 }
 function coffee(x,z,color,r){
   cyl(x,.019,z,.519,.038,dark,.519,0,root,56);
   cyl(x,.221,z,.554,.378,oak,.554,0,root,56);
   cyl(x,.409,z,.552,.011,trim,.552,0,root,56);
   cyl(x,.424,z,.559,.028,oak,.559,0,root,56);
   cyl(x,.4375,z,.557,.002,deskOak,.555,0,root,56);
   block(x,z,1.08,1.08);pool(x,z,1.35,1.35,.985);pool(x,z+.062,1.96,1.78,.45);mug(x+.281,.439,z-.1,0xffffff);
   shadow(x-.137,z+.159,.52,.41,.439,.15);
   book(x-.15,.461,z+.155,.299,.044,.218,0x2c4b5a,.15);book(x-.13,.5015,z+.173,.263,.037,.196,0xa4262d,-.16);
   for(let i=0;i<4;i++){let a=i*PI/2+r;lounge(x+1.15*sin(a),z+1.15*cos(a),a+PI+(i%2?.076:-.06),color)}
 }
 desk(1.26,-5.8,4,.72,1.02);
 for(let j=0;j<5;j++)stool(-.32+.774*j,-5.084,PI,0xd45416,.699);
 laptop(.397,1.022,-5.8,.04);mug(.71,1.022,-5.7,0xf1d7ad);
 for(let x of [-.43,1.39,2.88]){
   shadow(x,-5.98,.277,.271,1.021);
   cyl(x,1.039,-5.98,.091,.036,dark);strut([x,1.043,-5.98],[x,1.503,-6.078],.011,dark);
   strut([x,1.503,-6.078],[x+.13,1.659,-5.8],.012,dark);
   cyl(x+.133,1.605,-5.8,.082,.103,dark,.037,-.26);cyl(x+.133,1.554,-5.79,.075,.006,lamp,.074,-.26)
 }
 coffee(1.366,-2.922,blue,.741);
 desk(1.36,.498,3.43,1.14);
 for(let j of [-1,1])for(let i=0;i<4;i++)stool(.14+i*.815,.498+j*.888,j===1?PI:0,0xf1ead9);
 laptop(.293,.766,.832,.08);laptop(2.46,.766,.185,3);mug(1.991,.766,.117,0xba7664);
 shadow(1.135,.65,.46,.37,.766);
 for(let k=0;k<3;k++)book(1.123,.783+k*.025,.647,.28,.022,.226,[0x364555,0xe2dfd1,0x5c3434][k],.135*k);
 coffee(-.41,4.12,carmine,.614);
 // Rear opening, games cupboard, bunting and ceiling fixtures.
 box(-1.14,1.596,6.739,2.93,1.606,.08,dark);box(-1.14,1.596,6.687,2.83,1.5,.018,0x536068);
 for(let i=0;i<16;i++){
   let x=-2.477+.177*i,y=2.366-.36*sin(i/15*PI);
   box(x,y,6.641,.157,.11,.012,[0xb7292f,0xdaa332,0x3e8ba2,0xe0daba,0x38644c][i%5]).rotation.z=-.36*cos(i*PI/15)
 }
 box(-3.443,.447,2.296,.56,.89,5.75,oak);
 box(-3.16,.437,2.296,.016,.75,5.6,0x574135);box(-3.127,.449,2.296,.074,.044,5.6,oak);block(-3.433,2.296,.639,5.72);
 pool(-3.39,2.296,1.47,9.5,.55);
 for(let i=0;i<8;i++){
   box(-3.121,.441,-.461+i*.789,.08,.76,.04,oak);
   for(let j=0;j<5&&i<7;j++)box(-3.113,.117+.065*j,-.079+i*.789,.109,.061,.41+rand()*.157,[0xbcb3a3,0xa9352b,0xb48a4e,0x566e7b,0x497354][Math.floor(rand()*5)])
 }
 // Arching blades with a raised midrib and darker bases. Reuse one finish.
 const leaves=paint('Window plants',0xffffff,null,.69);
 leaves.vertexColors=true;
 function blade(length,width,lean,color){
   const p=[],indices=[],colors=[],uv=[],base=new T.Color(color);
   for(let j=0;j<=6;j++){
     const f=j/6,w=width*(.017+Math.sin(f*PI)**.78);
     for(let i=-1;i<=1;i++){
       p.push(i*w,length*(Math.sin(f*1.48)*1.06-f*f*lean)-Math.abs(i)*.15*w,length*lean*f*f);
       const y=(.33+.85*f)*(i?1:1.24);
       colors.push(base.r*y,base.g*y,base.b*y);uv.push((i+1)/2,f);
       if(j&&i>-1){const k=p.length/3-1;indices.push(k-4,k-3,k,k-4,k,k-1)}
     }
   }
   const g=new T.BufferGeometry();
   g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.computeVertexNormals();return g
 }
 for(let j=0;j<3;j++){
    const x=-3.38,z=.1+j*1.831;
    cyl(x,1.05,z,.109,.33,0xf5edd3,.18);cyl(x,1.21,z,.165,.018,0x403123);
    for(let i=0;i<17;i++){
      const a=i*2.4,l=.31+rand()*.23,lean=.11+(i/17)*.67;
      place(blade(l,.044+rand()*.025,lean,i%2?0x456439:0x78833d),x+.044*sin(a),1.216,z+.044*cos(a),leaves,a)
    }
 }
 // The web version merges static primitives by finish. Authoring keeps individual meshes.
 if(!author){
   root.updateMatrixWorld(true);
   // Numeric enamel and solid-colour finishes share one draw call.
   // Per-vertex colours retain each source's linear albedo.
   const bins=new Map(),solidsByColour=new Set(mats.values());
   const enamel=paint('Solid colour finishes',0xffffff);
   enamel.vertexColors=true;
   const rear=enamel.clone();rear.name='Library end finishes';
   root.traverse(o=>{
     if(!o.isMesh||o===wallPin)return;
     const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
     const key=solidsByColour.has(o.material)?(o.matrixWorld.elements[14]>1.65?rear:enamel):o.material;
     const a=bins.get(key)||{p:[],n:[],uv:[],i:[],color:[]};let offset=a.p.length/3;
     for(let i of g.index.array)a.i.push(i+offset);
     a.p.push(...g.attributes.position.array);a.n.push(...g.attributes.normal.array);
     if(key===enamel||key===rear){
       const col=o.material.color;
       for(let i=0;i<g.attributes.position.count;i++)a.color.push(col.r,col.g,col.b)
     }else if(g.attributes.color)a.color.push(...g.attributes.color.array);
     if(g.attributes.uv)a.uv.push(...g.attributes.uv.array);else for(let i=0;i<g.attributes.position.count;i++)a.uv.push(0,0);
     bins.set(key,a);o.geometry.dispose();g.dispose()
   });
   root.clear();root.add(wallPin);
   for(let [m,a] of bins){let g=new T.BufferGeometry();g.setIndex(a.i);
    for(let [k,b,n]of [['position',a.p,3],['normal',a.n,3],['uv',a.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(b,n));
    if(a.color.length)g.setAttribute("color",new T.Float32BufferAttribute(a.color,3));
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
