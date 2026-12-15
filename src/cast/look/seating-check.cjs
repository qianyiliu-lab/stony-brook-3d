/* Verify the posed clothing and shoe contact against the assigned seating surface. */
const fs=require('fs'),vm=require('vm'),T=require('../../three.min.js');
const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console,
  Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for(const path of ['data.js','relief/grade.js',process.argv.includes('new')?'cast/cache/cast-lod.js':'cast/look/cache/cast-lod.js',process.argv.includes('release')?'cast/look/people.js':'cast/look/people.js'])vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
const D=vm.runInContext('D',ctx);
D.bakePeople=true;
D.interiorPeople=Array.from({length:ctx.window.SBU_CAST.characters.length},(_,i)=>({x:i,z:0,yaw:0,avatar:i,seat:.463,floor:0,activity:'type'}));
const cast=ctx.addPeople(T,new T.Group(),D);
const seats=cast.actors.filter(p=>p.sit);
const vals=seats.map(()=>({seat:1e3,peak:-1e3,heel:1e3,counts:0}));
for(let t of [0,1.73,4.16]){
 cast.update(t);
 seats.forEach((p,j)=>{
   let seat=1e3,heel=1e3;
   const {tint,joints:b}=p.model,pos=p.mesh.geometry.attributes.position;
   const {floor,h}=p.path;
   for(let k=0;k<pos.count;k++){
     const y=pos.getY(k)*p.scale+p.mesh.position.y;
     if(tint[k]===4)heel=Math.min(heel,y-floor);
     if(tint[k]===2&&Math.abs(pos.getX(k))<.216&&pos.getZ(k)<.13)seat=Math.min(seat,y-h)
   }
   vals[j].seat=Math.min(vals[j].seat,seat);vals[j].peak=Math.max(vals[j].peak,seat);
   vals[j].heel=Math.min(vals[j].heel,heel)
 })
}
const mm=f=>Math.round(1000*f);
seats.forEach((p,j)=>console.log(p.id,p.model.row.name,p.path.activity||'bench','trousers',mm(vals[j].seat),mm(vals[j].peak),'shoes',mm(vals[j].heel)))

if(process.argv.includes('debug'))for(const p of seats.filter(p=>[32,34,37].includes(p.id))){
 const {tint,joints:b}=p.model,pos=p.mesh.geometry.attributes.position;
 const {floor,h}=p.path,pts=[];
 for(let k=0;k<pos.count;k++){
   const y=pos.getY(k)*p.scale+p.mesh.position.y;
   if(tint[k]===2&&Math.abs(pos.getX(k))<.216&&pos.getZ(k)<.13)pts.push([y-h,k,pos.getX(k),pos.getY(k),pos.getZ(k),b[4*k],p.model.g.attributes.position.getY(k),p.model.rest[0].y])
 }
 pts.sort((a,b)=>a[0]-b[0]);
 console.log('Actor',p.id,'solved',p.seatAdjust,'skinned',pts[0].map(x=>x.toFixed(4)),'hip,knee,ankle',p.joints.slice(5,8).map(q=>q.toArray().map(x=>x.toFixed(3))))
}
