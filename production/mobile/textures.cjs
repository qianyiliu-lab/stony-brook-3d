'use strict';
const sharp=require('sharp');
sharp.cache(false);
const {objects,geometry,mats,index,rooms,array,pack,save,mb,read,picture,pictures,put,original,textures}=require('./source.cjs');
const {used}=read('tiles');
const fs=require('node:fs');
const pic=(n)=>{const {w:width,h:height}=textures[n];return sharp(picture(n),pictures[n].type?{raw:{width,height,channels:4}}:undefined)};
const asset=async(data,max,quality=90)=>{
 const buf=await data.resize(max,max,{fit:'inside',withoutEnlargement:true}).webp({quality,alphaQuality:96,effort:4,smartSubsample:true}).toBuffer({resolveWithObject:true});
 return [put(buf.data,'webp'),buf.info.width,buf.info.height]
};
const methods=['map','normalMap','alphaMap','emissiveMap'];
const all=[...new Set(used.flatMap(i=>methods.map(k=>mats[i][k])).filter(n=>n!=null))].sort((a,b)=>a-b);
const material={},maps={};
async function makeMaps(){
 let count=0;
 async function next(){
   while(count<all.length){
     const id=all[count++],t=textures[id];
     if(pictures[id]?.type&&pictures[id].type!=='Uint8Array')throw Error('Unexpected texture format '+id);
     const owners=used.filter(n=>methods.some(key=>mats[n][key]===id)).map(i=>mats[i]);
     const normal=owners.some(m=>m.normalMap===id);
     const sign=/sign|letter|ribbon|marquee|inscription|map |display|label|type|poster|key legend|screen|text|banner|international|notice|board|name|welcome/i.test(t.name+' '+owners.map(o=>o.name).join(' '));
     const surface=/red_brick|concrete|deck|granite|brick|tile|stone|rust|oak|maple|turf|masonry|paver/i.test(t.name);
     const cap=normal?(surface?640:384):sign?1280:surface?896:640;
     const [file,w,h]=await asset(pic(id),cap,normal?85:sign?94:89);
     const mean=await pic(id).resize(1,1,{fit:'fill'}).ensureAlpha().raw().toBuffer();
     maps[id]={file,w,h,rgb:[...mean],flip:t.flipY,srgb:t.colorSpace==='srgb',repeat:[t.wrapS,t.wrapT],
       matrix:t.matrix,sign:sign?1:0};
   }
 }
 await Promise.all(Array.from({length:5},next));
 for(const id of used){
   const row={...mats[id]};
   for(const k of Object.keys(row))if((/Map$/.test(k)&&!methods.includes(k))||k==='shader')delete row[k];
   material[id]=row
 }
 console.log('Materials',used.length,'maps',all.length);
 save('maps',{material,maps})
}
async function ground(){
 const id=objects.find(q=>q.name==='Campus • 6 m terrain').m;
 const atlas=mats[id].map;
 const base=await asset(pic(atlas),1440,92);
 const high=Buffer.from(original(38).split('base64,')[1].split(/['"]/)[0],'base64');
 const highMeta=await sharp(high).metadata();
 console.log('Aerial detail',highMeta.width,highMeta.height);
 // The original 512 m survey patch is overlaid in terrain UV space. Keep
 // neighbouring pixels for filtering and split it before the phone decodes it.
 const plates=[],size=highMeta.width/4,pad=8;
 const block=await sharp(high).extend({top:pad,left:pad,right:pad,bottom:pad,extendWith:'copy'}).png().toBuffer();
 for(let z=0;z<4;z++)for(let x=0;x<4;x++){
    const left=x*size,top=z*size;
    const s=await asset(sharp(block).extract({left,top,width:size+2*pad,height:size+2*pad}),size+2*pad,94);
    plates.push(s)
 }
 const sky={};
 for(const [name,width]of Object.entries({'cumulus':1536,'cirrus':896,'open-sky':768})){
   sky[name]=await asset(sharp('docs/tour/sky/'+name+'.webp'),width,92)
 }
 const inset=await asset(sharp('edition/campus-inset.png'),512,92);
 save('sky',{base,plates,sky,inset,size,pad})
}
(async()=>{await ground();await makeMaps()})().catch(e=>{console.error(e);process.exitCode=1});
