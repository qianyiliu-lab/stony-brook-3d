/* Quantify the contact of skinned shoes, cuffs and hips against the draped blanket. */
const fs=require('fs'),vm=require('vm'),T=require('../../three.min.js');
const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console,
 Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for(const path of ['data.js','relief/grade.js','cast/look/cache/cast-lod.js',process.argv.includes('release')?'cast/look/people.js':'cast/look/people.js'])vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
const D=vm.runInContext('D',ctx),root=new T.Group();
D.bakePeople=true;
const cast=ctx.addPeople(T,root,D);
cast.update(2.1);root.updateMatrixWorld(true);
const cloth=root.getObjectByName('Afternoon on Staller Lawn');
const kit=root.getObjectByName('Field notes and insulated flask');
const P=cloth.geometry.attributes.position,idx=cloth.geometry.index;
const surface=new Map(),width=.075;
const key=(x,z)=>Math.floor(x/width)*100000+Math.floor(z/width);
for(let i=0;i<idx.count;i+=3){
 const abc=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(P,idx.getX(i+j)));
 const x=abc.map(v=>v.x),z=abc.map(v=>v.z);
 for(let a=Math.floor(Math.min(...x)/width);a<=Math.floor(Math.max(...x)/width);a++)
  for(let b=Math.floor(Math.min(...z)/width);b<=Math.floor(Math.max(...z)/width);b++){
    const val=a*100000+b;
    if(!surface.has(val))surface.set(val,[]);
    surface.get(val).push(abc)
  }
}
const ray=new T.Ray(),hit=new T.Vector3();
ray.direction.set(0,-1,0);
function height(x,z){
 ray.origin.set(x,30,z);
 for(const t of surface.get(key(x,z))||[])if(ray.intersectTriangle(...t,false,hit))return hit.y;
 return D.floorY(x,z)
}
const round=n=>Math.round(n*1000);
const vertex=new T.Vector3();
for(let id of [67,68]){
 let a=cast.actors[id],g=a.mesh.geometry.attributes.position,lo=Infinity;
 let bins={};
 for(let i=0;i<g.count;i++){
   const k=a.model.tint[i];
   if(k!==2&&k!==4&&k!==1)continue;
   const label=k===4?'shoe':k===1?'hem':g.getZ(i)<.13?'seat':'leg';
   const p=vertex.fromBufferAttribute(g,i).applyMatrix4(a.mesh.matrixWorld);
   const gap=p.y-height(p.x,p.z);
   if(!bins[label])bins[label]=[];
   bins[label].push(gap);
   if(process.argv.includes('debug')&&gap<.025&&(label==='seat'||label==='shoe')){
     const dx=p.x-93,dz=p.z+46;
     const u=dx*Math.cos(.157)+dz*Math.sin(.157),v=-dx*Math.sin(.157)+dz*Math.cos(.157);
     if(!bins[label+'UV'])bins[label+'UV']=[];
     bins[label+'UV'].push([u,v,gap,p.y,D.floorY(p.x,p.z),a.model.joints[i*4]])
   }
 }
 console.log('Person',id,'center y diff mm',round(a.path.h-height(a.x,a.z)));
 for(const [key,list] of Object.entries(bins))if(key.endsWith('UV')){
  for(let side of new Set(list.map(p=>p[5])))console.log(key,side,list.filter(p=>p[5]===side).sort((a,b)=>a[2]-b[2])[0].map(round))
 }else console.log(key,round(Math.min(...list)),'mm, points <1cm',list.filter(v=>v<.01).length)
}
const parts=[];
kit.traverse(o=>{
 if(!o.isMesh)return;
 const g=o.geometry.attributes.position;let lo=Infinity;
 for(let i=0;i<g.count;i++){
   const p=vertex.fromBufferAttribute(g,i).applyMatrix4(o.matrixWorld);
   lo=Math.min(lo,p.y-height(p.x,p.z))
 }
 parts.push([o.name||o.geometry.type,round(lo)])
});
console.log('Lowest kit vertices in mm',parts.sort((a,b)=>a[1]-b[1]).slice(0,8));
if(process.argv.includes('dump')){
 const geometries=[];
 function add(o){
   if(!o.isMesh||o.material.transparent||o.userData.skipContact)return;
   const g=o.geometry.attributes.position;
   let p=[];
   for(let i=0;i<g.count;i++)p.push(...vertex.fromBufferAttribute(g,i).applyMatrix4(o.matrixWorld).toArray());
   geometries.push({p,i:Array.from(o.geometry.index?.array||Array.from({length:g.count},(_,i)=>i))})
 }
 for(let id of [67,68])cast.actors[id].mesh.traverse(add);
 kit.traverse(add);
 fs.writeFileSync('cast/look/cache/blanket.json',JSON.stringify({p:Array.from(P.array),n:Array.from(cloth.geometry.attributes.normal.array),ground:Array.from({length:P.count},(_,k)=>D.floorY(P.getX(k),P.getZ(k))),geometries}))
}
