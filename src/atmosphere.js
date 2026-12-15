// High-frequency outdoor details for the real-time campus. No external imagery.
function addAtmosphere(THREE,parent,D){
  'use strict';
  const T=THREE, {sin,cos,abs,hypot,sqrt,PI}=Math, TAU=2*PI;
  const root=new T.Group(); root.name='Autumn • ground flora and wind'; parent.add(root);
  let seed=2345017;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const between=(l,h)=>l+(h-l)*random(),pick=a=>a[Math.floor(a.length*random())];
  const color=c=>new T.Color(c);
  const ground=(x,z)=>D.floorY(x,z);
  const litter=[0xe88624,0xd67e25,0xb84215,0xaf4320,0x98511a,0xcc9b2c,0xeeb638,0xaf6617,0x9d3818,0xb78034];
  class Batch{
    constructor(){this.positions=[];this.colors=[];this.uv=[];this.indices=[]}
    vertex(x,y,z,c,light=1,u=0,v=0){
      const n=this.positions.length/3;
      this.positions.push(x,y,z);
      this.colors.push(c.r*light,c.g*light,c.b*light);
      this.uv.push(u,v);
      return n;
    }
    quad(a,b,c,d){this.indices.push(a,b,c,c,d,a)}
    geometry(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
      g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();
      return g;
    }
    finish(name,mat,cast=true){
      if(!this.indices.length)return;
      const m=new T.Mesh(this.geometry(),mat);
      m.name=name;m.castShadow=cast;m.receiveShadow=true;root.add(m);
      this.positions=this.colors=this.uv=this.indices=null;
    }
  }
  // Five-lobed outline. Shape and wrinkles are in the mesh itself. A neutral
  // 512px veining and freckling map lets each leaf have its own autumn color.
  const edge=[[.01,-.43],[.13,-.36],[.27,-.39],[.245,-.30],[.39,-.27],
    [.315,-.21],[.505,-.035],[.42,-.018],[.465,.105],[.305,.055],[.352,.23],
    [.16,.125],[.18,.325],[.108,.28],[0,.52]];
  const outline=[...edge,...edge.slice(0,-1).reverse().map(([u,v])=>[-u,v])];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  const gradient=c.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#fff7e0');gradient.addColorStop(.41,'#e6d7be');
  gradient.addColorStop(1,'#c89572');c.fillStyle=gradient;c.fillRect(0,0,512,512);
  for(let i=0;i<3800;i++){
    c.fillStyle=random()<.52?'rgba(77,41,11,.12)':'rgba(255,244,193,.14)';
    c.beginPath();c.arc(random()*512,random()*512,random()**5*6+.35,0,TAU);c.fill();
  }
  function vein(a,b,w){
    c.beginPath();c.moveTo(256+470*a[0],256-470*a[1]);
    c.lineTo(256+470*b[0],256-470*b[1]);c.lineWidth=w+1.8;
    c.strokeStyle='rgba(80,34,10,.32)';c.stroke();c.lineWidth=w;c.strokeStyle='#fff0c8';c.stroke();
  }
  const origin=[0,-.265];
  for(const sign of [-1,1]){
    for(const j of [4,7,10,14]){
      const tip=[edge[j][0]*sign,edge[j][1]];
      if(j!==14||sign>0)vein(origin,tip,3.1);
      for(let k=1;k<6;k++){
        const t=.10+.125*k,x=tip[0]*t,y=origin[1]*(1-t)+tip[1]*t;
        vein([x,y],[x+.095*sign,y+(j===14?.105:.022)],1.4);
      }
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const leafMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness:.84});
  leafMat.name='Maple • leaf veins';
  const plantMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
  plantMat.name='Autumn • grass, sedge and fruit';
  const fallen=new Batch(),details=new Batch(),shore=new Batch(),shades=new Batch();
  function maple(b,x,y,z,yaw,size,tint,fold){
    const cs=cos(yaw),sn=sin(yaw);
    function point(u,v,brightness=1){
      const curve=fold*(.13*Math.pow(2*abs(u),1.45)+.059*(v+.31)**2+.016*sin(13*v+7*u));
      return b.vertex(x+size*(u*cs+v*sn),y+size*curve,z+size*(u*sn-v*cs),
        tint,brightness,.5+.918*u,.5+.918*v);
    }
    // Triangulate along the central vein to avoid crossing the deep side lobes.
    const mid=point(0,-.03,.94);
    const ring=outline.map(([u,v])=>point(u,v,1+.08*sin(u*6-v*8)));
    for(let i=0;i<ring.length;i++)b.indices.push(mid,ring[i],ring[(i+1)%ring.length]);
    b.quad(point(-.016,-.35,.55),point(-.039,-.71,.51),point(-.021,-.71,.54),point(.015,-.35,.64));
  }
  function shadow(x,y,z,r,depth=.29){
    const d=color(0xffffff),o=shades.vertex(x,y,z,d,depth);
    for(let k=0;k<=10;k++){
      const t=TAU*k/10;
      const n=shades.vertex(x+r*cos(t),y,z+r*sin(t),d,0);
      if(k)shades.indices.push(o,n,n-1);
    }
  }
  function leaf(x,z,y,scale=1){
    const size=between(.096,.177)*scale;
    maple(fallen,x,y+.005,z,random()*TAU,size,color(pick(litter)),between(.55,1.48));
    shadow(x,y+.002,z,size*.65,.62);
  }
  // Tapered cup, nut and short pedicel share a slightly tilted axis.
  function acorn(x,z,y){
    const a=random()*TAU,cs=cos(a),sn=sin(a),h=between(.009,.014);
    const sections=[[-1.94,.02,0x53351f],[-1.50,.18,0x624129],[-1.37,.54,0x694128],
      [-.88,1.02,0x60412b],[-.51,1.08,0x61402a],[-.50,.94,0xc0823a],
      [.19,.93,0xa75c27],[.78,.73,0x934516],[1.18,.28,0x914a1c],[1.44,.015,0x663117]];
    for(let i=0;i<sections.length;i++){
      const [ax,r,c]=sections[i],t=color(c);
      for(let j=0;j<8;j++){
        const px=r*h*cos(j*PI/4),py=r*h*sin(j*PI/4);
        const id=details.vertex(x+cs*h*ax+sn*px,y+h+py-h*ax*.11,z+sn*h*ax-cs*px,t,between(.75,1.15));
        const last=j?id-1:id+7;
        if(i)details.quad(last-8,last,id,id-8);
      }
    }
    shadow(x,y+.002,z,.031,.66);
  }
  const trees=[[114,57],[127,55],[105,49],[101,42]];
  function scatter(x,z){
    const r=hypot(x-117.88,z-41.98);
    if(r<5.08||r>18.36)return;
    const trunk=Math.min(...trees.map(([a,b])=>hypot(x-a,z-b)));
    if(trunk<1.16)return;
    if(random()<.115)acorn(x,z,-.234);else leaf(x,z,-.234);
  }
  // Shelter from the wind under trees and against the low stone wall.
  for(let i=0;i<175;i++){
    const a=random()*TAU,r=i<83?5.075+random()**2*.81:between(6.3,18.2);
    scatter(117.88+r*cos(a),41.98+r*sin(a));
  }
  for(const [cx,cz] of trees)for(let j=0;j<54;j++){
    const a=random()*TAU,r=1.18+random()**2*4.25;
    scatter(cx+r*cos(a),cz+r*sin(a));
  }
  const a=-D.brookAngle,brook=D.fromBrook;
  for(let i=0;i<132;i++){
    const u=between(19.8,81.9),side=random()<.5?1:-1;
    const w=.25+side*(u>31&&random()<.35?between(1.69,2.05):between(3.97,4.92));
    if([31.2,47,63,77.5].some(v=>abs(u-v)<.53))continue;
    const [x,z]=brook(u,w);
    const stripe=Math.abs((u-19.1)-Math.round((u-19.1)/5.66)*5.66)<.15;
    leaf(x,z,D.brookWalk(u)+(stripe?.014:.006),.93);
  }
  const stA=Math.atan2(.16,.987);
  for(let k=0;k<4;k++)for(let j=0;j<21;j++){
    const u=between(10.5,39.3),w=-k*7-between(.31,1.85);
    const [x,z]=D.fromLawn(u,w);leaf(x,z,D.floorY(x,z)+.006);
  }
  // Wind disperses a handful of individual leaves. The central flight path
  // remains outside an 8 m radius around the fountain.
  const windSeeds=[[101,41],[104,49],[106,48],[105,47],[111,57],[115,54],[127,55],[126,53],
    [132,50],[126,29],[108,25],[101,27],[137,6],[141,29],[142,28],[160,12],[96,58],[93,24]];
  const unit=new Batch();maple(unit,0,0,0,0,1,color(0xffffff),1.17);
  const drifting=new T.InstancedMesh(unit.geometry(),leafMat,windSeeds.length);
  drifting.name='Breeze • individual maple leaves';drifting.receiveShadow=true;
  drifting.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const motion=windSeeds.map(([x,z],i)=>{
    drifting.setColorAt(i,color(pick(litter)));
    return {x,z,phase:random()*TAU,s:between(.107,.17),duration:between(8,12),h:between(4.2,7.8)};
  });
  const transform=new T.Object3D();
  function update(t=0,night=0){
    for(let i=0;i<motion.length;i++){
      const m=motion[i],r=m.phase,p=(r/TAU+t/m.duration)%1;
      const f=t*(2.7+.056*i)+r;
      const scale=m.s*Math.min(1,p*14,(1-p)*20);
      transform.position.set(m.x+1.58*p+.5*sin(f*.62)+.15*cos(f),m.h*(1-p)+.132+.062*cos(f),
        m.z+.49*cos(.53*f)-.48*p+.12*sin(1.32*f));
      transform.rotation.set(.46+.90*sin(f),r+t*.92,.69*cos(1.17*f),'YXZ');
      transform.scale.setScalar(Math.max(.0001,scale));transform.updateMatrix();
      drifting.setMatrixAt(i,transform.matrix);
    }
    drifting.instanceMatrix.needsUpdate=true;
  }
  update();drifting.boundingSphere=new T.Sphere(new T.Vector3(126,4,31),51);root.add(drifting);
  // Curved blades share one indexed mesh per site. Sunlit tips and shaded
  // bases give depth even where blade widths fall below a shadow-map texel.
  function tuft(batch,x,y,z,h,pond=false){
    const bladeTip=pond?[0xb7ad63,0x83903c,0xb39543,0x9b9a53,0xc7b56f]:
      [0x97a248,0xd4b760,0x8b983c,0xad9c42,0xc19736];
    const n=pond?33:24;
    for(let i=0;i<n;i++){
      const a=2.399963*i+between(-.18,.18),dx=cos(a),dz=sin(a);
      const lean=between(.15,1.06),bend=lean*h*(pond?.46:.79);
      const start=lean*h*.115,H=h*between(.72,1.17)*(1-.31*lean);
      const w=between(.009,.021)*(pond?.79:1),tint=color(pick(bladeTip));
      const axis=a+between(-.95,.95);
      for(let j=0;j<=3;j++){
        const p=j/3,r=start+bend*p**1.55;
        const xx=x+dx*r+.039*H*p*p,yy=y+H*p*(1-.385*p*p*lean),zz=z+dz*r;
        const offx=sin(axis+.6*p)*w*(1.04-p),offz=cos(axis+.6*p)*w*(1.04-p);
        const m=batch.vertex(xx+offx,yy,zz-offz,tint,.24+.96*p);
        batch.vertex(xx-offx,yy,zz+offz,tint,.24+.96*p);
        if(j)batch.quad(m-2,m-1,m+1,m);
      }
    }
    // A few dry seed heads break the silhouette of the grass mounds.
    for(let i=0;i<(pond?5:2);i++){
      const a=random()*TAU,dx=cos(a),dz=sin(a),q=h*between(.9,1.39);
      const stem=color(0xa29251),tip=color(pond?pick([0x855a31,0x9d6b3c,0xb79b62]):0xd9be81);
      for(const [v,w,t,s] of [[0,.005,stem,.36],[.79,.004,stem,.94],[.81,.012,tip,.85],[.948,.014,tip,1],[1,.001,tip,1.2]]){
        const X=x+dx*q*.24*v*v,Y=y+v*q,Z=z+dz*q*.24*v*v;
        const m=batch.vertex(X-w*dz,Y,Z+w*dx,t,s);
        batch.vertex(X+w*dz,Y,Z-w*dx,t,s);
        if(v)batch.quad(m-2,m-1,m+1,m);
      }
    }
  }
  function shrub(x,y,z,r,col){
    // Each twig ends in a folded rosette, with the inner surface darker.
    const tint=color(col);
    for(let i=0;i<78;i++){
      const a=i*2.39996,H=(i+.5)/78,d=sqrt(1-H*H),f=between(.69,1.03);
      const xx=x+r*d*f*cos(a),yy=y+r*(.06+H*f*.85),zz=z+r*d*f*sin(a);
      const k=.33+H*.61+between(-.05,.18),q=between(.132,.269)*r;
      for(let j=0;j<4;j++){
        const dir=a+j*1.57+between(-.63,.63);
        const lx=cos(dir)*q,lz=sin(dir)*q,ly=between(.04,.71)*q;
        const v=details.vertex(xx,yy,zz,tint,.73*k);
        details.vertex(xx+.48*lx+.28*lz,yy+.52*ly+.125*q,zz+.48*lz-.28*lx,tint,k);
        details.vertex(xx+lx,yy+ly,zz+lz,tint,k*1.15);
        details.vertex(xx+.48*lx-.28*lz,yy+.52*ly+.125*q,zz+.48*lz+.28*lx,tint,k*.92);
        details.quad(v,v+1,v+2,v+3);
      }
    }
    shadow(x,y+.013,z,r*1.21,.67);
  }
  function garden(x,z,size=1){
    const palette=pick([[0x873d25,0xbb682c,0x9d4528],[0x526432,0x6a732e,0x606835],
      [0x8c5934,0xaa6a32,0x6e6131]]);
    for(let i=0;i<6;i++){
      const a=i*2.39996,r=size*sqrt(i)*.53;
      const xx=x+cos(a)*r,zz=z+sin(a)*r;
      const y=ground(xx,zz);
      if(i<3)shrub(xx,y,zz,between(.56,.92)*size,pick(palette));
      else {
        const h=between(.45,.73)*size;
        tuft(details,xx,y-.016,zz,h);shadow(xx,y+.014,zz,h*.65,.53);
      }
    }
  }
  for(const [x,z,h] of [[111,61,1.06],[116,62,.94],[110.1,60.8,.91],[123,62,1.03],
      [127,61,1.12],[102.9,53.7,.91],[93.1,51.2,1.09],[93.8,54.7,1.1],[94.4,56.8,1.07],
      [144.9,47.9,1.02],[144.6,45,.86],[121.8,13.5,1.14],[122,10,.91],[116.1,8.6,1],
      [114,4,1.21],[129,10,1.15],[136.6,4,1.23],[144,31,.91],[148,31,.83],
      [84.9,46.7,.92],[81.1,45.2,.78],[78.7,44.7,.91],[97.1,44.3,.7]])garden(x,z,h);
  for(const side of [-1,1]){
    for(const start of [23.4,33.6,44,59.5,73.1]){
      for(let j=0;j<4;j++){
        const [x,z]=brook(start+j*.67,side*between(6.1,6.69)+.25);
        const y=ground(x,z);
        tuft(details,x,y-.021,z,between(.57,1.13));
        shadow(x,y+.012,z,.58,.5);
      }
    }
  }
  // Locate Roth Pond by geography rather than polygon ordering or array index.
  const pond=(D.water||[]).find(p=>p.some(([x,z])=>x>-98&&x< -84&&z>322&&z<344));
  if(pond){
    const line=pond.concat([pond[0]]);
    const level=D.siteSurvey.pond;
    // Sample the eastern edge at irregular intervals. Individual clumps cross
    // the shallow edge, with open water left between patches.
    for(const [center,count] of [[320,6],[325,5],[328.2,9],[332.3,11],[338.6,8],[341.9,10],
        [347,8],[351.2,11],[357.6,8],[363,7],[370.1,6],[379.8,9],[389.2,8]]){
      for(let k=0;k<count;k++){
        const zz=center+between(-1.37,1.37);
        let edge=-Infinity;
        for(let j=1;j<line.length;j++){
          const [x1,z1]=line[j-1],[x2,z2]=line[j];
          if((z1>zz)!=(z2>zz))edge=Math.max(edge,x1+(x2-x1)*(zz-z1)/(z2-z1));
        }
        if(!Number.isFinite(edge))continue;
        const xx=edge+between(-.39,.44),y=Math.min(level,ground(xx,zz));
        tuft(shore,xx,y-.012,zz,between(.51,1.17),true);
      }
    }
  }
  if(!location.search.includes('model')){
    const a=Math.atan2(50.5,69.5);
    for(const side of [-1,1])for(let j=0;j<4;j++)for(let i=0;i<9;i++){
      const u=44+j*8.7-2.36+i*.59,w=side*5.82+.19;
      const [x,z]=D.fromBrook(u,w);
      shrub(x,ground(x,z),z,between(.71,1.01),[0x98a345,0x768933,0xab3c24,0xc29234][j]);
      shrub(x+.08,ground(x,z)-.03,z+side*.14,between(.55,.69),[0x7a8426,0x747931,0x923c21,0xb48429][j]);
    }
  }
  // Baked contact gradients supplement the scene's wide-area shadow map.
  const contact=shades.geometry(),intensity=contact.attributes.color;
  const rgba=[];
  for(let i=0;i<intensity.count;i++)rgba.push(0.024,0.012,0.007,intensity.getX(i));
  contact.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  const shade=new T.Mesh(contact,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
  shade.material.name='Soft contact';shade.material.forceSinglePass=true;
  shade.name='Leaf litter and underplanting • ambient contact';shade.renderOrder=-1;root.add(shade);
  fallen.finish('Plaza, brook and terraces • fallen maple leaves',leafMat,false);
  details.finish('Underplanting • bunch grasses, shrubs and acorns',plantMat);
  shore.finish('Roth Pond • east bank grasses',plantMat);
  return {update,root};
}
