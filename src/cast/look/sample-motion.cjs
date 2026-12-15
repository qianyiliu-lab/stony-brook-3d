/* Offline motion capture from the same joint solver used in the campus.
   Update the room/pond roster with node cast/sac-check.cjs release campus trace ...
   before taking samples. No browser or GPU is needed for this step. */
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const T=require('../../three.min.js'),root=path.resolve(__dirname,'../..'),cache=path.join(__dirname,'cache');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const input=JSON.parse(read('cast/look/cache/scene-actors.json'));
const fps=24,duration=60,clip=5,overlap=12,count=fps*duration+1,short=fps*clip+overlap+1;
const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console,
  Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for (const file of ['data.js','relief/grade.js','cast/look/cache/cast-lod.js','cast/look/people.js'])vm.runInContext(read(file),ctx,{filename:file});
const D=vm.runInContext('D',ctx);
require('./replay.cjs')(D,input);
D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');
cast.update(2);
let maxError=0;
for(const p of cast.actors){
 const before=input.actors[p.id];
 if(p.model.row.name!==before.name||p.avatar!==before.avatar||p.sit!==before.sit)throw Error('Roster mismatch for '+p.id);
 const err=p.mesh.position.distanceTo(new T.Vector3(...before.position));
 maxError=Math.max(err,maxError);
 if(err>.0015)console.log('Grade mismatch',p.id,p.mesh.position.toArray(),before.position);
}
console.log('Transferred assembled campus',cast.count,'max position drift',maxError.toFixed(7));
if(maxError>.0015)throw Error('Rebuild using the active grade data');
const solo=ctx.addPeople(T,new T.Group(),{castPreview:true,interiorPeople:[{x:0,floor:0,z:0,avatar:1,yaw:0,activity:'walk'}]});
const walk=solo.actors[0];
walk.speed=1.70*walk.step*walk.scale;
walk.path.len=200;walk.path.x=0;walk.path.z=-100;
const stride=11+bones.length*7;
const records=cast.actors.concat(walk);
const manifest={version:1,people:cast.count,frames:count,fps,duration,clip,overlap,stride,bones,
 parents:records[0].model.parents,
 sha256:crypto.createHash('sha256').update(read('cast/look/cache/cast-lod.js')).digest('hex'),
 actors:records.map((p,id)=>{
    const moving=p!==walk&&!!(p.path.len||p.path.r),frames=moving?count:short;
    const role=p===walk?'Walk':p.path.points?'Stairs':moving?'Walk':p.path.grass?'Lawn':
      p.talk?'Talk':p.read?'Read':p.phone?'Phone':p.path.activity??(p.sit?'Sit':'Stand');
    return {id,host:input.actors[id]?.host,role,profile:p.avatar,name:p.model.row.name,scale:p.scale,frames,moving,
      seated:p.sit,unpacked:p.unpacked,prop:p.book?'Open textbook':p.mobile?'Phone':null};
 })};
const buffers=manifest.actors.map(row=>new Float32Array(row.frames*stride));
console.time('Sample campus');
for(let frame=0;frame<count;frame++){
 cast.update(frame/fps);
 if(frame<short)solo.update(frame/fps);
 for(let i=0;i<records.length;i++){
   if(frame>=manifest.actors[i].frames)continue;
   const p=records[i],out=buffers[i],prop=p.book||p.mobile;
   let n=frame*stride;
   if(p!==walk){
     p.mesh.position.toArray(out,n);out[n+3]=p.mesh.rotation.y
   }
   if(prop){prop.position.toArray(out,n+4);prop.quaternion.toArray(out,n+7)}
   else out[n+10]=1;
   n+=11;
   for(let j=0;j<bones.length;j++){
     p.joints[j].toArray(out,n);p.rot[j].toArray(out,n+3);n+=7
   }
 }
}
console.timeEnd('Sample campus');
const fd=fs.openSync(path.join(cache,'joints.bin'),'w');
for(const data of buffers)fs.writeSync(fd,Buffer.from(data.buffer));
fs.closeSync(fd);
fs.writeFileSync(path.join(cache,'joints.json'),JSON.stringify(manifest));
console.log('Body tracks',records.length,'bones',bones.length,'frames',count,'bytes',buffers.reduce((n,data)=>n+data.byteLength,0))
