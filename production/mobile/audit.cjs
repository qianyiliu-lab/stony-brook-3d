'use strict';
// Check every file reachable from the shipped mobile catalogue, including
// images named in the nested terrain, building and bird manifests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{gunzipSync}=require('node:zlib'),vm=require('node:vm');
const dir=path.resolve('docs/tour/mobile'),folder=path.join(dir,'data');
const read=file=>fs.readFileSync(path.join(folder,file));
const contents=fs.readFileSync(path.join(dir,'catalogue.js'),'utf8');
const manifest=JSON.parse(contents.split('window.mobileCatalogue=')[1].trim().replace(/;$/,''));
const valid=/^[0-9a-f]{20}\.(?:bin|js|webp)$/;
const need=new Set(),packets=new Map(),raw=manifest.auxiliary.deer;
const mib=n=>+(n/1048576).toFixed(2);
let largest=0,total=0,decoded=0,site;
function include(obj){
 if(!obj)return;
 if(typeof obj==='string'){if(valid.test(obj))need.add(obj);return}
 if(typeof obj!=='object')return;
 if(valid.test(obj.name)&&obj.bytes&&obj.transfer)packets.set(obj.name,obj);
 for(const value of Object.values(obj))include(value)
}
include(manifest);
for(const filename of need){
 const bytes=read(filename);
 assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,20),filename.split('.')[0],filename);
 total+=bytes.length;largest=Math.max(largest,bytes.length);
 if(filename.endsWith('.js'))new vm.Script(bytes.toString('utf8'),{filename});
 else if(filename.endsWith('.webp')){
   assert.equal(bytes.toString('ascii',8,12),'WEBP',filename)
 }else if(filename===raw)assert.equal(bytes.toString('ascii',0,4),'WTB1');
 else{
    const pack=packets.get(filename);
    assert(pack,'Packet has no declared sizes: '+filename);
    assert.equal(bytes.length,pack.transfer,filename);
    assert(pack.bytes>0&&pack.bytes<=32*1048576,filename);
    const payload=gunzipSync(bytes,{maxOutputLength:pack.bytes});
    assert.equal(payload.length,pack.bytes,filename);
    decoded=Math.max(decoded,payload.length);
    const n=payload.readUInt32LE();
    assert(4+n<=payload.length,filename);
    const value=JSON.parse(payload.toString('utf8',4,4+n));include(value);
    if(filename===manifest.site.name)site=value
 }
}
assert(site?.tiles.length>0&&site.groundBase[1]>0&&site.grids.length===6&&site.busLanes[1]>0);
for(const id of ['library','theatre','admin','sac','wang']){
  assert(site.tiles.some(t=>t.room===id)&&site.interior.some(r=>r.id===id),id)
}
for(const tile of site.tiles){
 assert(need.has(tile.name)&&tile.box.every(Number.isFinite)&&tile.bytes<33*1048576,tile.key)
}
for(const name of fs.readdirSync(dir).filter(s=>s.endsWith('.js')))new vm.Script(fs.readFileSync(path.join(dir,name),'utf8'),{filename:name});
const unused=fs.readdirSync(folder).filter(file=>!need.has(file));
console.log({tiles:site.tiles.length,files:need.size,totalMiB:mib(total),largestMiB:mib(largest),decodedPeakMiB:mib(decoded),unused:unused.length});
if(unused.length){
  if(process.argv[2]){
    const report=path.resolve(process.argv[2],'unreferenced.json');
    assert(!report.startsWith(path.resolve('docs')+path.sep));
    // An inventory for human inspection only. Never delete released packages.
    fs.writeFileSync(report,JSON.stringify(unused,null,2))
  }
  process.exitCode=1
}
