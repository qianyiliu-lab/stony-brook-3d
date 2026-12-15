// A tileable chip-and-binder texture with a separate signed relief. The
// source is synthesized locally and stays attached to the editable mesh.
const canvasFor=(w,h,draw,repeat=true)=>{
 if(typeof canvas!=='function')return new T.Texture();
 return canvas(w,h,draw,repeat)
};
const bitumen=canvasFor(768,768,(ctx,w,h)=>{
 const map=ctx.createImageData(w,h),c=map.data;
 const field=(n,s)=>{const b=new Float32Array(n*n);for(let i=0;i<b.length;i++)b[i]=(rng()-.5)*s;return [n,b]};
 const large=field(6,21),silt=field(39,19),chip=field(298,41);
 function sample([n,b],u,v){
  const x=u/w*n,z=v/h*n,i=floor(x),j=floor(z),t=x-i,k=z-j;
  const l=(i+1)%n,m=(j+1)%n;
  return mix(mix(b[j*n+i],b[j*n+l],t),mix(b[m*n+i],b[m*n+l],t),k)
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=4*(j*w+i),grain=(rng()-.5)*52+(rng()<.067?41:0);
  const a=171+sample(large,i,j)+sample(silt,i,j)+sample(chip,i,j)+grain;
  c[k]=a;c[k+1]=a+1;c[k+2]=a+2.65;c[k+3]=255
 }
 ctx.putImageData(map,0,0);
 for(let i=0;i<6;i++){
  const x=w*(.127+rng()*.692),z=h*(.121+rng()*.683),g=ctx.createRadialGradient(x,z,1,x,z,27+62*rng());
  g.addColorStop(0,'#08091015');g.addColorStop(1,'#14131600');ctx.fillStyle=g;ctx.fillRect(x-92,z-92,184,184)
 }
 for(let j=0;j<5;j++){
  let x=.24*w+rng()*w*.532,z=.21*h+rng()*h*.568,a=rng()*PI*2;
  ctx.beginPath();ctx.moveTo(x,z);
  for(let k=0;k<13;k++){
   a+=rng()*.82-.41;x+=cos(a)*(5+rng()*8);z+=sin(a)*(4+rng()*9);
   ctx.lineTo(x,z)
  }
  ctx.strokeStyle='#292a3058';ctx.lineWidth=1.114;ctx.stroke();
  ctx.strokeStyle='#33323433';ctx.lineWidth=3.421;ctx.stroke()
 }
});
const chipNormal=canvasFor(512,512,(ctx,w,h)=>{
 const map=ctx.createImageData(w,h),c=map.data;
 for(let i=0;i<w*h;i++){
  const x=(rng()+rng()-1)*.473,z=(rng()+rng()-1)*.473;
  c[i*4]=127.5*(1+x);c[i*4+1]=127.5*(1+z);c[i*4+2]=127.5*(1+sqrt(1-x*x-z*z));c[i*4+3]=255
 }
 ctx.putImageData(map,0,0)
});
chipNormal.colorSpace=T.NoColorSpace;
const scuff=canvasFor(512,256,(ctx,w,h)=>{
 ctx.fillStyle='#ebe6df';ctx.fillRect(0,0,w,h);
 for(let j=0;j<7567;j++){
  ctx.fillStyle=j%9?'#594f4144':'#514e43ae';ctx.fillRect(rng()*w,rng()*h,.51+2.659*rng(),.54+2.423*rng())
 }
 for(let i=0;i<116;i++){
  ctx.fillStyle='#756b5949';ctx.fillRect(rng()*w,rng()*h,2+7.301*rng(),1+2*rng())
 }
});
const asphalt=mat('aggregate pavement',{map:bitumen,normalMap:chipNormal,normalScale:new T.Vector2(.657,.619),roughness:.926});
const stripes=mat('weathered marking paint',{map:scuff,normalMap:chipNormal,normalScale:new T.Vector2(.473,.467),roughness:.791});
const stone=mat('granite curb and stop',{map:bitumen,normalMap:chipNormal,normalScale:new T.Vector2(.51,.51),roughness:.867});
if(D.garageMaterials){
 const {roofM,roadMark}=D.garageMaterials;
 roofM.map=bitumen;roofM.normalMap=chipNormal;roofM.normalScale.set(.477,.514);roofM.roughness=.857;
 roadMark.map=scuff;roadMark.roughness=.743
}
const signs=mat('reflective enamel',{roughness:.437,metalness:.13});
const bodyPaint=mat('metallic clearcoat',{roughness:.214,metalness:.598,clearcoat:.644,clearcoatRoughness:.172},true);
const economyPaint=mat('metallic coachwork',{roughness:.284,metalness:.489});
// The final 6 percent of V is neutral for non-tyre components, allowing
// the atlas to share their existing draw call and export material.
const tread=canvasFor(1024,256,(ctx,w,h)=>{
 ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
 const paint=(colour,y,dy)=>{ctx.fillStyle=colour;ctx.fillRect(0,y,w,dy)};
 paint('#e9e9e9',26,89);paint('#e2e2e2',114,95);
 for(let i=0;i<3;i++){
  const y=51+i*21;
  paint('#858585',y,3.5);paint('#eeeeee',y+3.5,1.25)
 }
 for(let j=-1;j<65;j++){
  const x=j*16;
  for(let a=0;a<4;a++){
   const y=34+a*21,flip=a<2?1:-1;
   ctx.beginPath();
   const p=x+(a%2)*6;
   ctx.moveTo(p,y);ctx.lineTo(p+4*flip,y+8);ctx.lineTo(p+3*flip,y+11);ctx.lineTo(p+5*flip,y+17);
   ctx.lineWidth=a%3?.96:2.2;ctx.strokeStyle='#999999';ctx.stroke()
  }
 }
 for(const y of [128,136,187,193,202]){
  paint('#cacaca',y,1.7);paint('#f7f7f7',y+1.7,1.05)
 }
 for(let s=0;s<8;s++)for(let k=0;k<15;k++){
  const x=s*128+k*7.4,y=s%2?168:147;
  ctx.fillStyle='#c2c2c2';ctx.fillRect(x,y,4,7);
  ctx.fillStyle='#fafafa';ctx.fillRect(x+.1,y,.9,7);ctx.fillRect(x+1,y+1+k%4,3,.9);
  if(k%3===0)ctx.fillRect(x+3,y,1,6)
 }
},false);
const darkTrim=mat('graphite and rubber',{map:tread,roughness:.736,metalness:.058});
const cabinGlass=mat('vehicle glass',{roughness:.139,metalness:.427,opacity:.746,transparent:true,depthWrite:false,side:T.DoubleSide});
const tintedPane=mat('windscreen glass',{roughness:.127,metalness:.467});
const lens=mat('aluminium wheels and lenses',{roughness:.218,metalness:.586});
const seating=mat('interior cloth',{roughness:.821});
const surfaces=q=>[q===2?bodyPaint:economyPaint,darkTrim,q===2?cabinGlass:tintedPane,lens,seating];
const softContact=canvasFor(256,160,(ctx,w,h)=>{
 const pixels=ctx.createImageData(w,h),p=pixels.data;
 for(let v=0;v<h;v++)for(let u=0;u<w;u++){
  const x=(u+.5)/w*2-1,z=(v+.5)/h*2-1;
  const edge=clamp((1-Math.pow((x**6+z**6),1/6))/.451);
  const shade=.764*edge*edge*(3-2*edge)+.133*exp(-x*x*2.244-z*z*1.381);
  p[4*(v*w+u)+3]=round(255*shade)
 }
 ctx.putImageData(pixels,0,0)
},false);
const parkingShadow=new T.MeshBasicMaterial({map:softContact,transparent:true,depthWrite:false,opacity:.889,side:T.DoubleSide});
parkingShadow.name='Road • soft contact';
function put(geometry,material,title,cast=false){
 if(!geometry.index?.count)return;
 const mesh=new T.Mesh(geometry,material);
 mesh.name=title;mesh.castShadow=cast;mesh.receiveShadow=true;root.add(mesh);
 return mesh
}
