// Strip-poured concrete with vertical timber grain, form-tie cones and a
// low-amplitude tangent-space normal. UV repeat is 2.672 m on both axes.
const boardMap=canvas(768,768,(ctx,w,h)=>{
 ctx.fillStyle='#baae9b';ctx.fillRect(0,0,w,h);
 for(let i=0;i<6;i++){
  let x=i*w/6,dx=w/6,tone=rand()*.119-.063;
  ctx.fillStyle=tone<0?'rgba(52,42,28,'+(-tone)+')':'rgba(254,239,227,'+tone+')';
  ctx.fillRect(x,0,dx,h);
  for(let k=0;k<181;k++){
   let y=rand()*(h*1.13),a=x+rand()*dx,b=a+rand()*2-1,e=17+rand()*270;
   ctx.lineWidth=.39+rand()*1.24;
   ctx.beginPath();ctx.moveTo(a,y);ctx.bezierCurveTo(b+rand()*5,y-e*.3,b-2*rand(),y-e*.71,a,y-e);
   ctx.strokeStyle=k%4?'rgba(42,36,24,'+rand()*.105+')':'rgba(255,247,225,'+rand()*.164+')';ctx.stroke()
  }
  ctx.fillStyle='#514332dd';ctx.fillRect(x,0,2.82,h);
  ctx.fillStyle='#ffefd89f';ctx.fillRect(x+2.82,0,1.83,h);
  if(i%2)for(let y of [h*.114,h*.412,h*.676,h*.881]){
   let u=x+dx*.5;
   ctx.fillStyle='#f7debd';ctx.beginPath();ctx.arc(u,y+1.22,3.146,0,2*PI);ctx.fill();
   ctx.fillStyle='#736552';ctx.beginPath();ctx.arc(u,y,3.04,0,2*PI);ctx.fill();
   ctx.fillStyle='#403528';ctx.beginPath();ctx.arc(u-.6,y-.81,1.691,0,2*PI);ctx.fill()
  }
 }
 for(let k=0;k<196;k++){
  let x=w*rand(),d=(.05+rand()**3*.83)*h;
  let g=ctx.createLinearGradient(x,0,x,d);g.addColorStop(0,'rgba(66,52,28,'+rand()*.127+')');g.addColorStop(1,'#41331b00');
  ctx.fillStyle=g;ctx.fillRect(x,0,.76+9*rand()**2,d)
 }
 for(let k=0;k<13830;k++){
  ctx.fillStyle=k%5?'rgba(57,47,40,'+.36*rand()+')':'rgba(255,243,220,.32)';
  ctx.fillRect(rand()*w,rand()*h,rand()*1.87,rand()*1.51)
 }
});
const normal=canvas(768,768,(ctx,w,h)=>{
 const bytes=boardMap.image.getContext('2d').getImageData(0,0,w,h).data;
 const pix=ctx.createImageData(w,h),dst=pix.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const ix=4*(x+y*w);
  dst[ix]=128+.635*(bytes[(x?ix-4:ix+4*(w-1))]-bytes[x===w-1?ix-4*(w-1):ix+4]);
  dst[ix+1]=128+.635*(bytes[y===h-1?ix-4*w*(h-1):ix+4*w]-bytes[y?ix-4*w:ix+4*w*(h-1)]);
  dst[ix+2]=255;dst[ix+3]=255
 }
 ctx.putImageData(pix,0,0)
});
normal.colorSpace=T.NoColorSpace;
const boards=std('cast concrete formwork',{map:boardMap,normalMap:normal,normalScale:new T.Vector2(.67,.67),roughness:.797});
const pleats=std('folded sheers',{map:canvas(512,512,(ctx,w,h)=>{
 for(let i=0;i<w;i++){
  const p=(i+.93*sin(i*.136))*.31907,
   f=.723+.116*sin(p)+.083*cos(p*.61)+.066*sin(p*2.04)+.022*rand(),d=floor(f*255);
  ctx.fillStyle='rgb('+d+','+d+','+d+')';ctx.fillRect(i,0,1,h)
 }
 const shade=ctx.createLinearGradient(0,0,0,h);
 for(const [i,a] of [[0,.44],[.061,.09],[.157,0],[.431,.04],[.917,.018],[1,.38]])shade.addColorStop(i,'rgba(44,34,30,'+a+')');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 for(let j=0;j<h;j+=4){ctx.fillStyle='rgba(30,34,36,.087)';ctx.fillRect(0,j,w,1)}
})});
const fins=std('condenser fins',{metalness:.22,map:canvas(256,128,(ctx,w,h)=>{
 ctx.fillStyle='#474d4d';ctx.fillRect(0,0,w,h);
 for(let y=1;y<h;y+=4){
  ctx.fillStyle='#a7ada7';ctx.fillRect(0,y,w,1);ctx.fillStyle='#202226';ctx.fillRect(0,y+1,w,1)
 }
 for(let x=0;x<w;x+=10){ctx.fillStyle='#c9cbbe99';ctx.fillRect(x,0,1,h)}
 for(let x=0;x<w;x+=64){ctx.fillStyle='#a6aca0';ctx.fillRect(x,0,3,h);ctx.fillStyle='#0f151e9f';ctx.fillRect(x+3,0,3,h)}
 for(let y=42;y<h;y+=43){ctx.fillStyle='#bdc2c4';ctx.fillRect(0,y,w,2)}
 for(let y=0;y<81;y++){
  ctx.fillStyle='#56443d90';ctx.fillRect(w*rand(),h*rand(),.75,rand()*29)
 }
},false)});
const damp=std('weather tracks',{transparent:true,opacity:.619,depthWrite:false,side:T.DoubleSide,map:canvas(512,512,(ctx,w,h)=>{
 for(let j=0;j<163;j++){
  let x=w*rand(),d=(.117+.87*rand()**2)*h;
  let g=ctx.createLinearGradient(x,0,x,d);g.addColorStop(0,'rgba(44,31,14,'+rand()*.48+')');g.addColorStop(1,'#261a0900');
  ctx.fillStyle=g;ctx.fillRect(x,0,.86+11*rand()**3,d)
 }
 for(let j=0;j<6048;j++){
  ctx.fillStyle='rgba(47,33,19,'+rand()*.54+')';
  ctx.fillRect(w*rand(),h*rand()**3,rand()*3.37+.4,rand()*2.94+.3)
 }
})});
const signs=new Map();
function sign(f,s,u,h,z,w,d,style='red'){
 const key=style+s;
 if(!signs.has(key)){
  let map=canvas(1024,128,(ctx,W,H)=>{
   let dark=style==='red',gr=ctx.createLinearGradient(0,0,0,H);
   gr.addColorStop(0,dark?'#a81437':'#372f2b');gr.addColorStop(.72,dark?'#b1173a':'#343332');gr.addColorStop(1,dark?'#91172b':'#151415');
   ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);
   ctx.font=(dark?'normal':'bold')+' '+(s.length>18?64:78)+'px Arial';
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.shadowColor='#150907cc';ctx.shadowBlur=3;ctx.shadowOffsetX=1;ctx.shadowOffsetY=5;
   ctx.fillStyle='#f5eddb';ctx.fillText(s,W*.5,H*.51,W*.805)
  },false);
  const m=std('wayfinding '+s,{map,emissiveMap:map,emissive:0xffe2cd,emissiveIntensity:.208,roughness:.56});
  signs.set(key,m)
 }
 f.B(steel,0x3a3031,u,h,z-.061,w+.056,d+.062,.115);
 f.decal(signs.get(key),0xffffff,u-w/2,u+w/2,h-d/2,h+d/2,z+.002)
}
