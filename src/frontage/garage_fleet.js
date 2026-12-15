// A sparse upper occupancy follows metre-high return clusters in the
 // 2024 survey. Lower levels are a deliberately inferred visual sample.
 D.garageVehicles=[];
 {
  const near=Array.from({length:6},()=>[]);
  near[0]=[1.516,41.746,49.792,55.156,60.52,84.302];
  near[1]=[-10.932,-5.568,39.064,49.792,63.202,65.884];
  near[2]=[-2.886];
  near[4]=[89.666];
  near[5]=[44.428,52.474,60.52,103.076];
  let fleetSeed=163641;
  const jitter=()=>{fleetSeed=(Math.imul(1664525,fleetSeed)+1013904223)>>>0;return fleetSeed/4294967296};
  function parked(j,z,level,rank){
   const wing=Math.floor(j*.5),beg=cross[wing],end=cross[wing+1],s=j%2?1:-1;
   const u=(s>0?end:beg)-s*2.973+(jitter()-.5)*.106,v=z+(jitter()-.5)*.175;
   const h=(x,z)=>Y(x,z,wing===1?clamp(z/length,0,1):+(z>=length),level);
   if(level<0&&h(u,v)<ground(u,v)-.022)return;
   const [x,Z]=world(u,v),a=(s>0?0:pi)+(jitter()<.348?pi:0)+(jitter()-.5)*.048;
   const model=[1,2,4,0,3,1,7,2,5,4,6,0][Math.floor(jitter()*12)];
   const color=[0,2,1,3,1,4,0,5,9,3,6,0,7,4,2,8][Math.floor(jitter()*16)];
   const y=h(u,v);
   const du=h(u+cos(a)*.364,v+sin(a)*.364)-y;
   const dv=h(u-sin(a)*.364,v+cos(a)*.364)-y;
   D.garageVehicles.push([x,Z,A+a,model,color,.988+.019*jitter(),y,du/.364,dv/.364,rank])
  }
  for(let j=0;j<6;j++)for(let z of near[j])parked(j,z,0,j===0&&z>48&&z<58?2:1);
  for(let level of [-1,-2]){
   for(let j of [0,5])for(let n=0;n<25;n++){
    const z=1.516+n*2.682;
    if(j===5&&z<8.16||jitter()>(level===-1?.494:.421))continue;
    parked(j,z,level,j===0&&level===-1?1:0)
   }
   for(let j of [0,5]){
    for(let n=0;n<8;n++){
     const z=81.62+n*2.682;
     if(j===5&&Math.abs(z-95.55)<4.07||jitter()>.527)continue;
     parked(j,z,level,level===-1?1:0)
    }
    for(let n=0;n<5;n++)if(jitter()>.466)parked(j,-13.614+n*2.682,level,1)
   }
   for(let j of [1,2,3,4])for(let n=0;n<5;n++)if(jitter()>.738)parked(j,-13.614+n*2.682,level,0)
  }
 }
