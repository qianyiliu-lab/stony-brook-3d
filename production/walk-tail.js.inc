// Lightweight exterior reuses the original campus footprint generator and survey heights.
const sectioned=new Map(), structureTiles=[];
for(const b of D.b){
 const key=Math.floor(b.x/220)+','+Math.floor(b.z/220);
 if(!sectioned.has(key))sectioned.set(key,[]);
 sectioned.get(key).push(b)
}
for(const [key,area] of sectioned){
 const here=group('Block '+key);
 const first=blocks.children.length,second=detail.children.length;
 for(const b of area){
 architecture(b);for(let [p,h]of b.extra)if(h-b.h>1.2)architecture(b,p,h-b.h,b.y+b.h,true);
 const xs=b.p.map(a=>a[0]),zs=b.p.map(a=>a[1]);
 b.bounds=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
}
wall.forEach((w,j)=>mesh(blocks,facade[j].name,w.geom(),facade[j]));
mesh(blocks,'Roofs',roofs.geom(),mat('Stone',0xffffff,{map:stone,vertexColors:true,side:T.DoubleSide}));
windows.forEach((w,j)=>mesh(detail,'Glazing '+j,w.geom(),wm[j],false));
 flush();
 for(const node of [...blocks.children.slice(first),...detail.children.slice(second)])here.add(node);
 for(const s of [...wall,...windows,roofs]){s.v=[];s.c=[];s.f=[];s.uv=[]}
 const [i,j]=key.split(',').map(Number);
 structureTiles.push([here,i*220+110,j*220+110])
}
for(let [x,z] of D.lamps){
 let y=g(x,z);box(street,x,y+2.2,z,.105,4.56,.105,0,0x474643,solid,pole);box(street,x,y+4.46,z,.57,.35,.57,0,0xffecb5,opal)
}
const basinGeometry=new T.CylinderGeometry(.5,.5,1,54);
const [fx,fz]=D.siteSurvey.a;
for(let [r,y,col] of [[8,.08,0x9b998c],[7.4,.2,0x5b929c],[1.5,.37,0x9b998c]])box(civic,fx,y,fz,2*r,.35,2*r,0,col,plain,basinGeometry);
for(let k=0;k<30;k++){
 let a=PI2(k),pts=[];
 function PI2(k){return k*2*Math.PI/30}
 for(let i=0;i<=8;i++){const u=i/8,r=5.5-3.95*u;pts.push(V(fx+cos(a)*r,.31+u*(1-u)*8,fz+sin(a)*r))}
 mesh(civic,'Arc',new T.TubeGeometry(new T.CatmullRomCurve3(pts),9,.032,4,false),opal)
}
flush();
const trees=canvas(512,512,(c,w,h)=>{
 const limb=(x,y,l,a,j)=>{
    let X=x+l*sin(a),Y=y-l*cos(a);
    c.lineWidth=j*j*.65+.8;c.strokeStyle=j>2?'#584339':'#635137';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    if(j>0){for(let k=-1;k<=1;k++)limb(X,Y,l*(.58+.184*rnd()),a+k*(.42+rnd()*.43)+.38*(rnd()-.5),j-1)}
    else for(let i=0;i<142;i++){
      let b=rnd()*tau,r=29*Math.sqrt(rnd()),t=Math.min(242,72+rnd()*117+Math.max(0,250-Y)*.23);
      c.fillStyle='rgb('+t+','+t+','+t*.9+')';c.fillRect(X+cos(b)*r,Y+sin(b)*r,1+rnd()*6,1+rnd()*5)
    }
 };
 limb(256,512,152,0,5)
},false);
const foliage=new T.MeshBasicMaterial({map:trees,side:T.DoubleSide,alphaTest:.44,vertexColors:true});
let grove=new Surface(),last='',groundTiles=[],tiles=[],sector=new Map();
for(const q of D.trees){
 let key=(Math.floor(q[0]/100))+','+Math.floor(q[1]/100);
 if(!sector.has(key))sector.set(key,[]);sector.get(key).push(q)
}
for(let [idx,q]of sector){
 grove=new Surface();
 for(let [x,z,h]of q){
  const y=g(x,z)-.09,a=rnd()*pi,col=pick([0xd9a448,0xbbc36b,0xe4b359,0xb89057,0xc66c39,0x71964f,0x8bb361,0xc44822]);
  for(let t of [a,a+pi*.5]){
   let u=h*.44*cos(t),v=h*.44*sin(t);
   grove.quad([x-u,y,z-v],[x+u,y,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],1,1,col)
  }
 }
 let m=mesh(flora,'Trees',grove.geom(),foliage,false);m.geometry.computeBoundingSphere();
 tiles.push([m,...idx.split(',').map(Number)])
}
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=mobile?2:4;
const earth=new T.MeshBasicMaterial({map:atlas,vertexColors:true});
for(let z=-1440;z<1440;z+=120)for(let x=-1440;x<1440;x+=120)groundTiles.push([x,z,null]);
function patch(x,z){
 let n=(Math.abs(x)<241&&Math.abs(z)<245)?(mobile?30:60):20;
 let grid=new T.PlaneGeometry(120,120,n,n);grid.rotateX(-pi/2);grid.translate(x+60,0,z+60);
 let a=grid.attributes.position,uv=grid.attributes.uv,b=[];
 for(let i=0;i<a.count;i++){
  let X=a.getX(i),Z=a.getZ(i);a.setY(i,g(X,Z));uv.setXY(i,.5+X/2880,.5-Z/2880);
  let k=clamp(.98+.08*(g(X-3,Z-3)-g(X+3,Z+3)),.51,1.23);b.push(k,k*.973,k*.88)
 }
 grid.setAttribute('color',new T.Float32BufferAttribute(b,3));return mesh(land,'Terrain',grid,earth,false)
}
const pond=new Surface();
cap(D.water[2],[],D.siteSurvey.pond+.04,0xffffff,pond);
mesh(land,'Roth Pond',pond.geom(),mat('Water',0x65929e,{roughness:.25,side:T.DoubleSide}));
const sun=new T.DirectionalLight(0xffdfae,2.35);sun.position.set(-50,66,39);
scene.add(sun,new T.HemisphereLight(0xfff7e4,0xadaebb,1.71));
scene.fog=new T.FogExp2(0xe2dbd2,.0056);scene.background=new T.Color(0xe2dbd2);
const dome=new T.Mesh(new T.SphereGeometry(385,24,12),new T.ShaderMaterial({side:T.BackSide,fog:false,
vertexShader:'varying float alt; void main(){alt=position.y/385.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'varying float alt; void main(){gl_FragColor=vec4(mix(vec3(.887,.86,.82),vec3(.25,.5,.72),smoothstep(-.014,.65,alt)),1.);}'
}));scene.add(dome);
function valid(x,z){
 if(Math.max(Math.abs(x),Math.abs(z))>1300||inside(x,z,D.water[2]))return false;
 for(let {bounds:[w,e,n,s],p,holes}of D.b)if(x>=w&&x<=e&&z>=n&&z<=s&&inside(x,z,p)&&!holes.some(a=>inside(x,z,a)))return false;
 return true
}
function update(x,z){
 dome.position.set(x,g(x,z),z);
 let key=Math.floor(x/32)+':'+Math.floor(z/32);if(last===key)return;
 last=key;
 for(let [m,k,j]of structureTiles)m.visible=hypot(x-k,z-j)<485;
 for(let [m,k,j]of tiles)m.visible=hypot(x-k*100-50,z-j*100-50)<331;
 for(let tile of groundTiles){
  let [u,v,m]=tile,visible=hypot(x-u-60,z-v-60)<490;
  if(!m&&visible)tile[2]=patch(u,v);
  if(m&&!visible){m.removeFromParent();m.geometry.dispose();tile[2]=null}
 }
}
return {scene,valid,update,g};
}
