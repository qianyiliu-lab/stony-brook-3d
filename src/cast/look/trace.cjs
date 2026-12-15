/* Reconstruct the actual room and pond roster. This browser tab never writes
   the live campus or its release. Use 'live' only after a publish. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const root=path.resolve(__dirname,'../..'),live=process.argv.includes('live'),record=process.argv.includes('record'),
 cache=record?path.join(root,'cast','cache'):path.join(__dirname,'cache');
if(record&&!live)throw Error('A production motion trace requires the active campus scripts');
fs.mkdirSync(cache,{recursive:true});
async function grades(p){
 // Exact actor queries through the full public scene, including local decks
 // registered at run time by the individual buildings. Keep only corrections
 // to the general elevation server to make the replay small and inspectable.
 const size=await p.evaluate(()=>{
   const levels=new Map(),base=D.floorY,mm=v=>Math.round(v*1e7);
   for(const r of D.rooms.entries)r.root.visible=true;
   try{
     D.floorY=(x,z,y)=>{
       const h=base(x,z,y);
       const k=mm(x)+' '+mm(z);
       if(!levels.has(k))levels.set(k,[x,z,h]);
       return h
     };
     for(let n=0;n<=1440;n++)people.update(n/24,0)
   }finally{D.floorY=base}
   const values=new Float64Array(levels.size*3);
   let i=0;
   for(const v of levels.values()){values.set(v,i);i+=3}
   window.__gradeTrace=new Uint8Array(values.buffer);
   return window.__gradeTrace.length
 });
 const vm=require('vm'),T=require('../../three.min.js');
 const ctx=vm.createContext({THREE:T,window:{},atob,URLSearchParams,location:{search:''},console});
 for(const file of ['data.js','relief/grade.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
 const D=vm.runInContext('D',ctx);
 const corrections=[],count=size/24;
 let max=0;
 for(let i=0;i<size;i+=24*54000){
   const data=await p.evaluate(i=>{
     const a=window.__gradeTrace.subarray(i,i+24*54000);
     if(a.toBase64)return a.toBase64();
     let s='';for(let k=0;k<a.length;k+=16384)s+=String.fromCharCode(...a.subarray(k,k+16384));
     return btoa(s)
   },i);
   const buf=Buffer.from(data,'base64');
   const a=new Float64Array(buf.buffer,buf.byteOffset,buf.byteLength/8);
   for(let j=0;j<a.length;j+=3){
     const x=a[j],z=a[j+1],h=a[j+2],gap=Math.abs(h-D.floorY(x,z));
     if(!Number.isFinite(gap))throw Error('Non-finite ground height');
     if(gap<1.e-6)continue;
     corrections.push([Math.round(1e7*x),Math.round(1e7*z),h]);
     max=Math.max(max,gap)
   }
 }
 console.log('Exact floor queries',count,'adjustments',corrections.length,'max difference',max.toFixed(6));
 return {scale:1e7,fps:24,duration:60,count,corrections}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--allow-file-access-from-files']});
 try{
  const p=await browser.newPage({viewport:{width:880,height:495}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,490))});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
  if(!live){
   const src=(target,file)=>p.route('**/'+target,route=>route.fulfill({path:file,contentType:'text/javascript'}));
   await src('people.js',path.join(__dirname,'people.js'));
   await src('people-data.js',path.join(cache,'cast-lod.js'));
  }
  await p.goto(pathToFileURL(path.join(root,'index.html')).href+'?render',{timeout:134000});
  await p.waitForFunction(()=>window.ready,{},{timeout:134000});
  const stats=await p.evaluate(()=>{
   for(const r of D.rooms.entries)r.root.visible=true;
   people.update(2,0);
   const records=people.actors;
   if(!records.every(a=>a.joints.length===38&&a.model.row.device&&a.model.row.grip))throw Error('Wrong rig revision');
   return {body:records.length,seated:records.filter(a=>a.sit).length,indoors:records.filter(a=>a.path.indoors).length,
    phone:records.filter(a=>a.mobile).length,reader:records.filter(a=>a.book).length,
    unpacked:records.filter(a=>a.unpacked&&a.model.unpackedAO).length,
    spectacles:records.filter(a=>a.model.row.lenses).length,
    samples:records[0].joints.length,positions:records.slice(45,48).concat(records.slice(-2)).map(a=>a.mesh.position.toArray()),
    probes:records.slice(45,48).concat(records.slice(-2)).map(a=>{const {x,z}=a.mesh.position;return [D.groundAt(x,z),D.outdoorY(x,z),D.quadY?.(x,z),D.floorY(x,z)]})}
  });
  console.log(stats);
  if(stats.body!==167||errors.length)throw Error('Roster and GL errors '+JSON.stringify(errors.slice(-3)));
  const raw=await p.evaluate(()=>JSON.stringify({interiorPeople:D.interiorPeople,shoreSeats:D.shoreSeats,
     actors:people.actors.map(p=>({id:p.id,avatar:p.avatar,host:p.host?.id,sit:p.sit,
       name:p.model.row.name,position:p.mesh.position.toArray(),yaw:p.mesh.rotation.y,
       scale:p.scale,activity:p.path.activity,seatAdjust:p.seatAdjust}))}));
  const target=path.join(cache,'scene-actors.json');
  if(process.argv.includes('check')){
   const prior=JSON.parse(fs.readFileSync(target)),next=JSON.parse(raw);
   const drift=prior.actors.map((a,i)=>Math.hypot(...a.position.map((v,j)=>v-next.actors[i].position[j])));
   console.log('Max live displacement mm',Math.max(...drift)*1000);
   if(Math.max(...drift)>.00015)throw Error('Roster drift');
  }else{
    const payload=JSON.parse(raw);
    payload.grade=await grades(p);
    fs.writeFileSync(target,JSON.stringify(payload))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
