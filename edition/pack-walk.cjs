// Lossless repack for cold walk clients, built from the published HD archive.
// Usage from repository root: node edition/pack-walk.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const {planes,restore}=require('./walk-codec.cjs');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const html=fs.readFileSync('docs/hd.html','utf8');
const original=JSON.parse(html.match(/const entries=(.+?), sizes=/)[1]);
const offsets=JSON.parse(html.match(/const sizesJs=(.+?);/)[1]);
const output=process.argv[2]||'docs';
const inset=fs.readFileSync(path.join(__dirname,'campus-inset.png'));
assert.equal(inset.readUInt32BE(16),440);assert.equal(inset.readUInt32BE(20),362);
const archive=Buffer.concat(original.map(([f,len,id])=>{
  const chunk=fs.readFileSync('docs/'+f);
  assert.equal(chunk.length,len);assert.equal(sha(chunk),id);
  return chunk
}));
const raw=z.gunzipSync(archive);
assert.equal(offsets.length,73);assert.equal(offsets.at(-1)[1],raw.length);
const unused=[],stats={characters:0,images:0,literals:0};
function authored(i,source){
  // The loader already substitutes local scripts or skips these entries.
  if([11,19,65,67,68,69,72].includes(i))return '';
  if(i===1){
    const start=source.indexOf("D.survey='data:image/png;base64,");
    const end=source.indexOf("';",start);
    assert(start>0&&end>start&&source.startsWith('const D={"R":1440,'));
    return source.slice(0,start)+"D.insetSurvey=true;D.survey='data:image/png;base64,"+
      inset.toString('base64')+source.slice(end)
  }
  if(i<60||i>63)return source;
  // SUNSET: replaced by higher resolution scans in initDaylight().
  // SCANNED: these slots have no consumers in the current furnished scene.
  // Keep both HDR inputs and every active surface, even off the initial route.
  return source.split('\n').filter(line=>{
    const match=line.match(/^(SUNSET|SCANNED)\['([^']+)'\]='data:image\/jpeg;base64,/);
    if(!match)return true;
    const [,set,name]=match;
    const remove=set==='SUNSET'?/^(red_brick_03|concrete_wall_004)-/.test(name):
      /^(mossy_rock|DeckMelville|DeckPane|DeckEnamel)-/.test(name);
    if(remove){
      assert(line.trimEnd().endsWith("';"));unused.push(name)
    }
    return !remove
  }).join('\n')
}

// [byte offset, number of elements, component size, channels, delta]
// Quantized components retain their original precision and triangle order.
function attributes(i,prefix,bytes){
  if(i===54){
    const person=prefix.match(/"nv":(\d+),"nt":(\d+),"data":"$/);
    if(person){
      const n=Number(person[1]),m=Number(person[2]);
      assert.equal(bytes.length,n*23+m*6);stats.characters++;
      return [[0,n,2,3,1],[n*6,n,2,2,1],[n*10,m,2,3,1],
        [n*10+m*6,n,1,3,1],[n*21+m*6,n,1,1,1]]
    }
    if(prefix.endsWith('"unpackedAO":"'))return [[0,bytes.length,1,1,1]];
    if(bytes.length%2===0)return [[0,bytes.length/2,2,1,1]]
  }
  if(i===39&&bytes.toString('ascii',0,4)==='glTF'){
    const head=bytes.readUInt32LE(12),info=JSON.parse(bytes.toString('utf8',20,20+head));
    return info.bufferViews.slice(0,4).map(({byteOffset,byteLength},k)=>{
      const channels=[3,3,2,1][k];
      return [28+head+byteOffset,byteLength/(4*channels),4,channels,Number(k===3)]
    })
  }
  if(i===40){
    const key=prefix.match(/"([pncui])":\s*"$/)?.[1];
    if(key){
      const channels=key==='i'?1:key==='u'?2:3;
      assert.equal(bytes.length%(channels*4),0);
      return [[0,bytes.length/(channels*4),4,channels,Number(key==='i')]]
    }
  }
  return null
}

function pack(i,source){
  const records=[],parts=[];
  let last=0;
  for(const m of source.matchAll(/[A-Za-z0-9+/]+={0,2}/g)){
    if(m[0].length<3000||m[0].length%4)continue;
    const data=Buffer.from(m[0],'base64');
    if(data.toString('base64')!==m[0])continue;
    const prefix=source.slice(Math.max(last,m.index-110),m.index);
    const uri=prefix.match(/data:(image\/(?:webp|png|jpeg)|application\/octet-stream);base64,$/);
    const before=Buffer.from(source.slice(last,m.index-(uri?.[0].length||0)));
    const layout=uri?null:attributes(i,prefix,data);
    if(uri)stats.images++;else stats.literals++;
    records.push([before.length,data.length,uri?uri[1]:layout]);
    parts.push(before,layout?planes(data,layout,false):data);
    last=m.index+m[0].length
  }
  if(!records.length)return Buffer.from(source);
  const header=Buffer.from(JSON.stringify(records)),size=Buffer.alloc(4);
  size.writeUInt32LE(header.length);
  const block=Buffer.concat([size,header,...parts,Buffer.from(source.slice(last))]);
  // Recreate all original data URLs here to prove byte equality, including
  // geometry, leaf and cloth alpha, normal maps, and both radiance files.
  const restored=restore(block,(b,mime)=>'data:'+mime+';base64,'+b.toString('base64'));
  const verify=crypto.createHash('sha256');
  for(const piece of restored)verify.update(piece);
  assert.equal(verify.digest('hex'),sha(source),'round trip of script '+i);
  framed.push(i);
  return block
}
const entries=[],bounds=[],framed=[];
let size=0;
const parts=offsets.map(([a,b],i)=>{
  const block=pack(i,authored(i,raw.toString('utf8',a,b)));
  bounds.push([size,size+=block.length]);
  return block
});
assert.equal(stats.characters,13);assert.equal(unused.length,18);
const data=Buffer.concat(parts);
const zip=z.gzipSync(data,{level:9});
assert.equal(sha(z.gunzipSync(zip)),sha(data));
const write=(name,buffer)=>{
  const file=path.join(output,name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  if(process.env.CHECK_PACK){
    assert.equal(sha(fs.readFileSync(file)),sha(buffer),name);return
  }
  fs.writeFileSync(file,buffer)
}
const step=6*1024*1024;
for(let start=0;start<zip.length;start+=step){
  const chunk=zip.subarray(start,start+step),hash=sha(chunk);
  const name='chunks/'+hash.slice(0,20)+'.bin';
  write(name,chunk);entries.push([name,chunk.length,hash])
}
const recipe=JSON.stringify({source:original.map(x=>x[2]),entries,bounds,framed});
const code=fs.readFileSync(path.join(__dirname,'walk-codec.cjs'),'utf8')
  .split('module.exports')[0].trim().replace(/\r\n/g,'\n');
write('tour/walk-pack.js','// Generated by edition/pack-walk.cjs from the verified archive.\n'+
  'globalThis.campusWalkPack=(()=>{\n'+code+'\nconst pack='+recipe+';\n'+
  'pack.read=bytes=>restore(bytes,(data,type)=>URL.createObjectURL(new Blob([data],{type})));\n'+
  'return pack\n})();\n');
console.log('Verified',stats,'unused maps',unused.length);
console.log(archive.length,'->',zip.length,'bytes, saved',archive.length-zip.length,
  'stored as',entries.length,'verified chunks');
