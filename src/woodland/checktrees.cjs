// Offline CPU-only integrity checks against Three.js data structures.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const files=process.argv.slice(2);
const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c);
global.window=global;
Object.assign(global,{D,T,C,V,sin:Math.sin,cos:Math.cos,pi:Math.PI,tau:2*Math.PI,clamp:(p,l,r)=>Math.max(l,Math.min(r,p)),
 group:(n,p)=>{let q=new T.Group;q.name=n;p.add(q);return q},
 camera:new T.PerspectiveCamera(45,16/9,.19,4050),sun:new T.DirectionalLight(),location:{search:files.includes('--model')?'?render&model':'?render'},g:()=>0});
sun.position.set(-.77,.83,.61).multiplyScalar(1200);
sun.shadow.camera.right=220;
T.TextureLoader.prototype.load=function(url,accept){accept();return new T.Texture()};
const w=fs.readFileSync('world.js','utf8');
vm.runInThisContext(w.slice(w.indexOf('class Surface'),w.indexOf('const boxes=')));
const input='botany.js';
const asset='woodland/assets.js';
vm.runInThisContext(fs.readFileSync(asset,'utf8'));
vm.runInThisContext(fs.readFileSync(input,'utf8'));
addWaterfront=()=>{}; addStemZones=()=>{};
// Simulate the parent tree batches. Ground and image loading are stubs.
// Use grovecheck.cjs for the full terrain and real image decoding.
const parent=new T.Group();
for(let near of [true,false]){
 const set=D.trees.filter(([x,z,h,k])=>{
   if((x==156&&z==20)||(x==141&&z==29)||z>-504&&z< -350&&x>-171&&x< -32) return false;
   return near===(Math.hypot(x-121,z)<210||Math.hypot(x+70,z-340)<74||Math.hypot(x+44,z-231)<105)
 });
 const geo=new T.BufferGeometry;
 geo.setAttribute('position',new T.Float32BufferAttribute(new Array(near?947:63).fill(0),3));
 const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),set.length),pose=new T.Object3D;
 m.material.name='Autumn foliage';parent.add(m);
 set.forEach(([x,z,h],i)=>{pose.position.set(x,0,z);pose.scale.set(h,h,h);pose.updateMatrix();m.setMatrixAt(i,pose.matrix)})
}
let t=performance.now();const a=addCanopies(parent);console.log('Construct',a.counts.all,Math.round(performance.now()-t));
let sum=0,zero=0,loose=0;
parent.traverse(o=>{
 if(!o.isInstancedMesh||o.material.name==='Autumn foliage')return;
 const g=o.geometry,idx=g.index.array,p=g.attributes.position,n=g.attributes.normal;
 if(!p.array.every(Number.isFinite)||!n.array.every(Number.isFinite)||!g.attributes.uv.array.every(Number.isFinite))throw Error(o.name);
 let a=V(),b=V(),c=V(),count=0;
 for(let i=0;i<idx.length;i+=3){
  if(idx[i]>=p.count||idx[i+1]>=p.count||idx[i+2]>=p.count)throw Error(o.name+' index range');
  a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);
  if(b.sub(a).cross(c.sub(a)).lengthSq()<=1e-25)count++
 }
 sum+=idx.length/3;zero+=count;
 if(count||o.name.includes('near / limb'))console.log(o.name,p.count,idx.length/3,count,'zero')
});
if(!sum||zero)throw Error('Empty or degenerate woodland geometry');
const original=a.counts;
if(files.includes('--model')){
 if(original.survey+original.supplemental!==original.all)throw Error('Incorrect survey proxy count');
 console.log('Proxy',original.all,sum,zero);process.exit(0)
}
let ms=[],active=[],move=0;
const xy=new T.Vector3(0,0,0);
for(let j=0;j<390;j++){
 camera.position.set(30*Math.sin(j*.016),8+40*(1+Math.cos(j*.031)),100*Math.cos(j*.014));
 camera.lookAt(xy);let t0=performance.now();a.update(j*.0167);ms.push(performance.now()-t0);active.push(a.counts.active);
 const s=a.counts;const counts=Object.values(s.byLOD).reduce((a,b)=>a+b,0);
 if(s.active&&counts!==s.active)throw Error('Visible population mismatch');
 const tier=a.woods.children.find(o=>o.visible),i=tier?.instanceMatrix.version;
 a.update(j*.0167);if(tier&&tier.instanceMatrix.version!==i)move++;
}
const q=a=>{a=a.slice().sort((x,y)=>x-y);return [.05,.5,.95].map(f=>+a[Math.floor(a.length*f)].toFixed(2))};
if(move)throw Error('Redundant writes on repeated pose');
const appended=D.measuredGrove.concat(SBU_WOODLAND.season.surveyPatches);
a.replaceSurvey(appended);
if(a.counts.all!==original.all||a.counts.supplemental)throw Error('Duplicate survey correction');
console.log({sum,zero,active:q(active),ms:q(ms),samePoseReassignments:move,sites:original.all})

