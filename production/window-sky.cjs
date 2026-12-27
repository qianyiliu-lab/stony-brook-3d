// Each facade keeps its original planar return. Only the part of that
// projection open to the sky receives live clouds. Two clear alphas
// distinguish gaps from alpha-tested surfaces, including tree canopies.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const run=require('./browser.cjs');
run(async({b,out,base,errors})=>{
 const p=await b.newPage({viewport:{width:1440,height:920},deviceScaleFactor:1});
 await p.addInitScript(()=>{
   window.mattes=[];
   window.timing=phase=>{
     if(phase!=='materials')return;
     const draw=renderer.render;
     renderer.render=function(world,cam){
       const dest=renderer.getRenderTarget();
       if(dest&&world===scene&&dest.width===1536&&dest.height===960&&cam.fov===106&&mattes.length<4){
         const {width:w,height:h}=dest;
         const alpha=renderer.getClearAlpha(),color=renderer.getClearColor(new T.Color());
         const old=sky.visible,background=scene.background;
         const mask=k=>{
           const bytes=new Uint8Array(w*h*4);
           renderer.setClearColor(0,k);draw.call(renderer,world,cam);
           renderer.readRenderTargetPixels(dest,0,0,w,h,bytes);return bytes
         };
         try{
           sky.visible=false;scene.background=null;
           const a=mask(1),b=mask(0);
           const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
           const c=canvas.getContext('2d'),gray=c.createImageData(w,h);
           for(let y=0;y<h;y++)for(let x=0;x<w;x++){
             const j=4*(y*w+x),i=4*((h-1-y)*w+x)+3;
             gray.data[j]=gray.data[j+1]=gray.data[j+2]=a[i]-b[i];gray.data[j+3]=255
           }
           c.putImageData(gray,0,0);
           mattes.push({pos:cam.position.toArray(),data:canvas.toDataURL('image/png').split(',')[1]})
         }finally{
           sky.visible=old;scene.background=background;renderer.setClearColor(color,alpha)
         }
       }
       return draw.call(this,world,cam)
     }
   }
 });
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.goto(base+'hd.html?render&lang=en&probe');
 await p.waitForFunction(()=>window.ready,null,{timeout:150000});
 const result=await p.evaluate(()=>mattes);
 if(errors.length)throw Error(errors[0]);
 if(result.length!==4)throw Error('Unexpected number of glass captures '+result.length);
 const layers=[];
 for(const [i,{data,pos}]of result.entries()){
   const img=sharp(Buffer.from(data,'base64')).greyscale().resize(768,480);
   const input=await img.png().toBuffer();
   const stats=await sharp(input).stats(),v=stats.channels[0];
   if(v.max!==255||v.min!==0||v.mean<4||v.mean>164)throw Error('Check the glass camera '+i);
   layers.push({input,left:i%2*768,top:Math.floor(i/2)*480});
   console.log(i,pos.map(x=>+x.toFixed(2)).join(' '),Math.round(v.mean*100/255)+'% sky')
 }
 const bytes=await sharp({create:{width:1536,height:960,channels:3,background:'#000'}})
   .composite(layers).webp({lossless:true,effort:5}).toBuffer();
 fs.writeFileSync(path.join(out,'open-sky.webp'),bytes);
 console.log('atlas',bytes.length);
 await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
