const fs=require('fs'),path=require('path'),run=require('./browser.cjs');
run(async({b,out,base,errors})=>{
 const mobile=!!process.env.MOBILE;
 const w=+process.env.W||904,h=+process.env.H||536;
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,240));console.log('ERROR',m.text().slice(0,200))}});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,340))});
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(-130))});

 p.on("console",m=>{if(/INVALID_OPERATION|INVALID_VALUE|FRAMEBUFFER_INCOMPLETE/.test(m.text()))errors.push(m.text().slice(0,185))});
 await p.goto(base+"hd.html?render&baked&aaProof&lang=zh");await p.waitForFunction(()=>window.ready||document.querySelector('#splash>a'),undefined,{timeout:60000});
 const shots=await p.evaluate(()=>{
   const seats=campusSeats.list.map(v=>campusSeats.locationOf(D,v));
   const pics=seats.slice(0,3).map(s=>[s.id,s.eye,s.aim,s.fov]);
   pics.push(['read',[108.269,.147,-45.433],[106.931,-.167,-43.759],45]);
   return pics
 });
 for(const shot of process.env.CROSSING_ONLY?[]:shots){
   const [name]=shot;
   let result=await p.evaluate(([name,eye,aim,fov])=>{
     pose(eye,aim,fov);camera.near=.06;camera.updateProjectionMatrix();shadows(eye[0],eye[2],55);
     const gl=renderer.getContext(),w=canvas3.width,h=canvas3.height,n=w*h*4,F=()=>new Uint8Array(n);
     function sample(t=6.3){
       draw(t);const im=F();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,im);return im
     }
     function image(im){
       const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
       const p=canvas.getContext('2d'),raw=p.createImageData(w,h);
       for(let i=0;i<h;i++)raw.data.set(im.subarray(i*w*4,(i+1)*w*4),(h-1-i)*w*4);
       p.putImageData(raw,0,0);return canvas.toDataURL('image/png').split(',')[1]
     }
     displayView.invalidate();sample();displayView.invalidate();const original=sample();
     for(let i=0;i<5;i++)sample();
     const finish=sample(),still=sample(),first=sample(6.68),dynamic=sample(6.68);displayView.invalidate();
     const live=sample(6.68),reference=new Float32Array(n),res=F();
     const m=camera.projectionMatrix.elements,base=[m[8],m[9]],N=4;
     for(let v=0;v<N;v++)for(let u=0;u<N;u++){
       m[8]=base[0]+((u+.5)/N-.5)*2/w;m[9]=base[1]+((v+.5)/N-.5)*2/h;
       camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
       const pix=sample();for(let j=0;j<n;j++)reference[j]+=pix[j]/(N*N)
     }
     m[8]=base[0];m[9]=base[1];camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
     for(let j=0;j<n;j++)res[j]=Math.round(reference[j]);
     const error=(a,b)=>{
       let d=0,t=0;for(let j=0;j<n;j++){d+=(a[j]-b[j])**2;if(Math.abs(a[j]-b[j])>12)t++}
       return [+Math.sqrt(d/ (w*h*3)).toFixed(2),t]
     };
     let motion=0,ghost=0,max=0;
     for(let j=0;j<n;j+=4){
       if(Math.max(...[0,1,2].map(k=>Math.abs(live[j+k]-original[j+k])))<9)continue;
       motion++;const s=Math.max(...[0,1,2].map(k=>Math.abs(dynamic[j+k]-live[j+k])));max=Math.max(max,s);if(s>3)ghost++
     }
     return {stats:{size:[w,h],samples:displayView.samples,before:error(original,reference),after:error(finish,reference),stable:error(still,finish),motion,ghost,max,first:error(first,dynamic),gl:gl.getError()},imgs:[image(original),image(finish),image(res)]}
   },shot);
   const v=result.stats;
   console.log(name,JSON.stringify(v));
   // RMS is a similarity test against this camera's sixteen-sample image.
   // Moving pixels are compared with a separate live draw at the same time.
   if(v.gl||v.ghost||v.stable[1]||v.after[0]>=v.before[0])errors.push('Resolve check failed '+name);
   result.imgs.forEach((s,i)=>fs.writeFileSync(path.join(out,name+i+".png"),Buffer.from(s,'base64')));
   fs.writeFileSync(path.join(out,name+".json"),JSON.stringify(result.stats));
 }
 // The centre frame and final frame can agree even though something
 // passed between them. Exercise this case with bright and dark shapes
 // visible ONLY on the four subpixel frames, including the last update.
 const crossing=await p.evaluate(()=>{
   const world=new T.Scene(),gl=renderer.getContext();
   world.background=new T.Color(0x637776);
   const cam=new T.PerspectiveCamera(55,canvas3.width/canvas3.height,.1,26);
   const w=canvas3.width,h=canvas3.height,n=w*h*4;
   const ink=[0xfafae8,0x151717,0xbe8866,0xacc2c5].map((color,i)=>{
     const mark=new T.Mesh(new T.CircleGeometry(.107,44),new T.MeshBasicMaterial({color}));
     mark.position.set(-.54+.36*i,.25,-2);world.add(mark);return mark
   });
   function render(shift,copy=false){
     for(const [i,p] of ink.entries()){p.visible=shift>0;p.position.y=.52-shift*.224}
     displayView.draw(world,cam,0);
     if(!copy)return;
     const buffer=new Uint8Array(n);
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
     return buffer
   }
   displayView.invalidate();
   const live=render(0,true);render(0);
   for(let j=1;j<=4;j++)render(j);
   const final=render(0,true);
   let peak=0,ghost=0,strong=0;
   for(let i=0;i<n;i+=4){
     const gap=Math.max(Math.abs(live[i]-final[i]),Math.abs(live[i+1]-final[i+1]),Math.abs(live[i+2]-final[i+2]));
     if(gap>8)ghost++;
     if(gap>30)strong++;
     peak=Math.max(peak,gap)
   }
   return {pixels:w*h,ghost,strong,peak,error:gl.getError()}
 });
 console.log('Transient silhouettes',JSON.stringify(crossing));
 fs.writeFileSync(path.join(out,'crossing.json'),JSON.stringify(crossing));
 if(crossing.error||crossing.strong||crossing.peak>12)errors.push('Transient left a ghost');
 if(errors.length)throw Error(errors.join(','))
}).catch(e=>{console.error(e);process.exitCode=1})
