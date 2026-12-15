/* Dump only sampled joint transforms so hand-to-cloth fitting can run offline. */
const fs=require('fs'),vm=require('vm'),T=require('../../three.min.js');
const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console,
 Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for(const path of ['data.js','relief/grade.js','cast/look/cache/cast-lod.js',process.argv.includes('release')?'cast/look/people.js':'cast/look/people.js'])vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
const D=vm.runInContext('D',ctx),root=new T.Group();
const scene=JSON.parse(fs.readFileSync('cast/look/cache/scene-actors.json','utf8'));
require('./replay.cjs')(D,scene);
D.interiorPeople=scene.interiorPeople;D.shoreSeats=scene.shoreSeats;
const cast=ctx.addPeople(T,root,D);
let out=[];
for(const t of [0,1.54,2.19,3.15,4.37]){
 cast.update(t);
 for(const p of cast.actors){
   if(!process.argv.includes('all')&&!p.sit&&p.path.len&&p.id>31)continue;
   if(process.argv.includes('lawn')&&![67,68,69,70].includes(p.id))continue;
   out.push({id:p.id,t,shape:p.avatar,role:p.path.activity||(p.sit?'seat':'stand'),m:p.transforms.map(a=>a.elements.slice())})
 }
}
if(out.length&&out[0].m[0]===out[out.length/5].m[0])throw Error('Pose snapshots share mutable matrices');
fs.writeFileSync('cast/look/cache/palms.json',JSON.stringify(out))
