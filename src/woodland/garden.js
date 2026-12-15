/* Melville Library and Staller Steps.
   Local frame u parallel to the steps, v uphill towards the south.
   Survey sections, photo references and uncertainty notes in GARDEN.md.
   Original woody shapes, botanical geometry and textures. Ground outlines
   include transformed OpenStreetMap references, see GARDEN.md. */
function addCampusShrubs(T,parent,D){
 'use strict';
 const model=typeof location!=='undefined'&&new URLSearchParams(location.search).has('model');
 const root=new T.Group();
 root.name='Gardens • Staller and Melville';
 root.position.set(93,0,-46);root.rotation.y=-.157;parent.add(root);
 const {sin,cos,abs,min,max,pow,exp,PI,hypot,sqrt,floor,round}=Math,TAU=PI*2,turn=2.3999632;
 const fixed=(n,lo,hi)=>min(hi,max(lo,n));
 const random=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const hsv=new T.Color();
 const rgb=n=>(hsv.setHex(n),[hsv.r,hsv.g,hsv.b]);
 const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
 const times=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
 const blend=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
 const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const unit=a=>times(a,1/Math.max(1.e-9,hypot(a[0],a[1],a[2])));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const horizontal=(a,h=0)=>[cos(a),h,sin(a)];
 const UP=[0,1,0];
 const level=(u,v)=>D.groundAt(...D.fromLawn(u,v));

 // A 3D blade uses the first two quadrants, stems the third. The fourth
 // holds chipped bark dressing. The other map is used only at a
 // distance and contains twigs with the same arrangement of opposite pairs.
 function materialAtlas(distant){
  const e=document.createElement('canvas'),edge=distant?1024:512;
  e.width=e.height=edge;
  const c=e.getContext('2d',{willReadFrequently:false}),rand=random(7988891);
  const tile=edge/(distant?4:2);
  if(!distant){
   c.fillStyle='#fff';c.fillRect(0,0,edge,edge);
   for(let k=0;k<2;k++){
    c.save();c.translate(k*tile,0);c.scale(tile,tile);
    const g=c.createLinearGradient(0,.91,.13,.03);
    g.addColorStop(0,'#adac9a');g.addColorStop(.35,'#e2e5d9');g.addColorStop(1,'#fffdf8');
    c.fillStyle=g;c.fillRect(0,0,1,1);
    c.lineJoin=c.lineCap='round';
    for(let i=0;i<29;i++){
     const y=.947-i*.0306;
     for(let sign of [-1,1]){
      const u=.5+.013*sin(5.6*y),v=sign*(.39+.109*rand());
      c.strokeStyle=i%4?'rgba(52,54,35,.131)':'rgba(255,255,219,.93)';
      c.lineWidth=(i%4?.0047:.009)*(.79+rand()*.35);
      c.beginPath();c.moveTo(u,y);c.bezierCurveTo(u+v*.48,y-.085,u+v*.74,y-.11,u+v,y-.24);c.stroke()
     }
    }
    c.strokeStyle='#fffccf';c.lineWidth=.023;
    c.beginPath();c.moveTo(.5,.994);c.bezierCurveTo(.45,.53,.54,.26,.5,.008);c.stroke();
    for(let j=0;j<317;j++){
      const a=rand(),b=rand();
      c.fillStyle=rand()<.51?'rgba(45,33,26,.17)':'rgba(255,255,255,.22)';
      c.beginPath();c.ellipse(a,b,.003+rand()*.017,.002+rand()*.007,rand()*3,0,TAU);c.fill()
    }
    c.restore()
   }
   c.fillStyle='#e4ddcb';c.fillRect(0,tile,tile,tile);
   for(let i=0;i<820;i++){
    const a=tile*rand(),b=tile+tile*rand();
    c.strokeStyle='rgba(79,72,62,'+(.02+.137*rand())+')';c.lineWidth=rand()*2.4+.32;
    c.beginPath();c.moveTo(a,b);c.lineTo(a+3*rand(),b+24*rand());c.stroke()
   }
   c.save();c.translate(tile,tile);
   c.fillStyle='#d3c9b5';c.fillRect(0,0,tile,tile);
   for(let j=0;j<4589;j++){
     const d=34+floor(rand()*220);
     c.strokeStyle='rgba('+d+','+round(.935*d)+','+round(.826*d)+','+(.411+.457*rand())+')';
     c.lineWidth=.529+rand()*2.695;c.lineCap='round';
     const a=TAU*rand(),x=rand()*tile,y=rand()*tile,l=rand()*9.712+1.295;
     c.beginPath();c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.stroke()
   }
   c.restore()

  }else{
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    c.save();c.translate(i*tile,j*tile);c.scale(tile,tile);
    c.beginPath();c.rect(.021,.021,.958,.958);c.clip();
    const needle=j===2,fan=i>1;
    function pen(x,y,u,v,w){
     c.beginPath();c.lineCap='round';c.lineWidth=w;c.strokeStyle='#8f7758';
     c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    }
    function blade(x,y,a,l,w,k){
     c.save();c.translate(x,y);c.rotate(a);
     c.beginPath();c.moveTo(0,0);c.bezierCurveTo(w*.94,-.19*l,w*1.31,-.7*l,0,-l);
     c.bezierCurveTo(-1.31*w,-.7*l,-.91*w,-.21*l,0,0);
     const g=c.createLinearGradient(-w*.7,0,w*.7,-l);
     g.addColorStop(0,'rgb('+round(k*.70)+' '+round(k*.71)+' '+round(k*.64)+')');
     g.addColorStop(1,'rgb('+k+' '+k+' '+round(k*.94)+')');
     c.fillStyle=g;c.fill();c.lineWidth=needle?.0031:.0059;c.strokeStyle='rgba(255,248,217,.47)';
     c.beginPath();c.moveTo(0,0);c.lineTo(0,-l*.84);c.stroke();c.restore()
    }
    function branch(x,y,a,l){
     const fx=sin(a)*l,fy=-cos(a)*l,N=needle?12:j===1?6:5;
     pen(x,y,x+fx,y+fy,needle?.024:.016);
     for(let k=0;k<N;k++)for(let sign of [-1,1]){
      const t=(k+.46)/(N+.25),r=l*((needle?.461:.412)-t*.167)*(.814+.33*rand());
      const b=a+sign*(1.23-.745*t+rand()*.28);
      blade(x+fx*t,y+fy*t,b,r,r*(needle?.103:j===1?.173:.295),round(198+rand()*57))
     }
     blade(x+fx*.94,y+fy*.94,a,l*.221,l*.065,242)
    }
    if(fan){
     pen(.5,.969,.5,.312,.035);
     for(let k=0;k<7;k++){
       const a=(k-3)*.326;
       branch(.48+.04*rand(),.747+.14*rand(),a,.632-.246*abs(a)+rand()*.065)
     }
    }else branch(.493,.971,(i?1:-1)*.082,.793);
    c.restore()
   }
  }
  if(distant){c.fillStyle='#dcd8d2';c.fillRect(0,edge-tile,tile,tile)}
  const tex=new T.CanvasTexture(e);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  tex.name=distant?'Garden • shoot and spray atlas':'Garden • wax, veins and bark';
  return tex
 }
 const detail=new T.MeshStandardMaterial({map:materialAtlas(false),vertexColors:true,roughness:.574,side:T.DoubleSide});
 detail.name='Garden • folded foliage';
 const sprigs=model?null:new T.MeshStandardMaterial({map:materialAtlas(true),alphaTest:.331,vertexColors:true,roughness:.697,side:T.DoubleSide});
 if(sprigs)sprigs.name='Garden • distal sprays';

 class Pen {
  constructor(){this.p=[];this.n=[];this.uv=[];this.c=[];this.f=[]}
  pt(q,n,c,level,u,v){
   const i=this.p.length/3;
   this.p.push(q[0],q[1],q[2]);this.n.push(n[0],n[1],n[2]);
   this.c.push(min(1,c[0]*level),min(1,c[1]*level),min(1,c[2]*level));
   this.uv.push(u,v);return i
  }
  rod(p,q,r,t,c,sides=4){
   const axis=unit(minus(q,p)),side=unit(cross(axis,abs(axis[1])<.87?UP:[1,0,0]));
   const back=cross(axis,side),i=this.p.length/3;
   for(let k=0;k<sides;k++){
    const a=TAU*k/sides,n=plus(times(side,cos(a)),back,sin(a));
    const u=.016+.387*k/sides;
    this.pt(plus(p,n,r),n,c,.712,this.remote?.096:u,this.remote?.114:.021);
    this.pt(plus(q,n,t),n,c,1.107,this.remote?.103:u,this.remote?.138:.482)
   }
   for(let k=0;k<sides;k++){
    const a=i+2*k,b=i+2*((k+1)%sides);
    this.f.push(a,b,a+1,a+1,b,b+1)
   }
  }
  leaf(o,ax,side,l,w,tint,strength,bend,j=0){
   // Eight perimeter vertices meet on a raised midrib. The cupped halves
   // turn away from the central vein. Tip lengths vary between leaves.
   const N=unit(cross(side,ax)),i=this.p.length/3;
   const center=plus(plus(o,ax,l*.536),N,l*(bend*.233-.058));
   const u=.25+.5*j;
   const blade=(t,h,r,k)=>{
      const P=plus(plus(plus(o,ax,l*t),side,w*h),N,l*(t*t*bend+.028*r));
      const n=unit(plus(plus(N,side,-h*.533),ax,-2*bend*t-.207*r));
      this.pt(P,n,tint,strength*k,u+h*.201,.509+.481*t)
   };
   blade(0,0,0,.617);
   blade(.261,-.717,-.46,.786);
   blade(.576,-1,1,.952);
   blade(.834,-.619,.37,1.117);
   blade(1,0,.17,1.291);
   blade(.823,.714,.88,1.056);
   blade(.551,.929,.78,1.011);
   blade(.248,.697,-.55,.857);
   this.pt(center,N,tint,strength*1.123,u,.761);
   for(let k=0;k<8;k++)this.f.push(i+8,i+(k+1)%8,i+k)
  }

  spray(p,axis,side,len,w,tint,light,col,row){
   const normal=unit(plus(plus(cross(side,axis),axis,.47),UP,.53));
   light*=1.426;
   const u=col*.25,v=(3-row)*.25;
   const i=this.p.length/3;
   const end=plus(p,axis,len);
   this.pt(plus(p,side,-w),normal,tint,light*.737,u+.002,v+.002);
   this.pt(plus(p,side,w),normal,tint,light*.762,u+.248,v+.002);
   this.pt(plus(end,side,-w),normal,tint,light*1.276,u+.002,v+.248);
   this.pt(plus(end,side,w),normal,tint,light*1.283,u+.248,v+.248);
   this.f.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  geometry(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.f);
   g.computeBoundingBox();g.computeBoundingSphere();
   return g
  }
 }
 // Each entry specifies the unlit leaf colours, new growth, woody stem,
 // scaffold count, number of forks, leaf pairs, width and branch habit.
 const varieties={
  jade:[0x385532,0x72923d,0x68503a,23,5,5,.264,'hedge'],
  olive:[0x526633,0x94ab43,0x75603a,21,5,5,.307,'hedge'],
  privet:[0x4b6534,0x889849,0x574738,19,5,5,.217,'loose'],
  copper:[0x6d4626,0xbb732c,0x584831,18,4,5,.252,'loose'],
  wine:[0x672e3d,0xc57478,0x6d493b,17,4,5,.228,'loose'],
  silver:[0x62745d,0xabb088,0x71594a,23,5,6,.164,'loose'],
  cypress:[0x628329,0xc8c752,0x665331,41,6,7,.218,'conic'],
  
  laurel:[0x34552d,0x6e983e,0x604938,12,4,4,.328,'rug'],
  mat:[0x466337,0x8a9d4f,0x594f38,10,4,4,.256,'rug']
 };
 function generate(name){
  const [green,newLeaf,twig,n,generations,pairs,width,habit]=varieties[name];
  const A=rgb(green),B=rgb(newLeaf),C=rgb(twig),dead=rgb(0xbc7328);
  const cone=habit==='conic',bush=habit==='hedge',rug=habit==='rug';
  const id=Object.keys(varieties).indexOf(name);
  const rand=random(87971+id*13703),jit=()=>2*rand()-1;
  const high=new Pen(),mid=new Pen(),far=new Pen();mid.remote=far.remote=true;
  const row=cone?2:width<.222?1:0;
  const branch=(p,q,r,w,c,level=0)=>{
   high.rod(p,q,r,w,c,level===2?6:level===1?4:3);
   if(level>0)mid.rod(p,q,r*1.092,w*1.4,c,3);
   if(level>1)far.rod(p,q,r*1.319,w*1.836,c,3)
  };
  // Upright fans of imbricated scales. Primary limbs emerge from a central
  // leader at changing heights, so the dwarf conifers never show a bundle
  // of upright dowels. Fans branch to each side of a curved rachis.
  function cedar(){
   const stem=h=>[.017*sin(7*h),h,.016*sin(5*h+.73)];
   for(let i=0;i<7;i++){
    const a=-.101+i*.142;
    branch(stem(a),stem(a+.142),.038*(1.093-a),.038*(.951-a),C,2)
   }
   const scaly=(p,axis,side,hue,l,gain,order)=>{
     const normal=unit(cross(side,axis));
     const origin=plus(p,axis,-.003);
     const f=(a,b,h,w,a2,n)=>{
       const N=unit(plus(normal,axis,a2));
       const end=plus(plus(a,b,h),N,.067*h);
       const i=high.p.length/3;
       high.pt(plus(a,side,-w*.577),N,hue,n*.554,.64,.539);
       high.pt(plus(a,side,w*.557),N,hue,n*.762,.86,.539);
       high.pt(plus(plus(a,b,.647*h),side,.79*w),N,hue,n*1.026,.897,.834);
       high.pt(end,N,hue,n*1.355,.75,.972);
       high.pt(plus(plus(a,b,.645*h),side,-.813*w),N,hue,n*.973,.602,.849);
       high.f.push(i,i+1,i+2,i,i+2,i+4,i+4,i+2,i+3)
     };
     f(origin,axis,l,.109*l,.17,gain);
     const m=order===0?5:3;
     for(let i=0;i<m;i++)for(let sign of [-1,1]){
       const t=(i+.32)/m,base=plus(origin,axis,t*l);
       const a=.23+.551*(1-t)+jit()*.12;
       const ray=unit(plus(plus(axis,side,sign*a),normal,.183*jit()));
       const h=l*(.551-.249*t)*(.866+.227*rand());
       f(base,ray,h,l*(.095-.029*t),-.272*sign,gain*(.88+.19*t+.13*rand()));
     }
   };
   const N=137;
   for(let j=0;j<N+19;j++){
    const t=j<N?(j+.32)/N:.032+.077*rand();
    const a=j*turn+.14*jit();
    const ratio=pow(1-t,.806)*(.84+.172*sin(t*PI*1.55));
    const spread=.68*ratio*(1+.042*sin(5*a)+.037*jit());
    const lift=.073+.759*t-.027*cos(a*3)-.026*exp(-11.74*t);
    const start=stem(.031+t*.779);
    const bend=plus(start,horizontal(a,.078+t*.116),spread*.458);
    const distal=plus(bend,horizontal(a+.017*jit(),-.021),spread*.448);
    distal[1]=lift;
    const r=.011-.006*t;
    branch(start,bend,r,.63*r,C,j%3===0?2:1);
    branch(bend,distal,.627*r,.373*r,C,1);
    const lobe=blend(A,B,.216+.41*rand()+.22*t);
    const side=unit(cross(horizontal(a),UP));
    const stalk=unit(horizontal(a,.96+.29*t));
    const phase=(j%2===0?.91:1.14);
    const light=(.846+.314*rand())*(.91+.22*t);
    far.spray(plus(bend,stalk,-.039),stalk,side,.49,.321,lobe,light,3,2);
    far.spray(plus(distal,stalk,-.044),stalk,unit(cross(stalk,side)),.388,.222,lobe,light,2,2);
    for(let k=0;k<6;k++){
      const slant=(k-2.5)*.38+.173*jit();
      const base=k===2||k===3?distal:blend(bend,distal,(k===0||k===5?.092:.62));
      const dir=unit(plus(horizontal(a+slant,.197+.704*rand()+.3*t-.482*exp(-12*t)),side,.537*slant));
      const reach=(.112+rand()*.045)*phase*(1-.395*t);
      const delta=plus(base,dir,reach);
      const spray=unit(plus(dir,UP,.497+.421*jit()));
      const lateral=unit(cross(spray,UP)),pitch=.964*jit();
      const across=plus(times(lateral,cos(pitch)),cross(spray,lateral),sin(pitch));
      const hue=blend(lobe,B,.041+.196*rand());
      branch(base,delta,.0032,.0019,C,0);
      const length=(.116+.035*rand())*(1-.213*t);
      mid.spray(base,spray,across,length*1.94,.117,hue,light*1.11,3,2);
      mid.spray(plus(base,dir,reach*.44),dir,unit(cross(dir,across)),length*1.421,.103,hue,light*1.17,2,2);
      scaly(delta,spray,across,hue,length,light*1.07,0);
      for(let side of [-1,1]){
       const shifted=unit(plus(spray,across,side*(.5+.288*rand())));
       const flat=unit(cross(cross(spray,across),shifted));
       scaly(plus(base,dir,reach*.682),shifted,flat,lobe,length*.932,light,1)
      }
    }
   }
  }

  function shoot(a,b,color,light,k,index){
   const stem=minus(b,a),axis=unit(stem);
   const major=unit(cross(axis,abs(axis[1])>.96?[1,0,.4]:UP)),minor=cross(axis,major);
   const pitch=rand()*.87-.43;
   const cam=plus(times(major,cos(pitch)),minor,sin(pitch));
   const len=hypot(...stem);
   const u=rand()>.5?1:0;
   const cover=rug?.184:.113;
   mid.spray(a,axis,cam,len+cover,cover*.881,color,light, u,row);
   const back=unit(cross(axis,cam));
   if(k%3!==1)mid.spray(a,axis,back,len+cover*.878,cover*.814,color,light,1-u,row);
   high.rod(a,b,.0059,.00174,C,3);
   const wash=rand();
   for(let j=0;j<pairs;j++){
    const t=(j+.39)/(pairs+.28),phi=pitch+j*1.484+jit()*.194;
    const face=plus(times(major,cos(phi)),minor,sin(phi));
    for(let sign of [-1,1]){
     const point=plus(a,stem,t+jit()*.016);
     const dir=unit(plus(plus(times(face,sign),axis,.424+.991*t+.124*jit()),UP,.129+.107*jit()));
     const l=(rug?.158:.109)*(.842+.306*rand())*(1.08-.253*t);
     const qcolor=(j===1&&wash<.027)?dead:blend(color,B,t*t*(.106+.389*rand()));
     const illum=light*(.75+.338*t)*(.898+.273*rand());
      const sky=unit([.63*jit(),.822,.63*jit()]);
      high.leaf(point,dir,unit(cross(dir,sky)),l,l*width*(1+.199*jit()),qcolor,illum,jit()*.303,j%2)
    }
   }
   {
    const L=rug?.137:.083;
    high.leaf(b,axis,cam,L,L*width,blend(color,B,.447),light*1.116,-.183,1)
   }
  }
  // Dense, offset radial courses give an irregular pruned envelope.
  // The terminal shell has no ellipsoids. Each visible piece grows on a stem.
  if(cone)cedar();
  else for(let j=0;j<n;j++){
   const t=(j+.414)/n,angle=j*turn+.19*jit();
   const crinkle=1+.072*sin(5*angle+.53*id)+.06*jit();
   const wide=rug?.883*sqrt(1-.921*t*t):pow(1-.93*t*t,.384);
   const spread=(rug?.779:bush?.669:.642)*wide*crinkle;
   const lift=rug?.151+.495*t:.109+.661*t;
   const root=times(horizontal(angle),.039+.052*rand());
   root[1]=-.161;
   const foot=plus(root,times(horizontal(angle+.23*jit()),spread*.147));
   foot[1]=lift*.338;
   const shoulder=times(horizontal(angle+.093*jit()),spread*.641);
   shoulder[1]=lift*.754+.046*jit();
   const spreadColor=blend(A,B,rand()*.316);
   const weight=rug?.0113:.0165;
   branch(root,foot,weight,weight*.77,C,2);
   branch(foot,shoulder,weight*.774,weight*.5,C,1);
   for(let k=0;k<generations;k++){
    const alpha=k*turn+angle;
    const az=angle+.372*sin(alpha)*(.728+rand()*.319);
    const dist=spread*(1+.151*jit());
    const node=times(horizontal(az),dist);
    node[1]=lift+(.058+.037*rand())*cos(alpha)+.017*jit();
    const orient=unit(minus(node,shoulder));
    const lc=blend(spreadColor,B,rand()*.283);
    branch(shoulder,node,weight*.437,weight*.237,C,1);
    const reach=unit(horizontal(az,bush?.234+t:rug?.373+.476*t:.66+t));
    const side=unit(cross(reach,UP));
    const final=unit(plus(reach,orient,.281));
    far.spray(plus(node,final,-.096),final,side,.467,.263,lc,.877+t*.249,k%2+2,row);
    if(k%2===0)far.spray(plus(node,final,-.024),final,unit(cross(final,side)),.368,.213,lc,.844+t*.244,3,row);
    // The high-detail and middle tiers share the exact root of each sprig.
    for(let j2=0;j2<(k%3===0?4:3);j2++){
     const a=(j2-1)*.884+angle+sin(k*1.41)*.621;
     const direction=unit(plus(final,horizontal(a,.413*jit()-.49),.932));
     const start=j2===3?blend(shoulder,node,.227+.204*rand()):node;
     const peak=plus(start,direction,(rug?.17:.154)*(.63+rand()*.64));
     const occlusion=(rug?.88:.725)+.31*t+.123*wide;
     shoot(start,peak,lc,(j2===3?.663:1)*occlusion*(.861+.363*rand()),j2,k)
    }
   }
  }
  const g=high.geometry(),h=g.boundingBox;
  // Use actual generated extents, with an unchanged root, for placement.
  const radius=Math.max(abs(h.min.x),h.max.x,abs(h.min.z),h.max.z);
  const height=h.max.y;
  const geometries=model?[g]:[g,mid.geometry(),far.geometry()];
  for(const [i,m]of geometries.entries()){
   m.scale(1/radius,1/height,1/radius);
   m.name='Garden • '+name+' / '+['blade','sprig','spray'][i]
  }
  return geometries
 }
 const shapes=new Map(),audit=[];
 // All coordinates are metres in the measured lawn frame.
 function shrub(name,u,v,height,diameter,depth,az=0,kind='bank',site=level){
   if(!shapes.has(name))shapes.set(name,generate(name));
   const array=shapes.get(name),r=diameter*.5,z=depth*.5;
   const obj=model?new T.Mesh(array[0],detail):new T.LOD();
   obj.name='Garden • '+kind+' / '+name;
   if(!model){
    for(let i=0;i<array.length;i++){
      const mesh=new T.Mesh(array[i],i?sprigs:detail);
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=array[i].name;
      obj.addLevel(mesh,[0,fixed(7+3*height,9,19),fixed(44+11*height,45,84)][i],.135)
    }
   }else obj.castShadow=obj.receiveShadow=true;
   obj.position.set(u,site(u,v)-.012,v);obj.rotation.y=-az;
   obj.scale.set(r,height,z);
   audit.push([name,kind,u,v,height,r,z,az]);
   root.add(obj);
   return obj
 }
 const rnd=random(7132653);
 // Diagonal return between the library landing and the upper lawn.
 const L=hypot(18.44,23.02),yaw=Math.atan2(23.02,18.44),dx=18.44/L,dz=23.02/L;
 const bank=(t,d)=>[-5.13+dx*t-dz*d,4.30+dz*t+dx*d];
 const bySeat=(t,b=.75)=>[.31,.56,.81].some(k=>Math.abs(t-k*L)<1.15+b);
 const grove=[
  [1.55,.56,1.51,1.83,1.46,'olive'],
  [3.21,-.43,1.17,2.34,1.58,'jade'],
  [5.12,-.56,1.62,2.44,1.93,'privet'],
  [7.05,-.55,1.55,2.29,1.71,'olive'],
  [8.82,-.54,1.42,2.14,1.73,'jade'],
  [10.31,-.68,1.61,2.17,1.82,'privet'],
  [12.09,-.61,1.02,2.24,1.41,'olive'],
  [14.18,-.56,.90,2.34,1.71,'jade'],
  [15.74,-.46,1.54,2.12,1.6,'jade'],
  [17.47,-.48,1.53,2.33,1.78,'privet'],
  [19.31,-.57,1.44,2.41,1.82,'olive'],
  [21.28,-.49,1.06,2.21,1.78,'jade'],
  [23.05,-.49,.85,2.22,1.51,'olive'],
  [25.34,-.33,1.26,2.57,1.94,'privet'],
  [27.52,-.37,1.69,2.73,2.19,'olive'],
  [28.92,.27,1.69,1.94,1.63,'jade']
 ];
 for(const [t,d,top,W,Z,type] of grove){
    let [u,v]=bank(t,d);
    shrub(type,u,v,fixed(top-level(u,v),.56,1.63),W,Z,yaw+(rnd()-.5)*.5,'diagonal');
 }
 for(const [j,t]of [2.18,4.39,6.36,11.72,13.79,19.83,21.36,26.53,28.34].entries()){
    if(bySeat(t,.86))continue;
    const [u,v]=bank(t,.697+.144*rnd());
    shrub(['privet','jade','olive','copper'][j%4],u,v,.71+.369*rnd(),1.65+.41*rnd(),1.26+.29*rnd(),yaw+.245*rnd(),'upper screen')
 }
 // A low mixed evergreen edge above the existing hosta course. Leave
 // the stair opening, handrails and all mapped trees unobstructed.
 for(const [i,u] of [-13.37,-11.49,-9.43,-7.72,-5.74,-3.83,-2.18].entries()){
   const v=-.16-.16*rnd();
   const h=.817+.346*rnd(),a=.25*(rnd()-.5);
   if(i===2)shrub('cypress',u,v,1.649,2.574,2.067,a,'library return');
   else shrub(['jade','privet','olive'][i%3],u,v,h,2.15,1.51,a,'library return')
 }
 for(const [j,v] of [-1.95,-3.88,-5.42,-7.73,-10.61,-12.55,-15.17,-17.69,-19.47,-21.85,-23.4].entries()){
    let base=v< -13?-10.38-.127*(v+13):-5.904+.237*v-.007*v*v;
    let u=base-.216;
    shrub(['jade','privet','olive','jade'][j%4],u,v,.563+.288*rnd(),1.99+.405*rnd(),1.42+.351*rnd(),Math.PI*.5-.33*rnd(),'west edge')
 }
 // The 2024 survey resolves two tall isolated rises on the west bank.
 shrub('cypress',.048,-31.41,2.838,3.16,2.78,.48,'lower cypress');
 shrub('cypress',-9.109,-26.352,2.875,2.18,2.19,2.252,'upper cypress');
 const terminal=[
  [-9.07,-24.22,.884,1.58,1.62,'olive'],
  [-10.66,-26.72,.833,1.77,1.29,'jade'],
  [-9.97,-29.14,1.456,2.18,2.08,'silver'],
  [-9.63,-30.95,1.17,1.89,1.95,'olive'],
  [-6.52,-35.31,1.31,2.33,1.82,'privet'],
  [-5.64,-37.1,1.74,2.45,2.24,'jade'],
  [-3.52,-37.28,1.42,2.22,1.9,'copper'],
  [-1.68,-38.5,1.59,2.32,1.7,'silver'],
  [.11,-39.49,2.37,2.75,2.22,'privet'],
  [2.942,-39.98,2.315,2.472,2.396,'wine'],
  [4.03,-39.533,1.24,1.7,2.154,'copper'],
  [5.32,-39.719,.609,1.523,1.825,'jade'],
  [2.401,-38.345,1.938,2.519,2.151,'silver'],
  [.863,-38.871,2.612,2.509,2.35,'wine']
 ];
 for(const [u,v,h,w,d,k]of terminal)shrub(k,u,v,h,w,d,rnd()*Math.PI,'lower berm');
 // The rectangular beds behind the Book follow the survey rather than
 // assuming flat pavement. Each slab is cut to the crossfall at both ends.
 // Worn coping, humus, bark flakes, strappy foliage and old leaves are real
 // geometry. All five tree openings keep a clear approach from the benches.
 const beds=new Pen(),grit=new Pen(),blades=new Pen(),herb=new Pen();
 const profile=[[0,-.041],[0,.081],[.009,.093],[.018,.096],[.106,.096],[.12,.086],[.12,.024]];
 const pebbles=[0x573725,0x624330,0x795133,0x866543,0x493624].map(rgb);
 const stray=[0x7f6739,0x9d5f33,0xa57834,0xbf833a,0x7c5133,0x95502b].map(rgb);
 const stone=rgb(0xb8b1a2),moss=rgb(0x88846a),humus=rgb(0x73513a);
 const pickup=(arr,r)=>arr[floor(arr.length*r())];
 const rand=random(1521997);
 // Local least-squares grades from the same 25 by 21 ground survey at
 // the 3.76 by 3 m opening. Keep the stone courses straight and reveal a
 // little more of their wall on the low side instead of bending the coping.
 const wells=[[-33.501,72.872,.0171,-.0382,.5483],[-25.866,71.231,.0088,-.025,.5192],[-15.09,70.362,-.007,.0047,.3494],
              [-8.135,70.78,-.0041,-.0045,.2493],[-.384,71,-.0524,-.0139,.0609]];
 function wellLevel(u,v){
   for(const [x,z,e,s,h]of wells){
     if(abs(u-x)<2.01&&abs(v-z)<1.61)return h+e*(u-x)+s*(v-z);
   }
   return level(u,v)
 }
 const loc=(u,v,h)=>[u,h<0?level(u,v)+h:wellLevel(u,v)+h,v];
 const bed=(u,v,w,d)=>{
   // Closed mitered corners with a narrow mortar line every 0.58-0.66 m.
   for(let j=0;j<4;j++){
     const side=j*PI*.5,cs=cos(side),sn=sin(side);
     const span=j%2?d:w,depth=j%2?w:d;
     const count=round(span/.62);
     for(let k=0;k<count;k++){
       const tint=blend(stone,moss,.22*rand());
       const slab=(i,back)=>{
         const [inset,y]=profile[i];
         const t=(k+back)/count;
         const a=(t-.5)*(span-2*inset)+(k+(back?1:0)>0&&k+back<count?(back?-.0023:.0023):0);
         const b=inset-depth*.5;
         return loc(u+a*cs-b*sn,v+a*sn+b*cs,y)
       };
       for(let i=0;i<profile.length-1;i++){
        const p=slab(i,0),q=slab(i,1),r=slab(i+1,1),s=slab(i+1,0);
        const N=unit(cross(minus(s,p),minus(q,p)));
        const light=[.59,.93,.984,1.074,1.107,.936,.724];
        const b0=beds.p.length/3,h=.035+.418*i/6,h2=.035+.418*(i+1)/6;
        const x=.023+rand()*.048;
        for(const [P,nu,nv,a]of [[p,x,h,light[i]],[s,x,h2,light[i+1]],[r,x+.385,h2,light[i+1]],[q,x+.385,h,light[i]]])
           beds.pt(P,N,tint,a,nu,nv);
        beds.f.push(b0,b0+1,b0+2,b0,b0+2,b0+3)
       }
       // Coarse stone at the small joint, below the bevel of the coping.
       for(let at of [0,1]){
         const a=slab(0,at),b=slab(2,at),c=slab(5,at),q=slab(6,at);
         const n=horizontal(side+(at?0:PI));
         const index=beds.p.length/3;
         for(const [i,P]of [a,b,c,q].entries())beds.pt(P,n,stone,.391,.05+.058*i,.33);
         if(at)beds.f.push(index,index+1,index+2,index,index+2,index+3);
         else beds.f.push(index,index+2,index+1,index,index+3,index+2)
       }
     }
   }
   const W=w-.229,H=d-.229;
   const layer=(x,z)=>.0448+.0092*sin(x*7.21+v)*cos(z*5.29+u)+.01*exp(-.91*(x*x+z*z));
   const nx=22,nz=18;
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     const x=(i/nx-.5)*W,z=(j/nz-.5)*H;
     const pos=loc(u+x,v+z,layer(x,z));
     pos[1]=max(pos[1],level(u+x,v+z)+.016);
     const under=1-.3*exp(-4*(x*x+(z-.35)**2));
     const lum=under*(.792+.33*rand())*((i*j===0||i===nx||j===nz)?.56:1);
     const l=beds.pt(pos,UP,humus,lum,.513+.472*i/nx,.017+.47*j/nz);
     if(i*j>0)beds.f.push(l-nx-2,l-1,l,l-nx-2,l,l-nx-1);
   }
   // Short lignified chips and a few curved, spent leaves collect between
   // the rosettes. Their lower edge penetrates the litter, avoiding float.
   for(let i=0;i<502;i++){
      const x=(rand()-.5)*(W-.12),z=(rand()-.5)*(H-.12);
      const angle=rand()*TAU,dx=cos(angle),dz=sin(angle);
      const q=loc(u+x,v+z,layer(x,z)+.003);
      q[1]=max(q[1],level(u+x,v+z)+.018);
      if(i%11===0){
       grit.leaf(q,[dx,.079*rand(),dz],[-dz,0,dx],.067+.091*rand(),.019+.016*rand(),pickup(stray,rand),.879+.276*rand(),.077*rand(),i%2)
      }else{
       const len=.012+.042*rand(),wid=.006+.013*rand(),lift=.005+.011*rand(),c=pickup(pebbles,rand);
       const j=grit.p.length/3;
       for(const [p,r,h,lum]of [[-len,0,.001,.79],[-len*.41,wid,0,.83],[len,0,.004,.93],[len*.657,-wid,0,.76],[len*.14,.001,lift,1.123]]){
         const N=unit([dx*p*6-dz*r*42,1,dz*p*6+dx*r*42]);
         grit.pt([q[0]+dx*p-dz*r,q[1]+h,q[2]+dz*p+dx*r],N,c,lum,.116+p*1.1,.18+r*1.14)
       }
       for(let k=0;k<4;k++)grit.f.push(j+4,j+k,j+(k+1)%4)
      }
   }
 };
 // Liriope-like clumps have a basal sheath and recurving, pleated leaves.
 // A few withered blades remain between the dark and lime new growth.
 const rushes=[0x536a32,0x5b7331,0x778838,0x41532a,0x678032,0x8a8c44].map(rgb);
 function clump(out,u,v,size,y0,accent=0){
   const n=19+floor(rand()*12),base=(out===blades?wellLevel:level)(u,v)+y0,phase=rand()*TAU;
   for(let j=0;j<n;j++){
    const t=j/n,a=j*turn+phase+.36*rand(),dx=cos(a),dz=sin(a);
    const dry=rand()<.14;
    const tint=pickup(dry?stray:rushes,rand);
    const width=(.0067+.0072*rand())*(.55+.52*size);
    const spread=size*(.085+.205*t)*(.782+.556*rand());
    const h=size*(.343-.089*t)*(.63+.521*rand())*(dry?.732:1);
    const sag=size*(.137*t+.027+.048*rand()+.032*accent);
    const b=out.p.length/3;
    for(let k=0;k<6;k++){
      let r=k/5,w=width*sqrt(max(.0007,1-pow(r,2)));
      const d=spread*(.181*r+.74*r*r+.079);
      const elevation=h*(1.-pow(1.-r,2.32))-sag*r*r*r-.018;
      for(let sign of [-1,1]){
       const N=unit([-dx*(1.-r)-dz*.33*sign,.19+1.09*r,-dz*(1-r)+dx*.33*sign]);
       const col=k===5&&dry?stray[3]:tint;
       out.pt([u+dx*d-dz*w*sign,base+elevation,v+dz*d+dx*w*sign],N,col,.564+r*.661,.25+sign*.157,.511+r*.481)
      }
      if(k){const i=b+k*2;out.f.push(i-2,i-1,i,i,i-1,i+1)}
    }
   }
 }

 for(const [k,[u,v]]of wells.entries()){
   bed(u,v,3.76,3.);
   for(const [i,a]of [[-1.145,-.825],[0,-.861],[1.139,-.828],[-1.17,.208],[1.144,.214],[-.891,.851],[.079,.852],[1.024,.846]].entries()){
     const [x,z]=a;
     const h=.244+.103*rand(),w=1.364+.208*rand();
     shrub('laurel',u+x,v+z,h,w,i<3?1.336:1.198,rand()*.612-.31,'tree beds', (x,z)=>wellLevel(x,z)+.055);
   }
   for(let j=0;j<17;j++){
      const side=j%4,sign=side<2?-1:1;
      const x=side%2?sign*(1.362+rand()*.23):(rand()-.5)*3.134;
      const z=side%2?(rand()-.5)*2.28:sign*(.972+rand()*.27);
      clump(blades,u+x,v+z,.677+.369*rand(),.048);
   }
 }
 // A continuous field along the inside of the east retaining wall, below
 // the two mature canopies. Taper the clumps away from the flights.
 for(let k=0;k<4;k++){
  const x=[5.854,4.737,2.483,1.256][k],z=[-40.4,-39.04,-38.42,-38.27][k];
  for(let j=0;j<7+k;j++){
    const a=turn*j,r=.739*sqrt(rand());
    clump(herb,x+cos(a)*r,z+sin(a)*r,.721+.625*rand(),-.009,1)
  }
 }
 const fixedObjects=[];
 function field(name,pen,cutoff=0){
  const mesh=new T.Mesh(pen.geometry(),detail);
  mesh.name=mesh.geometry.name='Garden • '+name;
  mesh.castShadow=true;mesh.receiveShadow=true;
  // Center these batches so Three chooses the intended distance.
  const center=mesh.geometry.boundingBox.getCenter(new T.Vector3());
  mesh.geometry.translate(-center.x,-center.y,-center.z);
  let obj=mesh;
  if(cutoff>0&&!model){
    obj=new T.LOD();obj.name=mesh.name;
    obj.addLevel(mesh,0);obj.addLevel(new T.Object3D(),cutoff,.128)
  }
  obj.position.copy(center);root.add(obj);fixedObjects.push(mesh.geometry)
 }
 field('pietra and humus',beds);
 field('litter in the tree wells',grit,24);
 field('lily turf under maples',blades,42);
 field('lower bank perennials',herb,31);
 // The violet foliage visible in the library archive photograph is set
 // back from the paving, never in the east-west crossing.
 shrub('jade',-39.125,62.665,1.441,2.343,1.937,.214,'book approach');
 shrub('privet',-37.124,62.543,1.514,2.416,1.79,.265,'book approach');
 shrub('jade',-34.604,62.355,2.314,3.251,2.407,-.033,'book approach');
 shrub('wine',-32.419,62.342,1.755,2.239,2.11,-.014,'book approach');

 // The SAC uses its own survey frame. Convert to the local coordinates of
 // this group once at each placement, preserving one root for export.
 const C=cos(.159),S=sin(.159);
 const sac=(s,t)=>D.toLawn(-30+C*s-S*t,51+S*s+C*t);
 const grade=(s,t)=>level(...sac(s,t));
 const M=(s,h,t)=>{const [u,v]=sac(s,t);return [u,h,v]};
 const plant=(species,s,t,h,w,d,a,zone)=>shrub(species,...sac(s,t),h,w,d,a+.002,'SAC '+zone);
 const paving=new Pen(),under=new Pen(),spring=new Pen(),drain=new Pen();
 const chip=random(3559873);
 const quad=(out,p,q,r,s,color,mult=[1,1,1,1],mulch=false)=>{
   const n=unit(cross(minus(q,p),minus(s,p))),j=out.p.length/3;
   const mu=mulch?.511:.021;
   for(let [i,v] of [p,q,r,s].entries()){
    out.pt(v,n,color,mult[i],mu+((i===1||i===2)?.453:0),.019+(i>1?.462:0))
   }
   out.f.push(j,j+1,j+2,j,j+2,j+3)
 };
 // A chamfered 13-20 cm precast strip tracks both the mapped grass
 // boundary and the interpolated surface. It never bridges a doorway.
 function curb(out,pts,w=.13,h=.083,surface=grade){
  const closed=pts[0][0]===pts[pts.length-1][0]&&pts[0][1]===pts[pts.length-1][1];
  const direction=(i,j)=>{
    const x=pts[j][0]-pts[i][0],z=pts[j][1]-pts[i][1],l=hypot(x,z);
    return [-z/l,x/l]
  };
  const cap=rgb(0xc0b6a6),soil=rgb(0x847869);
  const side=[[-.5,-.046],[-.5,h-.013],[-.412,h],[.412,h],[.5,h-.013],[.5,-.046]];
  for(let j=1;j<pts.length;j++){
    const [u,v]=pts[j-1],[x,z]=pts[j],du=x-u,dv=z-v,l=hypot(du,dv);
    const n=max(1,round(l/.77)),nx=-dv/l,nz=du/l;
    const miter=([ax,az])=>{
       const f=1/(1+nx*ax+nz*az);
       return [(ax+nx)*f,(az+nz)*f]
    };
    const left=j>1?miter(direction(j-2,j-1)):closed?miter(direction(pts.length-2,0)):[nx,nz];
    const right=j<pts.length-1?miter(direction(j,j+1)):closed?miter(direction(0,1)):[nx,nz];
    for(let k=0;k<n;k++){
      const a=k/n,b=(k+1)/n;
      const c=blend(cap,soil,.222*chip());
      const run=t=>side.map(([q,h])=>{
        const A=u+du*t+q*w*(left[0]*(1-t)+right[0]*t);
        const B=v+dv*t+q*w*(left[1]*(1-t)+right[1]*t);
        let lev=surface(A,B);
        if(h<0)lev=min(lev,grade(A,B));
        return M(A,lev+h,B)
      });
      const P=run(a),Q=run(b);
      for(let i=0;i<5;i++){
        const t=[.47,.93,1.037,1.007,.85,.481];
        quad(out,P[i],P[i+1],Q[i+1],Q[i],c,[t[i],t[i+1],t[i+1],t[i]])
      }
      if(k<n-1){
        const t=b-.006/l;
        const p=run(t);
        quad(out,plus(p[2],UP,.0018),plus(p[3],UP,.0018),plus(Q[3],UP,.0018),plus(Q[2],UP,.0018),soil)
      }
      if(k===0&&j===1&&!closed)quad(out,P[0],P[1],P[4],P[5],soil);
      if(k===n-1&&j===pts.length-1&&!closed)quad(out,Q[5],Q[4],Q[1],Q[0],soil)
    }
  }
 }
 function soil(out,u,v,w,d,lift=.039){
   const n=max(2,round(w/.33)),m=max(2,round(d/.33));
   for(let k=0;k<=m;k++)for(let i=0;i<=n;i++){
     let a=u+w*(i/n-.5),b=v+d*(k/m-.5);
     let x=out.pt(M(a,grade(a,b)+lift+.0025*chip(),b),UP,humus,.73+.319*chip(),
                  .513+.467*((i/8)%2>1?2-(i/8)%2:(i/8)%2),.019+.463*((k/8)%2>1?2-(k/8)%2:(k/8)%2));
     if(k*i>0)out.f.push(x-n-2,x-1,x,x-n-2,x,x-n-1)
   }
 }
 // OSM 967696498–501, adapted to the modelled door and paving clearances.
 curb(paving,[[-55.16,-17.49],[-48.111,-17.625],[-48.109,-9.483],[-55.12,-9.532],[-55.16,-17.49]],.168,.105);
 curb(paving,[[-28.165,-20.326],[-28.025,-14.32],[-43.598,-13.829],[-43.793,-19.878],[-28.165,-20.326]],.183,.084);
 curb(paving,[[-41.337,-5.776],[-41.337,-9.716],[-31.532,-9.721],[-31.512,-6.199]],.134,.079);
 curb(paving,[[-24.326,-13.61],[-24.358,-20.306],[14.965,-20.311],[13.856,-8.526]],.181,.077);
 // Low compact planting on the separate bed just east of the lobby. The
 // point sample has a broad 0.4-0.6 m plateau and no continuous high crown.
 soil(under,-51.625,-13.548,6.903,7.842,.052);
 const dxs=6.619/4,dzs=7.753/5;
 for(let j=0;j<5;j++)for(let i=0;i<4;i++){
   const x=-54.089+i*dxs+.092*(chip()-.5),v=-16.622+j*dzs+.11*(chip()-.5);
   const size=.503+.132*chip()-.112*(i/3)**2-.077*(j/4)**2;
   plant('mat',x,v,size,2.586,2.396,(chip()-.5)*.531,'lobby bed')
 }
 // The longer, higher mixed deciduous hedge occupies only the green
 // strip under the three west bays of the awning. Leave the posts free.
 soil(under,-36.385,-7.738,9.642,3.705,.039);
 for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const x=-40.29+i*1.929+(chip()-.5)*.207,v=-8.625+j*1.75+(chip()-.5)*.226;
    const species=['privet','jade','olive','jade','privet'][j?4-i:i];
    const h=1.073+.095*chip()-.226*(i/4)**2;
    plant(species,x,v,h,2.72,2.28,(chip()-.5)*.352,'awning hedge')
 }
 for(let j=0;j<17;j++){
   const k=j%2===0;
   const [x,z]=k?sac(-54.682+chip()*5.94,-17.176+chip()*.332):sac(-40.936+chip()*8.894,-9.48+chip()*.36);
   clump(spring,x,z,.643+.383*chip(),.045)
 }
 // A rectangular depression between the eastern atrium and the entrance
 // matches a dark square in two different overhead views. Its internal
 // pattern is interpreted as a recessed, cross-braced metal mesh.
 function grille(x,z,w,d){
    const plate=rgb(0x494a4a),edge=rgb(0x64605a),shadow=rgb(0x383835);
    const cap=(s,t)=>.191+.013*(s-x)+.018*(t-z);
    const base=(a,b,off=0)=>M(x+a,cap(x+a,z+b)+off,z+b);
    const line=(a,b,c,f,width,hue,h)=>{
      const l=hypot(c-a,f-b),nx=(b-f)/l*width/2,nz=(c-a)/l*width/2;
      quad(drain,base(a-nx,b-nz,h),base(a+nx,b+nz,h),base(c+nx,f+nz,h),base(c-nx,f-nz,h),hue,[.78,.943,1.027,.844])
    };
    const W=w*.5,D=d*.5;
    for(let j=0;j<4;j++){
      const a=[[-W,-D],[W,-D],[W,D],[-W,D]],p=a[j],q=a[(j+1)%4];
      line(...p,...q,.079,edge,.018);
      quad(drain,base(...p,-.22),base(...q,-.22),base(...q,.019),base(...p,.019),plate)
    }
    quad(drain,base(-W,-D,-.029),base(-W,D,-.029),base(W,D,-.029),base(W,-D,-.029),shadow);
    for(let i=1;i<73;i++)line(-W+w*i/73,-D,-W+w*i/73,D,i%12?.015:.041,i%12?plate:edge,.009);
    for(let j=1;j<39;j++)line(-W,-D+d*j/39,W,-D+d*j/39,j%13?.018:.045,j%13?plate:edge,.003);
    curb(paving,[[x-W,z-D],[x+W,z-D],[x+W,z+D],[x-W,z+D],[x-W,z-D]],.177,.065,(s,t)=>cap(s,t)-.029)
 }
 grille(-19.54,-15.62,3.54,3.31);
 D.gardenFloor=(x,z)=>{
   if(x< -50||x> -43||z<29||z>36)return;
   const a=(x+30)*C+(z-51)*S+19.54,b=(z-51)*C-(x+30)*S+15.62;
   if(abs(a)<=1.857&&abs(b)<=1.742)
     return .191+.013*a+.018*b+(abs(a)>1.687||abs(b)>1.572?.036:.013)
 };
 field('SAC stone edges',paving);
 field('SAC bark dressing',under);
 field('SAC edge perennials',spring,29);
 field('SAC grate',drain);

 // A modest flagstone terrace under the existing courtyard tables. The
 // outer threshold and the two small trees bound its return toward the
 // dining room. The longitudinal rails follow the measured change in grade.
 const flags=new Pen(),rails=new Pen(),fans=new Pen(),rail=rgb(0x384748);
 const stonework=[0xaeaba3,0xb5b5ae,0xb9b6aa,0xb1b2aa,0xa4a19b,0xacaca3].map(rgb);
 const patio=random(537614);
 function terrace(l,r,t,b,n,m){
   const dx=(r-l)/n,dz=(b-t)/m;
   const base=rgb(0x635e55);
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
     const u=l+dx*i,v=t+dz*j;
     const c=pickup(stonework,patio);
     const worn=.915+.064*sin(.94*u+1.271*v)+.041*sin(.51*v);
     const shade=worn*(.953+patio()*.099);
     const corners=(inset,dy)=>[[inset,inset],[inset,dz-inset],[dx-inset,dz-inset],[dx-inset,inset]].map(([a,h])=>M(u+a,grade(u+a,v+h)+dy,v+h));
     const top=corners(.008,.0273+(patio()-.5)*.002),low=corners(.0007,.021);
     quad(flags,...top,c,[shade,shade*.985,shade*.97,shade*1.024]);
     for(let q=0;q<4;q++){
       const w=(q+1)%4;
       quad(flags,low[q],low[w],top[w],top[q],c,[.447,.56,1.04,.985]);
       const a=low[q].slice(),z=low[w].slice();a[1]-=.067;z[1]-=.067;
       if(q===0&&i===0||q===1&&j===m-1||q===2&&i===n-1||q===3&&j===0)quad(flags,a,z,low[w],low[q],base)
     }
   }
 }
 terrace(-40.37,-28.205,20.629,33.929,23,25);
 terrace(-28.205,-21.872,25.164,26.926,12,4);
 terrace(-21.872,-19.802,25.164,29.967,4,9);
 terrace(-24.831,-19.802,20.061,25.164,10,10);
 terrace(-27.271,-24.831,20.061,21.874,5,4);
 terrace(-24.605,-15.746,29.967,33.744,17,7);
 const incline=(x,z,h)=>M(x,grade(x,z)+h,z);
 for(let v of [25.172,26.918]){
   const l=-28.095,r=-22.034;
   for(let j=0;j<=5;j++){
      const x=l+j*(r-l)/5;
      rails.rod(incline(x,v,-.058),incline(x,v,.973),.027,.027,rail,8);
      rails.rod(incline(x,v,.022),incline(x,v,.053),.067,.067,rail,10);
      if(j<5){
        const u=l+(j+1)*(r-l)/5;
        for(let h of [.533,.956])rails.rod(incline(x,v,h),incline(u,v,h),.025,.025,rail,9)
      }
   }
 }
 for(let [x,z,w,d] of [[-26.554,23.341,3.16,2.553],[-26.476,28.781,3.002,2.666]]){
    curb(flags,[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]],.116,.065);
    soil(flags,x,z,w-.117,d-.117,.024)
 }
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    plant('mat',-27.431+i*.973,28.162+j*1.041,.441+.167*patio(),1.587,1.621,.16*(patio()-.5),'court underplanting');
    plant('laurel',-27.561+i*1.014,22.746+j*1.126,.252+.087*patio(),1.628,1.753,.46*(patio()-.5),'flower bed')
 }
 for(let j=0;j<9;j++){
    const x=-39.65+1.29*j;
    plant(j%3?'jade':'privet',x,35.824,.874+.379*patio(),1.913,1.776,.122*(patio()-.5),'courtyard return')
 }
 // The existing chairs use a common reference elevation at each umbrella.
 // Seat the posts on adjustable feet where the survey slopes away.
 const chrome=rgb(0x505652),feet=rgb(0x25342f);
 const tables=[[-35,23.4],[-30,24],[-35,29.1],[-30,29.4],[-23,31.9],[-18,31.9]];
 for(let i=0;i<tables.length;i++){
   const [x,z]=tables[i],y=grade(x,z);
   const leg=(u,v,H,r,b)=>rails.rod(M(u,min(H-.07,grade(u,v)-.015),v),M(u,H,v),r,b,feet,r>.1?17:6);
   leg(x,z,y+.057,.259,.269);
   for(let j=0;j<4;j++){
     const a=(9+i)*.226+j*PI*.5,c=cos(a),s=sin(a);
     for(let side of [-1,1]){
        const d=.84,u=x+d*s+side*.18*c,v=z-d*c+side*.18*s;
        leg(u,v,y+.081,.0195,.0239);
        if(y+.075>grade(u,v)+.038)
          rails.rod(M(u,y+.059,v),M(u,y+.071,v),.0246,.0246,chrome,8)
     }
   }
 }
 // Local guard lighting at two tree bases is represented by its housing
 // and a small tilted glass lens. The sun and evening lights stay global.
 for(let [x,z]of [[-25.964,32.032],[-9.18,26.262]]){
   for(let i=0;i<11;i++){
     const a=turn*i+.581,r=.464+.469*patio();
     clump(fans,...sac(x+r*cos(a),z+r*sin(a)),.648+.576*patio(),-.009,.7)
   }
   const U=x-.727,V=z+.517,y=grade(U,V);
   const bottom=M(U,y-.035,V),elbow=M(U,y+.152,V);
   const end=M(U+.073,y+.274,V-.052);
   rails.rod(bottom,elbow,.023,.021,rail,8);
   rails.rod(elbow,end,.049,.072,feet,14);
   rails.rod(end,blend(elbow,end,1.064),.072,.065,chrome,14);
   const glass=rgb(0xded5b8),face=unit(minus(end,elbow));
   const X=unit(cross(UP,face)),Y=cross(face,X),center=blend(elbow,end,1.067);
   const b=rails.pt(center,face,glass,1.097,.233,.224);
   for(let j=0;j<14;j++){
     const a=TAU*j/14;
     rails.pt(plus(plus(center,X,.059*cos(a)),Y,.059*sin(a)),face,glass,.642,.248,.24);
     rails.f.push(b,b+1+j,b+1+(j+1)%14)
   }
 }
 // Small flush service cover visible on the turf margin.
 const inlet=(a,b,lift)=>incline(-27.326+a,31.875+b,lift);
 quad(rails,inlet(-.24,-.24,.018),inlet(-.24,.24,.018),inlet(.24,.24,.018),inlet(.24,-.24,.018),feet);
 for(let j=0;j<=6;j++)for(let s of [-1,1]){
   const a=j*.077-.231;
   const p=s<0?inlet(a,-.231,.026):inlet(-.231,a,.023);
   const q=s<0?inlet(a,.231,.026):inlet(.231,a,.023);
   rails.rod(p,q,.011,.011,chrome,4)
 }

 field('SAC courtyard flagstones',flags);
 field('SAC garden handrails',rails);

 // Potted flowering plants and broadleaf borders in the sculpture court.
 // The two official photographs show different furniture and pot colours.
 // Keep the existing tables, and favour the later muted grey vessels.
 const pots=new Pen(),blooms=new Pen();
 const flower=random(98651678),basalt=rgb(0x666362),lip=rgb(0xa29a87);
 const foliage=[0x31502d,0x4d7132,0x78963a,0x5d7634].map(rgb);
 const flowers=[0xa52843,0xe34762,0xf5ede1,0x8f4982,0xc42664,0xeac565].map(rgb);
 const yolk=rgb(0xdf9821),coneSeed=rgb(0x5d3825);
 const rays=[0xeaa32a,0xeca729,0xeebe36,0xe59d29,0xc78326].map(rgb);
 function daisy(p,up,R,color,n,core){
   const U=unit(cross(up,[1,.21,.19])),V=unit(cross(up,U));
   const offset=flower()*TAU;
   for(let j=0;j<n;j++){
    const a=offset+TAU*j/n,w=R*(n>9?.161:.365);
    const axis=plus(times(U,cos(a)),V,sin(a)),side=cross(axis,up);
    const tip=plus(p,axis,R*(.94+.261*flower()));
    const mid=plus(plus(p,axis,.677*R),up,R*(.072+.114*flower()));
    const i=blooms.p.length/3;
    const bent=plus(tip,up,R*(-.254+.269*flower()));
    for(const [q,l] of [[p,.791],[plus(mid,side,w),.958],[bent,1.132],[plus(mid,side,-w),.944]])
       blooms.pt(q,up,color,l,.207+.066*l,.637+.306*l);
    blooms.f.push(i,i+1,i+2,i,i+2,i+3);
   }
   const center=plus(p,up,R*.293),j=blooms.p.length/3;
   blooms.pt(center,up,core,1.061,.23,.65);
   for(let k=0;k<6;k++){
     const a=k*TAU/6,axis=plus(times(U,cos(a)),V,sin(a));
     blooms.pt(plus(plus(p,axis,.263*R),up,.057*R),axis,core,.744,.34,.86);
     blooms.f.push(j,j+1+k,j+1+(k+1)%6)
   }
 }
 function spike(s,t,y,hue,H,r,daisyType){
   const a=TAU*flower(),dir=horizontal(a);
   const p=M(s,y,t),knee=plus(plus(p,UP,H*.612),dir,.109*H);
   const tip=plus(plus(p,UP,H),dir,.267*H);
   const stem=pickup(foliage,flower);
   blooms.rod(p,knee,.0049,.0039,stem,3);
   blooms.rod(knee,tip,.0041,.0028,stem,3);
   for(let i=0;i<4;i++){
      const q=blend(p,knee,.129+i*.266),angle=a+turn*i;
      const b=unit(horizontal(angle,.311+.412*flower()));
      blooms.leaf(q,b,unit(cross(b,UP)),H*(.362+.272*flower()),H*.108,pickup(foliage,flower),.81+.34*flower(),-.573,1);
   }
   const normal=unit(plus(UP,dir,.311+.67*flower()));
   daisy(tip,normal,r,hue,daisyType?12:7,daisyType?coneSeed:yolk)
 }
 function urn(x,z,scale,n){
   const y=grade(x,z);
   const wall=[[.197,-.064],[.211,.019],[.227,.046],[.286,.211],[.339,.455],[.35,.61],[.361,.632],[.353,.651],[.316,.651],[.303,.573]];
   const K=23;
   for(let k=0;k<K;k++){
     const a=TAU*k/K,b=TAU*(k+1)/K;
     const A=(angle,i)=>M(x+scale*wall[i][0]*cos(angle),y+scale*wall[i][1],z+scale*wall[i][0]*sin(angle));
     for(let j=0;j<wall.length-1;j++){
       const color=j===6||j===7?lip:basalt;
       const p=A(a,j),q=A(a,j+1),r=A(b,j+1),s=A(b,j);
       quad(pots,p,q,r,s,color,[.813,.981,1,.831])
     }
     const center=M(x,y+.59*scale,z),i=pots.p.length/3;
     for(let q of [center,A(b,9),A(a,9)])pots.pt(q,UP,humus,.94,.688,.234);
     pots.f.push(i,i+1,i+2)
   }
   for(let i=0;i<43;i++){
      const a=i*turn,dist=.287*scale*sqrt(i/43);
      const h=(.327+.173*flower()-.179*(i/43))*scale;
      const color=flowers[(i%5===2?2:i%8===1?5:n)];
      spike(x+dist*cos(a),z+dist*sin(a),y+.564*scale,color,h,.033+.023*flower(),false)
   }
 }
 for(let [x,z,h,i]of [[-32.244,21.464,1.03,1],[-38.446,23.913,1.007,3],[-38.446,28.633,.984,4],[-32.031,32.052,.954,0]])urn(x,z,h,i);
 // A low yellow perennial drift flanks the short garden walk.
 for(let j=0;j<95;j++){
   const x=-28.08+3.09*flower(),z=22.497+1.271*flower();
   const y=grade(x,z);
   spike(x,z,y-.012,pickup(rays,flower),.289+.423*flower(),.038+.039*flower(),true)
 }
 for(let j=0;j<33;j++){
   const x=j<18?-28.23+3.48*flower():-25.756+1.283*flower(),z=j<18?22.15+1.864*flower():27.383+1.144*flower();
   clump(fans,...sac(x,z),.907+.693*flower(),-.004)
 }
 field('SAC ceramic planters',pots);
 field('SAC yellow and violet flowers',blooms,51);
 field('SAC iris foliage',fans,38);

 root.userData.specimens=audit.length;
 root.userData.families=shapes.size;
 root.userData.uniqueTriangles=Array.from(shapes.values()).map(a=>a.reduce((n,q)=>n+q.index.count/3,0)).reduce((a,b)=>a+b,0)+fixedObjects.reduce((a,g)=>a+g.index.count/3,0);
 root.userData.layout=audit;
 return root
}
