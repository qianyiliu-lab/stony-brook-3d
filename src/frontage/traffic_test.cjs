// Geometry and culling checks independent of the browser or GPU.
const fs=require('node:fs'),path=require('node:path'),T=require('../three.min.js'),vm=require('node:vm');
const read=k=>fs.readFileSync(path.join(__dirname,'..',k),'utf8');
const file=process.argv[2]||'traffic_check.js';
function inspect(native){
 const D=JSON.parse(read('campus.json')),camera=new T.PerspectiveCamera(55,16/9,.18,2813);
 const ctx=vm.createContext({D,THREE:T,T,atob,console,camera,location:{search:native?'?model':''},canvas:()=>new T.Texture()});
 for(let f of ['relief/grade.js','frontage/quads.js','frontage/'+file])vm.runInContext(read(f),ctx);
 const scene=new T.Group();
 camera.position.set(-316,-3.946,-37);camera.lookAt(-355,-4,-59);
 const t=performance.now();
 const traffic=ctx.addTraffic(T,scene,D);scene.updateMatrixWorld(true);
 const elapsed=performance.now()-t;
 const shapes=new Set(),shaders=new Set(),colors=new Set();
 let count=0,faces=0,unique=0;
 scene.traverse(o=>{
  if(!o.isMesh)return;
  count++;
  if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('non-finite transform '+o.name);
  const g=o.geometry;
  faces+=(o.isInstancedMesh?o.count:1)*g.index.count/3;
  if(Array.isArray(o.material))colors.add(g.uuid+o.material[0].uuid);
  if(shapes.has(g))return;
  shapes.add(g);unique+=g.index.count/3;
  for(let [name,attr]of Object.entries(g.attributes)){
   if(!attr.array.every(Number.isFinite))throw Error('invalid '+name);
   if(attr.count!==g.attributes.position.count)throw Error('inconsistent attribute');
  }
  if(g.index.count%3||g.index.array.some(v=>v<0||v>=g.attributes.position.count))throw Error('invalid index '+o.name);
  if(Array.isArray(o.material)&&g.groups.reduce((a,b)=>a+b.count,0)!==g.index.count)throw Error('materials '+o.name);
  for(const m of [o.material].flat())shaders.add(m.name);
 });
 console.log(native?'native':'interactive',Math.round(elapsed)+'ms',traffic.stats,'computed',faces,'unique',unique,shapes.size,'templates',colors.size,'variants',count,'objects');
 if(traffic.stats.retained<2500||traffic.stats.retained>3100)throw Error('Unexpected number of cars');
 if(!native){
  let worst=0,avg=0;let start=performance.now();
  for(let j=0;j<120;j++){
   const s=j*Math.PI/60;
   camera.position.set(Math.cos(s)*333,8,Math.sin(s)*454);
   camera.lookAt(-109,4,-129);
   scene.updateMatrixWorld(true);
   const [l,m,h]=traffic.stats.submitted;
   let n=(l*traffic.stats.geometry[0]+m*traffic.stats.geometry[1]+h*traffic.stats.geometry[2])/8;
   worst=Math.max(worst,n);avg+=n
  }
  console.log('120 views','worst',Math.round(worst),'average',Math.round(avg/120),'ms/frame',+((performance.now()-start)/120).toFixed(3))
 }
}
inspect(false);inspect(true);
