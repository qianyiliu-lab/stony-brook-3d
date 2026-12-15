// Headless route test using the actual room registry, collider buckets,
// floor function and Three.js objects. Canvas is inert because no draw occurs.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm'),path=require('path');
const D={};
const ctx=vm.createContext({THREE:T,T,D,console,location:{search:''},matchMedia:()=>({matches:false}),facade:[{map:null}],canvas:()=>null});
for(const f of ['fabric.js','interiors/rooms.js','interiors/ficus.js','frontage/theatre.js'])vm.runInContext(fs.readFileSync(path.resolve(f),'utf8'),ctx);
const room=ctx.addTheatre(T,new T.Group(),D);
console.log('Built',room.root.userData.seating,'collisions',room.walls.length);
let fail=0,total=0,iterator=0,longest=0,route=0;
function check(points){
 let last;
 for(let i=1;i<points.length;i++){
  let [a,b]=points[i-1],[c,d]=points[i],L=Math.hypot(c-a,d-b),n=Math.ceil(L/.034);
  route+=L;
  for(let k=0;k<=n;k++){
   let u=a+(c-a)*k/n,v=b+(d-b)*k/n;
   let [X,Z]=room.world(u,v),hit=D.rooms.at(X,Z,last);
   const blocked=!hit||!D.rooms.clear(X,Z,last);
   const delta=last==null?0:Math.abs(last-hit?.floor);
   if(blocked||delta>.213){
    if(fail++<9)console.log('collision',i,'at',u.toFixed(3),v.toFixed(3),'h',last,'to',hit?.floor,'blocked',blocked)
   }
   if(delta>longest)longest=delta;
   last=hit?.floor;total++
  }
 }
}
for(const f of [-1,1]){
 let x=30.58+f*11.32,x2=30.58+f*13.021,x3=30.58+f*7.309;
 let seq=[[30.5,-52.47],[30.58,-60.27],[x,-60.27],[x,-62.31],[x2,-62.88],[x2,-93.425],[x3,-92.475],[x3,-95.51],[30.58,-95.52]];
 check(seq);check(seq.reverse());
}
check([[13.24,-50.53],[23.39,-50.54],[23.39,-52.353]]);
for(const v of room.views){
 const [x,y,z]=v.eye,h=room.floor(x,z,y-1.59);
 console.log(v.en,h,room.solid(x,z,h)?'blocked':'clear')
}
console.log({fail,total,longest,route});
if(fail)process.exitCode=1;
