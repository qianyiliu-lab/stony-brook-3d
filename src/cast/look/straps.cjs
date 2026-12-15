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
for (const file of ['data.js','relief/grade.js','cast/look/cache/people-data.js','cast/look/people.js'])vm.runInContext(read(file),ctx,{filename:file});
const D=vm.runInContext('D',ctx);
D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');
cast.update(2);

const out=[];
for(let frame=0;frame<=120;frame+=8){
 cast.update(frame===40?1.68:frame/24);
 for(const a of cast.actors){
  if(a.sit||a.talk||a.phone||a.path.len||a.path.r||a.model.row.outfit==='M05'||!a.model.row.bag)continue;
  const side=a.id%2===1?1:0,bone=10+6*side;
  const text=v=>v.toArray().map(n=>+(n*1e3).toFixed(2));
  if(!frame)console.log(a.id,a.avatar,'strap',side,'wrist',text(a.joints[bone].clone().sub(a.joints[2])),'rol',text(a.rot[bone]))
  out.push({id:a.id,side,avatar:a.avatar,scale:a.scale,yaw:a.mesh.rotation.y,frame,j:a.joints.map(v=>v.toArray()),q:a.rot.map(v=>v.toArray()),m:a.transforms.map(m=>m.elements.slice())})
 }
}
fs.writeFileSync(path.join(cache,'straps.json'),JSON.stringify(out));
