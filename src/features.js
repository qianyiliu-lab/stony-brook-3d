function sign(parent,str,x,y,z,w,h,a,color='#fff8ea'){
 const map=canvas(1536,108,(c,W,H)=>{c.font='bold 84px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(str,W*.5,H*.52,W-30)},false);
 const o=mesh(parent,str,new T.PlaneGeometry(w,h),mat('Lettering',0xffffff,{map,transparent:true,emissive:0xffc896,emissiveMap:map,emissiveIntensity:.2}),false);
 o.position.set(x,y,z);o.rotation.y=-a
}
function features(){
 const a=.157,c=cos(a),s=sin(a),zinc=0x9a9fa5,ivory=0xe7e4da,black=0x25292f,scarlet=0xd01c32;
 function local(x,z,y,theta=a){
 return (u,v,t,w,h,d,col=ivory,mt=plain,rot=0,geo=cube)=>box(detail,x+cos(theta)*u-sin(theta)*t,y+v,z+cos(theta)*t+sin(theta)*u,w,h,d,theta+rot,col,mt,geo)
 }
 if(D.wangOverride)addWangCenter(T,detail,D);
 {
 // Independent planting seed keeps the campus tree and window sequences stable.
 let state=1963;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const blades=new Surface(),culms=new Surface();
 function tube(surface,p,q,r,R,color,N=5){
  const axis=q.clone().sub(p).normalize(),u=V(0,0,1).cross(axis);
  if(u.lengthSq()<.01)u.copy(V(1,0,0)).cross(axis);
  u.normalize();const v=axis.clone().cross(u);
  const ring=(base,size,i)=>base.clone().addScaledVector(u,size*cos(i*tau/N)).addScaledVector(v,size*sin(i*tau/N)).toArray();
  let b=ring(p,r,0),d=ring(q,R,0);
  for(let i=1;i<=N;i++){
   let e=ring(p,r,i),f=ring(q,R,i);
   surface.quad(b,e,f,d,1,1,color);b=e;d=f;
  }
 }
 // The two measured high points at the main doors identify broad bamboo
 // beds in the spring architectural view. Keep a bare lower run of culms.
 for(const side of [-1,1]){
  const center=side<0?5.98:8.12,z0=side<0?25.37:24.08,H=side<0?6.896:8.455;
  for(let clump=0;clump<9;clump++){
   const px=4.418+.797*clump,pz=19.877+rand()*5.989,
         peak=H*(.664+.094*rand()+.203*Math.exp(-.093*((px-center)**2+(pz-z0)**2)));
   for(let stalk=0;stalk<8;stalk++){
    const x=side*(px+rand()*.963-.481),z=pz+rand()*1.021-.51,y=1.023;
    const h=peak*(.781+.169*rand()),bx=rand()*1.497-.763,bz=rand()*1.22-.618;
    const point=t=>V(x+bx*t*t,y+h*t,z+bz*t*t);
    const baseHue=.198+rand()*.071,stem=C(0).setHSL(baseHue,.36,.072+rand()*.139);
    const thickness=.018+.013*rand();
    let last=point(0),theta=rand()*tau;
    for(let i=1;i<=15;i++){
     const t=i/15,origin=point(t),r=thickness*(1-.762*t*t),
           a=last.clone().lerp(origin,.938);
     tube(culms,last,origin,r+.0006,r,stem,5);
     if(i<12)tube(culms,a,origin,r+.0025,r+.0033,stem.clone().multiplyScalar(1.37),5);
     last=origin;if(i<6)continue;
     theta+=2.4+.625*rand();
     const len=(.57+.834*rand())*(1.22-.675*t),twig=V(cos(theta)*len,.164+.517*rand(),sin(theta)*len);
     const bent=origin.clone().addScaledVector(twig,.487).add(V(0,.105,0));
     const tip=origin.clone().add(twig);
     tube(culms,origin,bent,.0088,.0041,stem,3);tube(culms,bent,tip,.0042,.0012,stem,3);
     for(let k=0;k<15;k++){
      const f=.109+k*.0618,base=f<.487?origin.clone().lerp(bent,f/.487):bent.clone().lerp(tip,(f-.487)/.513);
      const angle=theta+(k%2?1:-1)*(.25+rand()*1.123),l=.126+.229*rand();
      const dx=cos(angle)*l,dz=sin(angle)*l,dy=l*(rand()-.694+.42*(t-.63));
      const middle=base.clone().add(V(dx*.473,dy*.46+.044,dz*.473));
      const wing=V(-dz,l*(rand()-.45),dx).multiplyScalar(.044+rand()*.062);
      const color=C(0).setHSL(baseHue+.022*rand(),.328+.29*rand(),(.057+.137*rand())*(.531+.498*t));
      blades.quad(base.toArray(),middle.clone().add(wing).toArray(),base.clone().add(V(dx,dy,dz)).toArray(),middle.sub(wing).toArray(),1,1,color)
     }
    }
   }
  }
 }

 function wangBatch(parent,surface,name,roughness){
  const geo=surface.geom().rotateY(-a).translate(277,-6.45,-93);
  mesh(parent,name,geo,mat(name,0xffffff,{vertexColors:true,side:T.DoubleSide,roughness}));
 }
 wangBatch(flora,culms,'Wang • bamboo culms',.72);
 wangBatch(flora,blades,'Wang • bamboo foliage',.79);
 }
 // The generalised flat ground strip here was 29 cm above the fountain
 // apron at its east edge. Paving now follows the measured terrain directly.
 // The planks are level, but every pair of shoes under a bench has its own
 // contact point on the surveyed slope. Heights match the seated avatars.
 const seats=group('Academic Mall • twelve slatted benches',detail);
 const f=new Fabric(T,seats),B=f.block.bind(f),R=f.rod.bind(f);
 const oak=f.surface('Academic Mall • oak',{roughness:.773});
 const cast=f.surface('Academic Mall • blackened iron',{roughness:.524,metalness:.362});
 const hardware=f.surface('Academic Mall • sunken bolts',{roughness:.483,metalness:.743});
 D.southBenches=[];
 for(let i=0;i<6;i++)for(let sign of [-1,1]){
   const x=61+7*i,z=11+1.1*i+sign*5;
   const y=D.groundAt(x,z),P=(u,h,v)=>[x+c*u-s*v,h,z+s*u+c*v],floor=(u,v)=>{
      let [X,_,Z]=P(u,0,v);return D.groundAt(X,Z)
   };
   D.southBenches.push([x,z,y+.5355,a]);
   for(let k of [-1,0,1]){
     let wood=[0x926744,0x956945,0x845c3c,0x886544,0x8a6142,0x80593c][(i+2*k+sign+8)%6];
     B(oak,wood,...P(0,y+.49,k*.22),2.5,.091,.211,a,.008,1.612,.735);
     for(let u of [-.91,.91])for(let v of [-.056,.056]){
       let q=k*.22+v;
       R(hardware,0x504439,P(u,y+.5349,q),P(u,y+.5361,q),.0121,.0121,12);
       R(hardware,0x948470,P(u,y+.536,q),P(u,y+.5369,q),.0089,.0089,6)
     }
   }
   for(let v of [-.176,.176])B(cast,0x383534,...P(0,y+.419,v),2.124,.054,.058,a,.006);
   for(let u of [-.91,.91]){
     B(cast,0x363836,...P(u,y+.412,0),.146,.068,.592,a,.011);
     for(let v of [-.208,.208]){
       const h=floor(u,v);
       B(cast,0x383b3b,...P(u,(h+y+.377)*.5,v),.082,y+.416-h,.081,a,.009);
       B(cast,0x272b2b,...P(u,h-.011,v),.154,.058,.153,a,.006);
       R(cast,0x383938,P(u,h+.101,v),P(u,y+.363,v*.28),.024,.025,8);
       for(let side of [-1,1])R(hardware,0x8e8470,P(u+.056*side,h+.017,v),P(u+.056*side,h+.027,v),.011,.011,6);
     }
     B(cast,0x303332,...P(u,y+.197,0),.038,.036,.425,a,.003);
   }
 }
 f.flush();
 if(D.adminOverride)addAdministration(T,detail,D);
}
function streets(){
 if(typeof addTraffic==='function'){
 // Keep the original deterministic stream for lamps, trees and actors.
 for(let i=0;i<D.cars.length;i++)rnd();
 addTraffic(T,street,D)
 }else for(let [x,z,a] of D.cars){
 let y=g(x,z),col=pick([0x393e43,0x4c5560,0x8e8987,0xabaeac,0xf2ece3,0x782b22,0x333d48,0xf0f0ea]);
 x+=sin(a)*1.51;z-=cos(a)*1.51;
 box(street,x,y+.59,z,4.42,.89,1.88,a,col);box(street,x,y+1.16,z,2.51,.52,1.72,a,0x34414e,glazing);
 box(street,x,y+1.45,z,2.4,.12,1.74,a,col)
 }
 for(let [x,z]of D.lamps){
 let y=g(x,z);box(street,x,y+2.2,z,.105,4.56,.105,0,0x475051,solid,pole);
 box(street,x,y+4.46,z,.57,.35,.57,0,0xffffff,opal,lampBulb);
 box(street,x,y+4.7,z,.79,.1,.79,0,0x252e32,solid,pole)
 }
}
function canopy(){
 // Multi-plane foliage with irregular tufts, mottled highlights and spherical lighting normals.
 let leaf=canvas(512,512,(c,w,h)=>{
 for(let l=0;l<123;l++){
 let a=l*2.39996,r=(125+78*rnd())*Math.sqrt(rnd()),x=251+cos(a)*r,y=252+sin(a)*r;
 if(l%4===0){c.strokeStyle='#503122';c.lineWidth=3;c.beginPath();c.moveTo(256,379);c.quadraticCurveTo(251,323,x,y);c.stroke()}
 let k=160+rnd()*75+(250-y)*.13;
 for(let j=0;j<73;j++){
 let a=rnd()*tau,m=52*Math.sqrt(rnd()),u=x+cos(a)*m,v=y+sin(a)*m,col=k+rnd()*60-45+(y-v)*.76;
 c.fillStyle='rgb('+[col,col,col]+')';c.beginPath();c.ellipse(u,v,rnd()*4+2,rnd()*2.6+1,a,0,tau);c.fill()
 }
 }
 },false);
 leaf.anisotropy=2;
 let leaves=new T.MeshLambertMaterial({map:leaf,alphaTest:.43,side:T.DoubleSide,vertexColors:true});leaves.name="Autumn foliage";
 leaves.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal*=faceDirection;');};
 let bark=mat('Trunks',0xffffff);
 function treeGeo(n){
 let sf=new Surface();
 for(let i=0;i<n;i++){
 let t=i*2.39996,rad=i<3?0:.085+.185*rnd(),tilt=i<3?.14:i==3?1.46:rnd()*1.6-.8,w=i<3?.34:.095+.103*rnd(),y=i<3?.655:.46+.39*rnd();
 let vec=(k,j)=>[cos(t)*w*k+sin(t)*(rad+w*sin(tilt)*j),y+w*cos(tilt)*j,-sin(t)*w*k+cos(t)*(rad+w*sin(tilt)*j)];
 if(n>=50 && i>3){
 let q=sf.v.length/3;
 for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
 let p=vec(k,j),curv=(1-k*k-j*j)*w*.37;
 p[0]+=sin(t)*curv;p[2]+=cos(t)*curv;sf.v.push(...p);sf.uv.push((k+1)*.5,(j+1)*.5);sf.c.push(1,1,1)
 }
 for(let d of [0,1,3,4])sf.f.push(q+d,q+d+1,q+d+3,q+d+1,q+d+4,q+d+3)
 }else sf.quad(vec(-1,-1),vec(1,-1),vec(1,1),vec(-1,1));
 }
 let geo=sf.geom(),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){let y=p.getY(i);let n=V(p.getX(i),y-.26,p.getZ(i)).normalize();geo.attributes.normal.setXYZ(i,n.x,n.y,n.z);let b=clamp(y*1.13+.13,.51,1.15);geo.attributes.color.setXYZ(i,b,b,b)}
 return geo
 }
 let lush=[treeGeo(55),treeGeo(58),treeGeo(57)],dense=treeGeo(19),sparse=treeGeo(6),trunk=new T.CylinderGeometry(.011,.021,.63,6);trunk.translate(0,.29,0);
 const palette=[0x627b39,0x809140,0x738036,0x879243,0x4c6836,0xad9b40,0x9b9e41,0xb97227,0xd49730,0xdcad36,0xbb5c26,0x92452c,0xb4451e];
 let branch=new T.CylinderGeometry(.32,.95,1,6);branch.rotateZ(.71);
 for(let [x,z,h,k]of D.trees){
 if((x==156&&z==20)||(x==141&&z==29) || z>-504&&z< -350&&x>-171&&x< -32)continue;
 let y=g(x,z),far=hypot(x,z)>493,theta=rnd()*tau;
 let color=pick(far?palette.slice(0,9):palette);if(k==3)color=pick([0x8a982e,0xd99c38,0xb6a141,0xc9691a]);
 let w=h*(.83+.45*rnd());
 // Promote the Computer Science courtyard without advancing the random stream
 // for any existing tree. Blender resolves these positions from the same layer.
 const web=!location.search.includes('model'),quad=hypot(x-121,z)<210||hypot(x+70,z-340)<74;
 const court=hypot(x+44,z-231)<105;
 box(flora,x,y,z,w,h,w,theta,color,leaves,far?sparse:quad?pick(lush):web&&court?lush[0]:dense);
 if(web&&(quad||court))continue;
 if(hypot(x-110,z)<285||hypot(x+70,z-340)<83){
 for(let i=0;i<5;i++){
 let a=theta+i*2.39996;box(flora,x-h*.081*cos(a),y+(.375+.027*i)*h,z-h*.081*sin(a),h*.012,h*.25,h*.012,a,0x534333,bark,branch)
 }}
 if(!far||k===0)box(flora,x,y,z,h,h,h,theta,0x665242,bark,trunk)
 }
 // Mulch, ground cover and spreading crowns in foreground areas
 for(let [x,z,h,k] of D.trees){
 if((x==156&&z==20)||(x==141&&z==29) || k===3 || hypot(x-120,z)>204&&hypot(x+70,z-340)>76)continue;
 let y=g(x,z);
 if(Math.abs(g(x+1,z)-y)<.05)box(flora,x,y+.034,z,1.75,.083,1.75,0,0x59432d,plain,pole)
 }
 for(let i=0;i<160;i++){
 let u=(rnd()*5.8+5)*pick([-1,1]),v=18.34+rnd()*9.31,h=1.1+rnd()*2.1;
 let x=277+cos(.157)*u-sin(.157)*v,z=-93+sin(.157)*u+cos(.157)*v;
 const angle=rnd()*tau,tone=pick(palette.slice(0,7));
 if(!D.wangOverride)box(flora,x,g(x,z)-.61,z,h,h,h,angle,tone,leaves,dense)
 }
}
