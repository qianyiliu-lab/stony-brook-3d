// Render a 30 second vignette with the campus camera, actors and live water.
// Set PROOF=1 for three small comparisons per shot, or SCORE for an MP4.
const fs=require('node:fs'),path=require('node:path'),run=require('./browser.cjs');
const env=process.env,vertical=!!env.PORTRAIT;
const w=vertical?(env.PROOF?540:1080):(env.PROOF?960:1920),h=vertical?(env.PROOF?960:1920):(env.PROOF?540:1080);
const stops=[0,60,120,180,240,330,390,450,540,630,720];
run(async({b,out,base,errors})=>{
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,locale:'en-US'});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,178))});
 p.on('console',m=>{if(m.type()==='error'||/INVALID_(VALUE|OPERATION)|FRAMEBUFFER_INCOMPLETE/.test(m.text())){errors.push(m.text().slice(0,260));console.error(m.text().slice(0,224))}});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-88))});
 await p.goto(base+'hd.html?render&baked&lang='+(vertical?'zh':'en')+'&wild=16874023');
 await p.waitForFunction(()=>window.ready||document.querySelector('#splash > a'),null,{timeout:155000});
 if(!await p.evaluate(()=>window.ready&&D.deer?.loaded&&D.geese?.entries.length===5))throw Error('Missing wildlife');
 await p.evaluate(require('./sampling-pass.cjs'),{w,h,single:!!env.PROOF});
 await p.evaluate(async ({vertical,stops})=>{
   const {sin,cos}=Math;
   if(!D.roth.tap){
     const mat=D.roth.surface.material;
     pondTouches(D,mat);mat.needsUpdate=true
   }
   const cards=campusSeats.list.map(v=>campusSeats.locationOf(D,v));
   const images=await Promise.all(cards.slice(0,4).map(async v=>{
     const img=new Image();img.src='tour/seats/'+v.id+'.webp?v=grove3';await img.decode();return img
   }));
   const notes=campusNotebook({T,scene,camera,people,choose:(a,b)=>vertical?b:a,reduced:false,images});
   const portrait=(a,b)=>vertical?b:a;
   const s=D.shoreSeats[5];
   const [dx,dz]=s.facing;
   const bank=(u,y,v)=>[s.x+u*dz+v*dx,s.floor+y,s.z-u*dx+v*dz];
   const grass=cards[1];
   let before=-1,flip=false;
   const atClock=(t,f)=>{
      Object.defineProperty(performance,'now',{value:()=>t*1000,configurable:true});
      try{return f()}finally{delete performance.now}
   };
   const place=(eye,aim,fov,span=35)=>{
     pose(eye,aim,fov);camera.near=.049;camera.updateProjectionMatrix();
     shadows(Math.round(aim[0]/9)*9,Math.round(aim[2]/9)*9,span)
   };
   const orbit=(focus,yaw,arm,height,fov,span)=>place([focus[0]+arm*sin(yaw),focus[1]+height,focus[2]+arm*cos(yaw)],focus,fov,span);
   const blend=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
   const cast=D.deer.rows[2],doe=cast.pair[0],rig=doe.rig;
   const y=D.outdoorY(cast.x,cast.z),cycle=19.67+1.64*sin(doe.phase*1.68);
   const start=9.85+cycle-doe.phase;
   window.sequence=(n,i,k)=>{
     const len=stops[i+1]-stops[i],t=(n-stops[i])/24,u=(n-stops[i])/(len-1);
     const e=u*.46+.54*u*u*(3-2*u);
     let time=t+1.47;
     const reset=before!==i;before=i;
     if(reset){
       light([.72,.72,.86,.77,.58,.67,.72,.74,.74,.88][i]);
       if(notes.active)notes.close();flip=false
     }
     switch(i){
       case 0:
         place(bank(portrait(1.78-e*.79,.78-e*.58),1.44-.18*e,-3.67+.78*e),bank(portrait(.05,-(.78-e*.58)*1.1/(3.67-.78*e)),.97,1.1),portrait(42.5,67));break;
       case 1:
         time=3.97+t;
         place(bank(.043,1.648-.374*(u<.77?(u/.77)**2*(3-2*u/.77):1),.082),bank(-.51,.68-.22*e,9.4),portrait(50,78));break;
       case 2:{
         time=t+6.47;
         const g=D.geese.entries[3].poseAt(time),here=[g.aim[0],g.aim[1]+.024,g.aim[2]];
         orbit(here,-1.79+.154*e,2.74-.111*e,.383,portrait(26.43,49.8));break
       }
       case 3:{
         time=t+3.69;
         const g=D.geese.entries[1].poseAt(time),here=[g.aim[0],g.aim[1]+.027,g.aim[2]];
         orbit(here,-1.263-.12*e,3.24,.48-.041*e,portrait(21.6,43.6));
         if(reset)atClock(3.415,()=>D.roth.tap.point(.173,-.552));
         break
       }
       case 4:{
         time=t+5.88;
         place(grass.eye,grass.aim,57);
         if(reset){
           const v={...grass,id:'sit-pond',home:[grass.pitch,-grass.yaw,57]};
           notes.start(v)
         }
         if(!flip&&t>=1.34){flip=true;atClock(7.22,()=>notes.turn(1))}
         notes.tick(time*1000);
         camera.fov*=portrait(1.053,1.13)+.056*e;camera.updateProjectionMatrix();
         break
       }
       case 5:
         time=5.12+t;
         place([108.27-.342*e,.172-.049*e,-45.564-.197*e],[106.895,-.211,-43.75],portrait(36.8,61.9));
         break;
       case 6:
         time=4.85+t;
         place([104.078+.608*e,.176+.071*e,-35.734],[104.777,-.089,-33.464],portrait(41.35,74));break;
       case 7:{
         time=start+t;const a=cast.a-.061+.11*e;
         orbit([cast.x,y+.678,cast.z],a,portrait(6.83-.632*e,8.95-.664*e),.623-.166*e,portrait(32,67));break
       }
       case 8:{
         time=start+3.73+t;
         rig.update(doe.x,doe.z,doe.yaw,time,0);
         const origin=rig.root.position;
         const focus=blend([origin.x,origin.y+1.064*doe.size,origin.z],rig.aim.toArray(),.813);
         orbit(focus,doe.yaw-1.073+.14*e,2.11,.094,portrait(27.95,35.85));break
       }
       case 9:{
         time=5.22+t;
         // End above the same lawn, with a locked shadow footprint and accelerated cloud drift.
         if(reset)campusClouds.tick=(uniforms,s)=>{uniforms.skyTime.value=6.3+(s-5.22)*51};
         light(.746+.974*(u*u*(3-2*u)));
         const eye=blend([140,24,5],[156,39,29],e);
         const a=portrait(-38-6*e,-45-3*e)*Math.PI/180,rise=portrait(-14+13*e,-15+14*e)*Math.PI/180;
         const look=[eye[0]+127*sin(a),eye[1]+127*Math.tan(rise),eye[2]-127*cos(a)];
         pose(eye,look,portrait(61,81));camera.near=.15;camera.updateProjectionMatrix();
         shadows(102,-34,235);break
       }
     }
     if(reset)draw(time);
     captureFace(time);
     const gl=renderer.getContext();
     const err=gl.getError();if(err!==0)throw Error('WebGL '+err+' at '+n);
     return canvas3.toDataURL('image/jpeg',k?.993:.972).split(',')[1]
   }
 },{vertical,stops});
 const began=Date.now();
 for(let i=0;i<stops.length-1;i++){
   if(env.PART&&!env.PART.split(',').includes(String(i)))continue;
   const frames=env.PROOF?[stops[i]+1,Math.round((stops[i]+stops[i+1])*.5),stops[i+1]-1]:Array.from({length:stops[i+1]-stops[i]},(_,k)=>stops[i]+k);
   for(const n of frames){
     const file=path.join(out,env.PROOF?'cut'+i+'-'+frames.indexOf(n)+'.jpg':('0000'+n).slice(-4)+'.jpg');
     const data=await p.evaluate(args=>window.sequence(...args),[n,i,!env.PROOF]);
     if(!data||data.length<7200||errors.length)throw Error('Invalid image '+n+' '+errors.slice(0,2));
     fs.writeFileSync(file,Buffer.from(data,'base64'))
   }
   console.log(i,frames.length,Math.round((Date.now()-began)/1000)+'s')
 }
 await p.close();
 if(errors.length)throw Error(errors.join(','));
 await require('./film-cards.cjs')(b,out,vertical);
 if(env.SCORE&&!env.PROOF&&!env.PART){
   encode(out);
   if(env.MASTER)encode(out,true)
 }
}).catch(e=>{console.error(e);process.exitCode=1})

