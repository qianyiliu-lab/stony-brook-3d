/* Headless geometry, animation and contact checks. Run from project root with node cast/check.cjs. */
const fs=require('fs'),vm=require('vm'),THREE=require('../../three.min.js');
const ctx=vm.createContext({THREE,window:{},atob,URLSearchParams,location:{search:''},console,
  Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for (const path of ['data.js','relief/grade.js',process.argv.includes('new')?'cast/cache/cast-lod.js':'cast/look/cache/cast-lod.js',process.argv.includes('release')?'cast/look/people.js':'cast/look/people.js']){
  vm.runInContext(fs.readFileSync(path,'utf8'),ctx,{filename:path})
}
const D=vm.runInContext('D',ctx),stage=new THREE.Group();
const cast=ctx.addPeople(THREE,stage,D);
const marks=new Map(),terrain=new Map(),lean=new Map(),worst=new Map(),samples=[];
let minChannel=1e5,total=0;
console.log(D.siteSurvey.a,D.siteSurvey.b,D.siteSurvey.steps);
let pop={};
for(let p of cast.actors){
 const kind=p.sit?'seated':p.path.len||p.path.r?'walking':'standing';
 pop[kind]=(pop[kind]||0)+1;
 if(p.sit)console.log('seat',p.id,p.model.row.name,Math.round(100*(p.path.h-p.path.floor)),p.read,p.phone)
}
console.log(pop);
const start=performance.now();
for(let tick=0;tick<=960;tick++){
 const time=tick/8;
 cast.update(time,0);
 let pointRow=[];
 for(const p of cast.actors){
  const {x,z,id,sit,mesh}=p,y=mesh.position.y;
  const prev=terrain.get(id);
  if(prev){
    const slope=Math.abs(y-prev[0])/(Math.hypot(x-prev[1],z-prev[2])+.0001);
    if(Math.abs(y-prev[0])>.075)lean.set(id,[+time.toFixed(2),+x.toFixed(1),+z.toFixed(1),+slope.toFixed(3)])
  }
  terrain.set(id,[y,x,z]);
  if(!Number.isFinite(x+y+z)||p.transforms.some(m=>m.elements.some(x=>!Number.isFinite(x))))throw Error('Bad pose: '+id);
  for(let a of cast.actors){
    if(a.id>=id)break;
    const dist=Math.hypot(a.x-x,a.z-z,a.mesh.position.y-y);
    if(dist<.54){
      const pair=a.id+'-'+id;
      if(!marks.has(pair)||marks.get(pair)[0]>dist)marks.set(pair,[+dist.toFixed(3),+time.toFixed(2),+x.toFixed(1),+z.toFixed(1)])
    }
  }
  const [u,v]=D.toBrook(x,z);
  if(u>=31&&u<=87)minChannel=Math.min(minChannel,Math.abs(v));
  for(let i of [7,13]){
   const foot=p.joints[i],theta=mesh.rotation.y;
   const gx=x+(foot.x*Math.cos(theta)+foot.z*Math.sin(theta))*p.scale,gz=z+(foot.z*Math.cos(theta)-foot.x*Math.sin(theta))*p.scale;
   const drop=D.floorY(gx,gz)-y;
   if(!sit&&Math.abs(drop)>.05&&Math.abs(drop)>Math.abs(worst.get(id)?.[0]||0))worst.set(id,[+drop.toFixed(3),+gx.toFixed(1),+gz.toFixed(1)])
  }
  if(tick%4===0)pointRow.push([+x.toFixed(3),+y.toFixed(3),+z.toFixed(3)]);
 }
 if(pointRow.length)samples.push(pointRow)
}
console.log('Elapsed',performance.now()-start,'ms');
console.log('Centre separations under 54cm',Object.fromEntries(marks));
console.log('Height jumps',Object.fromEntries(lean));
console.log('Feet on slope',Object.fromEntries(worst));
console.log('Channel clearance',minChannel-1.62);
fs.writeFileSync('cast/look/cache/samples.json',JSON.stringify(samples))
