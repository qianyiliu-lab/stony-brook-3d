// Keep numbers as bit patterns, including floating point positions and UVs.
// Each channel is an independent row of deltas. Byte planes make the most
// significant, often constant, bits inexpensive for the gzip stream.
function planes(bytes,layout,reverse){
 const out=new Uint8Array(bytes),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
 const result=new DataView(out.buffer,out.byteOffset,out.length);
 for(const [offset,count,width,stride,delta] of layout){
   if(![1,2,4].includes(width)||offset<0||count<=0||stride<1||
     offset+count*stride*width>bytes.length)throw Error('Invalid attribute range');
   const bits=8*width,mask=bits===32?-1:(1<<bits)-1;
   for(let lane=0;lane<stride;lane++){
     let last=0;
     for(let j=0;j<count;j++){
       const src=offset+(j*stride+lane)*width,dst=offset+lane*width*count+j;
       if(reverse){
         let v=0;
         for(let k=0;k<width;k++)v|=bytes[dst+count*k]<<(8*k);
         if(delta)v=(last+((v>>>1)^-(v&1)))&mask;
         if(width===4)result.setUint32(src,v,true);
         else if(width===2)result.setUint16(src,v,true);
         else out[src]=v;
         last=v
       }else{
         const x=width===4?view.getUint32(src,true):width===2?view.getUint16(src,true):bytes[src];
         let v=x;
         if(delta){const d=(x-last)&mask;v=(d<<1)^-(d>>>(bits-1))}
         for(let k=0;k<width;k++)out[dst+count*k]=v>>>(8*k);
         last=x
       }
     }
   }
 }
 return out
}

// The compressed stream carries raw texture bytes rather than embedding
// dozens of MB of base64 in executable scripts. Only non-URL literals still
// need base64 for older model readers. Works without Uint8Array.toBase64.
function restore(bytes,asset){
 const size=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true);
 const records=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
 let pos=4+size;
 const pieces=[];
 for(const [gap,length,kind] of records){
   pieces.push(bytes.subarray(pos,pos+gap));pos+=gap;
   const encoded=bytes.subarray(pos,pos+length);pos+=length;
   if(encoded.length!==length)throw Error('Truncated scene data');
   if(typeof kind==='string'){
     pieces.push(asset(encoded,kind));
     continue
   }
   const data=kind?planes(encoded,kind,true):encoded;
   if(data.toBase64)pieces.push(data.toBase64());
   else{
     // Multiples of 3 keep the padding at the end of the value.
     for(let offset=0;offset<data.length;offset+=24576){
       pieces.push(btoa(String.fromCharCode(...data.subarray(offset,offset+24576))))
     }
   }
 }
 pieces.push(bytes.subarray(pos));
 return pieces
}

module.exports={planes,restore};
