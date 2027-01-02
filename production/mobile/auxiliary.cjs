'use strict';
const fs=require('node:fs'),z=require('node:zlib'),vm=require('node:vm'),path=require('node:path'),sharp=require('sharp');
const {read,save,pack,original,put,dest,mb}=require('./source.cjs');
const decode=s=>Buffer.from(s.split(',').at(-1),'base64');
const small=async(img,size)=>put(await sharp(decode(img)).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:94}).toBuffer(),'webp');
async function deer(){
 const src=fs.readFileSync('docs/tour/fauna/whitetail.bin');
 const [marker,n,count,paint,bump]=new Uint32Array(src.buffer,src.byteOffset,5);
 const pos=20+n*16+count*2,header=Buffer.from(src.subarray(0,pos));
 const color=await sharp(src.subarray(pos,pos+paint)).resize(1104).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer();
 const normal=await sharp(src.subarray(pos+paint)).resize(640).webp({quality:89}).toBuffer();
 header.writeUInt32LE(color.length,12);header.writeUInt32LE(normal.length,16);
 return put(Buffer.concat([header,color,normal]))
}
function probe(){
 // The lower half of the original CubeUV environment already contains
 // a complete, prefiltered 128px cubemap and all smaller roughness levels.
 const tex=z.gunzipSync(fs.readFileSync('docs/tour/light/env.bin')),w=384,h=512;
 if(tex.length!==768*1024*8)throw Error('Light probe dimensions');
 const rows=[];for(let y=h;y<2*h;y++)rows.push(tex.subarray(y*w*16,(y*w*2+w)*8));
 const packer=pack();packer.add(Buffer.concat(rows));return packer.encode([w,h])
}
async function surfaces(){
 const file=original(60),maps=vm.runInNewContext(original(66)+';SBU_SURFACES',{});
 const mat={};
 for(const id of ['grass','sidewalk','road']){
    const src=maps[id],dim=id==='grass'?640:384;
    mat[id]={...src,diff:await small(src.diff,dim),physical:await small(src.physical,dim)}
 }
 const ambient={};
 for(const [id,size]of Object.entries({ambient:768,bounce5:352,bounce13:256,bounce25:160})){
   const uri=file.split("SUNSET['"+id+"']='")[1].split("'")[0];
   ambient[id]=await small(uri,size)
 }
 const bounce=fs.readFileSync('docs/tour/daylight.js','utf8').replaceAll('\r','').split('\n').slice(21,69).join('\n');
 const helper=put(Buffer.from('phoneHD.horizon=function(tex){\n'+bounce+'\nreturn bounce\n};\n'),'js');
 return {mat,ambient,helper}
}
async function previews(){
 const {maps}=read('maps');
 const raw=pack(),out={};
 for(const [k,d]of Object.entries(maps)){
   const im=sharp(path.join(dest,d.file));
   const {data,info}=await im.resize(d.sign?94:48,d.sign?94:48,{fit:'inside',withoutEnlargement:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   out[k]=[raw.add(data),info.width,info.height]
 }
 return raw.encode(out)
}
(async()=>{
 const data={probe:probe(),surfaces:await surfaces(),deer:await deer(),previews:await previews()};
 console.log('Probe',mb(data.probe.transfer),'previews',mb(data.previews.bytes),mb(data.previews.transfer));
 save('auxiliary',data)
})().catch(e=>{console.error(e);process.exitCode=1});
