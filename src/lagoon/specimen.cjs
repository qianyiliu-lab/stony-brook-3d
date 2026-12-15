// Check the authored metre coordinates before involving a renderer.
// Reads the exact WebGL rig. Images are not needed to examine geometry.
const fs=require('fs'),vm=require('vm'),path=require('path');
const T=require('../three.min.js');
const out=path.resolve(__dirname,'../proof/hull');
fs.mkdirSync(out,{recursive:true});
const D={siteSurvey:{pond:0}};
const context=vm.createContext({D,T,Blob,URL,atob,console,TextDecoder,location:{search:'?model'}});
T.TextureLoader.prototype.loadAsync=async ()=>new T.Texture();
for(const src of ['birds-data.js','primaries.js','wildfowl.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,src),'utf8'),context,{filename:src});
(async()=>{
 const flock=await context.createFlock(T,new T.Group(),D);
 for(let index of [0,1,4]){
   const b=flock.entries[index],stats=[];
   const extract=(o,k)=>{
      const g=o.geometry,a=g.attributes;
      const n=a.position.count;
      const file=(s,arr)=>fs.writeFileSync(path.join(out,b.kind+k+s+'.bin'),Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
      file('P',a.position.array);file('C',a.color.array);file('I',new Uint32Array(g.index.array));
      file('N',a.normal.array);file('U',a.uv.array);
      if(!Object.values(a).every(q=>q.array.every(Number.isFinite)))throw Error(o.name);
      if(!g.morphAttributes.position.every(q=>q.count===n&&q.array.every(Number.isFinite)))throw Error(o.name+' targets');
      const count=g.index.count/3;
      stats.push([o.name,n,count])
   };
   extract(b.mesh,0);
   b.mesh.children.forEach((c,i)=>extract(c,i+1));
   console.log(JSON.stringify(stats));
 }
})().catch(e=>{console.error(e);process.exit(1)})
