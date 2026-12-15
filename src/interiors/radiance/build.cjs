// Offline only. Pure packaging of cubemap projections made by capture.cjs.
const fs=require('fs'),path=require('path');
const cache=path.join(__dirname,'_work');
fs.mkdirSync(cache,{recursive:true});
const root=path.join(cache,'entryA','radiance');
const hi=path.join(cache,'entryHD','radiance');
const source={};let pixels=0;
for(let [catalog,room,key] of [
 ...['learning','gallery','seating','reading','courtyard'].map(key=>[root,key,key]),
 ...['east','south','lobby','southhall'].map(key=>[hi,key,key]),
 ...['east','south','lobby'].map(key=>[root,key,key+'Small'])
]){
 const file=path.join(catalog,room);
 source[key]=fs.readFileSync(file+'.webp').toString('base64');
 pixels+=fs.statSync(file+'.rgb565').size/2
}
source.southhallSmall=fs.readFileSync(path.join(hi,'southhallSmall.webp')).toString('base64');
pixels+=256*128;
const code=fs.readFileSync(path.join(__dirname,'glazing.js'),'utf8');
if(!code.includes('/*RADIANCE*/{}'))throw Error('Probe hook missing');
const glazing=code.replace('/*RADIANCE*/{}',JSON.stringify(source));
fs.writeFileSync(path.join(cache,'probes.js'),glazing);
const official=fs.readFileSync(path.join(__dirname,'..','library.js'),'utf8');
const marker="// BEGIN MELVILLE RADIANCE • built by interiors/radiance/build.cjs";
let base=official.split(marker)[0].trimEnd();
if(official.includes(marker)&&!official.trimEnd().endsWith('// END MELVILLE RADIANCE')){
 throw Error('Please preserve source added after the generated section')
}
const gate="if(typeof melvilleGlazing==='function')melvilleGlazing(T,parent,D,room);";
const end=' D.library=room;return room;';
if(!base.includes(gate)){
  if(base.split(end).length!==2)throw Error('Room creation hook was not found');
  base=base.replace(end,' '+gate+'\n'+end)
}
if(base.split(gate).length!==2)throw Error('Duplicate room hook');
const eol=base.includes('\r\n')?'\r\n':'\n';
const release=base+eol+'\n\n'+glazing+'\n';
fs.writeFileSync(path.join(cache,'library.js'),release);
console.log('Built _work/library.js. The existing production file is unchanged.');
console.log('Available pixels',pixels,'packed code',Buffer.byteLength(glazing));
