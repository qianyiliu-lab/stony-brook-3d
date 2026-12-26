// Art-directed reflection captures. Each venue uses exactly four camera
// positions. The existing shaders still choose the sample from the live
// view vector and respond to the lighting controls.
const campusLight=(()=>{
 const query=new URLSearchParams(location.search),network=navigator.connection;
 const stats={faces:0,hdr:false,decoded:0},frames=[],hdrSize=768*1024*8;
 const state={stats,environment:null,panes:null,read:null,dispose(){}};
 if(query.has('live')||(query.has('render')&&!query.has('baked'))||
   network?.saveData||/2g/.test(network?.effectiveType)||!window.createImageBitmap)return state;
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),20000);
 const config=fetch('tour/light/manifest.json?v=canopy1',{signal:abort.signal})
   .then(res=>res.ok?res.json():null).catch(()=>null);
 const storage=window.caches?.open('courts-hd-v1').catch(()=>null);
 async function get(file){
   const info=(await config)?.[file];
   if(!info)throw Error('Missing reflection');
   const [length,hash]=info,url='tour/light/'+file+'?v='+hash.slice(0,20);
   const cache=await storage;
   const hit=await cache?.match(url).catch(()=>null);
   const res=hit||await fetch(url,{signal:abort.signal,priority:'low'});
   if(!res.ok)throw Error('Unavailable reflection');
   const bytes=await res.arrayBuffer();
   const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   if(bytes.byteLength!==length||hash!==actual){
     if(hit)cache.delete(url).catch(()=>{});
     throw Error('Incomplete reflection')
   }
   if(!hit&&cache)cache.put(url,new Response(bytes)).catch(()=>{});
   return new Response(bytes)
 }
 state.environment=(async()=>{
   const res=await get('env.bin');
   if(!res.body)return null;
   const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   if(data.byteLength!==hdrSize)return null;
   const tex=new T.DataTexture(new Uint16Array(data),768,1024,T.RGBAFormat,T.HalfFloatType);
   tex.colorSpace=T.LinearSRGBColorSpace;tex.mapping=T.CubeUVReflectionMapping;
   tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
   tex.name='Campus • HDR glass probe';tex.needsUpdate=true;
   stats.hdr=true;
   return tex
 })().catch(()=>null);
 let next=0;
 async function decode(){
   while(next<16&&!abort.signal.aborted){
     const i=next++;
     try{
       const small=innerWidth<(i<4?740:820);
       const blob=await (await get((small?'small-':'ref-')+i+'.webp')).blob();
       const frame=await createImageBitmap(blob,{colorSpaceConversion:'none'});
       const w=(small?[672,384,352,320]:[1536,832,736,624])[i>>2];
       if(!abort.signal.aborted&&frame.width===w&&frame.height===(i<4?w*.625:w)){frames[i]=frame;stats.decoded++}
       else frame.close()
     }catch{/* A missing view uses its original camera below. */}
   }
 }
 state.panes=Promise.all(Array.from({length:4},decode));
 const scratch=document.createElement('canvas');
 const ctx=scratch.getContext('2d',{willReadFrequently:true,alpha:false});
 state.read=(i,out,buffer)=>{
    const frame=frames[i];
    if(!frame||frame.width<out.width||!ctx||buffer.length!==out.width*out.height*4)return false;
    try{
      if(scratch.width!==out.width||scratch.height!==out.height){
        scratch.width=out.width;scratch.height=out.height;ctx.imageSmoothingQuality='high'
      }
      ctx.drawImage(frame,0,0,out.width,out.height);
      buffer.set(ctx.getImageData(0,0,out.width,out.height).data);
      stats.faces++;return true
    }catch{return false}
    finally{frame.close();frames[i]=null}
 };
 state.dispose=()=>{
    clearTimeout(timeout);abort.abort();
    frames.forEach(frame=>frame?.close());frames.length=0;
    scratch.width=scratch.height=1;
    state.environment=state.panes=state.read=null
 };
 return state
})();
