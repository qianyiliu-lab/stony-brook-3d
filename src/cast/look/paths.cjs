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

const a=.157,ca=Math.cos(a),sa=Math.sin(a);
function uv(x,z){x-=93;z+=46;return [ca*x+sa*z,-sa*x+ca*z]}
const rects=[[36.08,44.10,-30,3],[9.53,12.58,-31,-25]];
for(const [x,y,w,h] of [[-28.36,65.37,1.96,.6],[-31.87,65.34,1.96,.6],[-35.67,65.30,1.96,.6],[-27.7,62.25,1.46,1.65]])rects.push([x-w/2,x+w/2,y-h/2,y+h/2]);
const hits=rects.map(()=>[]);
for(let p of cast.actors){
 const f=p.path;
 const n=f.r?560:f.len?Math.ceil(f.len/.032):1;
 const closest=rects.map(()=>({d:Infinity}));
 for(let i=0;i<=n;i++){
   const t=i/n;
   const x=f.x+(f.len?Math.sin(f.a)*t*f.len:f.r?f.r*Math.cos(2*t*Math.PI):0);
   const z=f.z+(f.len?Math.cos(f.a)*t*f.len:f.r?f.r*Math.sin(2*t*Math.PI):0);
   const [u,v]=uv(x,z);
   for(let j=0;j<rects.length;j++){
     const [x0,x1,y0,y1]=rects[j],d=Math.hypot(Math.max(x0-u,0,u-x1),Math.max(y0-v,0,v-y1));
     if(d<closest[j].d)closest[j]={d,u,v,id:p.id,path:f.len?'walk':f.r?'circle':p.sit?'sit':'stand'};
   }
 }
 for(let j=0;j<rects.length;j++)hits[j].push(closest[j]);
}
for(let j=0;j<rects.length;j++){
 console.log('Survey',j,'hits',hits[j].filter(c=>c.d<.55).length)
 for(const c of hits[j].sort((a,b)=>a.d-b.d).slice(0,5))console.log(c.id,c.path,c.d.toFixed(2),c.u.toFixed(2),c.v.toFixed(2))
}
