// Fit four tyre contact points to a local plane. The barycentric terrain
// has real breaklines. Omit poses with implausible roll or wheel lift.
const fleet=new T.Group();fleet.name='Road • parked campus fleet';root.add(fleet);
const deckPoses=D.garageVehicles||[];
const instances=[],buckets=new Map(),stats={stalls:deck.count,layout:carCount,garaged:0,retained:0,
 surfaceRejected:0,maxResidual:0,geometry:[0,0,0],submitted:[0,0,0],objects:0};
const palettes=palette.map(v=>new T.Color(v)),tileSize=9.5;
const bin=(x,z)=>floor(x/tileSize)*512+floor(z/tileSize);
for(const [x,z,a,k,tone,scale,floorY,du,dv,rank]of [...data.cars,...deckPoses]){
 const lifted=Number.isFinite(floorY);
 const seriesRow=series[k],c=cos(a),s=sin(a);
 const u=seriesRow[3]*scale,U=seriesRow[4]*scale;
 const w=(seriesRow[1]*.5-.124)*scale,torso=(U+u)*.5;
 const sample=lifted?(i,j)=>floorY+i*du+j*dv:(i,j)=>ground(x+i*c-j*s,z+i*s+j*c)+deck.datum;
 const A=sample(u,-w),B=sample(u,w),C=sample(U,-w),E=sample(U,w);
 const mean=(A+B+C+E)*.25;
 const gx=(C+E-A-B)*.5/(U-u),gz=(B+E-A-C)*.25/w;
 const residual=abs(A-B-C+E)*.25;
 const center=mean-gx*torso;
 if(residual>.069||hypot(gx,gz)>.138||abs(sample(0,0)-center)>.123){
  stats.surfaceRejected++;continue
 }
 const X=new T.Vector3(c,gx,s).normalize(),Z=new T.Vector3(-s,gz,c).normalize();
 const Y=new T.Vector3().crossVectors(Z,X).normalize();Z.crossVectors(X,Y).normalize();
 const matrix=new T.Matrix4().makeBasis(X,Y,Z).scale(new T.Vector3(scale,scale,scale));
 const y=center-.0075;
 matrix.setPosition(x,y,z);
 const d=hypot(x,z);
 const hero=d<249||(x>-376&&x< -309&&z< -38&&z> -72)||(x>122&&x<181&&z>345&&z<408);
 const quality=lifted?rank??1:hero?2:d<439?1:0;
 const [length,width]=data.fleet[k],L=length*scale,W=width*scale;
 const obj={x,y,z,c,s,matrix,k,tone,quality,L,W};
 if(lifted)stats.garaged++;
 else{
  let key=bin(x,z);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(obj)
 }
 instances.push(obj);
 stats.maxResidual=max(stats.maxResidual,residual)
}
stats.retained=instances.length;
const blocked=(x,z,radius=.216)=>{
 for(let p of data.roads.posts)if(p[0]!==833685289&&p[0]!==833685290&&(x-p[1])**2+(z-p[2])**2<(radius+.119)**2)return true;
 if(D.garageBarrier?.(x,z,radius))return true;
 const token=bin(x,z);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const list=buckets.get(token+i*512+j);
  if(!list)continue;
  for(let k=0;k<list.length;k++){
   let p=list[k],dx=x-p.x,dz=z-p.z;
   if(abs(dx*p.c+dz*p.s)<p.L*.5+radius&&abs(dz*p.c-dx*p.s)<p.W*.454+radius)return true
  }
 }
 return false
};
const models=series.map((row,k)=>[0,1,2].map(q=>{
 const parts=buildCar(k,q),n=parts.reduce((s,r)=>s+r.i.length/3,0);
 stats.geometry[q]+=n;
 return native?combined(parts):parts.map(p=>p.i.length?p.geometry():null)
}));
function installModel(){
 // Shared mesh references are preserved as independent transform nodes
 // in glTF. This avoids expanding all tyres and interiors to unique data.
 const variants=Array.from({length:3},(_,q)=>palette.map((tint,k)=>{
  const list=surfaces(q).slice(),coat=list[0].clone();
  coat.name+=' • '+(k+1);coat.color.copy(palettes[k]);list[0]=coat;
  return list
 }));
 for(const p of instances){
  const q=p.quality,g=models[p.k][q],m=variants[q][p.tone];
  const item=new T.Mesh(g,m);
  item.name='Road • '+series[p.k][0]+' • '+(stats.objects+1);
  p.matrix.decompose(item.position,item.quaternion,item.scale);
  item.castShadow=q>0;item.receiveShadow=true;
  fleet.add(item);stats.submitted[q]++;stats.objects++
 }
}
function installRealtime(){
 const a=new T.Vector3(0,0,-1),last=new T.Vector3(Infinity,0,0),dir=new T.Vector3();
 const groups=series.map((r,k)=>{
  let n=instances.reduce((s,o)=>s+(o.k===k?1:0),0);
  return models[k].map((parts,q)=>{
   const materials=surfaces(q);
   const meshes=[];
   for(const [idx,g]of parts.entries()){
    if(!g||!n)continue;
    const item=new T.InstancedMesh(g,materials[idx],n);
    item.name='Road • '+r[0]+' • L'+q+' / '+idx;
    item.frustumCulled=false;item.castShadow=q>0;item.receiveShadow=true;
    item.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(idx===0){
     item.setColorAt(0,palettes[0]);item.instanceColor.setUsage(T.DynamicDrawUsage)
    }
    item.count=0;item.visible=false;fleet.add(item);meshes.push(item);
    stats.objects++
   }
   return {meshes,n:0}
  })
 });
 const patch=new T.PlaneGeometry(1,1).rotateX(-PI*.5);
 const shadows=new T.InstancedMesh(patch,parkingShadow,max(1,instances.length));
 shadows.name='Road • soft contact';shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
 shadows.frustumCulled=false;fleet.add(shadows);
 const soft=new T.Matrix4(),extent=new T.Vector3();
 function update(camera,force=false){
  const P=camera.position;
  a.set(0,0,-1).applyQuaternion(camera.quaternion);
  if(!force&&last.distanceToSquared(P)<.7225&&dir.dot(a)>.9975)return;
  last.copy(P);dir.copy(a);
  const totals=stats.submitted;totals.fill(0);
  for(const levels of groups)for(let batch of levels)batch.n=0;
  let count=0;
  for(let j=0;j<instances.length;j++){
   const p=instances[j],dx=p.x-P.x,dy=p.y-P.y,dz=p.z-P.z;
   const d2=dx*dx+dy*dy+dz*dz;
   const along=dx*a.x+dy*a.y+dz*a.z;
   // Include nearby shadow casters even behind the camera. The angular
   // margin covers portrait framing, reflection probes and wide captures.
   if(d2>3600&&(along<0||along*along<d2*.079))continue;
   const quality=d2<28*28?2:d2<94*94?1:0;
   const batch=groups[p.k][quality],ix=batch.n++;
   for(let k=0;k<batch.meshes.length;k++)batch.meshes[k].setMatrixAt(ix,p.matrix);
   batch.meshes[0].setColorAt(ix,palettes[p.tone]);totals[quality]++;
   if(d2<161*161){
    soft.copy(p.matrix).scale(extent.set(p.L*1.221,1,p.W*1.368));
    soft.elements[13]+=.051;shadows.setMatrixAt(count++,soft)
   }
  }
  shadows.count=count;shadows.visible=count>0;shadows.instanceMatrix.needsUpdate=true;
  for(const levels of groups)for(const batch of levels)for(const item of batch.meshes){
   item.count=batch.n;item.visible=batch.n!==0;
   if(!batch.n)continue;
   item.instanceMatrix.needsUpdate=true;
   if(item.instanceColor)item.instanceColor.needsUpdate=true
  }
 }
 if(typeof camera!=='undefined'){
  update(camera,true);
  const base=root.updateMatrixWorld;
  root.updateMatrixWorld=function(force){update(camera);base.call(root,force)}
 }
 return update
}
