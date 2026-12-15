/* Fixture-only GLB of selected clothed actors for Blender integration checks.
   The production campus GLB and published files are intentionally untouched. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const input=JSON.parse(fs.readFileSync(path.resolve('cast/look/cache/scene-actors.json'),'utf8'));
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--ignore-gpu-blocklist','--use-angle=d3d11']});
 try{
   const p=await browser.newPage({viewport:{width:512,height:256}});
   p.on('pageerror',e=>console.error(e.stack));
   await p.goto(pathToFileURL(path.resolve('cast/look/fitting.html')).href+'?model');
   await p.waitForFunction(()=>window.ready,{}, {timeout:30000});
   for(const name of ['data.js','relief/grade.js'])await p.addScriptTag({path:path.resolve(name)});
   const code=fs.readFileSync('GLTFExporter.js','utf8').replace('import {','const {').replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'').replace('export { GLTFExporter };','window.Writer=GLTFExporter;');
   await p.addScriptTag({content:'(function(){'+code+'})()'});
   const req=await p.evaluate(async input=>{
      D.interiorPeople=input.interiorPeople;D.shoreSeats=input.shoreSeats;
      const stage=new T.Group(),out=new T.Scene(),actors=addPeople(T,stage,D);
      await actors.ready;actors.update(2);
      const roles=new Set(),variants=new Set(),members=[];
      for(const a of actors.actors){
        const tag=a.avatar+' '+a.unpacked;
        const role=a.path.activity;
        const picked=!variants.has(tag)||!roles.has(role)||[0,1,6,11,12,32,35,40,67,68,71,74].includes(a.id);
        if(!picked)continue;
        roles.add(role);variants.add(tag);
        members.push(a.id);out.add(a.mesh.clone())
      }
      const binary=await new window.Writer().parseAsync(out,{binary:true});
      window.testBuffer=new Uint8Array(binary);
      return {members,bytes:binary.byteLength}
   },input);
   const file=fs.openSync(path.resolve('cast/look/cache/native-actors.glb'),'w');
   for(let i=0;i<req.bytes;i+=2097152){
      const chunk=await p.evaluate(i=>{
        const bytes=window.testBuffer.subarray(i,i+2097152);
        if(bytes.toBase64)return bytes.toBase64();
        let t='';
        for(let j=0;j<bytes.length;j+=16384)t+=String.fromCharCode(...bytes.subarray(j,j+16384));
        return btoa(t)
      },i);
      fs.writeSync(file,Buffer.from(chunk,'base64'))
   }
   fs.closeSync(file);
   console.log('Blender test actors',req)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
