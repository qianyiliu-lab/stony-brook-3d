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

// Provisional fixture for solo animation authoring only. Replace it with a
// fresh real campus trace before publishing. No production file is written.
const test=JSON.parse(JSON.stringify(input));
for(const p of cast.actors){
 const target=test.actors[p.id];
 if(target.avatar!==p.avatar||target.name!==p.model.row.name)throw Error('Changed roster, rebuild');
 const a=p.mesh.position.toArray(),b=target.position;
 if(Math.hypot(a[0]-b[0],a[2]-b[2])>.0015)throw Error('Horizontal discrepancy, rebuild');
 if(Math.abs(a[1]-b[1])>.0015)console.log('New grade',p.id,a[1].toFixed(5));
 target.position=a;
}
test.provisional=true;
fs.writeFileSync(path.join(cache,'scene-actors.json'),JSON.stringify(test));
