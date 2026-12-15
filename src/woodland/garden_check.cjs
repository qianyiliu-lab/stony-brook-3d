// Run from the project root with node woodland/garden_check.cjs.
// CPU preflight only. The page itself creates the two real canvas textures.
'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),T=require('../three.min.js');
const ctx=new Proxy({}, {get(t,key){
  return key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{};
}});
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const g=vm.createContext({D,THREE:T,URLSearchParams,atob,location:{search:''},document:{createElement:()=>({getContext:()=>ctx})}});
for(const file of ['relief/grade.js','woodland/garden.js'])vm.runInContext(fs.readFileSync(file,'utf8'),g,{filename:file});
let reference;
for(const model of [false,true]){
 g.location.search=model?'?render&model':'?render';
 const scene=new T.Scene(),start=performance.now(),group=g.addCampusShrubs(T,scene,D);
 scene.updateMatrixWorld(true);
 const ms=Math.round(performance.now()-start);
 const cache=new Set,layout=group.userData.layout;
 let expanded=0,count=0,unique=0,smallest=Infinity;
 const a=new T.Vector3(),b=a.clone(),c=a.clone();
 group.traverse(o=>{
  if(model)assert(!o.isLOD);
  if(!o.isMesh)return;
  const geom=o.geometry,index=geom.index.array,p=geom.attributes.position;
  assert(o.matrixWorld.elements.every(Number.isFinite));
  if(model)assert(!o.material.transparent&&!o.material.alphaTest);
  count++;expanded+=index.length/3;
  if(cache.has(geom))return;
  cache.add(geom);
  unique+=index.length/3;
  for(const key of ['position','normal','color','uv']){
   const attr=geom.getAttribute(key);
   assert.strictEqual(attr.count,p.count);
   assert(attr.array.every(Number.isFinite),o.name);
  }
  for(let i=0;i<index.length;i+=3){
   a.fromBufferAttribute(p,index[i]);b.fromBufferAttribute(p,index[i+1]);c.fromBufferAttribute(p,index[i+2]);
   const area=b.sub(a).cross(c.sub(a)).length()*.5;
   assert(area>1.e-12,o.name+' degenerate triangle');
   smallest=Math.min(area,smallest)
  }
 });
 assert.strictEqual(unique,group.userData.uniqueTriangles);
 if(reference)assert.strictEqual(JSON.stringify(layout),reference);else reference=JSON.stringify(layout);
 console.log({model,ms,specimens:layout.length,families:group.userData.families,meshDefinitions:cache.size,unique,smallest});
 if(model)console.log('Instanced triangle count in the model',expanded);
}
const C=Math.cos(.159),S=Math.sin(.159);
const X=-30-19.54*C+15.62*S,Z=51-19.54*S-15.62*C;
assert(Math.abs(D.gardenFloor(X,Z)-.204)<1.e-7);
assert.strictEqual(D.gardenFloor(X+5,Z),undefined);
console.log('Grille at',X,Z,'height',D.gardenFloor(X,Z),'walk height',D.floorY(X,Z));
if(fs.existsSync('cast/samples.json')){
 const data=JSON.parse(fs.readFileSync('cast/samples.json','utf8')),layout=JSON.parse(reference);
 const beds=[[-33.501,72.872],[-25.866,71.231],[-15.09,70.362],[-8.135,70.78],[-.384,71]];
 let closest=Infinity,margin=Infinity;
 for(const frame of data)for(const [x,y,z]of frame){
  const [u,v]=D.toLawn(x,z);
  for(const [a,b]of beds){
   margin=Math.min(margin,Math.hypot(Math.max(0,Math.abs(u-a)-1.88),Math.max(0,Math.abs(v-b)-1.5)))
  }
  for(const [name,zone,a,b,H,r,s,angle]of layout){
   const dx=u-a,dz=v-b;
   if(Math.abs(dx)>4||Math.abs(dz)>4)continue;
   const c=Math.cos(angle),t=Math.sin(angle);
   closest=Math.min(closest,Math.hypot((dx*c+dz*t)/(r+.52),(dz*c-dx*t)/(s+.52)))
  }
 }
 console.log('Cast frame/actor count, minimum expanded-ellipse ratio, tree bed gap in m',data.length,data[0].length,closest,margin);
 assert(closest>=1&&margin>=.52)
}

