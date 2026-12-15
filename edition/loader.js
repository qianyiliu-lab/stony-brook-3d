(async()=>{
 const msg=document.querySelector('#status'),bar=document.querySelector('#splash progress');
 const {choose,t}=campusLanguage;
 function announce(text){msg.dataset.step=text;msg.textContent=t(text)}
 try{
   if(!window.DecompressionStream||!window.crypto.subtle)throw Error(t('请使用新版 Chrome、Edge、Safari 或 Firefox 打开网页'));
   const entries=__CHUNKS__, sizes=new Array(entries.length).fill(0);
   const total=entries.reduce((n,[p,len])=>n+len,0);
   function update(){
     const n=sizes.reduce((a,b)=>a+b,0);
     bar.value=n/total*6;
     announce(choose('Loading campus  ','下载校园模型  ')+(n/1000000).toFixed(1)+' / '+Math.ceil(total/1000000)+' MB');
   }
   async function get(i){
     const [file,len,sha]=entries[i];
     for(let retry=0;retry<3;retry++){
       const abort=new AbortController();
       let timer;
       function extend(){clearTimeout(timer);timer=setTimeout(()=>abort.abort(),45000)}
       try{
         extend();sizes[i]=0;
         const r=await fetch(file,{signal:abort.signal,cache:retry?'reload':'default'});
         if(!r.ok)throw Error('HTTP '+r.status);
         const reader=r.body.getReader(),parts=[];
         while(true){
           const {value,done}=await reader.read();if(done)break;
           extend();parts.push(value);sizes[i]+=value.byteLength;update()
         }
         const data=await new Blob(parts).arrayBuffer();
         const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
         if(actual!==sha||data.byteLength!==len)throw Error(t('文件不完整'));
         return data
       }catch(e){
         if(retry===2)throw Error(choose('Download interrupted. Retry. ','校园资源加载中断，请刷新重试。')+e.message);
         await new Promise(ok=>setTimeout(ok,900*(retry+1)));
       }finally{clearTimeout(timer)}
     }
   }
   const buffers=[];let next=0;
   async function worker(){while(next<entries.length){let i=next++;buffers[i]=await get(i)}}
   await Promise.all(Array.from({length:4},worker));
   announce('展开校园模型与材质');bar.value=6.4;
   const stream=new Blob(buffers).stream().pipeThrough(new DecompressionStream('gzip'));buffers.length=0;
   const source=await new Response(stream,{headers:{'Content-Type':'text/javascript'}}).blob();
   for(const [start,end] of __BOUNDARIES__){
   const url=URL.createObjectURL(source.slice(start,end,'text/javascript'));
   try{
    await new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>reject(Error(t('场景加载失败')));document.head.appendChild(s)})
   }finally{URL.revokeObjectURL(url)}
   }
   const descriptor=Object.getOwnPropertyDescriptor(HTMLProgressElement.prototype,'value');
   Object.defineProperty(bar,'value',{set(v){descriptor.set.call(this,6.5+1.5*v/8)},get(){return descriptor.get.call(this)}});
   await init()
 }catch(e){
   console.error(e);
   const pane=document.getElementById('splash');
   if(pane){
     const reload=document.createElement('a');reload.href=location.href;reload.onclick=()=>{location.reload();return false};
     reload.style.pointerEvents='auto';reload.textContent=t('重新载入');pane.appendChild(reload);
     announce(choose('Check your connection and enable WebGL 2. ','无法进入漫游。请检查网络并启用 WebGL 2。')+e.message);
   }
 }
})();