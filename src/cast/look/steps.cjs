/* Sample the actual skinned shoes over each measured Brook riser. */
const fs=require('fs'),vm=require('vm'),THREE=require('../../three.min.js');
const ctx=vm.createContext({THREE,window:{},atob,URLSearchParams,location:{search:''},console,
  Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for (const path of ['data.js','relief/grade.js',process.argv.includes('new')?'cast/cache/cast-lod.js':'cast/look/cache/cast-lod.js',process.argv.includes('release')?'cast/look/people.js':'cast/look/people.js']){
  vm.runInContext(fs.readFileSync(path,'utf8'),ctx,{filename:path})
}
const D=vm.runInContext('D',ctx),cast=ctx.addPeople(THREE,new THREE.Group(),D),walkers=cast.actors.filter(p=>p.path.points);
for(const p of walkers){
 p.soles=[7,13].map(b=>{
  const pts=[];
  const m=p.model,a=m.g.attributes.position;
  for(let i=0;i<a.count;i++)if(m.tint[i]===4&&m.joints[4*i]===b&&a.getY(i)<.078)pts.push(i);
  return pts.filter((x,i)=>i%Math.ceil(pts.length/110)===0).map(i=>new THREE.Vector3().fromBufferAttribute(a,i))
 });
 p.report={penetration:0,air:0,minV:100,maxV:0};
}
const v=new THREE.Vector3(),w=new THREE.Vector3();
for(let i=0;i<=2190;i++){
 const t=i/24;
 cast.update(t);
 for(const p of walkers){
  const r=p.report,mesh=p.mesh,a=mesh.rotation.y,c=Math.cos(a),s=Math.sin(a);
  const [u,z]=D.toBrook(p.x,p.z);if(u<46.7||u>88.43)continue;
  let total=2;
  for(let k=0;k<2;k++){
   const b=k?13:7,m=p.transforms[b];
   for(const pt of p.soles[k]){
    v.copy(pt).applyMatrix4(m).multiplyScalar(p.scale);
    const [foot,lateral]=D.toBrook(p.x+v.x*c+v.z*s,p.z-v.x*s+v.z*c);
    const gap=v.y+mesh.position.y-D.brookWalk(foot)-.004;
    r.minV=Math.min(r.minV,Math.abs(lateral));r.maxV=Math.max(r.maxV,Math.abs(lateral));
    if(gap<r.penetration){
      r.penetration=gap;r.low=[t,u,foot,b,(p.joints[b].z*p.scale).toFixed(4),Math.sin(a)>0?'down':'up'];
    }
    total=Math.min(total,gap)
   }
  }
  if(total>r.air){
    r.air=total;r.high=[t,u]
  }
 }
}
for(const p of walkers)console.log(p.id,p.report)
