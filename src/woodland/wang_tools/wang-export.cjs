// Isolated export and survey of the stage version of the center. Writes only under woodland/proof.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const args=process.argv.slice(2),dir=path.resolve(__dirname,'../proof'),label=args.includes('--actual')?'wang-live':'wang-candidate';
fs.mkdirSync(dir,{recursive:true});
const html=path.join(dir,label+'.html'),src=args.includes('--actual')?'woodland/wang.js':'woodland/proof/wang-stage.js';
const files=['three.min.js','data.js','relief/grade.js','world.js','cast/indoor-ao.js','cast/sac-ambient.js','interiors/rooms.js','woodland/zodiac.js',src];
if(args.includes('--ambient'))files.push('woodland/proof/wang-ambient.js');
if(args.includes('--furnish'))files.push('daylight-data.js','patina/assets.js','patina/finish.js');
const text='<head><meta charset="utf-8"><base href="../../"></head><body>'+files.map(s=>'<script src="'+s+'"></script>').join('')+'</body>';
fs.writeFileSync(html,text);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--allow-file-access-from-files']});
 try{
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,270))});
  await page.goto(pathToFileURL(html).href+'?render&model');
  const source=fs.readFileSync('GLTFExporter.js','utf8').replace('import {','const {').replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'').replace('export { GLTFExporter };','window.Converter=GLTFExporter;');
  await page.addScriptTag({content:'(function(){'+source+'})()'});
  const info=await page.evaluate(async({furnish,bake})=>{
   D.interiorPeople=[];
   const room=addWangCenter(T,detail,D),W=room.root.parent;
   if(furnish){
     const finishes=await prepareMaterials(T,{});
     W.traverse(o=>{if(o.material?.isMeshStandardMaterial)finishes.furnish(o.material)})
   }
   scene.updateMatrixWorld(true);
   for(const point of room.lights) point.visible=true;
   const audit=[];
   if(bake)window.snapshot=RoomAmbient.snapshot(T,room);
   for(let u=-10;u<=10;u+=2){
    const cast=(x,y,z)=>new T.Raycaster(new T.Vector3(...room.world3([x,y,z])),new T.Vector3(0,1,0),.005,60)
        .intersectObject(W,true).filter(it=>it.point.y>y+.15&&it.object.isMesh&&!it.object.material.transparent)
        .map(it=>[it.object.name,+it.point.y.toFixed(2)]).slice(0,4);
    audit.push([u,cast(u,-5.488,13.598),cast(-28,u>0?-.535:-4.714,u*.37)])
   }

   const occlusions=[];
   for(const x of [-53.114,-51.754,-49.118,-44.548,-32.141,-26.718]){
    for(const z of [-7.21,-3.553,-.422,2.372,4.721,7.358,13.528]){
      const start=new T.Vector3(...room.world3([x,-1.141,z])),dir=new T.Vector3(0,1,0);
      const hits=new T.Raycaster(start,dir,.015,60).intersectObject(W,true)
       .filter(e=>e.object.isMesh&&e.object.material.transparent===false)
       .map(e=>[e.object.name.slice(7),+e.point.y.toFixed(2)]);
      occlusions.push([x,z,hits]);
    }
   }
   let tris=0;
   W.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index||o.geometry.attributes.position).count/3});
   return {ao:room.ambient,actors:D.interiorPeople,occlusions,audit,tris}
  },{furnish:args.includes('--furnish'),bake:!!args.includes('--bake')});
  fs.writeFileSync(path.join(dir,label+'.trace.json'),JSON.stringify(info,null,2));
  if(args.includes('--bake')){
   const snap=await page.evaluate(()=>window.snapshot);
   fs.writeFileSync(path.join(dir,'wang-room.json'),JSON.stringify(snap))
  }
  const data=await page.evaluate(async()=>{
   const glb=await new Converter().parseAsync(detail,{binary:true,onlyVisible:true,maxTextureSize:4096,trs:true});
   const url=await new Promise(ok=>{let r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(new Blob([glb]))});
   return url.split(',')[1]
  });
  const bytes=Buffer.from(data,'base64');
  fs.writeFileSync(path.join(dir,label+'.glb'),bytes);
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  console.log(label,info.tris,info.ao,bytes.length,'nodes',doc.nodes.length,'meshes',doc.meshes.length,'images',doc.images.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
