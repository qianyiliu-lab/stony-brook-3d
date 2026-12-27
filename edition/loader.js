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
     HTMLProgressElement.prototype && Object.getOwnPropertyDescriptor(HTMLProgressElement.prototype,"value").set.call(bar,n/total*6);
     announce(choose('Loading campus  ','下载校园模型  ')+(n/1000000).toFixed(1)+' / '+Math.ceil(total/1000000)+' MB');
   }
   const cache=await window.caches?.open('courts-hd-v1').catch(()=>null);
   async function get(i){
     const [file,len,sha]=entries[i];
     for(let retry=0;retry<3;retry++){
       const abort=new AbortController();
       let timer;
       function extend(){clearTimeout(timer);timer=setTimeout(()=>abort.abort(),45000)}
       try{
         extend();sizes[i]=0;
         const hit=(!retry&&cache)?await cache.match(file).catch(()=>null):null;
         const r=hit||await fetch(file,{signal:abort.signal,cache:retry?'reload':'default'});
         if(!r.ok)throw Error('HTTP '+r.status);
         const reader=r.body.getReader(),parts=[];
         while(true){
           const {value,done}=await reader.read();if(done)break;
           extend();parts.push(value);sizes[i]+=value.byteLength;update()
         }
         const data=await new Blob(parts).arrayBuffer();
         const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
         if(actual!==sha||data.byteLength!==len)throw Error(t('文件不完整'));
         if(!hit&&cache)cache.put(file,new Response(data)).catch(()=>{});
         return data
       }catch(e){
         if(retry===2)throw Error(choose('Download interrupted. Retry. ','校园资源加载中断，请刷新重试。')+e.message);
         await new Promise(ok=>setTimeout(ok,900*(retry+1)));
       }finally{clearTimeout(timer)}
     }
   }
   // Download in parallel, inflate in order, evaluate each script at its byte boundary.
   // Release completed buffers as we go. Cache entries never bypass integrity checks.
   let next=0,first=0;
   const work=new Map();
   function schedule(){
     while(next<entries.length&&next<first+5){
       work.set(next,get(next).then(data=>({data}),error=>({error})));next++;
     }
   }
   const source=new ReadableStream({async pull(controller){
      schedule();const {data,error}=await work.get(first);
      if(error){controller.error(error);return}
      work.delete(first++);controller.enqueue(new Uint8Array(data));schedule();
      if(first===entries.length)controller.close()
   }});
   const bytes=source.pipeThrough(new DecompressionStream('gzip')).getReader();
   const revised=new Set(['rest','people-detail','deer','clouds','hd-light','daylight','light-cache','hd-ui','seats']);
   async function script(url){
     const el=document.createElement('script');
     const id=url.slice(5,-3);
     const version=['glazing','rest','clouds','light-cache'].includes(id)?'lawn2':id==='hd-light'?'lawn1':revised.has(id)?'grove3':'grove1';
     el.src=url.startsWith('tour/')?url+'?v='+version:url;
     try{await new Promise((ok,no)=>{el.onload=ok;el.onerror=()=>no(Error(t('场景加载失败')));document.head.appendChild(el)})}
     finally{el.remove()}
   }
   let pos=0,part,offset=0,release,building;
   const sizesJs=__BOUNDARIES__;
   const descriptor=Object.getOwnPropertyDescriptor(HTMLProgressElement.prototype,'value');
   Object.defineProperty(bar,'value',{set(v){descriptor.set.call(this,Math.max(descriptor.get.call(this),4.1+3.9*v/8))},get(){return descriptor.get.call(this)}});
   window.finishData=new Promise(ok=>release=ok);
   for(const [i,[start,end]] of sizesJs.entries()){
      if(start!==pos)throw Error('Unexpected script boundary');
      const slices=[];
      while(pos<end){
         if(!part||offset===part.length){part=(await bytes.read()).value;offset=0}
         if(!part)throw Error('Unexpected end of campus data');
         const take=Math.min(part.length-offset,end-pos);
         slices.push(part.subarray(offset,offset+take));pos+=take;offset+=take
      }
      if(i===69||i===72)continue;
      const overrides={11:'melville',19:'meadow',65:'daylight',67:'surfaces',68:'grade-view'};
      if(overrides[i]){await script('tour/'+overrides[i]+'.js');continue}
      // The water mirror resizes after rotations on a phone. Release its
      // old GPU handles in the lost context, before the first resize.
      if(i===43){
        const wave=await new Blob(slices).text();
        slices.length=0;
        slices.push(wave.replace('return {matrix,tex:tex.texture,capture,sheets};',
          "renderer.domElement.addEventListener('webglcontextlost',()=>tex.dispose());return {matrix,tex:tex.texture,capture,sheets};"))
      }
      // The people and wardrobe are in one verified asset bundle. Keep its
      // measured rigs and motion IDs but avoid repeating both readers on each
      // side of the same terrace. Gaze and wrist offsets follow the role.
      if(i===55){
         const source=await new Blob(slices).text();
         const recast=source
           .replace('2.28,9,\'cross\',\'read\'', '2.28,10,\'cross\',\'read\'')
           .replace('-2.57,2,\'relax\',\'talk\'', '-2.57,5,\'relax\',\'talk\'')
           .replace('28.63,16.91,-.99','28.96,16.98,-.99')
           .replace('gap<.043?max(-.025','gap<.043?max(P.path.indoors?-.025:-.037')
           // The student seated next to the reader checks the book between
           // glances at the lawn. Lead the eyes slightly ahead of the neck.
           .replace('const attending=f.grass?', `const sharedBook=P.id===36&&sit&&!f.indoors&&!f.grass;
             const pageLook=dt=>.5+.5*Math.tanh(3.8*(cos((t+dt-6.3)*TAU/10.7)-.53));
             const peek=sharedBook?pageLook(0):0;
             const attending=f.grass?`)
           .replace(':.539):0;',':.539):peek*.869;')
           .replace('attending*.819:P.talk?', 'attending*.819:sharedBook?attending*.86:P.talk?')
           .replace('if(f.grass)q[3].premultiply','if(f.grass||sharedBook)q[3].premultiply')
           .replace('breathe+nod+.022','breathe+nod+peek*.284+.022')
           .replace('f.partner?.413:1)-twist','f.partner?.413:1-.91*peek)-twist')
           .replace('const scan=down+', 'const scan=down+peek*.118+')
           .replace('glance+attending*.217', 'glance+attending*.217+(sharedBook?(pageLook(.176)-peek)*.28:0)')
           .replaceAll('P.avatar===2?', "f.activity==='talk'?")
           .replace('row.bag&&P.sit&&P.path.indoors','row.bag&&P.sit&&(P.path.indoors||P.path.grass)');
         slices.length=0;slices.push(recast)
      }
      // Preserve the verified archive and the original capture as a fallback.
      // Four views each for Staller, Roth, the plaza and the science quad.
      if(i===13||i===14||i===52){
        const source=await new Blob(slices).text();
        let group=i===13?2:i===14?1:0;
        const useCache=source.replace(/renderer\.setRenderTarget\(out\);renderer\.render\(scene,cam\);\s*renderer\.readRenderTargetPixels\(out,0,0,(?:W,H|wide,high),(rgba|gl)\);/g,(live,buffer)=>{
           const index=i===52?'Object.keys(maps).indexOf(key)':(group++*4)+'+i';
           return 'if(!campusLight.read?.('+index+',out,'+buffer+')){withReflectionCamera(cam,()=>{'+live+'})}'
        });
        slices.length=0;slices.push(useCache)
      }
      const url=URL.createObjectURL(new Blob(slices,{type:'text/javascript'}));
      try{await script(url)}finally{URL.revokeObjectURL(url)}
      if(i===59){
        await Promise.all(['light-cache','clouds','hd-light','glazing','landscape','people-detail','shore-seating','seats','rest','tailor','notebook','geese','deer'].map(n=>script('tour/'+n+'.js')));
        building=init().then(()=>null,e=>e)
      }
   }
   if(!(await bytes.read()).done)throw Error('Trailing campus data');
   await script('tour/hd-ui.js');
   release();const failed=await building;if(failed)throw failed;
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
