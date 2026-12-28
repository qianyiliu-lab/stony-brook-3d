'use strict';
// A gallery can only display published entries. Previews live in this
// dialog. No personal photo database is opened or written by this code.
window.campusMemories=(()=>{
 const en=()=>!document.documentElement.lang.startsWith('zh');
 const tr=(a,b)=>en()?a:b;
 const yearNow=()=>new Date().getFullYear();
 let lookup;
 // Clones and offline builds must never send a visitor's files to the live queue.
 const base=location.origin==='https://qianyiliu-lab.github.io'&&location.pathname.startsWith('/stony-brook-3d/')?
   'https://sbu-campus-memories.toastycheetah2048.chatgpt.site/api/':null;
 const archive='tour/community/';
 const link=document.createElement('link');link.rel='stylesheet';link.href='tour/memories.css?v=album5';
 const css=new Promise(ok=>{link.onload=link.onerror=ok;setTimeout(ok,1400)});
 document.head.append(link);
 const validId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
 async function community(places,signal,place,offset=0,focus=''){
   const query=new URLSearchParams({place,offset:String(offset)});
   if(validId(focus))query.set('focus',focus);
   const url=base?base+'gallery?'+query:archive+'index.json';
   const response=await fetch(url,{cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',signal});
   if(!response.ok)throw Error('network');
   const data=await response.json();
   if((!base&&data.format!=='sbu-curated-v1')||!Array.isArray(data.images))throw Error('network');
   const ids=new Set();
   const images=data.images.filter(r=>{
      if(!r||!validId(r.id)||ids.has(r.id)||typeof r.place!=='string'||!Object.hasOwn(places,r.place)||
         r.state!==undefined&&r.state!=='public'||typeof r.caption!=='string'||typeof r.byline!=='string'||
         r.caption.length>360||r.byline.length>42||
         !(r.year===null||Number.isInteger(r.year)&&r.year>=1800&&r.year<=yearNow()))return false;
      ids.add(r.id);return true
   }).map(({id,place,caption,byline,year})=>({id,place,caption,byline,year}));
   const rows=place==='all'?images:images.filter(row=>row.place===place);
   return {rows,more:!!base&&!!data.more,total:base?data.total:images.length,here:base?data.here:rows.length,read:data.images.length}
 }
 // Project photographs are published with the site. Only this first-party
 // catalogue can supply file paths, outbound credits or additional locations.
 const historyRoot='tour/heritage/';
 let historical;
 function loadHistory(){
   if(!historical){
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
     historical=fetch(historyRoot+'index.json?v=album5',{credentials:'omit',redirect:'error',signal:controller.signal})
       .then(r=>{if(!r.ok)throw Error('network');return r.json()})
       .then(data=>{
         if(data?.format!=='sbu-history-v1'||!Array.isArray(data.images))throw Error('format');
         return data.images
       })
       .catch(error=>{historical=null;throw error}).finally(()=>clearTimeout(timer))
   }
   return historical
 }
 function historicRows(collection,places){
   const seen=new Set();
   return collection.filter(f=>{
     if(!validId(f?.id)||seen.has(f.id)||!Object.hasOwn(places,f.place)||!/^[a-z0-9-]{1,60}$/.test(f.slug)||
        !/^\d{4}(-\d\d){0,2}$/.test(f.date)||!Array.isArray(f.en)||!Array.isArray(f.zh)||
        (f.also&&!Array.isArray(f.also)))return false;
     seen.add(f.id);return true
   }).map(f=>{
     const [label,caption]=en()?f.en:f.zh;
     return {id:f.id,place:f.place,year:+f.date.slice(0,4),byline:f.byline,label,caption,record:f}
   })
 }
 async function curated(places,signal,place,offset=0,focus=''){
   // Pagination and the offset belong to the moderated feed alone. Merge
   // the archive only once and count each photograph once across the campus.
   if(offset)return community(places,signal,place,offset,focus);
   const [live,collection]=await Promise.allSettled([community(places,signal,place,0,focus),loadHistory()]);
   if(live.status==='rejected'&&collection.status==='rejected')throw Error('network');
   const page=live.value||{rows:[],more:false,total:0,here:0,read:0};
   if(!collection.value)return {...page,partial:'archive'};
   const records=historicRows(collection.value,places);
   const available=records.filter(r=>place==='all'||r.place===place||r.record.also?.includes(place));
   const ids=new Set(available.map(r=>r.id));
   const entries=page.rows.filter(r=>!ids.has(r.id));
   return {...page,rows:entries.concat(available),total:page.total+records.length,
     here:page.here+available.length-(page.rows.length-entries.length),partial:live.value?null:'live'}
 }
 function dateLabel(date){
   const [year,month,day]=date.split('-').map(Number);
   if(!month)return String(year);
   return new Intl.DateTimeFormat(en()?'en-US':'zh-CN',{year:'numeric',month:'long',...(day?{day:'numeric'}:{})})
     .format(new Date(year,month-1,day||1))
 }
 const asData=blob=>new Promise((ok,no)=>{
    const f=new FileReader();f.onerror=()=>no(Error('format'));f.onload=()=>ok(f.result);f.readAsDataURL(blob)
 });
 const jpg=(c,q)=>new Promise((ok,no)=>c.toBlob(blob=>blob?ok(blob):no(Error('format')),'image/jpeg',q));
 const safeTypes=['image/jpeg','image/png','image/webp','image/avif','image/heic','image/heif'];
 async function decode(file){
    if(!safeTypes.includes(file.type)||file.size===0)throw Error('format');
    if(file.size>24*1024*1024)throw Error('size');
    let bitmap,url;
    try{
       if(window.createImageBitmap){
         try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}
       }
       if(!bitmap){
         url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;await bitmap.decode()
       }
       const w=bitmap.width,h=bitmap.height;
       if(!w||!h||w*h>64000000)throw Error('size');
       const canvas=document.createElement('canvas');
       const fill=size=>{
         const ratio=Math.min(1,size/Math.max(w,h));
         canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
         const g=canvas.getContext('2d',{alpha:false});
         g.fillStyle='#faf7f1';g.fillRect(0,0,canvas.width,canvas.height);
         g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
         g.drawImage(bitmap,0,0,canvas.width,canvas.height)
       };
       fill(1920);
       let photo=await jpg(canvas,.89);
       if(photo.size>1580000)photo=await jpg(canvas,.81);
       if(photo.size>1580000){fill(1500);photo=await jpg(canvas,.75)}
       if(photo.size>1580000){fill(1120);photo=await jpg(canvas,.69)}
       const width=canvas.width,height=canvas.height;
       if(Math.min(width,height)<48)throw Error('small');
       canvas.width=canvas.height=1;
       if(photo.size>1580000)throw Error('size');
       return {photo,width,height};
    }finally{bitmap?.close?.();if(url)URL.revokeObjectURL(url)}
 }
 function saveFile(data,name){
   const url=URL.createObjectURL(data),a=document.createElement('a');
   a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 function errorText(err){
   const e=err?.message;
   if(e==='size')return tr('Try a smaller file, up to 24 MB and 64 megapixels.','图片过大，请选择 24 MB、6400 万像素以内的照片。');
   if(e==='small')return tr('The shorter edge must be at least 48 pixels.','短边至少需要 48 像素。');
   if(e==='format'||e==='jpeg'||e==='dimensions'||err?.name==='EncodingError')return tr('This photo could not be read. Try a JPEG, PNG or WebP image.','无法读取这张照片，请换用 JPG、PNG 或 WebP 图片。');
   if(e==='invalid')return tr('Check the photo, place and year, then try again.','请检查图片、地点和年份后重试。');
   if(e==='busy')return tr('Submissions are full right now. Please try again later.','当前投稿已达上限，请稍后再试。');
   if(e==='network'||e==='unavailable')return tr('Could not reach the photo desk. Please try again.','暂时无法连接审核服务，请稍后重试。');
   return tr('Could not prepare this photo. Try a different file.','处理照片时出错，请换一张照片重试。')
 }
 async function request(route,data){
   if(!base)throw Error('network');
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),data?.photo?30000:12000);
   try{
     let body;
     if(data){
       body=new FormData();
       for(const [key,v] of Object.entries(data)){
         if(v instanceof Blob)body.set(key,v,'memory.jpg');
         else body.set(key,String(v??''))
       }
     }
     const response=await fetch(base+route,{method:data?'POST':'GET',body,credentials:'omit',cache:'no-store',
        mode:'cors',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal}).catch(()=>null);
     if(!response)throw Error('network');
     const parsed=await response.json().catch(()=>null);
     if(!response.ok||!parsed)throw Error(['invalid','busy','size','jpeg','dimensions','unavailable'].includes(parsed?.error)?parsed.error:'network');
     return parsed;
   }finally{clearTimeout(timeout)}
 }
 const receipt=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 const keys=share=>({id:share.id,receipt:share.receipt});
 function element(tag,cls,text){
   const node=document.createElement(tag);
   if(cls)node.className=cls;if(text!=null)node.textContent=text;
   return node
 }
 async function open(initial,draft,sharedId){
    // close() clears "open" immediately, but the close handler runs on the
    // next animation frame. A pasted photo link can arrive in between.
    const closing=document.querySelector('#memories[data-shown]:not([open])');
    if(closing)await new Promise(done=>closing.addEventListener('close',done,{once:true}));
    if(document.querySelector('#memories'))return;
    const dialog=element('dialog');dialog.id='memories';dialog.setAttribute('aria-labelledby','memoryHeading');
    document.body.appendChild(dialog);
    // Preserve the public link on reload while the gallery is open. Never
    // include unsent captions, names, file data or private form edits.
    const returnUrl=location.href;
    let publicUrl='';
    const syncLink=(id='')=>{
      if(!document.getElementById('stage')||document.querySelector('dialog[open]:not(#memories)'))return;
      const url=new URL(returnUrl);
      url.hash='photos-'+(id?rows.find(r=>r.id===id)?.place||place:place)+(id?'~'+id:'');
      try{history.replaceState(null,'',url);publicUrl=url.href}catch{}
    };
    const button=(id,text,action,cls='')=>{
      const b=element('button',cls,text);b.type='button';if(id)b.id=id;b.onclick=action;return b
    };
    const input=(text,name,value,max,placeholder='')=>{
       const label=element('label','memField',text);
       const f=element(name==='caption'?'textarea':'input');
       f.name=name;f.value=value||'';f.maxLength=max;f.placeholder=placeholder;f.autocomplete='off';label.append(f);
       return {label,f}
    };
    const closable=()=>{
      if(busy)return false;
      if(needsKey)return confirm(tr("Leave without saving the receipt? You’ll need it to check or withdraw your photo.","还没保存凭证，关闭后将无法自行查询或撤回投稿。确认离开吗？"));
      return !dirty||confirm(tr('Discard this unsent contribution?','放弃这份还没发送的投稿吗？'))
    };
    let place=initial,placeList,token=0,busy=false,dirty=false,needsKey=false,urls=[],rows=[],controller,contributeAt;
    const revoke=()=>{for(const url of urls)URL.revokeObjectURL(url);urls=[]};
    const img=(source,alt,cls='')=>{
       const node=element('img',cls);node.alt=alt;node.decoding='async';node.referrerPolicy='no-referrer';
       if(source instanceof Blob){
         const url=URL.createObjectURL(source);urls.push(url);node.src=url
       }else{node.loading='lazy';node.src=source}
       return node
    };
    const head=element('div','memTop'),title=element('div','memTitle');
    const heading=element('h2','',tr('Shared photos','共享相册'));heading.id='memoryHeading';
    title.append(element('small','memKicker','STONY BROOK    /    WEST CAMPUS'),heading);
    const close=button('memClose','×',()=>{if(closable())dialog.close()});
    close.ariaLabel=tr('Close','关闭');head.append(title,close);
    const bar=element('div','memBar'),main=element('section','memBody'),note=element('div','memNotice');
    note.setAttribute('role','status');note.hidden=true;dialog.append(head,bar,note,main);
    const say=(text,error=false)=>{
      note.textContent=text;note.hidden=!text;note.classList.toggle('bad',error);
      if(error)note.scrollIntoView({block:'nearest'})
    };
    const lock=on=>{
      busy=on;dialog.setAttribute('aria-busy',String(on));
      dialog.querySelectorAll('button,input,select,textarea').forEach(b=>{
        if(on){b.dataset.locked=b.disabled?'1':'0';b.disabled=true}
        else if(b.dataset.locked!=null){b.disabled=b.dataset.locked==='1';delete b.dataset.locked}
      })
    };
    const perform=async fn=>{
      if(busy)return;
      lock(true);say('');
      try{await fn()}catch(error){say(errorText(error),true)}finally{lock(false)}
    };
    dialog.oncancel=e=>{if(!closable())e.preventDefault()};
    dialog.onclose=()=>{
      token++;controller?.abort();draft=null;revoke();dialog.remove();
      if(publicUrl===location.href)try{history.replaceState(null,'',returnUrl)}catch{}
    };
    dialog.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(dialog.dataset.page!=='detail'||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input'))return;
      const id={ArrowRight:'memNext',ArrowLeft:'memPrevious'}[e.key];
      if(id){e.preventDefault();dialog.querySelector('#'+id)?.click()}
    });
    const reset=(type='list',message='')=>{
      controller?.abort();controller=null;dialog.dataset.page=type;dialog.querySelector(':scope > .memActions')?.remove();
      revoke();bar.replaceChildren();main.replaceChildren();say(message);token++;dirty=false;needsKey=false;
      dialog.scrollTop=0;main.scrollTop=0;
    };
    const name=key=>key==='all'?tr('All locations','全部地点'):placeList?.[key]?.[en()?0:1]||key;
    const imageUrl=(item,thumb=false)=>item.record?historyRoot+item.record.slug+(thumb?'-sm':'')+'.webp':base?base+'image/'+item.id+(thumb?'?size=small':''):archive+item.id+(thumb?'-small':'')+'.jpg';
    const back=()=>{if(closable())list()};
    const breadcrumb=(where,verb)=>{
      const location=element('div','memLocation');
      location.append(element('strong','',name(where)));
      if(verb)location.append(element('span','',verb));
      bar.append(button('memBack',tr('‹ Back','‹ 返回'),back,'subtle'),location)
    };
    const placePicker=(id,chosen,all)=>{
      const select=element('select');select.id=id;select.ariaLabel=tr('Photo location','照片地点');
      for(const k of [...(all?['all']:[]),...Object.keys(placeList)]){
        const option=element('option','',name(k));option.value=k;select.append(option)
      }
      select.value=chosen;return select
    };
    // Wrap long campus names on narrow displays while keeping the native
    // select for keyboard navigation, search and the platform picker.
    function labeledChoice(select){
      const box=element('div','memChoice'),caption=element('span','',name(select.value));
      caption.setAttribute('aria-hidden','true');
      select.addEventListener('change',()=>{caption.textContent=name(select.value)});
      box.append(caption,select);return box
    }
    function copyLink(where,id){
      return button('memLink',tr('Copy link','复制链接'),async()=>{
        const url=new URL('./',location.href);
        url.search='?lang='+(en()?'en':'zh')+'&v=album5';
        url.hash='photos-'+where+(id?'~'+id:'');
        const ticket=token;
        try{
          await navigator.clipboard.writeText(url.href);
          if(ticket===token)say(tr('Link copied','链接已复制'))
        }catch{
          if(ticket!==token)return;
          say(tr('Copy this link','请复制下方链接'));
          const field=element('input');field.readOnly=true;field.value=url.href;field.ariaLabel=note.textContent;
          note.append(field);field.select()
        }
      },'subtle')
    }
    function controls(){
      const select=placePicker('memPlace',place,true);
      select.onchange=()=>{place=select.value;list()};
      bar.append(labeledChoice(select),button('memAdd',tr('＋ Contribute','＋ 投稿'),()=>edit(),'primary'));
    }
    function tile(row,i){
      const b=button('',null,()=>detail(i),'memTile');
      const picture=img(imageUrl(row,true),row.caption||name(row.place));picture.width=512;
      picture.onerror=()=>{picture.onerror=null;picture.src=imageUrl(row)};
      b.dataset.photo=row.id;
      if(row.record){
        b.classList.add('memHistory');
        const frame=element('span','memFrame');
        const year=element('time','memYear',row.year);
        year.dateTime=row.record.date;
        frame.append(picture,year);
        const meta=element('span','memHistoryText');
        meta.append(element('b','',place==='all'?name(row.place):row.label),
          element('span','',place==='all'?row.label:name(row.place)),element('small','',row.byline));
        b.append(frame,meta);
        return b
      }
      const info=element('span','memTileText');
      info.append(element('b','',place==='all'?name(row.place):row.year||tr('Undated','年份未填')),
        element('small','',row.byline||tr('Anonymous','匿名')));
      b.append(picture,info);
      const line=[place==='all'&&row.year,row.caption].filter(Boolean).join(' · ');
      if(line)b.append(element('span','memExcerpt',line));
      return b
    }
    function archiveHeading(n){
      const summary=element('div','memCollection');
      const years=rows.filter(r=>r.record).map(r=>r.year);
      const first=Math.min(...years),last=Math.max(...years);
      const range=first===last?String(first):first+' – '+last;
      summary.append(element('span','',tr('Campus archive','校园旧影')+'  ·  '+range+(place==='all'?tr('  ·  '+n+' photos','  ·  '+n+' 张'):'')));
      if(n>years.length)summary.firstChild.textContent=tr('Campus photos','校园影像')+'  ·  '+tr(n+' photos','共 '+n+' 张');
      if(place!=='all')summary.append(button('memAll',tr('All campus photos','全部地点'),()=>{place='all';list()},'subtle'));
      main.append(summary)
    }
    function showGrid({total,here,more:hasMore,read},until=12,first=''){
      if(!rows.length){
        const empty=element('div','memEmpty');
        empty.innerHTML='<svg aria-hidden="true" viewBox="0 0 160 80" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="116" cy="18" r="9"/><path d="M7 68h146M18 66V52M32 65V44M129 65V46M144 65V52M41 68V41l24-12 22 12v27M51 68V46h26v22m-20 0V51h14v17M87 68V24h14v44M94 23V11m7 33h17v24m-10-17h4m-4 7h4M8 34h13m5-9h12m90 3h17M7 74h146"/><path d="M18 39Q4 54 18 56Q31 55 18 39ZM31 30Q16 50 32 51Q46 50 31 30ZM129 33Q114 53 129 54Q144 53 129 33ZM144 39Q130 54 144 56Q157 54 144 39Z"/><circle cx="94" cy="32" r="3"/></svg>';
        empty.append(element('h3','',place==='all'?tr('No shared photos yet','还没有公开的照片'):tr('No photos shared here yet','这里还没有共享照片')),
           element('p','',tr('Have a photo from campus? It will appear here after review.','有在这里拍的照片吗？投稿通过审核后，大家就能在这里看到。')));
        if(total>0)empty.append(button('memAll',tr('See all campus photos','看看其他地点'),()=>{place='all';list()},'subtle'));
        main.append(empty)
      }else{
        if(rows.some(r=>r.record))archiveHeading(here);
        const grid=element('div','memGrid');main.append(grid);
        let drawn=0;
        const more=button('memMore',tr('Load more','加载更多'),async()=>{
          if(more.disabled)return;
          if(drawn<rows.length){append(drawn+12);return}
          if(!hasMore)return;
          const stamp=token;
          more.disabled=true;say('');
          controller=new AbortController();
          const current=controller,limit=setTimeout(()=>current.abort(),12000);
          try{
            const data=await curated(placeList,current.signal,place,read,first);
            if(stamp!==token)return;
            const known=new Set(rows.map(item=>item.id));
            rows.push(...data.rows.filter(item=>!known.has(item.id)));
            read+=data.read;hasMore=data.more&&data.read>0;
            append(drawn+12)
          }catch{
            if(stamp===token)say(tr('Could not load the next photos. Try again.','更多照片加载失败，请重试。'),true)
          }finally{clearTimeout(limit);more.disabled=false}
        },'subtle');
        function append(limit){
          const n=Math.min(rows.length,limit);
          for(;drawn<n;drawn++)grid.append(tile(rows[drawn],drawn));
          more.hidden=!hasMore&&drawn===rows.length
        }
        main.append(more);append(until)
      }
      const footer=element('div','memIntro');
      footer.append(element('small','memHint',rows.length?
        tr(here+(here===1?' shared photo':' shared photos'),'共 '+here+' 张共享照片'):
        tr('Share this album with a friend','把这个相册分享给朋友')),copyLink(place));
      main.append(footer);
      if(base){
        const receiptButton=button('restoreReceipt',tr('Check or withdraw a submission','凭证查询与撤回'),restore,'subtle');
        const strip=main.querySelector('.memCollection');
        if(strip&&place==='all')strip.append(receiptButton);
        else main.append(receiptButton)
      }
    }
    async function list(focus){
      reset();heading.textContent=tr('Shared photos','共享相册');controls();
      const ticket=token;
      const loading=element('p','memHint',tr('Opening shared photos…','正在打开共享相册…'));
      main.append(loading);
      controller=new AbortController();
      const active=controller,signal=active.signal,timeout=setTimeout(()=>active.abort(),12000);
      try{
        const previous=Number.isInteger(focus)?rows[focus]:null;
        const first=sharedId||(previous&&!previous.record?previous.id:'');
        const page=await curated(placeList,signal,place,0,first);
        if(ticket!==token)return;
        rows=page.rows;
        loading.remove();
        const target=sharedId;sharedId=null;
        const index=target?rows.findIndex(row=>row.id===target):-1;
        if(index>=0)return detail(index);
        if(page.partial){
          say(page.partial==='live'?tr('Visitor photos are temporarily unavailable.','访客投稿暂时无法加载。'):
            tr('The campus archive is temporarily unavailable.','校园旧影暂时无法加载。'));
          note.append(button('memRetry',tr('Retry','重试'),()=>{sharedId=target;list()},'subtle'))
        }else if(target)say(tr('This photo is no longer in this album.','这张照片已不在此相册。'));
        const selected=previous?rows.findIndex(r=>r.id===previous.id):-1;
        syncLink();showGrid(page,Math.max(12,selected+1),first);
        if(selected>=0)main.querySelectorAll('.memTile')[selected]?.focus()
      }catch{
        if(ticket!==token)return;
        main.replaceChildren(element('p','memHint',tr('Could not load shared photos. Check your connection.','共享照片暂时加载失败，请检查网络。')),
          button('retryAlbum',tr('Retry','重试'),()=>list()))
      }finally{clearTimeout(timeout)}
    }
    function creditLink(href,label){
       let url;
       try{url=new URL(href)}catch{return element('span','',label)}
       if(url.protocol!=='https:'||!['commons.wikimedia.org','creativecommons.org','www.flickr.com',
         'www.usgs.gov','orthos.its.ny.gov','earthexplorer.usgs.gov','stonybrookathletics.com',
         'news.stonybrook.edu','library.stonybrook.edu'].includes(url.host))return element('span','',label);
       const link=element('a','',label);link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
       return link
    }
    function creditText(fields,row){
       const f=row.record;
       const meta=element('div','memSource');
       const source=element('div','');
       const channel=f.flights?'NYS · NAPP':tr('Wikimedia Commons','维基共享资源');
       source.append(creditLink(f.origin,channel+' ↗'),' · ',
          creditLink(f.license,f.rights==='Public domain'?tr('Public domain','公有领域'):f.rights));
       const date=element('time','',dateLabel(f.date));
       date.dateTime=f.date;
       const by=element('div','memBy');
       by.append(date,element('span','',f.credit));
       fields.append(element('h3','',row.label),by,element('p','storyText',row.caption));
       if(f.context)fields.append(creditLink(f.context,tr('From Stony Brook University ↗','阅读校方记录 ↗')));
       const small=element('span','memOriginal');
       small.append(f.title);
       if(f.original)small.append(' · ',creditLink(f.original,f.originalTitle));
       if(f.flights){
         small.append(element('span','',tr('Colour enhanced by NYS DOS in 2000. Flight records','纽约州于 2000 年做了色彩增强。航摄记录')),
           ' ',creditLink(f.flights[0],'8005/52'),' · ',creditLink(f.flights[1],'8005/59'))
       }
       const method={camera:tr('Camera date','相机记录'),record:tr('Source date','来源所载拍摄时间'),flight:tr('Local flight year','当地航摄年份')}[f.method];
       const format=tr('WebP copies · full frame','WebP 网页副本 · 完整画幅');
       meta.append(source,small,element('span','memNote',method+' · '+format));
       fields.append(meta)
    }
    function enlarge(row){
       // Native scrollbars, touch panning and keyboard scrolling at full size.
       const loupe=element('dialog','memLoupe');
       const cap=element('div','memLoupeTop');
       const pane=element('div','memLarge');
       const photograph=img(imageUrl(row),row.caption);photograph.loading='eager';
       const fit=tr('Fit','适应窗口'),actual=tr('Full size','原尺寸');
       const toggle=button('memSize',actual,()=>{
         const on=pane.classList.toggle('atSize');
         toggle.textContent=on?fit:actual;toggle.setAttribute('aria-pressed',String(on));
         if(on){pane.scrollLeft=(pane.scrollWidth-pane.clientWidth)/2;pane.scrollTop=(pane.scrollHeight-pane.clientHeight)/2}
         else pane.scrollTo(0,0)
       },'subtle');
       const done=button('memDone','×',()=>loupe.close(),'subtle');
       done.ariaLabel=tr('Close enlarged photo','收起大图');
       const text=row.year+' · '+name(row.place)+' · '+row.byline;
       loupe.setAttribute('aria-label',text);pane.tabIndex=0;
       cap.append(element('span','',text),toggle,done);
       pane.append(photograph);loupe.append(cap,pane);
       loupe.addEventListener('keydown',e=>e.stopPropagation());
       let drag=null,moved=false;
       photograph.draggable=false;
       pane.onpointerdown=e=>{
         moved=false;
         if(!pane.classList.contains('atSize')||e.pointerType!=='mouse'||e.button!==0)return;
         drag={x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop};
         photograph.setPointerCapture(e.pointerId)
       };
       pane.onpointermove=e=>{
         if(!drag)return;
         const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
         if(Math.hypot(dx,dy)>4)moved=true;
         if(moved){pane.scrollLeft=drag.left-dx;pane.scrollTop=drag.top-dy}
       };
       pane.onlostpointercapture=pane.onpointerup=pane.onpointercancel=()=>{drag=null};
       loupe.onclick=e=>{if(e.target===photograph&&!moved)toggle.click()};
       loupe.onclose=()=>loupe.remove();
       dialog.append(loupe);loupe.showModal();done.focus({preventScroll:true})
    }
    function detail(i){
      const row=rows[i];
      if(!row)return;
      reset('detail');syncLink(row.id);breadcrumb(row.place,(i+1)+' / '+rows.length);
      const body=element('div','memForm memDetail'),view=element('div','memCanvas'),fields=element('div','memFields');
      const image=img(imageUrl(row),row.caption||name(row.place));
      image.loading='eager';image.onerror=()=>{if(image.isConnected)say(tr('This photo is unavailable.','这张照片暂时无法加载。'),true)};
      if(row.record){
        const f=row.record;
        body.classList.toggle('memWide',f.width>f.height*2.3);
        image.width=f.width;image.height=f.height;
        image.style.maxWidth=f.width+'px';
        const expand=button('memExpand',null,()=>enlarge(row));
        expand.ariaLabel=tr('Enlarge photo','放大查看')+' · '+row.label;
        expand.append(image,element('span','',tr('Enlarge ↗','放大 ↗')));
        view.append(expand);creditText(fields,row)
      }else{
        view.append(image);
        fields.append(element('h3','',[row.year,row.byline||tr('Anonymous','匿名')].filter(Boolean).join(' · ')));
        if(row.caption)fields.append(element('p','storyText',row.caption))
      }
      const actions=element('div','memActions');
      if(rows.length>1){
        const turn=(step,id)=>{detail((i+rows.length+step)%rows.length);dialog.querySelector('#'+id)?.focus({preventScroll:true})};
        actions.append(button('memPrevious',tr('Previous','上一张'),()=>turn(-1,'memPrevious'),'subtle'),
          button('memNext',tr('Next','下一张'),()=>turn(1,'memNext'),'subtle'))
      }
      actions.append(copyLink(row.place,row.id));
      body.append(view,fields);main.append(body);dialog.append(actions);
      dialog.querySelector('#memBack').onclick=()=>list(i)
    }
    function edit(card){
       reset('contribute');heading.textContent=tr('Contribute a photo','照片投稿');
       const at=place==='all'?contributeAt:place;
       const target=placePicker('memAt',at,false);
       bar.append(button('memBack',tr('‹ Back','‹ 返回'),back,'subtle'),labeledChoice(target));
       const form=element('form','memForm'),view=element('div','memCanvas'),fields=element('div','memFields');
       const year=input(tr('Year','拍摄年份'),'year','',4,tr('Optional','选填'));
       year.f.inputMode='numeric';
       const by=input(tr('Public name','公开署名'),'byline','',42,tr('Anonymous','匿名'));
       const story=input(tr('Your story','照片背后的故事'),'caption','',360,tr('Optional','选填'));
       const pair=element('div','memPair');pair.append(year.label,by.label);
       const consent=element('label','memConsent'),check=element('input');check.type='checkbox';check.required=true;check.id='memConsent';
       consent.append(check,element('span','',tr(
         'I have permission to share this photo, including from anyone shown, and agree to public display after review.',
         '我有权分享这张照片，已获得出镜者同意，并同意审核通过后公开展示。')));
       const submit=button('submitPhoto',base?tr('Send for review','确认投稿'):tr('Create submission file','生成投稿文件'),null,'primary');submit.type='submit';submit.disabled=true;
       const actions=element('div','memActions');actions.append(submit,button('memCancel',tr('Cancel','取消'),back,'subtle'));
       const explain=element('p','memHint',base?tr('Only this resized image, location and text go to Qianyi Liu for review. Unreviewed submissions expire after 30 days. Save your receipt to withdraw.','确认后，仅将这张照片的缩小副本、所选地点和填写的文字送交 Qianyi Liu 审核。未审核投稿 30 天后过期，凭投稿凭证可撤回。'):tr('Send the file privately to Qianyi Liu. Approved photos and captions are published in the public project repository.','请将生成的文件私下发给项目作者 Qianyi Liu。审核通过后，照片和文字会收录在公开项目仓库中。'));
       fields.append(pair,story.label,consent,explain,actions);
       form.append(view,fields);main.append(form);
       let prepared=null,generation=0;
       const file=element('input');file.type='file';file.id='memFile';file.accept=safeTypes.join(',');
       const pick=element('label','memPick');pick.htmlFor=file.id;
       pick.append(element('span','',tr('Choose a photo','选择照片')),element('small','',tr('JPG, PNG or WebP · Up to 24 MB','JPG、PNG 或 WebP · 最大 24 MB')));
       const preview=element('div','memPreview');view.append(preview,pick,file);
       const current=token;
       const allow=()=>{submit.disabled=!(prepared&&check.checked)};
       const loadPhoto=async image=>{
         if(!image)return;
         const ticket=++generation;
         check.checked=false;prepared=null;allow();preview.replaceChildren();revoke();
         say(tr('Preparing preview…','正在生成预览…'));
         try{
           const data=await decode(image);if(current!==token||ticket!==generation)return;
           prepared=data;dirty=true;
           const full=img(data.photo,name(target.value));full.decoding='sync';preview.append(full);
           pick.firstChild.textContent=tr('Choose another photo','换一张照片');
           allow();say('')
         }catch(e){
           if(current!==token||ticket!==generation)return;
           say(errorText(e),true);pick.firstChild.textContent=tr('Choose a photo','选择照片')
         }
       };
       check.onchange=allow;
       target.onchange=()=>{check.checked=false;allow()};
       form.oninput=e=>{if(e.target!==file)dirty=true};
       file.onchange=()=>{const chosen=file.files?.[0];file.value='';loadPhoto(chosen)};
       if(card)loadPhoto(card);
       form.onsubmit=e=>{
          e.preventDefault();if(!prepared||busy||!check.checked)return;
          const y=year.f.value;
          if(y&&(!/^\d{4}$/.test(y)||+y<1800||+y>yearNow())){
            say(tr('Enter a year from 1800 to ','年份范围为 1800 至 ')+yearNow(),true);year.f.focus();return;
          }
          if(!Object.hasOwn(placeList,target.value))return;
          const row={...prepared,place:target.value,caption:story.f.value.trim(),year:y?+y:null};
          perform(()=>base?send(row,by.f.value.trim()):makeFile(row,by.f.value.trim()))
       }
    }
    // A downloaded receipt holds just an opaque ID, a secret and the place.
    // Never put a receipt in a URL, public share link or browser storage.
    function showReceipt(proof,state,saved=false,retry=null){
      reset('receipt');heading.textContent=tr('Your contribution','投稿状态');
      breadcrumb(proof.place);
      const states={
        pending:[tr('Sent for review','已送审'),tr('Your photo will appear here only after approval.','审核通过后，照片才会在对应地点公开。')],
        public:[tr('Published','已公开'),tr('Everyone can see this photo in the shared album.','大家可以在共享相册中看到这张照片。')],
        saving:[tr('Processing','正在处理'),tr('Save your receipt and check again shortly.','请先下载凭证，稍后再查。')],
        removed:[tr('No active submission','未查到有效投稿'),tr('It may have been withdrawn, declined or expired. Check your receipt.','可能已撤回、未采用、已过期或凭证无效。')],
        withdrawn:[tr('Withdrawn','已撤回'),tr('The photo is no longer available in the gallery.','共享相册不再提供这张照片。')],
        unknown:[tr('Delivery unconfirmed','暂时无法确认投递结果'),tr('Save your receipt first. Check the status or retry this same submission.','请先保存凭证，再查询或重试这份投稿。')]
      };
      if(!Object.hasOwn(states,state))state='unknown';
      const [title,summary]=states[state];
      const block=element('div','receiptBody');
      block.append(element('h3','',title),element('p','memHint',summary));
      const actions=element('div','memActions');
      if(!['removed','withdrawn'].includes(state)){
        if(!saved){
          needsKey=true;
          block.append(element('p','memKeyNote',tr(
            'Download the receipt before leaving. It has no photo. Anyone with the file can check the status or withdraw this submission.',
            '离开前请下载凭证。文件不含照片，持有者可以查询或撤回投稿，请勿转发。')));
          actions.append(button('saveReceipt',tr('Download receipt','下载投稿凭证'),()=>{
            saveFile(new Blob([JSON.stringify(proof)],{type:'application/json'}),'SBU-receipt-'+proof.place+'-'+proof.id.slice(0,8)+'.json');
            needsKey=false;saved=true;say(tr('Keep your receipt private.','请妥善保管凭证。'))
          },'primary'))
        }
        actions.append(button('checkReceipt',tr('Check status','刷新状态'),()=>perform(async()=>{
          const latest=await request('status',keys(proof));
          // A failed delivery might be transient. Retain the same upload and
          // idempotency key while the sender retries from this dialog.
          if(retry&&latest.state==='removed'){
            say(tr('No delivery confirmed yet. You may retry this contribution.','暂时没有查询到这份投稿，可以点重试。'));return
          }
          showReceipt(proof,latest.state,saved)
        }),'subtle'));
        if(state==='unknown'&&retry)actions.append(button('retryPhoto',tr('Retry submission','重新送审'),()=>perform(retry),'subtle'));
        if(state==='public')actions.append(button('seePhoto',tr('View photo','查看照片'),()=>{
          if(!closable())return;
          place=proof.place;sharedId=proof.id;list()
        },'subtle'));
        actions.append(button('withdrawPhoto',tr('Withdraw','撤回投稿'),()=>{
          if(!confirm(tr('Withdraw this photo and remove it from the public album if published?','确认撤回这份投稿吗？已公开的照片也会下架。')))return;
          perform(async()=>{
            const result=await request('withdraw',keys(proof));
            if(result.state!=='removed')throw Error('network');
            showReceipt(proof,'withdrawn',true)
          })
        },'danger'))
      }
      actions.append(button('finishSubmission',tr('Done','完成'),back,'subtle'));
      block.append(actions);main.append(block)
    }
    async function send(row,byline){
      const proof={format:'sbu-receipt-v1',id:crypto.randomUUID(),receipt:receipt(),place:row.place};
      const upload=async()=>{
        say(tr('Sending for review…','正在送审…'));
        let state;
        try{
          const reply=await request('submit',{...keys(proof),place:row.place,caption:row.caption,
             year:row.year,byline,photo:row.photo,consent:'publish-after-review-v1'});
          state=reply.state
        }catch(e){
          if(e?.message!=='network')throw e;
          state='unknown'
        }
        place=row.place;
        showReceipt(proof,state,false,state==='unknown'?upload:null)
      };
      await upload()
    }
    function restore(){
      reset('lookup');heading.textContent=tr('Check a submission','查询投稿');
      breadcrumb(place);
      const hint=element('p','memHint',tr('Select the private JSON receipt you downloaded after submitting. Only the ID and key are checked.','选择投稿后下载的 JSON 凭证，系统只会核对其中的编号和密钥。'));
      const file=element('input');file.type='file';file.id='memKeyFile';file.accept='application/json,.json';
      file.ariaLabel=tr('Select your receipt','选择投稿凭证');
      file.onchange=()=>{
        const value=file.files[0];file.value='';if(!value)return;
        perform(async()=>{
          let data;
          try{
            if(value.size>2048)throw Error();
            data=JSON.parse(await value.text());
            if(data.format!=='sbu-receipt-v1'||typeof data.place!=='string'||!Object.hasOwn(placeList,data.place)||
             !validId(data.id)||typeof data.receipt!=='string'||!/^[a-f0-9]{64}$/.test(data.receipt))throw Error()
          }catch{say(tr('This file is not a valid receipt.','未读到有效的投稿凭证。'),true);return}
          const result=await request('status',keys(data));
          showReceipt({...keys(data),place:data.place,format:'sbu-receipt-v1'},result.state,true)
        })
      };
      main.append(hint,file)
    }
    async function makeFile(row,byline){
       // The contribution is a copy of ONE resized image. No local database
       // ID, other photos, original filename, timestamps or receipt are used.
       const packet={format:'sbu-memory-v1',id:crypto.randomUUID(),consent:'project-gallery-after-review-v1',
          place:row.place,year:row.year,caption:row.caption,byline,image:await asData(row.photo)};
       const file=new File([JSON.stringify(packet)],'SBU-memory-'+row.place+'-'+packet.id.slice(0,8)+'.json',{type:'application/json'});
       place=row.place;reset('handoff');breadcrumb(place);heading.textContent=tr('Photo contribution','照片投稿');
       const body=element('div','memForm'),view=element('div','memCanvas'),fields=element('div','memFields');
       view.append(img(row.photo,name(place)));main.append(body);body.append(view,fields);
       fields.append(element('h3','',tr('Ready to send privately','投稿文件已就绪')),
         element('p','memHint',tr('Nothing has been sent. Save the file below and send it privately to the project curator, Qianyi Liu. Please don’t post it in a public issue or comment.','尚未发送。请保存下方文件，通过私信等方式交给项目作者 Qianyi Liu。请勿把文件发到公开评论区或 GitHub 讨论区。')),
         element('b','',file.name),
         element('p','memHint',tr('The file contains the photo and story. Keep it private until it has been reviewed. Contact the curator if you want to withdraw it.','文件含照片和故事，请妥善保管。作者审核通过后才会在对应地点展示。撤回请联系作者。')));
       const actions=element('div','memActions');
       actions.append(button('saveSubmission',tr('Save submission file','下载投稿文件'),()=>saveFile(file,file.name),'primary'));
       if(navigator.canShare?.({files:[file]}))actions.append(button('sendSubmission',tr('Choose recipient…','选择接收人…'),async()=>{
          try{await navigator.share({files:[file],title:'Courts of Light · '+name(place)})}
          catch(e){if(e.name!=='AbortError')say(tr('Couldn’t open sharing. Save the file first.','系统分享暂时不可用，请先下载文件。'),true)}
       }));
       actions.append(button('finishSubmission',tr('Done','完成'),()=>list(),'subtle'));fields.append(actions)
    }
    try{
      if(!lookup)lookup=fetch('tour/album-places.json?v=ride4').then(r=>{if(!r.ok)throw Error();return r.json()});
      [placeList]=await Promise.all([lookup,css]);
      if(!Object.hasOwn(placeList,place)&&place!=='all')place='west-campus';
      contributeAt=place==='all'?'west-campus':place;
      dialog.showModal();dialog.dataset.shown="";
      if(draft instanceof Blob)edit(draft);
      else list();
      draft=null
    }catch{
      lookup=null;revoke();dialog.remove();throw Error('locations')
    }
 }
 return {open}
})();
