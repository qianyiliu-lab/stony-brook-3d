// Validate the Administration parking shell before the live browser test.
const fs=require('fs'),path=require('path'),vm=require('vm'),T=require('../three.min.js');
const read=s=>fs.readFileSync(path.join(__dirname,'..',s),'utf8');
const D=JSON.parse(read('campus.json'));
const scene=new T.Group(),garage=new T.Group();
const source=read('frontage/parking/garage_qa.js');
const A=.157,ca=Math.cos(A),sa=Math.sin(A),world=(x,z)=>[224+x*ca-z*sa,34.3+x*sa+z*ca];
const context=vm.createContext({THREE:T,T,console,atob,D,A,ca,sa,garage,world,pi:Math.PI,cos:Math.cos,sin:Math.sin,mix:(x,y,t)=>x+(y-x)*t,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),label:()=>{},ran:()=>.417});
for(let f of ['relief/grade.js','fabric.js'])vm.runInContext(read(f),context);
D.g=D.groundAt;
vm.runInContext('const P=new Fabric(T,garage),p=(...args)=>P.block(...args),line=(r,m,c,a,b,w,n=7,d=w,caps=true)=>r.rod(m,c,a,b,w,d,n,caps),face=(name,o)=>P.surface(name,o),ground=(x,z)=>D.groundAt(...world(x,z));',context);
const layers='garageM roofM railP roadMark pLamp steel blind concrete coat'.split(' ');
for(let tag of layers)context[tag]=new T.MeshStandardMaterial({name:tag,vertexColors:true});
for(let tag of 'cream sand white al'.split(' '))context[tag]=0xefefef;
const start=source.indexOf(' // Split-level parking'),end=source.indexOf(' function point(x,y,z,color,intensity,distance)',start);
vm.runInContext(source.slice(start,end)+'\nP.flush();',context);
let faces=0,zero=0;
garage.traverse(o=>{
 if(!o.isMesh)return;
 const g=o.geometry;
 for(let attr of Object.values(g.attributes))if(!attr.array.every(Number.isFinite))throw Error('Nonfinite '+o.name);
 const positions=g.attributes.position,ids=g.index.array;
 for(let i=0;i<ids.length;i+=3){
  const P=j=>new T.Vector3().fromBufferAttribute(positions,ids[i+j]);
  const p=P(0);if(P(1).sub(p).cross(P(2).sub(p)).length()<1e-7)zero++;
  faces++
 }
});
const cars=D.garageVehicles;
garage.position.set(224,0,34.3);garage.rotation.y=-A;garage.updateMatrixWorld(true);
const ray=new T.Raycaster();ray.far=.29;ray.ray.direction.set(0,-1,0);
const fleet=JSON.parse(read('frontage/parking/bays.json')).fleet;
const runningGear=[[-1.254,1.266],[-1.369,1.406],[-1.311,1.389],[-1.347,1.426],[-1.299,1.338],[-1.55,1.492],[-1.501,1.481],[-1.322,1.341]];
let gaps=0,badContact=0,worst=0;
function contact(c,d){
 const [x,z,a,k,,,]=c,[X,Z,A,K]=d;
 const extents=q=>[fleet[q[3]][0]*q[5]*.5,fleet[q[3]][1]*q[5]*.5];
 const radius=(q,b)=>{const [u,v]=extents(q);return u*Math.abs(Math.cos(q[2]-b))+v*Math.abs(Math.sin(q[2]-b))};
 return [a,A,a+Math.PI/2,A+Math.PI/2].every(b=>Math.abs((X-x)*Math.cos(b)+(Z-z)*Math.sin(b))<radius(c,b)+radius(d,b))
}
for(let [x,z,a,k,c,scale,y,gx,gz]of cars){
 if(![x,z,a,k,c,scale,y,gx,gz].every(Number.isFinite))throw Error('Invalid car');
 if(Math.hypot(gx,gz)>.104)throw Error('Excessive slope');
 for(let [X,Z,A,K,C,S,Y]of cars){
  if(y===Y||Math.abs(Y-y)>1.811)continue;
  if(contact([x,z,a,k,c,scale],[X,Z,A,K,C,S]))gaps++
 }
 for(let i of runningGear[k])for(let j of [-.757,.757]){
  const X=x+scale*(Math.cos(a)*i-Math.sin(a)*j),Z=z+scale*(Math.sin(a)*i+Math.cos(a)*j);
  const h=y+scale*(gx*i+gz*j);
  ray.ray.origin.set(X,h+.138,Z);
  const test=ray.intersectObject(garage,true)[0];
  const err=test?Math.abs(h-test.point.y):1;
  worst=Math.max(worst,err);
  if(err>.048)badContact++
 }
}
console.log({faces,zero,cars:cars.length,gaps,badContact,worst});
if(zero||gaps||badContact)throw Error('Geometry check failed')
