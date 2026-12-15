// Fine grain and the dark line of the bedding between the pavers are
// independent of the mesh resolution, which follows the sloping ground.
function reliefMap(src,density){
 const {width:w,height:h}=src.image||{};
 if(!w)return null;
 const px=src.image.getContext('2d').getImageData(0,0,w,h).data;
 const result=canvas(w,h,(ctx)=>{
  const pix=ctx.createImageData(w,h),dst=pix.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let i=4*(y*w+x);
   dst[i]=128+density*(px[x?i-4:i+4*w-4]-px[x===w-1?i+4-4*w:i+4]);
   dst[i+1]=128+density*(px[y===h-1?i+4*w-h*w*4:i+4*w]-px[y?i-4*w:i+h*w*4-4*w]);
   dst[i+2]=255;dst[i+3]=255
  }
  ctx.putImageData(pix,0,0)
 });
 result.colorSpace=T.NoColorSpace;
 return result
}
const districtMap=canvas(512,512,(ctx,w,h)=>{
 ctx.fillStyle='#665b53';ctx.fillRect(0,0,w,h);
 for(let j=-1;j<=11;j++)for(let k=-1;k<=10;k++){
  const px=w*j/10,py=h*(k+.5*(j%2))/9;
  const v=168+floor(23*rand());
  ctx.beginPath();
  for(let i=0;i<6;i++)ctx.lineTo(px+(w/15-.912)*cos(i*PI/3),py+(.06419*h-.796)*sin(i*PI/3));
  ctx.closePath();
  ctx.fillStyle='rgb('+v+','+(v+1)+','+(v-1+floor(5*rand()))+')';
  ctx.fill();ctx.lineWidth=.852;ctx.strokeStyle='#b0aea7';ctx.stroke()
 }
 for(let i=0;i<7967;i++){
  ctx.fillStyle=rand()<.42?'#fff8e426':'#513e302e';ctx.fillRect(rand()*w,rand()*h,.942+rand(),1.33)
 }
});
const district=std('limestone hexagonal paving',{map:districtMap,normalMap:reliefMap(districtMap,.998),normalScale:new T.Vector2(.593,.593),roughness:.821});
const band=std('radial brick courses',{roughness:.752});
const walkColor=[0x816050,0x875e50,0x966855,0x8f6557,0x966657,0x976655];
function walk(f,x,l,r,v0,v1,h,landing=.623){
 const ground=(u,v)=>{
  const a=min(1,max(0,(v-v0-landing)/1.91)),y=f.at(u,v)+.055;
  return max(y,h*(1-a)+a*y)
 };
 const N=max(3,round((v1-v0)/.567)),M=max(3,round((r-l)/.629));
 const b=R.part(district),off=b.p.length/3;
 for(let i=0;i<=M;i++)for(let k=0;k<=N;k++){
  const u=x+l+(r-l)*i/M,v=v0+(v1-v0)*k/N,y=ground(u,v);
  const shade=.732+.258*min(1,abs(v-v0)*.451);
  R.pt(b,...f.p(u,y,v),0,1,0,0xf7f7f6,u/2.356,-v/2.448,shade);
  if(k<N&&i<M){
   let a=off+i*(N+1)+k;
   b.i.push(a,a+1,a+N+2,a,a+N+2,a+N+1)
  }
 }
 return ground
}
function stripe(f,g,x,v,V,w){
 const n=round((V-v)/.228);
 const pos=(i,j)=>{
  let a=x+w*i*.5,b=v+(V-v)*j/n;
  return [a,g(a,b)+.014,b]
 };
 for(let j=0;j<n;j++)f.quad(band,pick(walkColor),pos(-1,j+1),pos(1,j+1),pos(1,j),pos(-1,j))
}
function radiate(f,g,u,v,r,w){
 const rows=max(1,round(w/.229));
 for(let j=0;j<rows;j++){
  let radius=r+w*(j/rows-.5);
  const n=round(radius*2*PI/.122);
  const pt=(i,b)=>{
   const a=(i+.33*(j%2))*2*PI/n;
   const x=u+(radius+b*w/rows)*cos(a),z=v+(radius+b*w/rows)*sin(a);
   return [x,g(x,z)+.021,z]
  };
  for(let i=0;i<n;i++){
   let shade=[.639,.813,.974,.958];
   f.quad(band,pick(walkColor),pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),1,[0,0],shade)
  }
 }
}