// Supply the 60-second cinema mix to combine the images with the second half of the score.
function encode(out,master=false){
 const {spawnSync}=require('node:child_process');
 const files=stem=>path.join(out,stem+(vertical?'CN':'EN')+'.png');
 const picture=(stem,duration)=>['-framerate','24','-loop','1','-t',duration,'-i',files(stem)];
 const graph='[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv444p[p];\
[1:v]format=rgba,fade=t=in:st=0:d=0.33:alpha=1,fade=t=out:st=2.04:d=0.42:alpha=1[a];\
[2:v]format=rgba,fade=t=in:st=0.16:d=0.72:alpha=1,setpts=PTS+26.25/TB[z];\
[p][a]overlay=eof_action=pass:format=yuv444[main];\
[main][z]overlay=eof_action=pass:format=yuv444,format=yuv420p,setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709[v];\
[3:a]atrim=duration=30,asetpts=PTS-STARTPTS,afade=t=in:d=0.39,afade=t=out:st=29.75:d=0.235[aud]';
 const dest=path.join(out,master
   ?(vertical?'SBU-Between-Classes-vertical-ZH.mp4':'SBU-Between-Classes-EN.mp4')
   :(vertical?'between-classes-zh.mp4':'between-classes-en.mp4'));
 const proc=spawnSync(env.FFMPEG||'ffmpeg',[
   '-hide_banner','-v','error','-n','-framerate','24','-i',path.join(out,'%04d.jpg'),
   ...picture('first-','2.5'),...picture('last-','3.75'),'-ss','30','-i',path.resolve(env.SCORE),
   '-filter_complex_threads','4','-filter_complex',graph,'-map','[v]','-map','[aud]','-t','30',
   '-threads','8','-c:v','libx264','-preset','slow','-crf',...(master?['14']:['19','-maxrate','9400k','-bufsize','13300k']),
   '-profile:v','high','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
   '-c:a','aac','-b:a','256k','-ar','48000','-metadata','title=Between Classes | Courts of Light',
   '-metadata','artist=Qianyi Liu','-metadata','comment=Independent interactive campus study. Original AI-assisted score.',
   '-movflags','+faststart',dest
 ],{windowsHide:true,stdio:'inherit'});
 if(proc.error)throw proc.error;
 if(proc.status!==0)throw Error('FFmpeg exit '+proc.status);
 console.log(dest)
}
