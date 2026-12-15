// Save the same viewport targets used in frontage/traffic_trial.cjs.
const fs=require('node:fs'),vm=require('node:vm'),T=require('../three.min.js');
const views=require('./traffic_views.cjs');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const ctx=vm.createContext({D,THREE:T,T,atob,console,location:{search:''}});
for(let file of ['relief/grade.js','frontage/quads.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const candidates={};
for(let name of 'simCenter simClose simWalk lot0 lot1 lot8 garageFly garageGate garageRoad garageRamp garageParking garageRise garageWalk garageEast garageTop car1 wheel1 tail3 car7 recPhoto recNoon recFriends recFriends2 recFaces chemistry toll wide bird'.split(' ')){
 const [p,t,f,k,rise=0,wide=56,absolute=false]=views[name];
 const world=([x,y,z])=>[x,y+(absolute?0:D.groundAt(x,z)),z].map(v=>+v.toFixed(4));
 const camera=world(p),aim=world(t);
 const aimNoShift=aim.slice();
 aimNoShift[1]=+(aim[1]+2*rise*Math.hypot(aim[0]-camera[0],aim[2]-camera[2])*Math.tan(f*Math.PI/360)).toFixed(4);
 candidates[name]={camera,aim,fov:f,light:k,rise,wide,aimNoShift}
}
fs.writeFileSync('frontage/film_traffic.json',JSON.stringify(candidates,null,1));
console.log(Object.keys(candidates).length+' world camera poses');
