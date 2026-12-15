// Stony Brook University, West Campus. OSM local metres (X east, Z south).
// All geometry, pavements, water and fabric textures are generated locally.
function addLandmarks(THREE, scene, D) {
  'use strict';
  const T=THREE, PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos;
  const root=new T.Group();
  root.name='Academic Mall • Landscape';
  scene.add(root);
  let seed=170123;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+rnd()*(b-a);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const anim=[];
  function group(name,x=0,y=0,z=0,yaw=0) {
    const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);return g;
  }
  function texture(w,h,draw,linear=false) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping;
    if(!linear)t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=4;return t;
  }
  function pbr(name,props={}) {
    const mat=new T.MeshStandardMaterial({roughness:.79,vertexColors:true,...props});
    mat.name=name;return mat;
  }
  const solid=pbr('Stone and timber');
  const granite=pbr('Granite • flamed face',{map:texture(384,128,(c,w,h)=>{
    const im=c.createImageData(w,h),px=im.data;
    for(let i=0;i<px.length;i+=4){
      // This texture uses its own deterministic coordinate sequence.
      const q=Math.sin(i*9.1993+Math.floor(i/32)*.013)*8284.218;
      const n=q-Math.floor(q);
      const lum=n<.06?110+n*900:197+n*58;
      px[i]=lum;px[i+1]=lum;px[i+2]=lum;px[i+3]=255;
    }
    c.putImageData(im,0,0);
  })});
  const metal=pbr('Anodized aluminium',{roughness:.38,metalness:.38});
  const light=pbr('Opal diffuser',{emissive:0xffd598,emissiveIntensity:.1,roughness:.4});
  D.waterworks=worksOfWater(T,D);
  granite.map=D.waterworks.stone.map;granite.normalMap=D.waterworks.stone.normalMap;
  granite.normalScale.set(.934,.934);
  const flags=pbr('Scarlet banners',{roughness:.96,map:texture(256,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#9d0017');g.addColorStop(.5,'#df1233');g.addColorStop(1,'#970727');
    c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff4e4';c.textAlign='center';
    c.font='600 39px Georgia,serif';c.fillText('Stony',128,206);c.fillText('Brook',128,247);
    c.fillRect(56,267,144,2);c.font='bold 18px Arial,sans-serif';c.fillText('U N I V E R S I T Y',128,302);
    c.fillRect(0,5,w,2);c.fillRect(0,h-7,w,2);
  })});
  // Compact each local group into one indexed draw per material. Vertex tints
  // preserve slight block-to-block variation without duplicating materials.
  const batches=new Map();
  const transform=new T.Matrix4(),rot=new T.Quaternion(),normal=new T.Matrix3(),vec=v();
  const cube=new T.BoxGeometry(1,1,1), orb=new T.SphereGeometry(1,10,8);
  function push(g,geo,m,col,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0){
    if(!batches.has(g))batches.set(g,new Map());
    const slots=batches.get(g);
    if(!slots.has(m))slots.set(m,{p:[],n:[],c:[],u:[],i:[]});
    const b=slots.get(m),start=b.p.length/3;
    const {position:p,normal:n,uv:u}=geo.attributes;
    const tint=new T.Color(col);
    rot.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    transform.compose(v(x,y,z),rot,v(sx,sy,sz));normal.getNormalMatrix(transform);
    for(let j=0;j<p.count;j++){
      vec.fromBufferAttribute(p,j).applyMatrix4(transform);
      b.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(n,j).applyNormalMatrix(normal);
      b.n.push(vec.x,vec.y,vec.z);b.c.push(tint.r,tint.g,tint.b);
      b.u.push(u.getX(j),u.getY(j));
    }
    const idx=geo.index;
    if(idx){for(let j=0;j<idx.count;j++)b.i.push(idx.getX(j)+start);}
    else{for(let j=0;j<p.count;j++)b.i.push(j+start);}
  }
  function box(g,x,y,z,w,h,d,color,m=solid,yaw=0){push(g,cube,m,color,x,y,z,w,h,d,yaw)}
  function ell(g,x,y,z,w,h,d,color,m=solid,yaw=0,roll=0){push(g,orb,m,color,x,y,z,w,h,d,yaw,0,roll)}
  function cyl(g,x,y,z,r1,r2,h,col,m=solid,n=16) {
    push(g,new T.CylinderGeometry(r1,r2,h,n),m,col,x,y,z);
  }
  function tube(g,pts,radius,color,m=metal,steps=12,sides=7) {
    const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)));
    push(g,new T.TubeGeometry(path,steps,radius,sides,false),m,color);
  }
  function disk(g,x,y,z,r,m,col=0xffffff,inner=0,end=TAU,start=0){
    const geo=inner?new T.RingGeometry(inner,r,120,1,start,end):new T.CircleGeometry(r,120);
    push(g,geo,m,col,x,y,z,1,1,1,0,-PI/2);
  }
  function band(g,r,top,bottom,width,blocks,color,gap=.014,offset=0,sweep=TAU) {
    const step=sweep/blocks;
    const shape=[[r-width,bottom],[r,bottom],[r,top-.013],[r-.012,top],[r-width+.01,top],[r-width,top-.01],[r-width,bottom]].map(q=>new T.Vector2(...q));
    const wedge=new T.LatheGeometry(shape,Math.max(1,Math.ceil(110*step/TAU)),0,step-gap/r);
    for(let i=0;i<blocks;i++)push(g,wedge,granite,new T.Color(color).multiplyScalar(range(1.03,1.20)),0,0,0,1,1,1,i*step+offset);
  }
  // Interlocking hex pavers and radially laid brick rings. The texture is
  // generated at construction time so no raster map requests are made.
  function plaza(g,r,small=false){
    const size=small?1024:2048;
    const map=texture(size,size,(c,w,h)=>{
      const k=w/(2*r);
      c.translate(w/2,h/2);c.fillStyle='#8e8981';c.fillRect(-w/2,-h/2,w,h);
      const rad=k*.156,dx=1.5*rad,dz=1.73205*rad;
      for(let i=-Math.ceil(w/2/dx)-1;i<w/2/dx+1;i++)for(let j=-Math.ceil(h/2/dz)-1;j<h/2/dz+1;j++){
        const x=dx*i,y=dz*(j+.5*(i%2));
        if(x*x+y*y>(r*k+2*rad)**2)continue;
        const p=range(170,191)|0;c.fillStyle='rgb('+p+','+(p+1)+','+(p+1)+')';
        c.beginPath();
        for(let n=0;n<6;n++)c.lineTo(x+(rad-.43)*cos(n*PI/3),y+(rad-.43)*sin(n*PI/3));
        c.closePath();c.fill();
      }
      function stripe(radius,thickness) {
        const rows=Math.max(1,Math.round(thickness/.13));
        for(let row=0;row<rows;row++){
          const d=(radius+thickness*((row+.5)/rows-.5))*k;
          const count=Math.floor(TAU*d/(.24*k));
          const start=row%2?PI/count:0;
          c.lineWidth=k*thickness/rows;
          c.strokeStyle='#724c42';c.beginPath();c.arc(0,0,d,0,TAU);c.stroke();c.lineWidth-=.72;
          for(let b=0;b<count;b++){
            const n=range(-11,12)|0;c.strokeStyle='rgb('+(145+n)+','+(86+n)+','+(70+n)+')';
            c.beginPath();c.arc(0,0,d,start+b*TAU/count,start+(b+.94)*TAU/count);c.stroke();
          }
        }
      }
      const rs=small?[5.58,9.23]:[5.26,8.10,11.48,14.74,18.18];
      for(let i=0;i<rs.length;i++)stripe(rs[i],i===1?.43:.29);
      const rim=small?5.33:5.04;
      const shade=c.createRadialGradient(0,0,k*rim,0,0,k*(rim+.85));
      shade.addColorStop(0,'rgba(27,22,17,.37)');shade.addColorStop(.32,'rgba(45,39,33,.11)');shade.addColorStop(1,'rgba(45,39,33,0)');
      c.fillStyle=shade;c.fillRect(-w/2,-h/2,w,h);
      const pixels=c.getImageData(0,0,w,h),data=pixels.data;
      for(let i=0;i<data.length;i+=4){const n=range(-8,8);data[i]+=n;data[i+1]+=n;data[i+2]+=n}
      c.putImageData(pixels,0,0);
    });
    disk(g,0,.096,0,r,pbr('Plaza • hexagonal pavers',{map}));
  }
  function lamp(g,x,z,dir,flag=true,h=.10){
    cyl(g,x,h+.13,z,.157,.168,.26,0x9a9691);
    box(g,x,h+.38,z,.165,.30,.165,0x8c9296,metal);
    cyl(g,x,h+1.92,z,.045,.057,3.22,0xcbd1d2,metal,12);
    const rim=0xc6c8c7;
    cyl(g,x,h+3.55,z,.15,.115,.22,rim,metal);
    cyl(g,x,h+3.78,z,.19,.15,.27,0xfff9ec,light);
    cyl(g,x,h+3.934,z,.34,.32,.038,rim,metal);
    cyl(g,x,h+3.992,z,.068,.33,.08,rim,metal);
    cyl(g,x,h+4.083,z,.038,.052,.105,rim,metal,10);
    if(!flag)return;
    const fx=x+cos(dir)*.355,fz=z-sin(dir)*.355;
    for(const y of [2.10,3.26])box(g,fx,h+y,fz,.74,.027,.026,rim,metal,dir);
    // Separate faces keep text readable from both approaches.
    for (const s of [-1,1]){
      const cloth=new T.PlaneGeometry(.58,1.13,9,8);
      const p=cloth.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,.004+s*.021*sin(7*p.getY(i)+s*9*p.getX(i)));
      cloth.computeVertexNormals();
      push(g,cloth,flags,0xffffff,fx,h+2.68,fz,1,1,1,dir+(s>0?0:PI));
    }
  }
  anim.push((t,n)=>{light.emissiveIntensity=.16+2.4*n});
  function fountain(g,main) {
    const r=main?5.04:5.31;

    plaza(g,main?18.56:8.76,!main);
    if(main){
      cyl(g,0,.1,0,4.858,4.858,.154,0x555554,solid,162);
      quarry(T,g,new Fabric(T,g),granite,D.waterworks.stone);
      // Preserve the banner/arcade seed independent of stone subdivision.
      for(let k=0;k<48;k++)range(1.03,1.20);
      for(let i=0;i<10;i++){
        const a=i*TAU/10-PI/2+.075;
        lamp(g,14.72*cos(a),14.72*sin(a),PI-a,i%3!==1);
      }
    } else {
      cyl(g,0,.124,0,r,r,.108,0x84715c,solid,110);
      for(let i=0;i<3;i++)band(g,r-.15*i,.305-.045*i,.15,.154,128-i*4,0xc0b5a6,.011);
      for(let i=0;i<4;i++){
        const w=.89,phase=i*PI/2+.35;
        band(g,9,.48,.09,.54,8,0xb5a99d,.026,phase,w);
        band(g,9.04,.56,.48,.65,8,0xd3c6b9,.015,phase,w);
      }
    }
    D.waterworks.bowl(g,main);
  }
  fountain(group('Academic Fountain',117.88,-.331,41.98),true);
  fountain(group('Wang Center • Terrace fountain',223.40,-3.986,-34.66),false);
  function brook() {
    const g=group('The Brook • Cascade walk',117.88,0,41.98,-D.brookAngle);
    D.waterworks.brook(g,lamp);
    // Administration wayfinding sign near the OSM artwork point.
    if(!D.adminOverride){
    const sign=group('Administration • wayfinding',161.24,D.g(161.24,29.34),29.34,Math.atan2(50.5,69.5));
    const paint=[0x1f3d89,0x228b87,0xb3303a];
    box(sign,0,.12,0,2.55,.18,1.61,0xb2a995);
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      push(sign,cube,solid,paint[i],-.57*cos(a),1.40,.57*sin(a),.37,2.68,.118,a,0,-.393);
    }
    box(sign,0,1.11,0,1.2,.32,.20,0xf3be32);
    const txt=texture(512,96,(c,w,h)=>{
      c.fillStyle='#1e7873';c.fillRect(0,0,w,h);c.fillStyle='#fff5df';c.textAlign='center';c.font='46px Georgia,serif';
      c.fillText('Administration',w*.5,h*.67);
    });
    push(sign,new T.PlaneGeometry(2.38,.404),pbr('Wayfinding • green enamel',{map:txt}),0xffffff,-.56,1.43,-.064,1,1,1,PI,0,-1.17);
    }
  }
  brook();
  const groundHeight=(x,z)=>D.floorY(x,z)-D.g(x,z);
  addStallerGrounds(T,root,D);
  addLibraryBook(T,root,D);
  seasonalEdges(T,root,D);
  for(const [g,slots] of batches)for(const [m,b] of slots){
    const geo=new T.BufferGeometry();
    for(const [name,field,size] of [['position','p',3],['normal','n',3],['color','c',3],['uv','u',2]])
      geo.setAttribute(name,new T.Float32BufferAttribute(b[field],size));
    geo.setIndex(b.i);geo.computeBoundingSphere();
    const obj=new T.Mesh(geo,m);
    obj.name=m.name;
    obj.castShadow=!m.transparent&&!m.normalMap&&m!==light;
    obj.receiveShadow=!m.transparent;
    g.add(obj);
  }
  batches.clear();
  function update(seconds=0,nightFactor=0){
    for(const fn of anim)fn(Math.max(0,seconds),nightFactor);
  }
  update();
  return {root,update,groundHeight};
}
