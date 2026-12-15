/* Offline motion capture from the same joint solver used in the campus.
   Update the room/pond roster with node cast/sac-check.cjs release campus trace ...
   before taking samples. No browser or GPU is needed for this step. */
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const T=require('../../three.min.js'),root=path.resolve(__dirname,'../..'),cache=path.join(__dirname,'cache');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const input=JSON.parse(read('cast/cache/scene-actors.json'));
const fps=24,duration=60,clip=5,overlap=12,count=fps*duration+1,short=fps*clip+overlap+1;
const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console,
  Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for (const file of ['data.js','relief/grade.js','cast/look/cache/people-data.js','cast/look/people.js'])vm.runInContext(read(file),ctx,{filename:file});
const D=vm.runInContext('D',ctx);
D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');
cast.update(2);

for(const id of [67,68,69,70]){
 const p=cast.actors[id],rest=p.model.rest;
 function angle(v){return v.toArray().map(x=>Math.round(x*100)/100)}
 for(let i of [5,11]){
  const d=p.joints[i+1].clone().sub(p.joints[i]).normalize(),e=p.joints[i+2].clone().sub(p.joints[i+1]).normalize();
  const n=d.clone().cross(e).normalize(),x=new T.Vector3(1,0,0);
  const qa=x.clone().applyQuaternion(p.rot[i]),qb=x.clone().applyQuaternion(p.rot[i+1]),qc=x.clone().applyQuaternion(p.rot[i+2]);
  console.log(id,i,'axis',angle(n),'angle',Math.round(180/Math.PI*d.angleTo(e)),'thigh',angle(d),'shin',angle(e),'current x',angle(qa),angle(qb),angle(qc))
 }
}
