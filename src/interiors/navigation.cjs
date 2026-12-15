// Check public routes against production geometry, not a second floor implementation.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm'),path=require('path');
const D={fromLawn:(u,v)=>[93+Math.cos(.157)*u-Math.sin(.157)*v,-46+Math.sin(.157)*u+Math.cos(.157)*v]};
const document={createElement:()=>({getContext(){return {
   createImageData:(n,m)=>({data:new Uint8Array(n*m*4)}),putImageData(){},fillRect(){},fillText(){}
}}})};
const ctx=vm.createContext({THREE:T,T,D,console,location:{search:''},document});
for(const f of ['fabric.js','interiors/rooms.js','interiors/joinery.js','interiors/reading.js','interiors/library.js'])vm.runInContext(fs.readFileSync(path.resolve(f),'utf8'),ctx);
const room=ctx.addMelville(T,new T.Group(),D);
let results={people:D.interiorPeople.length,solids:room.walls.length,views:[],paths:[],fails:0,samples:0,maxStep:0,metres:0};
function run(name,points,h){
 let n=0,m=0,faults=[],stuck=false,peak=0,lo=h,hi=h;
 for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[c,d]=points[i],distance=Math.hypot(a-c,b-d),len=Math.ceil(distance/.0312);
   m+=distance;
   for(let j=1;j<=len;j++){
     const u=a+(c-a)*j/len,v=b+(d-b)*j/len,[X,Z]=room.world(u,v),hit=D.rooms.at(X,Z,h);
     const free=D.rooms.clear(X,Z,h),raise=Math.abs((hit?.floor??h)-h),problem=!free||raise>.218;
     if(problem&&!stuck)faults.push([i,+u.toFixed(3),+v.toFixed(3),h,hit?.floor,free]);
     if(problem)results.fails++;
     stuck=problem;
     h=hit?.floor??h;peak=Math.max(peak,raise);lo=Math.min(lo,h);hi=Math.max(hi,h);n++;
   }
 }
 results.paths.push({name,faults,n,m,peak,lo,hi,end:h});
 results.maxStep=Math.max(results.maxStep,peak);results.samples+=n;results.metres+=m;
 return h;
}
function both(name,path){
 const h=run(name,path,.48);run(name+' return',path.slice().reverse(),h)
}
let east=[[-23.41,4.6],[-29.4,4.6],[-44.22,4.6]];
both('East to South',east.concat([[-44.43,27.6],[-43.23,37.8],[-43.23,62.588]]));
both('Gallery stair',east.concat([[-44.28,10.65],[room.gallery.stairX,11.285],[room.gallery.stairX,22.944],[-40.035,23.366],[-40.035,32.269]]));
both('Gallery balcony',east.concat([[-44.28,10.65],[room.gallery.stairX,11.285],[room.gallery.stairX,22.944],[-40.035,23.366],[-40.035,-23.653]]));
both('Central reading room',east.concat([[-46.63,5.473],[-51.59,5.47],[-52.459,8.596],[-58.093,8.146],[-66.672,8.256]]));
const {nx,nz,rs}=room.reading.northStair;
const turn=Array.from({length:101},(_,i)=>[nx+rs*Math.cos(i*Math.PI/100),nz-rs*Math.sin(i*Math.PI/100)]);
both('North gallery to stacks',east.concat([[-44.287,-23.956],[-44.28,-28.329],[-50.248,-28.329],...turn,[-56.588,-33.72],[-80.891,-33.72],[-84.183,-33.64],[-82.236,-46.114],[-82.217,-52.06],[-60.294,-52.06]]));
for(let v of room.views){
 let [x,y,z]=v.eye,ground=room.floor(x,z,y-1.68),open=ground!==null&&!room.solid(x,z,ground);
 if(!open)results.fails++;
 results.views.push([v.en,ground,open])
}
console.log(JSON.stringify(results,null,1));
if(process.argv.includes('save'))fs.writeFileSync('proof/inside.json',JSON.stringify(results,null,2));
if(results.fails)process.exitCode=1;
