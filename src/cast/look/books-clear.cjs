/* Offline motion capture from the same joint solver used in the campus.
   Update the room/pond roster with node cast/sac-check.cjs release campus trace ...
   before taking samples. No browser or GPU is needed for this step. */
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const T=require('../../three.min.js'),root=path.resolve(__dirname,'../..'),cache=path.join(__dirname,'cache');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const input=JSON.parse(read('cast/look/cache/scene-actors.json'));
const fps=24,duration=60,clip=5,overlap=12,count=fps*duration+1,short=fps*clip+overlap+1;
const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console,
  Image:class{set src(v){this.onload()}},document:{createElement(){return {getContext(){return {fillRect(){},save(){},restore(){},transform(){}}}}}}});
for (const file of ['data.js','relief/grade.js','cast/look/cache/people-data.js','cast/look/people.js'])vm.runInContext(read(file),ctx,{filename:file});
const D=vm.runInContext('D',ctx);
require('./replay.cjs')(D,input);
D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
const cast=ctx.addPeople(T,new T.Group(),D),bones=ctx.window.SBU_CAST.bones;
if(cast.count!==input.actors.length)throw Error('Changed actor roster');
cast.update(2);

const a=.157,ca=Math.cos(a),sa=Math.sin(a);
const uv=(x,z)=>[ca*(x-93)+sa*(z+46),-sa*(x-93)+ca*(z+46)];
const bench=[[-28.36,65.37,1.96,.6],[-31.87,65.34,1.96,.6],[-35.67,65.30,1.96,.6],[-27.7,62.25,1.46,1.65]];
const rects=bench.map(([x,y,w,h])=>[x-w/2,x+w/2,y-h/2,y+h/2]);
const best=bench.map(()=>[Infinity]),p=cast.actors[17],mod=p.model,attr=mod.g.attributes.position;
const {weights,joints}=mod;
let samples=0,states=0;
for(let frame=0;frame<=1440;frame++){
  cast.update(frame/24);
  const o=p.mesh,root=o.position,[u,v]=uv(root.x,root.z),angle=o.rotation.y+a;
  if(u< -37.85||u> -26.1)continue;
  states++;
  const c=Math.cos(angle)*p.scale,s=Math.sin(angle)*p.scale;
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);let X=0,Z=0;
    for(let k=i*4;k<i*4+4&&weights[k];k++){
      const q=p.transforms[joints[k]].elements,w=weights[k]/255;
      X+=w*(q[0]*x+q[4]*y+q[8]*z+q[12]);
      Z+=w*(q[2]*x+q[6]*y+q[10]*z+q[14])
    }
    const U=u+X*c+Z*s,V=v+Z*c-X*s;
    for(let j=0;j<rects.length;j++){
      const [x0,x1,y0,y1]=rects[j],dx=Math.max(x0-U,0,U-x1),dy=Math.max(y0-V,0,V-y1),r=dx*dx+dy*dy;
      if(r<best[j][0])best[j]=[r,frame,mod.tint[i],U,V];
    }
    samples++
  }
}
console.log('Walk',p.id,'states',states,'vertices',samples,'distance metres',best.map(([d,f,t,u,v])=>[+Math.sqrt(d).toFixed(4),f,t,u.toFixed(3),v.toFixed(3)]))
