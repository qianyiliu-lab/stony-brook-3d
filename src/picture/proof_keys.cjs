/* Verify the moving action in the same theatre geometry as the campus. */
'use strict';
const assert=require("assert/strict"),fs=require("fs");
process.argv[2]='theatre';
const {D,THREE:T,room}=require('../cast/room-snapshot.cjs').isolated(true);
const pick=label=>room.root.children.filter(o=>o.name.startsWith('Staller • '+label));
const keys=pick('action '),damps=pick('damper ').filter(o=>Number.isInteger(o.userData.midi)),pedal=pick('sustain lever')[0];
assert.equal(keys.length,88);assert.equal(damps.length,66);assert(pedal);
const tally=[];
for(const prefix of ['action ','damper ','sustain lever','quilted hide']){
 let failures=0,tri=0,v=0,small=0;
 for(const o of pick(prefix)){
  const g=o.geometry,a=g.attributes.position,n=g.attributes.normal;
  assert(n.array.every(Number.isFinite)&&a.array.every(Number.isFinite));
  const x=new T.Vector3(),y=x.clone(),z=x.clone();
  for(let i=0;i<n.count;i++)if(Math.abs(x.fromBufferAttribute(n,i).length()-1)>.005)failures++;
  const ii=g.index.array;
  for(let j=0;j<ii.length;j+=3){
    x.fromBufferAttribute(a,ii[j]);y.fromBufferAttribute(a,ii[j+1]);z.fromBufferAttribute(a,ii[j+2]);
    if(y.sub(x).cross(z.sub(x)).length()<1e-11)small++
  }
  tri+=ii.length/3;v+=a.count;
 }
 assert.equal(failures,0,prefix+' invalid normals');
 assert.equal(small,0,prefix+' degenerate faces');
 tally.push({name:prefix,triangles:tri,vertices:v})
}
D.playAction(-1);
const rest=damps.map(o=>o.position.y);
let maxLift=0,up=0,dip=0,moving=0,movingAlone=0;
const notes=new Set;
for(let i=0;i<70*48;i++){
 const t=i/48;
 if(D.playAction(t))moving++;
 assert.equal(D.playAction(t),false);
 let count=0;
 for(const key of keys)if(Math.abs(key.rotation.x)>.000002){
    if(key.rotation.x<0||key.rotation.x>.026)throw Error(key.name);
    notes.add(key.userData.midi);dip++;
 }
 for(let j=0;j<66;j++){
   let h=damps[j].position.y-rest[j];
   assert(h>=-.0000001&&h<.0052001);maxLift=Math.max(maxLift,h);
   if(h>.001)count++
 }
 if(count===66)up++;
 if(count>0&&count<26&&pedal.rotation.x<.001)movingAlone++;
}
assert(up>2200&&moving>340&&dip>500&&movingAlone>1);
assert(notes.size>19);
D.playAction(-1);
assert(damps.every((o,i)=>Math.abs(o.position.y-rest[i])<1e-8));
const data={tally,maxLift,heldFrames:up,activeFrames:moving,independentLiftFrames:movingAlone,played:notes.size};
console.log(data);
fs.writeFileSync('proof/keyboard.json',JSON.stringify(data,null,2));
