// Check the authored metre coordinates before involving a renderer.
// Reads the exact WebGL rig. Images are not needed to examine geometry.
const fs=require('fs'),vm=require('vm'),path=require('path');
const T=require('../three.min.js');
const out=path.resolve(__dirname,'../proof/hull');
fs.mkdirSync(out,{recursive:true});
const D={siteSurvey:{pond:-.735}};
const context=vm.createContext({D,T,Blob,URL,atob,console,TextDecoder,location:{search:'?model'}});
T.TextureLoader.prototype.loadAsync=async ()=>new T.Texture();
for(const src of ['birds-data.js','primaries.js','wildfowl.js','dew.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,src),'utf8'),context,{filename:src});
(async()=>{
 const flock=await context.createFlock(T,new T.Group(),D);

 const data=flock.drips.trace();
 let summary=data.drops.map(a=>a.reduce((n,v)=>v.length+n,0));console.log(summary);
 if(process.argv.includes("--bake")){
     const output=JSON.stringify(data);
     fs.writeFileSync(path.resolve(__dirname,'beads.json'),output);
     console.log("Baked beads",output.length);return;
 }
 for(let index of [0,1,4]){
   const e=flock.entries[index],tip=context.billAnchor(T,e);
   console.log(index,e.kind,tip.depth,tip.nodes.map(n=>n.base.toArray().map(v=>Math.round(v*1000))));
   let a=[];
   for(let t=0;t<=16.35+index*.79;t+=.025){
       let p=tip.at(t),p2=tip.at(t+.025);
       if(Math.sign(p.y+.735)!==Math.sign(p2.y+.735))a.push([t.toFixed(3),p.y.toFixed(3),p2.y.toFixed(3),e.poseAt(t).drink.toFixed(3)]);
   }
   console.log(a);
 }
})().catch(e=>{console.error(e);process.exit(1)})
