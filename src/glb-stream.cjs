/* The binary scene is larger than a portable browser Blob can reliably hold.
   Stream 2 MiB ranges, share identical views, keep the original UVs and image
   encodings, and build the little-endian GLB container on disk. */
const fs=require('fs'),crypto=require('crypto');
const chunk=2097152;
function u32(...values){const b=Buffer.alloc(values.length*4);values.forEach((v,i)=>b.writeUInt32LE(v,i*4));return b}
function motions(doc){
 const poses=JSON.parse(fs.readFileSync('lagoon/pose.json'));
 const animation={name:'Roth Pond / swimming studies',samplers:[],channels:[]};
 const extras=[];
 function data(values,type,n,minmax=false){
    const count=values.length/n;
    if(!Number.isInteger(count))throw Error('Invalid animation array');
    const buffer=Buffer.from(Float32Array.from(values).buffer);
    const view=doc.bufferViews.push({buffer:0,byteOffset:0,byteLength:buffer.length})-1;
    extras.push(buffer);
    const entry={componentType:5126,type,count,bufferView:view};
    if(minmax){entry.min=[values[0]];entry.max=[values.at(-1)]}
    return doc.accessors.push(entry)-1;
 }
 let time=data(poses.birds[0].values.map((_,i)=>i/poses.fps),'SCALAR',1,true);
 function target(i,path,output){
   const sampler=animation.samplers.push({input:time,output,interpolation:'LINEAR'})-1;
   animation.channels.push({sampler,target:{node:i,path}})
 }
 for(const bird of poses.birds){
    const id=doc.nodes.findIndex(n=>n.name===bird.name);
    if(id<0)throw Error('Missing '+bird.name);
    const base=doc.nodes[id];
    if('matrix' in base)throw Error('Animated node must use TRS');
    target(id,'translation',data(bird.values.flatMap(([x,z,y])=>[x,y,-z]),'VEC3',3));
    target(id,'rotation',data(bird.values.flatMap(row=>{
       const [x,z,y,w,q1,q2,q3]=row,n=Math.hypot(w,q1,q2,q3);
       return [q1/n,q3/n,-q2/n,w/n];
    }),'VEC4',4));
    const weights=data(bird.values.flatMap(row=>row.slice(7)),'SCALAR',1);
    for(const child of [id,...(base.children||[])]){
       const mesh=doc.meshes[doc.nodes[child].mesh];
       if(mesh?.primitives[0]?.targets?.length===6)target(child,'weights',weights);
    }
 }
 doc.animations=[...(doc.animations||[]),animation];
 return extras
}
async function save(p){
 const doc=await p.evaluate(()=>window.glbDocument);
 const file=fs.openSync('blender_proofs/binary-buffer.bin','w');
 let sources=doc.bufferViews.slice(),hashIndex=new Map(),bufferViews=[],remap=[],length=0;
 const payload=doc.buffers[0].byteLength;
 const extras=motions(doc);
 function append(old,bytes){
   const header={...old};delete header.byteOffset;
   if(bytes.length!==header.byteLength)throw Error('Unaligned block '+bytes.length+'/'+header.byteLength);
   const digest=JSON.stringify(header)+'/'+crypto.createHash('sha256').update(bytes).digest('hex');
   if(hashIndex.has(digest))return hashIndex.get(digest);
   header.byteOffset=length;length+=bytes.length;
   const id=bufferViews.push(header)-1;hashIndex.set(digest,id);
   fs.writeSync(file,bytes);return id;
 }
 let tail=Buffer.alloc(0),next=0;
 try{
   for(let k=0;k<payload;k+=chunk){
     const part=await p.evaluate(([k,count])=>{
       let bytes=new Uint8Array(count),j=0;
       const index=window.bufferOffsets,ptr=window.glbBuffers;
       while(j<count){
         let i=window.currentOffset;
         const at=k+j-index[i],n=Math.min(ptr[i].byteLength-at,count-j);
         if(n<=0)throw Error('Empty slice at '+i);
         bytes.set(new Uint8Array(ptr[i],at,n),j);j+=n;
         if(at+n===ptr[i].byteLength){ptr[i]=null;window.currentOffset++}
       }
       return bytes.toBase64()
     },[k,Math.min(chunk,payload-k)]);
     let b=Buffer.from(part,'base64');
     if(tail.length)b=Buffer.concat([tail,b]);
     let i=0;
     while(next<sources.length&&b.length-i>=sources[next].byteLength){
       const v=sources[next];
       if(v.byteOffset!==k-tail.length+i)throw Error('Unexpected offset '+v.byteOffset);
       remap[next++]=append(v,b.subarray(i,i+v.byteLength));i+=v.byteLength;
     }
     tail=b.subarray(i);
     if(k%134217728===0)console.log('Stream',k,payload,bufferViews.length);
   }
   if(tail.length||next!==sources.length)throw Error('GLB buffer incomplete');
   for(let i=0;i<extras.length;i++)remap[next+i]=append(doc.bufferViews[next+i],extras[i]);
 }finally{fs.closeSync(file)}
 for(let a of doc.accessors)if('bufferView' in a)a.bufferView=remap[a.bufferView];
 let imgs=[],indices=[],byView=new Map();
 for(let im of doc.images){
    im.bufferView=remap[im.bufferView];
    if(!byView.has(im.bufferView))byView.set(im.bufferView,imgs.push(im)-1);
    indices.push(byView.get(im.bufferView))
 }
 for(let tex of doc.textures)if('source' in tex)tex.source=indices[tex.source];
 doc.images=imgs;doc.buffers[0].byteLength=length;doc.bufferViews=bufferViews;
 const text=Buffer.from(JSON.stringify(doc));
 const padded=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]);
 const total=28+length+padded.length;
 if(total>=4294967296||length%4)throw Error('GLB cannot hold this buffer');
 const out='blender_proofs/campus-rebuilt.glb',fd=fs.openSync(out,'w');
 try{
   fs.writeSync(fd,u32(0x46546c67,2,total,padded.length,0x4e4f534a));
   fs.writeSync(fd,padded);fs.writeSync(fd,u32(length,0x004e4942));
   for await(const chunk of fs.createReadStream('blender_proofs/binary-buffer.bin'))fs.writeSync(fd,chunk);
 }finally{fs.closeSync(fd)}
 if(fs.statSync(out).size!==total)throw Error('Incomplete GLB');
 fs.copyFileSync(out,'StonyBrook.glb');
 console.log('GLB complete',total,'saved',payload-length,'bytes',doc.nodes.length,'nodes',imgs.length,'images',doc.animations[0].channels.length,'animation channels')
}
module.exports=save;
