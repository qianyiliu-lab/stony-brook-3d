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
D.bakePeople=true;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');


const out=cast.actors.map(a=>{
 const m=a.model,ao=(a.unpacked&&m.unpackedAO)||m.ao,colors=a.mesh.geometry.attributes.color.array;
 const dyes=[];
 for(let i=0;i<m.tint.length;i++){
   const c=m.tint[i];if(dyes[c])continue;
   const light=1-(1-ao[i]/255)*(c<11?.57:1);
   dyes[c]=[0,1,2].map(j=>colors[3*i+j]/light)
 }
 return dyes
});
fs.writeFileSync(path.join(cache,'colours.json'),JSON.stringify(out));
const [x,z]=D.fromLawn(13.6,10.31);
fs.writeFileSync(path.join(cache,'centre.json'),JSON.stringify([x,D.floorY(x,z)+.03,z]));
console.log('Dye swatches',out.length)
