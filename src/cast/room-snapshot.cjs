/* Offline helper used by bake-room.py. No network traffic is needed.
 * Use --dev for the SAC-only authoring stage and --site for an assembled campus.
 */
const fs=require('fs'),path=require('path'),vm=require('vm'),{pathToFileURL}=require('url');
const roomId=process.argv[2];
if(!/^[a-zA-Z0-9_-]+$/.test(roomId))throw Error('Expected a room id');
const target=path.join(__dirname,'cache',roomId+'.json');
fs.mkdirSync(path.dirname(target),{recursive:true});
function isolated(returnScene=false){
  const THREE=require('../three.min.js');
  const imageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  const g=new Proxy({createImageData:imageData,getImageData:(x,y,w,h)=>imageData(w,h),measureText:s=>({width:s.length*12})}, {get:(s,k)=>s[k]||((...args)=>g)}),dev=process.argv.includes('--dev');
  const ctx=vm.createContext({THREE,window:{},atob,btoa,URLSearchParams,location:{search:''},console,facade:[{map:null}],canvas:()=>null,
    document:{createElement(){return {getContext(){return g}}}}});
  const files={
    sac:['cast/sac-room.js','sac.js'],
    theatre:['interiors/ficus.js','frontage/theatre.js'],
    library:['cast/library-detail.js','interiors/ficus.js','interiors/joinery.js','interiors/reading.js','interiors/library.js']
  };
  for(const name of ['data.js','relief/grade.js','fabric.js','interiors/rooms.js','cast/indoor-ao.js',...files[roomId]]){
    const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
    const src=dev&&name==='cast/sac-room.js'?read('cast/sac-interior-dev.js')+read('cast/sac-finish.tmp'):
      read(dev&&name==='sac.js'?'cast/sac-dev.js':name);
    vm.runInContext(src,ctx,{filename:name});
  }
  const D=vm.runInContext('D',ctx);D.g=D.groundAt;
  if(roomId==='theatre')ctx.addTheatre(THREE,new THREE.Group(),D);
  else if(roomId==='library')ctx.addMelville(THREE,new THREE.Group(),D);
  else ctx.addSAC(THREE,new THREE.Group(),D);
  if(returnScene)return {D,THREE,ctx,room:D.rooms.registry.get(roomId)};
  return ctx.window.RoomAmbient.snapshot(THREE,D.rooms.registry.get(roomId))
}
async function site(){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files','--ignore-gpu-blocklist','--use-angle=d3d11']});
  try{
    const p=await browser.newPage({viewport:{width:384,height:216}});
    p.on('pageerror',e=>console.error(e.stack));
    await p.goto(pathToFileURL(path.join(__dirname,'..','index.html')).href+'?render');
    await p.waitForFunction(id=>typeof D!=='undefined'&&D.rooms?.registry.has(id),roomId,{timeout:90000});
    const ids=await p.evaluate(()=>Array.from(D.rooms.registry.keys()));
    if(!ids.includes(roomId))throw Error('Available rooms '+ids.join(', '));
    if(!await p.evaluate(()=>!!window.RoomAmbient))await p.addScriptTag({path:path.join(__dirname,'indoor-ao.js')});
    return await p.evaluate(id=>window.RoomAmbient.snapshot(THREE,D.rooms.registry.get(id)),roomId)
  }finally{await browser.close()}
}
module.exports={isolated};
if(require.main===module)(async()=>{
 const data=['sac','theatre','library'].includes(roomId)&&!process.argv.includes('--site')?isolated():await site();
 fs.writeFileSync(target,JSON.stringify(data));
 console.log('Captured',data.room,data.records.length,'solid material groups')
})().catch(e=>{console.error(e);process.exit(1)})
