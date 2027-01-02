'use strict';
const {objects,geometry,mats,index,trees,array,picture,textures,pack,save,put,original,mb}=require('./source.cjs');
const sharp=require('sharp');
const files={},batches={},species=[...new Set(trees.map(t=>t[0]))],images=new Map();
function make(sections){
 const file=pack(),mesh=[];
 for(const q of sections){
    const geo=geometry[q.g],attrs={};
    const [name,tier,piece]=q.name.replace('Campus trees • ','').split(' / ');
    const mt=mats[q.m];
    if(!images.has(mt.map))images.set(mt.map,textures[mt.map].name);
    for(const [key,a]of Object.entries(geo.attributes)){
       if(key==='sbuForm'||key==='sbuFade')continue;
       let values=array(a),norm=a.norm;
       if(key==='normal'){values=Int8Array.from(values,v=>Math.round(v*127));norm=true}
       if(key==='uv'&&piece==='leaf'){values=Uint16Array.from(values,v=>Math.round(65535*Math.max(0,Math.min(1,v))));norm=true}
       attrs[key]=[values.constructor.name,file.add(values),values.length,a.size,norm]
    }
    const idx=array(geo.index);
    mesh.push({tree:species.indexOf(name),tier,piece,index:[idx.constructor.name,file.add(idx),idx.length],attrs,map:mt.map,c:mt.color,cut:mt.alphaTest})
 }
 return {file,mesh}
}
async function main(){
 const all=objects.filter(o=>o.parent===index.trees);
 const {file,mesh}=make(all.filter(o=>!o.name.includes(' / near / ')));
 const pos=new Float32Array(trees.length*8),col=new Uint32Array(trees.length),shape=new Uint8Array(trees.length),kind=new Uint8Array(trees.length);
 for(let i=0;i<trees.length;i++){
    const t=trees[i],e=t.slice(9);
    pos.set([e[0],e[2],e[5],e[8],e[10],e[12],e[13],e[14]],8*i);
    col[i]=t[7];shape[i]=t[6];kind[i]=species.indexOf(t[0])
 }
 const data=file.encode({mesh,n:trees.length,species,p:file.add(pos),c:file.add(col),s:file.add(shape),k:file.add(kind)});
 for(const [i,name]of species.entries()){
    const near=make(all.filter(o=>o.name.includes(name+' / near / ')));
    batches[i]=near.file.encode(near.mesh);
 }
 const src=original(58);
 const lamina=src.match(/"lamina":"data:image\/[^;]+;base64,([^"]+)"/);
 if(!lamina)throw Error('Missing lamina');
 const leaf=put(await sharp(Buffer.from(lamina[1],'base64')).resize(896).webp({quality:95,alphaQuality:99}).toBuffer(),'webp');
 for(const [id,name]of images){
    const sprig=name.includes('sprig');
    files[id]={file:put(await sharp(picture(id)).resize(sprig?1280:448).webp({quality:sprig?96:90,alphaQuality:99}).toBuffer(),'webp'),sprig}
 }
 const code=original(59).replaceAll('\r','').split('\n').slice(412,692).join('\n');
 const shader=put(Buffer.from('window.treeSurface=function(T,look,wind,multisample,lamina,sunDirection){\n'+code+'\n return sway;\n};\n'),'js');
 save('garden',{data,batches,leaf,files,shader});
 console.log('Tree map',mb(data.bytes),mb(data.transfer),Object.values(batches).map(b=>mb(b.bytes)));
}
main().catch(e=>{console.error(e);process.exitCode=1});
