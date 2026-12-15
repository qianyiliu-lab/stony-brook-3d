/* Verify SAC doors, changes of level and interior viewpoints using the runtime collision model. */
const fs=require('fs'),vm=require('vm'),THREE=require('../three.min.js');
const g=new Proxy({}, {get:(s,k)=>s[k]||((...args)=>g)});
const ctx=vm.createContext({THREE,window:{},atob,URLSearchParams,location:{search:''},console,
  document:{createElement(){return {getContext(){return g}}}}});
for(const name of ['data.js','relief/grade.js','fabric.js','interiors/rooms.js','cast/sac-room.js','sac.js']){
 const src=process.argv.includes('dev')&&name==='cast/sac-room.js' ?
       fs.readFileSync('cast/sac-interior-dev.js','utf8')+fs.readFileSync('cast/sac-finish.tmp','utf8'):
       fs.readFileSync(process.argv.includes('dev')&&name==='sac.js'?'cast/sac-dev.js':name,'utf8');
 vm.runInContext(src,ctx,{filename:name});
}
const D=vm.runInContext('D',ctx);D.g=D.groundAt;
const root=ctx.addSAC(THREE,new THREE.Group(),D),room=D.rooms.registry.get('sac');
root.updateMatrixWorld(true);
const d=.16,S=1e4,U=1e8;
const key=(i,j,h)=>i+S*j+(h>2.36?U:0);
const visited=new Map(),q=[];
function attempt(i,j,h,prev){
  const x=i*d,z=j*d,y=room.floor(x,z,h),k=key(i,j,y);
  if(y==null||Math.abs(h-y)>.208||visited.has(k)||room.solid(x,z,y,.25))return;
  const a={i,j,y,k,prev};visited.set(k,a);q.push(a)
}
attempt(Math.round(-64.9/d),Math.round(-8.11/d),-.35,-1);
for(let j=0;j<q.length;j++){
 const a=q[j],{i,y,k}=a;
 for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]])attempt(i+u,a.j+v,y,k)
}
console.log(q.length,'connected cells',room.walls.length,'colliders',D.interiorPeople.length,'guests');
const locs=room.views.map(v=>[v.en,v.eye[0],v.eye[2],v.eye[1]-1.6]);
const pole=1.37*(1-3/18);
function vestibule(name,x,z,a,y,d=3.4){
 const far=[x+1.4*Math.sin(a),y,z-1.4*Math.cos(a)],into=[x-d*Math.sin(a),y,z+d*Math.cos(a)];
 locs.push([name,far[0],far[2],y]);
 const [o,t]=[far,into].map(p=>new THREE.Vector3(...room.world3(p)));
 const ray=new THREE.Raycaster(o.add(new THREE.Vector3(0,1.33,0)),t.sub(new THREE.Vector3(...room.world3(far))).normalize(),0,d+1.4);
 const hits=ray.intersectObject(root,true).map(hit=>[hit.object.name,+hit.distance.toFixed(2)]);
 console.log('Portal',name,hits)
}
vestibule('north',-64.9,-8.71,0,-.398);
vestibule('west',-74.62,14.31,-Math.PI/2,-.398);
vestibule('market',-23.37,-4.79,0,.49);
vestibule('east',-1.204+(17.85*Math.cos(1.37/18)+1.36)*Math.sin(pole),.584-(17.85*Math.cos(1.37/18)+1.36)*Math.cos(pole),pole,.49,2.2);
locs.push(['steps',-55.2,4.3,.02],['ramp',-56.6,16.77,.02],['passage',-49.4,3.6,.49],['deli',-15.51,1.9,.49],['grill',4.1,5.46,.49],['lower stair',13.16,-3.74,.49],['top stair',13.16,4.17,4.074],['loft',-3.3,7.44,4.074]);
for(const [name,u,v,y] of locs){
 const h=room.floor(u,v,y),blocked=room.solid(u,v,h);
 const reached=visited.has(key(Math.round(u/d),Math.round(v/d),y));
 console.log(name,h,blocked?'BLOCKED':reached?'OK':'UNREACHABLE');
 if(blocked||!reached){
   let nearest=[Infinity];
   for(const p of q){const dist=Math.hypot(p.i*d-u,p.j*d-v,p.y-y);if(dist<nearest[0])nearest=[dist,p.i*d,p.j*d,p.y]}
   console.log('  nearest',nearest)
 }
}
