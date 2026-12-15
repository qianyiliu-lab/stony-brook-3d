// Exercise the real navigation code on the same relief and geometry used
// by the site. No browser or GL device is required.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const ctx=vm.createContext({THREE:T,D,atob,console,location:{search:''},matchMedia:()=>({matches:false}),canvas:()=>new T.Texture(),facade:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]});
for(let file of ['relief/grade.js','world.js','fabric.js','interiors/rooms.js','frontage/quads.js','frontage/roth.js','explore.js']){
 let code=fs.readFileSync(file,'utf8');
 if(file==='world.js')code=code.split('const scene=')[0];
 vm.runInContext(code,ctx)
}
const scene=new T.Group();
ctx.addQuadFrontage(T,scene,D);
if(process.argv.includes('traffic')){
 const layer=process.argv.includes('trial')?'frontage/traffic_check.js':'frontage/traffic.js';
 vm.runInContext(fs.readFileSync(layer,'utf8'),ctx);
 ctx.addTraffic(T,scene,D)
}
scene.updateMatrixWorld(true);
const walk=ctx.campusWalk(D);
const quad={chem:[60911995,.1532796351],phys:[60912003,.1576311952],math:[60912002,.1567194484],sim:[289263333,-.194],bridge:[289263333,.156]};
quad.frey=[60911996,.15328];
quad.ess=[54722289,.1538919419];
quad.harr=[60912004,.1594970531];
quad.rec=[551685386,.161722425];
const probe=(k,u,v)=>{
 const [id,a]=quad[k],b=D.b.find(s=>s.id===id),c=Math.cos(a),s=Math.sin(a);
 return [b.x+u*c-v*s,b.z+u*s+v*c]
};
const traces=[
 ['rec','upper gym walk',[[27.787,-20.449],[23.831,-20.441],[23.837,-6.332],[24.123,34.449]]],
 ['rec','stadium ramp',[[29.717,31.277],[25.791,31.214],[25.891,-5.538],[23.889,-5.527]]],
 ['rec','glass entry',[[-36.201,62.829],[-32.042,48.719],[-32.027,36.147],[-30.173,36.139]]],
 ['rec','sidewalk',[[36.914,51.212],[-24.81,51.203],[-24.998,48.151],[-25.04,46.514]]],
 ['harr','business entry',[[-17.953,36.471],[-18.997,28.932],[-19.266,19.383]]],
 ['ess','ESS west steps',[[1.271,-40.123],[11.597,-40.123],[11.589,-20.449],[17.442,-20.472],[17.443,-9.558],[9.484,-9.549],[9.397,4.924],[-4.604,5.023]]],
 ['ess','ESS east terrace',[[43.675,-9.967],[38.616,-9.967],[23.394,-2.364],[20.124,2.981],[8.291,2.931],[7.344,5.167],[-4.526,5.087]]],
 ['ess','ESS northeast',[[42.764,-17.717],[29.054,-17.713],[17.071,-17.748],[17.071,-7.118]]],
 ['ess','ESS wing',[[30.375,8.288],[22.996,8.517],[22.968,11.182],[20.699,11.181]]],
 ['ess','ESS from Harriman',[[1.943,-55.333],[1.933,-45.347],[1.912,-11.071],[5.63,-7.628],[5.63,.082]]],
 ['frey','stairs and entry',[[10.733,-45.769],[.207,-45.796],[-.709,-39.373],[-.671,-32.211]]],
 ['chem','east bypass',[[42.993,26.353],[42.993,-27.291]]],
 ['chem','undercroft',[[27.184,24.64],[27.184,-27.351]]],
 ['math','under north link',[[-21.358,-20.689],[5.377,-20.689]]],
 ['math','sculpture apron',[[52.78,21.971],[48.669,22.04],[46.7,27.085],[41.671,28.119]]],
 ['phys','stair',[[18.355,51.621],[18.372,35.361],[17.893,26.731]]],
 ['phys','ramp',[[14.812,51.74],[14.721,33.453],[14.362,27.133]]],
 ['bridge','under glass link',[[33.97,-15.037],[33.97,-8.177],[32.9,3.434]]],
 ['sim','west lane',[[22.073,26.864],[22.053,23.711],[22.052,13.585],[23.98,9.221]]],
 ['sim','east lane',[[25.177,26.882],[25.122,13.763],[24.113,9.257]]],
 ['sim','waterfall',[[24.76,26.949],[16.123,25.188],[14.376,22.611]]],
];
const blocked=[['chem',0,0],['phys',0,0],['math',0,0],['math',42.376,22.237],['math',-10.654,-25.476],['sim',14.573,17.314],['sim',23.701,18.442],['sim',23.452,8.041]];
blocked.push(['ess',-5.713,5.021],['ess',12.62,8.242],['ess',31,-12.11],['ess',-2.219,7.387],['ess',42.317,-.373]);
blocked.push(['harr',-17.21,18.4],['harr',-30.03,21.959],['harr',-22.327,19.764]);
blocked.push(['rec',-29.518,36.097],['rec',24.941,27.161],['rec',22.656,13.923],['rec',-25,45.631],['rec',0,0]);
let failures=0,N=0;
for(const [x,z]of [[-80.215,-217.626],[-80.922,-218.602]]){
 const y=D.floorY(x,z);
 const ray=new T.Raycaster(new T.Vector3(x,y+1,z),new T.Vector3(0,-1,0),0,2);
 const nearest=ray.intersectObject(scene,true)[0];
 const height=nearest?.point.y;
 console.log('Rec centre floor',x,z,'controller',y,'mesh',height);
 if(!Number.isFinite(height)||Math.abs(y-height)>.01)failures++
}
for(let [k,name,vertices]of traces){
 let max=0,first=null,errors=0;
 for(let i=1;i<vertices.length;i++){
  let [a,b]=vertices[i-1],[u,v]=vertices[i];
  let n=Math.ceil(Math.hypot(u-a,v-b)/.059);
  let previous=null;
  for(let j=0;j<=n;j++){
   const U=a+(u-a)*j/n,V=b+(v-b)*j/n;
   const [x,z]=probe(k,U,V),y=D.floorY(x,z);
   if(!Number.isFinite(y)||Math.abs(y-D.outdoorY(x,z))>1e-7)throw Error('Inconsistent outdoor height');
   N++;
   const q=walk.locate(x,z,y);
   const step=j&&previous?Math.abs(y-previous.floor):0;
   max=Math.max(max,step);
   let collision=false;
   if(q&&previous){
    const p=walk.move(previous,x-previous.x,z-previous.z);
    collision=Math.hypot(p.x-x,p.z-z)>.00001
   }
   if(!q||collision||step>.548){
    first??={u:+U.toFixed(3),v:+V.toFixed(3),step:+step.toFixed(3),floor:+y.toFixed(3),wall:!q};
    errors++
   }
   previous=q&&{x,z,...q}
  }
 }
 console.log(name,errors?'FAILED':'ok','max step',+max.toFixed(3),'errors',errors,JSON.stringify(first));
 failures+=errors
}
for(let [k,u,v]of blocked){
 const [x,z]=probe(k,u,v);
 if(walk.locate(x,z,D.floorY(x,z))){console.log('Should be blocked',k,u,v);failures++}
}
console.log(N,'ground samples',blocked.length,'solid samples',failures,'failures');
if(failures)process.exitCode=1;
