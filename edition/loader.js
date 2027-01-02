(async()=>{
 const msg=document.querySelector('#status'),bar=document.querySelector('#splash progress');
 const {choose,t}=campusLanguage;
 function announce(text){msg.dataset.step=text;msg.textContent=t(text)}
 try{
   if(!window.DecompressionStream||!window.crypto?.subtle)throw Error(t('请使用新版 Chrome、Edge、Safari 或 Firefox 打开网页'));
   const entries=__CHUNKS__, sizes=new Array(entries.length).fill(0);
   const revised=new Set(['people-detail','daylight','seats']);
   async function script(url){
     const el=document.createElement('script');
     const id=url.slice(5,-3);
     const version=['loop-motion','shuttle-coach','shuttle-world','shuttle-ui','hd-light','hd-ui'].includes(id)?'ride4':['geese','deer','recital','bird-pose'].includes(id)?'hall1':['walk-pack','lawn-arrive','rest'].includes(id)?'swift1':['glazing','clouds','light-cache'].includes(id)?'lawn2':revised.has(id)?'grove3':'grove1';
     el.src=url.startsWith('tour/')&&!url.includes('?')?url+'?v='+version:url;
     try{await new Promise((ok,no)=>{el.onload=ok;el.onerror=()=>no(Error(t('场景加载失败')));document.head.appendChild(el)})}
     finally{el.remove()}
   }

   const sizesJs=__BOUNDARIES__;
   const query=new URLSearchParams(location.search);
   // Route before opening either desktop archive, even on a warm visit.
   const handset=/(?:iPhone|iPod|iPad|Android|Mobile)/i.test(navigator.userAgent+' '+navigator.platform)||
    (/Macintosh|MacIntel/i.test(navigator.userAgent+' '+navigator.platform)&&
      (navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches));
   const authoring=query.has('render')||query.has('model')||(location.hostname==='127.0.0.1'&&query.has('desktop'));
   if(!authoring&&(handset||query.has('mobile'))){
      await script('tour/mobile/entry.js?v=pocket3');
      await window.startPhoneWalk({script,announce,bar,choose,query});
      return
   }
   let preview;
   if(window===top&&location.hash==='#clouds'&&!query.has('render')&&!query.has('model')&&
      !query.has('noPreview')&&!navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType)){
     // The arrival view is optional. A blocked iframe must not stall HD.
     preview=new Promise(done=>{
       const release=()=>{clearTimeout(timer);removeEventListener('lawn-preview',release);done()};
       const timer=setTimeout(release,4600);
       addEventListener('lawn-preview',release);
       script('tour/lawn-arrive.js').catch(release)
     })
   }
   const cache=await window.caches?.open('courts-hd-v1').catch(()=>null);
   let packed=null;
   if(!query.has('full')&&!query.has('model')&&(!query.has('render')||query.has('packed'))){
     // A repeat visitor may have the original 23 verified blocks on disk.
     // Reuse them intact. Never download the second pack on a warm visit.
     const stored=await cache?.keys().catch(()=>null);
     const urls=new Set(stored?.map(r=>r.url));
     const missing=rows=>rows.reduce((sum,[file,len])=>
       sum+(urls.has(new URL(file,document.baseURI).href)?0:len),0);
     const remaining=missing(entries);
     if(remaining||query.has('packed')){
       try{
         await script('tour/walk-pack.js');
         const p=globalThis.campusWalkPack;
         if(p?.source?.length===entries.length&&entries.every((row,i)=>p.source[i]===row[2])&&
            p.bounds.length===sizesJs.length&&p.entries.length>0&&typeof p.read==='function'&&
            (query.has('packed')||missing(p.entries)<remaining))packed=p;
       }catch{/* Missing or stale recipe: original stream stays available. */}
     }
   }
   const blocks=packed?.entries||entries;
   const total=blocks.reduce((n,[p,len])=>n+len,0);
   const descriptor=Object.getOwnPropertyDescriptor(HTMLProgressElement.prototype,'value');
   let lastDisplay=-1;
   function update(){
     const n=sizes.reduce((a,b)=>a+b,0);
     // Avoid invalidating the splash for every small network buffer.
     if(n<total&&n-lastDisplay<300000)return;
     lastDisplay=n;
     descriptor.set.call(bar,Math.max(descriptor.get.call(bar),n/total*6));
     announce(choose('Loading campus  ','下载校园模型  ')+(n/1000000).toFixed(1)+' / '+(total/1000000).toFixed(1)+' MB');
   }
   async function get(i){
     const [file,len,sha]=blocks[i];
     for(let retry=0;retry<3;retry++){
       const abort=new AbortController();
       let timer;
       function extend(){clearTimeout(timer);timer=setTimeout(()=>abort.abort(),45000)}
       try{
         extend();sizes[i]=0;
         const hit=(!retry&&cache)?await cache.match(file).catch(()=>null):null;
         const r=hit||await fetch(file,{signal:abort.signal,priority:parallel===1?'low':'auto',cache:retry?'reload':'default'});
         if(!r.ok)throw Error('HTTP '+r.status);
         const reader=r.body.getReader(),data=new ArrayBuffer(len),view=new Uint8Array(data);
         while(true){
           const {value,done}=await reader.read();if(done)break;
           if(value.byteLength>len-sizes[i]){await reader.cancel();throw Error(t('文件不完整'))}
           extend();view.set(value,sizes[i]);sizes[i]+=value.byteLength;update()
         }
         if(sizes[i]!==len)throw Error(t('文件不完整'));
         const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
         if(actual!==sha)throw Error(t('文件不完整'));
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
   // Reserve browser connections for the foreground until the sky is
   // interactive. Keep one background model request running throughout.
   let next=0,first=0,parallel=preview?1:5;
   const work=new Map();
   function schedule(){
     while(next<blocks.length&&next<first+parallel){
       work.set(next,get(next).then(data=>({data}),error=>({error})));next++;
     }
   }
   preview?.then(()=>{parallel=5;schedule()});
   const source=new ReadableStream({async pull(controller){
      schedule();const {data,error}=await work.get(first);
      if(error){controller.error(error);return}
      work.delete(first++);controller.enqueue(new Uint8Array(data));schedule();
      if(first===blocks.length)controller.close()
   }});
   const bytes=source.pipeThrough(new DecompressionStream('gzip')).getReader();
   let pos=0,part,offset=0,release,building;
   Object.defineProperty(bar,'value',{set(v){descriptor.set.call(this,Math.max(descriptor.get.call(this),4.1+3.9*v/8))},get(){return descriptor.get.call(this)}});
   window.finishData=new Promise(ok=>release=ok);
   for(const [i,[start,end]] of (packed?.bounds||sizesJs).entries()){
      if(start!==pos)throw Error('Unexpected script boundary');
      let slices=[];
      while(pos<end){
         if(!part||offset===part.length){part=(await bytes.read()).value;offset=0}
         if(!part)throw Error('Unexpected end of campus data');
         const take=Math.min(part.length-offset,end-pos);
         slices.push(part.subarray(offset,offset+take));pos+=take;offset+=take
      }
      if(i===69||i===72)continue;
      if(packed?.framed.includes(i))slices=packed.read(new Uint8Array(await new Blob(slices).arrayBuffer()));
      const overrides={11:'melville',19:'meadow',65:'daylight',67:'surfaces',68:'grade-view'};
      if(overrides[i]){await script('tour/'+overrides[i]+'.js');continue}
      // Keep the original 70 s animation for the suite. The solo has its own
      // full 90 s note list, extended cadenza and final pedal release.
      if(i===12){
        const piano=await new Blob(slices).text();
        const solo=piano.replace('D.playAction=t=>{','D.playAction=(t,recital)=>{')
          .replace('sustain=sustainAt(t);','sustain=sustainAt(t,recital);')
          .replace('function sustainAt(t){','function sustainAt(t,recital){')
          .replace('of splitBars[bar]||[]','of (recital?{7:[2.25,3.67],15:[2.05,3.95],17:[1.53,2.58],19:[2.114,3.99],29:[2.17,4],33:[2.25,3.99]}:splitBars)[bar]||[]')
          .replace('let gap=min(beat,4-beat);','let gap=recital&&bar>=34?min(beat+4*(bar-34),7.23-beat-4*(bar-34)):min(beat,4-beat);')
          .replace('of keyboardScore[i]||[]','of (recital||keyboardScore)[i]||[]')
          .replace('if(on>69&&t<2)','if(!recital&&on>69&&t<2)');
        slices.length=0;slices.push(solo)
      }
      // The retained parking sample predates the LIRR shuttle pull-out.
      if(i===18){
        const source=await new Blob(slices).text();
        slices.length=0;slices.push(source.replace('of [...data.cars,...deckPoses]){',
          'of [...data.cars,...deckPoses]){if(D.inBusZone?.(x,z))continue;'))
      }
      // Sample bill beads only after the neck, head and feather poses agree.
      if(i===42){
        const flock=await new Blob(slices).text();
        slices.length=0;slices.push(flock.replace('const drips=typeof wetBills',
          'if(!mode)articulatePond(T,entries,D.siteSurvey.pond);const drips=typeof wetBills'))
      }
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
        await Promise.all(['light-cache','clouds','hd-light','glazing','landscape','people-detail','shore-seating','seats','rest','tailor','notebook','geese','deer','recital','bird-pose','loop-motion','shuttle-coach','shuttle-world'].map(n=>script('tour/'+n+'.js')));
        building=init().then(()=>null,e=>e)
      }
   }
   if(!(await bytes.read()).done)throw Error('Trailing campus data');
   await Promise.all([script('tour/hd-ui.js'),script('tour/shuttle-ui.js')]);
   release();const failed=await building;if(failed)throw failed;
 }catch(e){
   console.error(e);
   const pane=document.getElementById('splash');
   if(pane){
     // A failed phone boot must offer an exit independent of WebGL and the
     // detailed scene. Never reopen the full desktop archive as a fallback.
     const quick=document.createElement('a');
     quick.href='./?lang='+choose('en','zh')+location.hash;quick.target='_top';
     quick.style.pointerEvents='auto';quick.textContent=choose('Return to the panorama','返回全景漫游');
     const reload=document.createElement('a');reload.href=location.href;reload.onclick=()=>{location.reload();return false};
     reload.style.pointerEvents='auto';reload.textContent=t('重新载入');pane.append(reload,quick);
     if(e.name==='LaunchInterrupted')announce(e.message);
     else if(!window.WebGL2RenderingContext||!window.DecompressionStream||!window.crypto?.subtle)
       announce(choose('Open this link in an up-to-date browser with WebGL 2.','请使用新版 Safari 或其他支持 WebGL 2 的浏览器。'));
     else announce(choose('HD walk could not start. Check your connection or try again in Safari or Chrome.','高清步行未能启动，请检查网络或用 Safari、Chrome 重试。'));
   }
 }
})();
