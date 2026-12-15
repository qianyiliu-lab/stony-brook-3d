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
for (const file of ['data.js','relief/grade.js','cast/look/cache/people-data.js','cast/look/people.js'])vm.runInContext(testSource(read(file)),ctx,{filename:file});
const D=vm.runInContext('D',ctx);
D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');
cast.update(2);

function testSource(source){
 if(source.length>650000)return source;
 return source.replace('return {update,ready,count:','return {pose,update,ready,count:')
  .replace('else if(held)pole.set(s*.452,-1,-.62);','else if(held)pole.set(s*(fit[11]??.452),-1,-.62);')
  .replace('.105+.009*sin(a*1.273)','.105+(fit[12]??0)+.009*sin(a*1.273)')
}
const params=JSON.parse(fs.readFileSync(path.join(cache,'cross-grid.json')));
const p=cast.actors[Number(process.argv[2]??67)];
const out=new Float32Array(params.length*bones.length*16),offset=bones.length*16;
let at=0;
for(const grid of params){
 p.path.hinge=grid;p.seatAdjust=0;p.contactFit=false;
 cast.pose(p,2.1);
 for(const m of p.transforms){
  out.set(m.elements,at);at+=16;
 }
}
fs.writeFileSync(path.join(cache,'cross-sample.bin'),Buffer.from(out.buffer))
