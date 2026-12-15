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
require('./replay.cjs')(D,input);
D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');
cast.update(2);

const V=(...a)=>new T.Vector3(...a);
function millimetres(v){return v.toArray().map(x=>Math.round(x*1000))}
let total=0,worst=0;
for(let frame=0;frame<122;frame+=2){
 cast.update(frame/24);
 for(const actor of cast.actors){
  const b=actor.book,j=actor.joints,id=actor.id;
  if (!b)continue;
  if(!frame&&process.argv.includes('details'))console.log(id,actor.avatar,'chest',millimetres(j[2]),'head',millimetres(j[4]),'right shoulder',millimetres(j[8]),'wrist',millimetres(j[10]),'centre',millimetres(b.position),'arm upper',Math.round(actor.lens[9]*1000),'lower',Math.round(actor.lens[10]*1000));
  if(!actor.model.grips)continue;
  for(const [side,i] of [[0,10],[1,16]]){
   const g=actor.model.grips[side],target=g.w.clone().applyQuaternion(b.quaternion).add(b.position);
   let err=j[i].distanceTo(target);
   if(err>.0004&&err>worst)console.log('Drift',id,side,frame,err.toFixed(5));
   worst=Math.max(worst,err);total++;
  }
 }
}
console.log('Constrained',total,'wrist samples, maximum error',worst.toFixed(7));
if(worst>.0004)throw Error('wrist no longer aligned to its page!');
