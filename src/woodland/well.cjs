// Export only physical root contact areas for the optional Cycles detail check.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dir=path.resolve('woodland/proof'),current=process.argv.includes('--actual');
const html=path.join(dir,'well.html');
const files=['three.min.js','data.js','relief/grade.js','world.js',current?'woodland/assets.js':'woodland/proof/assets-tap.js',current?'botany.js':'woodland/proof/botany-tap.js'];
const site='<head><meta charset="utf-8"><base href="../../"></head><body>'+files.map(s=>'<script src="'+s+'"></script>').join('')+'</body>';
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(html,site);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--disable-gpu']});
 const errors=[];
 try{
  const page=await browser.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))});
  await page.goto(pathToFileURL(html).href+'?render&model');
  const source=fs.readFileSync('GLTFExporter.js','utf8').replace('import {','const {').replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'').replace('export { GLTFExporter };','window.Converter=GLTFExporter;');
  await page.addScriptTag({content:'(function(){'+source+'})()'});
  const {glb,stat,rows}=await page.evaluate(async()=>{
   window.sun=new T.DirectionalLight();
   addWaterfront=()=>{};
   const branches=addCanopies(flora);
   await branches.ready;
   const wells=flora.getObjectByName('Root zones');
   let stat={};
   wells.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.geometry,idx=m.index.array,p=m.attributes.position;
    if(!p.array.every(Number.isFinite)||!m.attributes.normal.array.every(Number.isFinite)||!m.attributes.uv.array.every(Number.isFinite))throw Error('Nonfinite');
    const a=V(),b=V(),c=V();
    let zero=0,high=-1,low=1,span=0,top=[],holes=[];
    for(let i=0;i<idx.length;i+=3){
     a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);
     const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3,y=(a.y+b.y+c.y)/3;
     const gap=y-D.floorY(x,z);
     const r=Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y);
     if(gap>high)high=gap;
     if(gap<low)low=gap;
     if(r>span)span=r;
     if(gap>.11)top.push([x,z,gap]);
     if(r>.42||gap<-.11)holes.push([x,z,gap]);
     if(b.sub(a).cross(c.sub(a)).lengthSq()<=1.e-24)zero++;
    }
    stat[o.name]={count:idx.length/3,zero,high,low,span,above:top.length,breaks:holes.length,...{top,holes}}
   });
   const data=await new Converter().parseAsync(wells,{binary:true,onlyVisible:true,maxTextureSize:4096,trs:true});
   const url=await new Promise(ok=>{let r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(new Blob([data]))});
   const rows=D.measuredGrove.concat(SBU_WOODLAND.season.surveyPatches).map(a=>a.concat([D.floorY(a[0],a[1])]));
   return {glb:url.split(',')[1],stat,rows}
  });
  const bytes=Buffer.from(glb,'base64');
  fs.writeFileSync(path.join(dir,'well.glb'),bytes);
  fs.writeFileSync(path.join(dir,'well.json'),JSON.stringify({stat,rows,errors}));
  for(const [key,t]of Object.entries(stat)){delete t.top;delete t.holes;console.log(key,t)}
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  console.log(bytes.length,'nodes',doc.nodes.length,'meshes',doc.meshes.length,'images',doc.images.length);
  if(errors.length)throw Error(JSON.stringify(errors.slice(0,3)));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
