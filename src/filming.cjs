const fs=require('fs');
module.exports=async(p,args)=>{
 await p.addScriptTag({path:'film.js'});await p.addScriptTag({path:'direction.js'});
 const points=fs.readFileSync('lidar/returns.bin');

 await p.evaluate(n=>{window.pts=new Uint8Array(n)},points.length);
 for(let i=0;i<points.length;i+=2097152)await p.evaluate(([i,str])=>pts.set(Uint8Array.fromBase64(str),i),[i,points.subarray(i,i+2097152).toString('base64')]);
 const vertical=args.includes('vertical'),preview=args.includes('preview'),uhd=args.includes('uhd'),prefix=vertical?'vertical':uhd?'master':'film';
 await p.evaluate(([v,s,u])=>filmInit(v,s,u),[vertical,preview?.9:uhd?1:1.34,uhd]);
 if(args.includes('plate')){
  fs.mkdirSync('gallery',{recursive:true});
  for(let n of [5,2,3,1]){
   let raw=await p.evaluate(n=>{
    exposureFrame(3.65);stage(n,1);renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(fx,camfx);ctx.drawImage(canvas3,0,0,W,H);return finalFrame.toDataURL('image/jpeg',.966).split(',')[1]
    },n);
   fs.writeFileSync('gallery/phase'+n+'.jpg',Buffer.from(raw,'base64'))
  }return
 }
 if(preview){
 for(let t of args.includes('edges')?[24.95,25.01,27.46,27.51,29.96,30.01,32.46,32.51,34.95,39.95,40.01,42.45,42.51,44.96,45.01,49.95,50.01,51,52.458,52.51,54.96]:args.includes('all')?[1.5,6,11,16,21,26,31,36,41,46,51,56,4,9,14,19,24,29,34,39,44,49,54,59]:[1.5,4,7,12,16,19.9,22,26,28.5,31.5,34,37,41,44,47,51,54,57]){
 let b=await p.evaluate(t=>{frame(t);let cv=document.createElement('canvas');cv.width=portrait?405:864;cv.height=portrait?720:486;cv.getContext('2d').drawImage(finalFrame,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.94).split(',')[1]},t);
 fs.writeFileSync(prefix+t+'.jpg',Buffer.from(b,'base64'))
 }return}
 await p.evaluate(async()=>{
 let config={codec:W>2000?'avc1.640034':'avc1.64002a',width:W,height:H,bitrate:W>2000?65000000:26500000,framerate:24,latencyMode:'quality',avc:{format:'annexb'}};
 console.log('video config',JSON.stringify(await VideoEncoder.isConfigSupported(config)));
 window.parts=[];window.fail='';
 window.enc=new VideoEncoder({output:chunk=>{let a=new Uint8Array(chunk.byteLength);chunk.copyTo(a);parts.push(a)},error:e=>{window.fail=e.message}});enc.configure(config)
 });
 let f=fs.openSync(prefix+'.h264','w'),start=Date.now();
 for(let i=0;i<1440;i+=24){
 let b=await p.evaluate(async(i)=>{
 for(let j=i;j<i+24;j++){
  frame(j/24);
  let a=new VideoFrame(finalFrame,{timestamp:Math.round(j*1e6/24),duration:41667});enc.encode(a,{keyFrame:j%120==0});a.close();
  if(fail)throw Error(fail);
 }
 await enc.flush();let buf=new Uint8Array(parts.reduce((s,a)=>s+a.length,0)),start=0;for(let a of parts){buf.set(a,start);start+=a.length}parts.length=0;return buf.toBase64()
 },i);
 fs.writeSync(f,Buffer.from(b,'base64'));
 if(i%120==0)console.log('frames',i+24,'seconds',(Date.now()-start)/1000)
 }
 fs.closeSync(f);console.log('complete',(Date.now()-start)/1000)
}
