'use strict';
// Run from the root of the public repo. The scratch directory is outside docs.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
if(!process.argv[2])throw Error('Pass the capture directory, outside docs/');
const root=path.resolve(process.argv[2]),dest=path.resolve('docs/tour/mobile/data');
fs.mkdirSync(dest,{recursive:true});
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json')));
const save=(name,data)=>fs.writeFileSync(path.join(root,name+'.json'),JSON.stringify(data));
const {objects,geometry,mats,layout,textures,images,index,rooms,actors}=read('graph');
const pictures=read('pictures');
const {env,functions,trees}=read('env');
const file=fs.openSync(path.join(root,'scene.bin'),'r');
function readAt([offset,n]){
 const buffer=Buffer.allocUnsafeSlow(n);
 if(fs.readSync(file,buffer,0,n,offset)!==n)throw Error('Short read at '+offset);
 return buffer
}
const buffers=new Map();
function array(a){
 if(!a)return;
 if(!buffers.has(a.i)){
   const {buffer}=readAt(layout[a.i]);
   buffers.set(a.i,new globalThis[a.type](buffer,0,a.n))
 }
 return buffers.get(a.i)
}
function picture(i){return readAt(pictures[i].range)}
const hash=a=>crypto.createHash('sha256').update(a).digest('hex').slice(0,20);
function put(buf,ext='bin'){
 const key=hash(buf)+'.'+ext;
 const destFile=path.join(dest,key);
 if(!fs.existsSync(destFile))fs.writeFileSync(destFile,buf);
 return key
}
function pack(){
 const bins=[];let total=0;
 function add(a){
   if(!a||!a.length)return -1;
   const p=total;
   const data=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
   bins.push(data);total+=data.length;
   if(total%4){bins.push(Buffer.alloc(4-total%4));total+=4-total%4}
   return p
 }
 function encode(meta,scratch=false){
   const payload=Buffer.from(JSON.stringify(meta),'utf8'),header=Buffer.alloc(4+Math.ceil(payload.length/4)*4);
   header.writeUInt32LE(payload.length);payload.copy(header,4);
   const all=Buffer.concat([header,...bins]);
   const compressed=zlib.gzipSync(all,{level:8});
   const name=scratch?hash(compressed)+'.bin':put(compressed);
   if(scratch)fs.writeFileSync(path.join(root,name),compressed);
   return {name,bytes:all.length,transfer:compressed.length}
 }
 return {add,encode,get used(){return total}}
}
let source;
function original(i){
 if(!source){
  const html=fs.readFileSync('docs/hd.html','utf8');
  const entries=JSON.parse(html.match(/const entries=(.+?), sizes=/)[1]);
  const bounds=JSON.parse(html.match(/const sizesJs=(.+?);/)[1]);
  const data=zlib.gunzipSync(Buffer.concat(entries.map(([name,len,sha])=>{
    const buf=fs.readFileSync(path.resolve('docs',name));
    if(buf.length!==len||hash(buf)!==sha.slice(0,20))throw Error('Source mismatch '+name);
    return buf
  })));
  source=id=>data.toString('utf8',...bounds[id])
 }
 return source(i)
}
const mb=n=>+(n/1048576).toFixed(2);
module.exports={root,dest,read,save,objects,geometry,mats,textures,images,index,rooms,actors,functions,env,trees,pictures,array,picture,put,pack,original,mb};
