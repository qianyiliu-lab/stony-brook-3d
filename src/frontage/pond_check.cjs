// Check local dimensions and all GLTF vertex channels in a headless scene.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const ctx=vm.createContext({T,D,console,facade:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()],canvas:()=>new T.Texture(),g:(x,z)=>1.03});
for(let file of ['fabric.js','frontage/pond_check.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const quads=process.argv.includes('quads');
if(quads)vm.runInContext(fs.readFileSync('frontage/quad_check.js','utf8'),ctx);
const root=quads?ctx.addQuadFrontage(T,new T.Group(),D):ctx.addRothFrontage(T,new T.Group(),D);
let total=0,meshes=0;
for(const group of root.children){
 let tri=0;
 group.traverse(o=>{
  if(!o.isMesh)return;
  for(let attr of Object.values(o.geometry.attributes)){
   if(!attr.array.every(t=>Number.isFinite(t)))throw Error('Invalid attribute on '+o.name)
  }
  let b=o.geometry;
  if(b.attributes.normal.count!==b.attributes.position.count||b.attributes.color.count!==b.attributes.position.count)throw Error('Attribute count mismatch');
  if(b.index.array.some(i=>i>=b.attributes.position.count))throw Error('Out of range faces in '+o.name);
  tri+=b.index.count/3;meshes++
 });
 total+=tri;
 const box=new T.Box3().setFromObject(group);
 console.log(group.name,tri,[...box.min.toArray(),...box.max.toArray()].map(t=>+t.toFixed(2)))
}
console.log('Triangles',total,'meshes',meshes)
