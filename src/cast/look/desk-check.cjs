/* Inspect baked hand clearance against known table coordinates in metres. */
const fs=require('fs'),vm=require('vm'),THREE=require('../../three.min.js');
const ctx=vm.createContext({THREE,window:{},atob,URLSearchParams,location:{search:'?model'},console,
 Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for (const path of [process.argv.includes('new')?'cast/cache/cast-lod.js':'cast/look/cache/cast-lod.js',process.argv.includes('release')?'cast/look/people.js':'cast/look/people.js']){
 vm.runInContext(fs.readFileSync(path,'utf8'),ctx,{filename:path})
}
const D={castPreview:true,interiorPeople:[]};
for(let avatar=0;avatar<ctx.window.SBU_CAST.characters.length;avatar++)D.interiorPeople.push({x:0,z:0,yaw:0,floor:0,seat:.463,desk:.779,activity:'type',avatar});
const cast=ctx.addPeople(THREE,new THREE.Group(),D);
for(const kind of ['type','study','meal']){
 const desk=kind==='meal'?.754:.779;
 for(const P of cast.actors){P.path.desk=desk;P.path.activity=kind}
 const summaries=Array.from({length:2},()=>[]);
 for(const t of [0,1.4,2.65]){
  cast.update(t);
  for(const P of cast.actors){
   const {position:p}=P.mesh.geometry.attributes;
   for(const [side,b] of [[0,10],[1,16]]){
      const points=[];
      for(let i=0;i<p.count;i++)if(P.model.hands[side].some(v=>P.model.joints[4*i]===v.joint)&&P.model.weights[4*i]>210)
        points.push([p.getX(i)*P.scale,p.getY(i)*P.scale-desk,p.getZ(i)*P.scale]);
      const axis=[0,1,2].map(i=>points.map(p=>p[i]).sort((a,b)=>a-b));
      const stats=axis.flatMap(col=>[col[0],col[col.length>>1],col.at(-1)]);
      summaries[side].push(stats);
   }
  }
 }
 for(const [i,rows] of summaries.entries()){
   const means=rows[0].map((_,k)=>rows.reduce((sum,r)=>sum+r[k],0)/rows.length);
   console.log(kind,i,'avg xyz min/med/max',means.map(x=>x.toFixed(3)).join(' '),'y gap limits',Math.min(...rows.map(s=>s[3])).toFixed(3),Math.max(...rows.map(s=>s[3])).toFixed(3));
 }
}
