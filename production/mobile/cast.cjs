'use strict';
const fs=require('fs'),vm=require('vm'),sharp=require('sharp');
const {original,save,pack,put,mb}=require('./source.cjs');
const scope={window:{}};vm.runInNewContext(original(54),scope);
const lib=scope.window.SBU_CAST;
const make=(a,k)=>[k.add(a),a.length];
const base=pack(),records=[],fine=[];
const u8=s=>new Uint8Array(Buffer.from(s,'base64'));
const u16=s=>new Uint16Array(u8(s).buffer);
for(const c of lib.characters){
 const {data,unpackedAO,lods,...row}=c;
 const high=pack(),bytes=u8(data),indices=lods.map(u16),ao=unpackedAO?u8(unpackedAO):null;
 // The medium skeleton already has a hand-authored index list. Compact the
 // union of its two LODs without changing weights, joints, pose or UVs.
 const table=new Map(),orig=[];
 const levels=indices.map(level=>level.map(i=>{
    if(!table.has(i)){table.set(i,orig.length);orig.push(i)}
    return table.get(i)
 }));
 const nv=orig.length,nt=levels[0].length/3;
 const parts=[];let start=0;
 for(const step of [6,4,0,3,4,4,1,1]){
    if(!step){start+=row.nt*6;parts.push(new Uint8Array(levels[0].buffer));continue}
    const buf=new Uint8Array(nv*step);
    for(let i=0;i<nv;i++)for(let j=0;j<step;j++)buf[i*step+j]=bytes[start+orig[i]*step+j];
    parts.push(buf);start+=row.nv*step
 }
 if(start!==bytes.length)throw Error('Unexpected character format '+row.name);
 const tiny=Buffer.concat(parts);
 records.push({...row,nv,nt,data:make(tiny,base),unpackedAO:ao&&make(Uint8Array.from(orig,i=>ao[i]),base),lods:[make(levels[1],base)]});
 const extra={...row,data:make(bytes,high),unpackedAO:ao&&make(ao,high),lods:[]};
 fine.push(high.encode(extra))
}
const full=base.encode(records);
function motion(){
 const loader=fs.readFileSync('docs/hd.html','utf8');
 const start=loader.indexOf('const recast=source'),end=loader.indexOf('slices.length=0;slices.push(recast)',start);
 if(start<0||end<0)throw Error('Missing casting edits');
 const body=vm.runInNewContext(loader.slice(start,end)+';recast',{source:original(55)});
 const src=body.replaceAll('\r','')
  .replace(/const raw=Uint8Array\.fromBase64\?.+;/,'const raw=row.data;')
  .replace('new Type(raw.buffer,k,length)','new Type(raw.buffer,raw.byteOffset+k,length)')
  .replace(/const unpackedAO=row\.unpackedAO.+;/,'const unpackedAO=row.unpackedAO;')
  .replace(/const bytes=Uint8Array\.fromBase64.+;/,'const bytes=code;')
  .replace('new Uint16Array(bytes.buffer)','bytes')
  .replace('new T.BufferAttribute(output,3)','new T.BufferAttribute(Uint8Array.from(output,v=>Math.round(Math.min(1,v)*255)),3,true)')
  .replace('i===0?29:86','i===0?26:86')
  .replace('const actualGround=f.floor??floorY(x,z),ground=steps?.ground??actualGround;',[
     'if(t>0&&pass===0){',
     '  const dist2=(x-camera.position.x)**2+(z-camera.position.z)**2;',
     '  if(dist2>138*138||(f.indoors&&dist2>44*44)){',
     '    if(P.mesh.visible)verts.array.fill(0,P.id*27*sectors,(P.id+1)*27*sectors);',
     '    P.mesh.visible=false;return',
     '  }',
     '  P.mesh.visible=true;',
     '}',
     'const actualGround=f.floor??floorY(x,z),ground=steps?.ground??actualGround;'
  ].join('\n'))
  .replace('return {update,ready,count:people.length,group:studentGroup,actors:people};',
     'return {update,ready,count:people.length,group:studentGroup,actors:people,decode,paint,indicesFor};')

 new vm.Script(src);
 return put(Buffer.from(src),'js')
}
(async()=>{
 const assets={};
 for(const [id,size]of [['atlas',1920],['relief',896],['roughness',512]]){
   const data=Buffer.from(lib[id].split(',')[1],'base64');
   assets[id]=put(await sharp(data).resize(size).webp({quality:id==='atlas'?94:87,alphaQuality:98}).toBuffer(),'webp')
 }
 save('cast',{full,fine,script:motion(),assets,version:lib.version,bones:lib.bones});
 console.log('Cast',mb(full.bytes),'MB expanded',mb(full.transfer),'MB transfer',records.map(r=>r.nv))
})().catch(e=>{console.error(e);process.exitCode=1});
