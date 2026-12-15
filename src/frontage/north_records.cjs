// Export the exact pre/post ground edits applied by quads.js and camera
// candidates for a release build, in the same world units as world.pose.
const fs=require('node:fs'),vm=require('node:vm');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const raw=D.ground.slice();
const trees=D.trees;
vm.runInNewContext(fs.readFileSync('frontage/quads.js','utf8'),{D});
const result={description:'World [east,south,original elevation,new elevation] in metres',paving:{simons:[],ess:[]},excludedTrees:trees.filter(t=>!D.trees.includes(t))};
for(let i=0;i<raw.length;i++){
 if(D.ground[i]===raw[i])continue;
 const n=1+2*D.R/D.step;
 const x=(i%n)*D.step-D.R,z=Math.floor(i/n)*D.step-D.R;
 result.paving[x< -280?'simons':'ess'].push([x,z,raw[i],D.ground[i]])
}
for(const [k,list]of Object.entries(result.paving))console.log(k,list.length,'maximum cut',Math.max(...list.map(q=>q[2]-q[3])).toFixed(3));
fs.writeFileSync('frontage/terrain_adjustments.json',JSON.stringify(result,null,1));
const views=require('./north_cameras.cjs');
const candidates={};
for(let name of 'mathStone mathSun mathArt mathClose simGlass simPlanters simWater simStair simRoof essPhoto essDome essTerrace harrPhoto chemNorth chemBird physRear physFront recNoon recPhoto recTwilight nHill nTower'.split(' ')){
 const [id,a,[p,t,f,k,rise=0,wide=56]]=views[name];
 const b=D.b.find(q=>q.id===id)||{x:0,z:0};
 const world=([u,y,v])=>[b.x+Math.cos(a)*u-Math.sin(a)*v,y,b.z+Math.sin(a)*u+Math.cos(a)*v].map(x=>+x.toFixed(4));
 // Keep the same principal ray if the film camera cannot use lens shift.
 const camera=world(p),aim=world(t);
 const aimNoShift=aim.slice();
 aimNoShift[1]=+(aim[1]+2*rise*Math.hypot(aim[0]-camera[0],aim[2]-camera[2])*Math.tan(f*Math.PI/360)).toFixed(4);
 candidates[name]={camera,aim,fov:f,light:k,rise,wide,aimNoShift}
}
fs.writeFileSync('frontage/film_north.json',JSON.stringify(candidates,null,1));
