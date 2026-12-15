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

let worst=0,bad=0,n=0;
for(let frame=0;frame<=120;frame+=2){
 cast.update(frame/24,0);
 for(const a of cast.actors)if(a.mobile){
   const b=a.mobile,g=a.model.device;
   const mm=v=>v.toArray().map(x=>Math.round(x*1000))
   const j=a.joints;
   if(process.argv.includes('details')&&!frame)console.log(a.id,a.avatar,'upper',mm(j[2]),'head',mm(j[4]),'shoulder',mm(j[14]),'wrist',mm(j[16]),'phone',mm(b.position));
   if(!g)continue;
   const centre=g.w.clone().applyQuaternion(b.quaternion).add(b.position);
   const e=j[16].distanceTo(centre);n++;
   if(e>.0004)bad++;
   worst=Math.max(worst,e)
 }
}
console.log('Checked',n,'phone grips, loose',bad,'largest drift mm',worst*1000);
if(bad)throw Error('Out of reach')
