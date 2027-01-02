'use strict';
/* Loaded before the desktop pack is opened. No desktop binary fallback on
 * failure. Low memory reloads stay on this URL but use a smaller working set. */
window.startPhoneWalk=async({script,announce,bar,choose,query})=>{
 const version='pocket3',asset=file=>'tour/mobile/data/'+file;
 const style=document.createElement('link');style.rel='stylesheet';
 style.href='tour/mobile/phone.css?v='+version;document.head.append(style);
 const local=name=>script('tour/mobile/'+name+'.js?v='+version);
 const support=name=>script('tour/'+name+'.js?v='+version);
 const mark=(n,en,zh)=>{
    bar.value=n;announce(choose(en,zh));window.timing?.('p'+n)
 };
 const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
 const heartbeat='sbu-mobile-hd-boot';
 let previous=0,token=null;
 // A page restored from the back/forward cache must never erase a newer
 // page's guard. Only a hard interruption should count against this tab.
 const clear=()=>{
   try{if(token&&sessionStorage.getItem(heartbeat)===token)sessionStorage.removeItem(heartbeat)}catch{}
 };
 try{
   token=sessionStorage.getItem(heartbeat);
   const old=JSON.parse(token||'null');
   if(old&&Date.now()-old.at<120000&&old.hash===location.hash)previous=old.count;
   if(previous>=2){
     clear();
     throw new Error('INTERRUPTED')
   }
   token=JSON.stringify({at:Date.now(),hash:location.hash,count:previous+1});
   sessionStorage.setItem(heartbeat,token);
   addEventListener('pagehide',()=>{if(window.ready&&!window.hdNotice)clear()})
 }catch(e){
   if(e.message==='INTERRUPTED')throw Object.assign(Error(choose('HD launch was interrupted twice. You can retry or return to the panorama.','高清启动连续中断两次。可以手动重试，或返回全景漫游。')),{name:'LaunchInterrupted'})
 }
 const stats={previous,downloaded:0,peakFetch:0,activeFetch:0,tiles:0,geometry:0,maps:0,texture:0,errors:0};
 const compact=previous>0||query.has('economy')||(navigator.deviceMemory||8)<=2;
 const p=window.phoneHD={stats,asset,mark,pause,compact};
 // Release uniquely owned buffers on eviction instead of waiting for a large
 // GC after several jumps. Older WebKit builds can use normal collection.
 p.discard=buffer=>{
    if(buffer?.byteLength&&typeof buffer.transfer==='function')buffer.transfer(0)
 };
 async function fetchPart(file,signal,attempt){
    const abort=new AbortController(),cancel=()=>abort.abort();
    const timeout=setTimeout(cancel,attempt?45000:27000);
    if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
    stats.peakFetch=Math.max(stats.peakFetch,++stats.activeFetch);
    try{
       const r=await fetch(asset(file),{signal:abort.signal,cache:attempt?'reload':'default'});
       if(!r.ok)throw Error('HTTP '+r.status);
       const a=new Uint8Array(await r.arrayBuffer());stats.downloaded+=a.byteLength;
       const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',a));
       const hash=Array.from(sum.subarray(0,10),v=>v.toString(16).padStart(2,'0')).join('');
       if(hash!==file.split('.')[0])throw Error('Campus tile checksum');
       return a
    }finally{
       stats.activeFetch--;clearTimeout(timeout);signal?.removeEventListener('abort',cancel)
    }
 }
 p.read=async(file,signal)=>{
   try{return await fetchPart(file,signal,false)}
   catch(error){
      if(signal?.aborted||!navigator.onLine)throw error;
      await pause();return fetchPart(file,signal,true)
   }
 };
 // Each packet has an exact bound and a small JSON header. Decode into one
 // backing store. Geometry views will point into it until the tile is evicted.
 p.unpack=async(info,signal)=>{
    const block=await p.read(info.name,signal);
    if(block.length!==info.transfer||info.bytes>32*1024*1024)throw Error('Unexpected campus tile size');
    const reader=new Blob([block]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    p.discard(block.buffer);
    const out=new Uint8Array(info.bytes);
    let at=0;
    for(;;){
       const {value,done}=await reader.read();if(done)break;
       if(signal?.aborted){await reader.cancel();throw new DOMException('Aborted','AbortError')}
       out.set(value,at);at+=value.length;
       if(value.byteLength===value.buffer.byteLength)p.discard(value.buffer)
    }
    if(at!==info.bytes)throw Error('Incomplete campus tile');
    const bytes=new DataView(out.buffer).getUint32(0,true),start=4+4*Math.ceil(bytes/4);
    if(start>at)throw Error('Invalid campus tile header');
    const data=JSON.parse(new TextDecoder().decode(out.subarray(4,4+bytes)));
    const view=(Type,k,n)=>new Type(out.buffer,start+k,n);
    return {data,view,release:()=>p.discard(out.buffer)}
 };
 p.image=async(file,signal)=>{
    const bytes=await p.read(file,signal);
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
    p.discard(bytes.buffer);
    try{
       const img=new Image();img.decoding='async';
       await new Promise((resolve,reject)=>{
          img.onload=resolve;img.onerror=()=>reject(Error('Image decode failed'));img.src=url
       });
       return img
    }finally{URL.revokeObjectURL(url)}
 };
 p.load=async file=>script(asset(file));
 p.clear=clear;
 try{
   mark(.25,'Opening HD walk','正在打开高清步行');
   await local('catalogue');
   const [{data,view}]=await Promise.all([p.unpack(mobileCatalogue.site),script('tour/three.min.js')]);
   p.data=data;p.view=view;
   data.ground=view(Float32Array,...data.groundBase);
   data.relief=data.grids.map(r=>[...r.slice(0,6),Float32Array.from(view(Int16Array,r[6],r[7]),v=>v*.001)]);
   mark(1,'Reading the terrain','正在载入地形和步行路线');
   await p.load(mobileCatalogue.core);
   await Promise.all(['clouds','grade-view','surfaces','hd-light','meadow','people-detail','seats','rest','notebook','deer','recital','bird-pose','geese','loop-motion','shuttle-coach','shuttle-world','shuttle-ui','hd-ui'].map(support)
     .concat(['terrain','finish','stream','canopy','cast','pond','life','world'].map(local)));
   if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
   await p.init()
 }catch(error){clear();throw error}
};
