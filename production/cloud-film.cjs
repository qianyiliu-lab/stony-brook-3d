// Original 20s vertical cinematic study of a moving sky in the interactive campus.
// From the stony-brook-3d working directory, supply an output folder after this script.
const fs=require('node:fs'),path=require('node:path');
const home=path.resolve('production'),run=require(path.join(home,'browser.cjs'));
const proof=!!process.env.PROOF,w=proof?432:1440,h=proof?768:2560;
const fps=24,stops=[0,120,240,480];
run(async({b,out,base,errors})=>{
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'no-preference'});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION/.test(m.text()))errors.push(m.text().slice(-370))});
 await p.goto(base+'hd.html?render&baked&lang=zh&wild=16874023');
 await p.waitForFunction(()=>window.ready,null,{timeout:155000});
 if(errors.length)throw Error(errors[0]);
 await p.evaluate(require(path.join(home,'sampling-pass.cjs')),{w,h,single:proof});
 await p.evaluate(async({stops,fps})=>{
   if(!(await gallerySkyHoles)||!skyU.weatherReady.value||!D.deer.loaded||D.geese.entries.length!==5)throw Error('Missing inputs');
   const lawn=campusSeats.locationOf(D,campusSeats.list[1]).eye;
   const {sin,cos}=Math;
   const ease=x=>x*x*(3-2*x);
   const k=(x,a,b)=>ease(Math.min(1,Math.max(0,(x-a)/(b-a))));
   const frame=(eye,yaw,pitch,fov)=>{
     camera.position.set(...eye);camera.rotation.set(pitch,yaw,0,'YXZ');
     camera.fov=fov;camera.near=.064;camera.updateProjectionMatrix()
   };
   let wind=0;
   campusClouds.tick=(u,t)=>u.skyTime.value=wind;
   const pondAnchor=D.geese.entries[1].poseAt(5.1).aim.slice();
   let prev=-1;
   window.shoot=(i,n,q)=>{
     const a=stops[i],duration=stops[i+1]-a,u=(n-a)/(duration-1),t=(n-a)/fps,move=.22*u+.78*ease(u);
     let time=5.46+t;
     if(i===0){
       // Soft daylight behind the reading room glass.
       wind=6.3+u*245;light(.31+.19*move);
       const eye=[lawn[0]+move*.31,lawn[1]+move*1.136,lawn[2]+1.336*move];
       const at=[68.2,12.94-4.72*move,-45.132+.061*move];
       camera.position.set(...eye);camera.lookAt(...at);camera.fov=5.2+26.9*move;
       camera.near=.08;camera.updateProjectionMatrix();shadows(92,-37,68)
     }else if(i===1){
       // Follow the wake at water level, using the real pond mirror.
       time=4.72+t;wind=6.3+u*71;light(.64+.1*move);
       const g=D.geese.entries[1].poseAt(time),at=g.aim;
       const yaw=-1.263-.172*move,dy=.475-.172*move,D0=3.35+.59*move;
       frame([at[0]+D0*sin(yaw),at[1]+dy,at[2]+D0*cos(yaw)],yaw,-Math.atan(dy/D0)+.14+.065*move,56);
       shadows(Math.round(pondAnchor[0]/30)*30,Math.round(pondAnchor[2]/30)*30,51)
     }else{
       // The light and clouds have their own clock. Grass, people and deer
       // play at natural speed. Keep shadow anchors fixed across the move.
       const y=k(u,0,.785),dusk=k(u,.092,.886);
       light(.644+1.076*dusk);wind=-38+u*270+39*dusk;time=4.13+t;
       const eye=[lawn[0]+.532*y,lawn[1]+.046+.053*y,lawn[2]+.067-.447*y];
       frame(eye,2.005+.031*y,.112+.323*y,71+11*y);
       shadows(104,-39,55)
     }
     if(prev!==i)draw(time);prev=i;
     captureFace(time);
     const gl=renderer.getContext();if(gl.getError()!==0||gl.isContextLost())throw Error('Bad frame '+n);
     return canvas3.toDataURL('image/jpeg',q).split(',')[1]
   }
 },{stops,fps});
 const start=Date.now();
 for(let i=0;i<3;i++){
    const length=stops[i+1]-stops[i];
    const frames=proof?[0,.24,.50,.76,1].map(v=>stops[i]+Math.round((length-1)*v)):Array.from({length},(_,k)=>stops[i]+k);
    for(const n of frames){
      const file=path.join(out,proof?i+'-'+frames.indexOf(n)+'.jpg':String(n).padStart(4,'0')+'.jpg');
      const data=Buffer.from(await p.evaluate(args=>shoot(...args),[i,n,proof?.967:.99]),'base64');
      if(data.length<12000||errors.length)throw Error('Frame '+n+' '+(errors[0]||'empty'));
      fs.writeFileSync(file,data);
      if(!proof&&(n%60===59||n===1))console.log(n,Math.round((Date.now()-start)*.001),data.length)
    }
 }
 await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
