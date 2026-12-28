'use strict';
// Photos live in this browser. Neither opening the private tab, importing,
// viewing, editing, exporting, nor deleting an unshared photo contacts the
// review service. A local submission file does not transmit the JPEG either.
window.campusMemories=(()=>{
 const base=null; // Optional, owner-approved photo desk, disabled by default.
 const en=()=>!document.documentElement.lang.startsWith('zh');
 const tr=(a,b)=>en()?a:b;
 const yearNow=()=>new Date().getFullYear();
 let db,lookup;
 const link=document.createElement('link');link.rel='stylesheet';link.href='tour/memories.css?v=loop3';document.head.append(link);
 const css=new Promise(ok=>{link.onload=link.onerror=ok;setTimeout(ok,1400)});
 const archive='tour/community/';
 async function curated(place,offset){
    const response=await fetch(archive+'index.json',{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('network');
    const data=await response.json();
    if(data.format!=='sbu-curated-v1'||!Array.isArray(data.images))throw Error('network');
    const rows=data.images.filter(r=>r?.place===place&&/^[0-9a-f-]{36}$/.test(r.id));
    return {images:rows.slice(offset,offset+12).map(r=>({...r,curated:true})),more:rows.length>offset+12}
 }
 const asData=blob=>new Promise((ok,no)=>{
    const f=new FileReader();f.onerror=()=>no(Error('format'));f.onload=()=>ok(f.result);f.readAsDataURL(blob)
 });
 function database(){
   if(db)return db;
   db=new Promise((ok,no)=>{
     const req=indexedDB.open('sbu-campus-memories',1);
     req.onupgradeneeded=()=>{
       const store=req.result.createObjectStore('photographs',{keyPath:'id'});
       store.createIndex('place','place',{unique:false});
     };
     req.onsuccess=()=>{
       const result=req.result;
       result.onversionchange=()=>{result.close();db=null};
       ok(result)
     };
     req.onerror=req.onblocked=()=>no(req.error||Error('storage'));
   }).catch(err=>{db=null;throw err});
   return db
 }
 async function local(mode,key,record){
   const store=await database();
   return new Promise((ok,no)=>{
      const tx=store.transaction('photographs',mode==='list'?'readonly':'readwrite');
      const obj=tx.objectStore('photographs');
      let result;
      tx.oncomplete=()=>ok(result);
      tx.onerror=tx.onabort=()=>no(tx.error||Error('storage'));
      if(mode==='list'){
         const req=obj.index('place').getAll(key);
         req.onsuccess=()=>{result=req.result.sort((a,b)=>b.created-a.created)};
      } else {
         const req=obj.get(key);
         req.onsuccess=()=>{
           const have=req.result;
           if((have?.revision||0)!==(record?.revision||0)){
             tx.abort();return
           }
           if(mode==='remove')obj.delete(key);
           else{
              result={...record,revision:(record.revision||0)+1};
              obj.put(result)
           }
         };
      }
   })
 }
 const put=row=>local('save',row.id,row);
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
       fill(512);
       const thumb=await jpg(canvas,.82);
       canvas.width=canvas.height=1;
       return {photo,thumb,width,height};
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
   if(e==='busy')return tr('Submissions are full right now. Your private photo is safe here. Try again later.','投稿次数或容量已达上限，照片仍在本机，请稍后再试。');
   if(e==='network')return tr('Unable to confirm with the photo desk. Your device copy is unchanged.','暂时无法确认审核端状态，本机照片仍保留。');
   if(err?.name==='QuotaExceededError')return tr('This browser is out of space. Free some storage and try again.','浏览器空间不足，清理空间后请重试。');
   return tr('Cannot access this browser’s photo storage. Check site permissions or reopen the album.','暂时无法访问本机相册，请检查浏览器存储权限，或重新打开相册。')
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
     if(!response.ok||!parsed)throw Error(['invalid','busy','size','jpeg','dimensions'].includes(parsed?.error)?parsed.error:'network');
     return parsed;
   }finally{clearTimeout(timeout)}
 }
 const receipt=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 const keys=share=>({id:share.id,receipt:share.receipt});
 const active=r=>r?.submission&&!['removed','failed'].includes(r.submission.state);
 const status=s=>({
   sending:tr('Check delivery','确认投递结果'),saving:tr('Uploading','正在上传'),pending:tr('In review','待审核'),
   public:tr('Published','已公开'),removed:tr('No longer shared','已结束分享'),failed:tr('Private · not sent','仅本机 · 未发送')
 }[s]||tr('On this device','仅本机'));
 function element(tag,cls,text){
   const node=document.createElement(tag);
   if(cls)node.className=cls;if(text!=null)node.textContent=text;
   return node
 }
 async function open(initial,draft){
    if(document.querySelector('#memories[open]'))return;
    const dialog=element('dialog');dialog.id='memories';dialog.setAttribute('aria-labelledby','memoryHeading');
    document.body.appendChild(dialog);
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
      return !dirty||confirm(tr('Discard the changes you haven’t saved?','放弃还没有保存的内容吗？'))
    };
    let place=initial,placeList,tab='mine',token=0,busy=false,dirty=false,urls=[],mine=[],all=[];
    const revoke=()=>{for(const url of urls)URL.revokeObjectURL(url);urls=[]};
    const img=(source,alt,cls='')=>{
       const node=element('img',cls);node.alt=alt;node.decoding='async';node.referrerPolicy='no-referrer';
       if(source instanceof Blob){
         const url=URL.createObjectURL(source);urls.push(url);node.src=url
       }else{node.loading='lazy';node.src=source}
       return node
    };
    const head=element('div','memTop'),title=element('div','memTitle');
    const heading=element('h2','',tr('Campus memories','回忆相册'));heading.id='memoryHeading';
    title.append(element('small','memKicker','STONY BROOK    /    PHOTO ALBUM'),heading);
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
    dialog.onclose=()=>{token++;revoke();dialog.remove()};
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    const reset=(type='list',message='')=>{
      revoke();bar.replaceChildren();main.replaceChildren();say(message);token++;dirty=false;
      dialog.scrollTop=0;
    };
    const name=key=>placeList?.[key]?.[en()?0:1]||key;
    const placeTag=()=>{
      const n=element('div','memLocation');n.append(element('strong','',name(place)));
      if(!en()&&placeList[place]?.[0]!==name(place))n.append(element('span','',placeList[place]?.[0]));return n
    };
    const back=()=>{if(closable())list()};
    const breadcrumb=()=>{bar.append(button('memBack',tr('Back','返回'),back,'subtle'),placeTag())};
    const imageUrl=(item,thumb=false)=>item.curated?archive+item.id+(thumb?'-small':'')+'.jpg':base+'image/'+encodeURIComponent(item.id);
    const explain=()=>element('p','memHint',tr(
      'Saved in this browser only. Anyone using this browser profile can view these copies. Clearing site data removes them. Keep your originals.',
      '只存于当前浏览器，使用同一浏览器资料的人也能查看。清除网站数据会删除本机副本，请保留原图。'));
    function showControls(){
      const select=element('select');select.id='memPlace';select.ariaLabel=tr('Photo location','照片地点');
      for(const k of Object.keys(placeList)){
        const option=element('option','',name(k));option.value=k;select.append(option)
      }
      select.value=place;select.onchange=()=>{place=select.value;list()};
      const tabs=element('div','memTabs');
      for(const [k,n] of [['mine',tr('My photos','我的照片')],['shared',tr('Community','公开相册')]]){
         const b=button('memTab'+k,n,()=>{tab=k;list()});b.setAttribute('aria-pressed',String(k===tab));tabs.append(b)
      }
      bar.append(select,tabs)
    }
    function tile(row,publicCopy){
       const b=button('',null,()=>detail(row,publicCopy),'memTile');
       b.append(img(publicCopy?imageUrl(row,true):row.thumb,row.caption||name(place)));
       const info=element('span','memTileText');
       info.append(element('b','',row.year||tr('Undated','年份未填')),
                  element('small','',publicCopy?(row.byline||tr('Anonymous','匿名')):status(row.submission?.state)));
       b.append(info);
       if(row.caption)b.append(element('span','memExcerpt',row.caption));
       return b
    }
    async function list(message=''){
       reset('list',message);showControls();
       const ticket=token;
       const loading=element('p','memHint',tr('Opening album…','正在打开相册…'));
       main.append(loading);
       try{
         if(tab==='mine'){
            const rows=await local('list',place);if(ticket!==token)return;
            mine=rows;
            const row=element('div','memIntro');
            const add=button('memAdd',tr('Add a photo','添加照片'),()=>edit(),'primary');
            row.append(explain(),add);main.replaceChildren(row);
            if(!rows.length){
              const empty=element('div','memEmpty');empty.innerHTML=campusVisits.album;
              empty.append(element('h3','',tr('What do you remember here?','说起这里，你会想起哪一天？')),
                element('p','',tr('Keep an old snapshot or a recent visit with this place.','放一张以前的老照片，或是最近一次回来的合影。')));
              main.append(empty)
            }else{
              const grid=element('div','memGrid');for(const r of rows)grid.append(tile(r,false));
              main.append(grid)
            }
            if(!base)return;
            const actions=element('div','memActions');
            actions.append(button('restoreReceipt',tr('Use a saved withdrawal key','使用撤回凭证'),restore,'subtle'));
            main.append(actions)
         }else{
            const intro=element('p','memHint',tr('Photos from visitors, reviewed for this location. Dates and captions come from contributors.','这里展示访客自愿投稿、已审核的照片。年份和文字由投稿人提供。'));
            const grid=element('div','memGrid');main.replaceChildren(intro,grid,loading);
            let more=button('morePublic',tr('More photos','查看更多'),()=>append(),'subtle');
            main.append(more);more.hidden=true;all=[];
            async function append(){
              if(ticket!==token)return;
              loading.hidden=false;more.hidden=true;say('');
              try{
                const page=base?await request('gallery?place='+encodeURIComponent(place)+'&offset='+all.length):await curated(place,all.length);
                if(ticket!==token)return;
                if(!Array.isArray(page.images))throw Error('network');
                for(const r of page.images){
                   if(r.place!==place||!/^[0-9a-f-]{36}$/.test(r.id)||all.some(x=>x.id===r.id))continue;
                   grid.append(tile(r,true));all.push(r)
                }
                if(!all.length){
                  const empty=element('div','memEmpty');empty.innerHTML=campusVisits.album;
                  empty.append(element('h3','',tr('No shared photos here yet','这里还没有公开的照片')),
                    element('p','',tr('You can offer one of your own photos for review from My photos.','你可以在「我的照片」里选择一张照片，自愿投稿。')));
                  main.append(empty)
                }
                more.hidden=!page.more;more.textContent=tr('More photos','查看更多')
              }catch{
                if(ticket!==token)return;
                say(tr('Community photos are unavailable. Your own album is still on this device.','公开相册暂时无法连接，不影响本机相册。'),true);
                more.hidden=false;more.textContent=tr('Retry','重试')
              }finally{if(ticket===token)loading.hidden=true}
            }
            await append()
         }
       }catch(e){if(ticket===token){loading.remove();say(errorText(e),true)}}
    }
    function edit(prev,card){
       reset('edit');breadcrumb();
       const form=element('form','memForm'),view=element('div','memCanvas'),fields=element('div','memFields');
       const year=input(tr('Year, if known','拍摄年份（选填）'),'year',prev?.year,4,'1998');
       if(card)year.f.value=String(yearNow());
       year.f.inputMode='numeric';year.f.pattern='[0-9]{4}';
       const note=input(tr('What happened here?','这张照片背后的故事'),'caption',prev?.caption,360,
         tr('A place, a day or the people you were with…','记得当时和谁，在这里做了什么吗？'));
       note.f.rows=5;
       const store=button('memSave',tr('Save privately','仅保存到本机'),null,'primary');store.type='submit';store.disabled=!prev;
       const fieldsEnd=element('div','memActions');
       fieldsEnd.append(store,button('memCancel',tr('Cancel','取消'),back,'subtle'));
       fields.append(year.label,note.label,explain(),fieldsEnd);
       form.append(view,fields);main.append(form);
       let prepared=null,generation=0;
       form.oninput=()=>{dirty=true};
       if(prev){
          view.append(img(prev.photo,name(place)));prepared=prev
       }else{
          const input=element('input');input.type='file';input.id='memFile';input.accept=safeTypes.join(',');
          const pick=element('label','memPick');pick.htmlFor=input.id;
          pick.append(element('span','',tr('Choose a photo','选择照片')),element('small','',tr('JPG, PNG or WebP · Up to 24 MB','JPG、PNG 或 WebP · 最大 24 MB')));
          const frame=element('div','memPreview');view.append(frame,pick,input);
          const current=token;
          const loadPhoto=async file=>{
            if(!file)return;
            const ticket=++generation;
            store.disabled=true;prepared=null;frame.replaceChildren();
            say(tr('Making a private copy…','正在本机处理图片…'));
            try{
              const data=await decode(file);if(current!==token||ticket!==generation)return;
              prepared=data;dirty=true;revoke();
              frame.append(img(data.photo,name(place)));
              pick.firstChild.textContent=tr('Choose another photo','换一张照片');store.disabled=false;
              say(file===card?tr('Write a memory before saving, or keep just the picture.','可以为这张画面写几句话，也可以直接保存。'):tr('A resized copy will be stored without the original location tags.','将保存缩放后的副本，已去掉原文件中的定位标签。'))
            }catch(e){
              if(current===token&&ticket===generation){say(errorText(e),true);input.value=''}
            }
          };
          input.onchange=()=>loadPhoto(input.files?.[0]);
          if(card)loadPhoto(card)
       }
       form.onsubmit=e=>{
          e.preventDefault();if(!prepared||busy)return;
          const y=year.f.value;
          if(y&&(!/^\d{4}$/.test(y)||+y<1800||+y>yearNow())){
            say(tr('Enter a year from 1800 to ','年份范围为 1800 至 ')+yearNow(),true);year.f.focus();return;
          }
          const item={...prepared,id:prev?.id||crypto.randomUUID(),created:prev?.created||Date.now(),place,caption:note.f.value.trim(),year:y?+y:null};
          perform(async()=>{
             const row=await put(item);
             detail(row,false,tr('Saved in this browser.','已保存到当前浏览器。'))
          })
       }
    }
    function story(row,shared){
       const block=element('div','memStory');
       const title=[row.year||tr('Undated','年份未填'),shared?(row.byline||tr('Anonymous','匿名')):status(row.submission?.state)];
       block.append(element('h3','',title.join('  ·  ')));
       if(row.caption)block.append(element('p','storyText',row.caption));
       return block;
    }
    function detail(row,shared=false,message=''){
       reset('detail',message);breadcrumb();
       const body=element('div','memForm memDetail'),view=element('div','memCanvas'),fields=element('div','memFields');
       const image=img(shared?imageUrl(row):row.photo,row.caption||name(place));
       image.onerror=()=>{image.remove();view.append(element('p','memHint',tr('This photo is unavailable.','照片已下架或暂时无法读取。')))};
       view.append(image);body.append(view,fields);main.append(body);
       fields.append(story(row,shared));
       const actions=element('div','memActions');
       if(shared){
         fields.append(element('p','memHint',tr('Shared with permission after review. Please ask before reusing someone else’s photo.','经投稿人授权并审核后展示。如需使用照片，请先取得投稿人同意。')));
         const i=all.findIndex(item=>item.id===row.id);
         if(i>0)actions.append(button('prevShared',tr('Previous','上一张'),()=>detail(all[i-1],true)));
         if(i<all.length-1)actions.append(button('nextShared',tr('Next','下一张'),()=>detail(all[i+1],true)));
         fields.append(actions);return;
       }
       if(!active(row)){
          fields.append(element('p','memHint',base?tr('Saved here in this browser. You can preview the contribution before choosing whether to share it.','只保存在本机。若愿意分享，可以先预览投稿内容再决定。'):tr('Saved in this browser only. To offer a copy, preview it here and send the exported file privately to the curator.','照片只在当前浏览器。想投稿时，可以预览并导出单张投稿文件，自行私下交给项目作者。')));
          actions.append(button('offerPhoto',tr('Preview contribution','预览投稿'),()=>share(row),'primary'));
          actions.append(button('editPhoto',tr('Edit','编辑'),()=>edit(row)))
       }else{
         const submission=row.submission;
         const refreshed=async()=>{
            const result=await request('status',keys(submission));
            if(!['pending','public','removed','saving'].includes(result.state))throw Error('network');
            const updated=await put({...row,submission:{...submission,state:result.state}});
            detail(updated,false,result.state==='removed'?tr('No active submission found. Your photo is still private here.','未找到有效投稿，本机照片仍然保留。'):tr('Status updated.','状态已更新。'))
         };
         fields.append(element('p','memHint',tr(
           'Check status or withdraw here. Save a withdrawal key before clearing this browser or changing devices. Anyone with that key can remove the contribution.',
           '可在这里查进度或撤回。清理浏览器或更换设备前，请保存撤回凭证。持有凭证的人可以撤回这份投稿。')));
         actions.append(button('checkPhoto',tr('Check status','查询状态'),()=>perform(refreshed),'primary'),
           button('withdrawPhoto',tr('Withdraw','撤回投稿'),()=>withdraw(row.submission,row),'danger'),
           button('saveReceipt',tr('Save key','保存撤回凭证'),()=>saveFile(new Blob([JSON.stringify({...keys(submission),place:row.place})],{type:'application/json'}),'SBU-withdraw-'+submission.id.slice(0,8)+'.json'),'subtle'))
       }
       actions.append(button('photoCopy',tr('Download copy','下载副本'),()=>saveFile(row.photo,'SBU-'+row.place+'-'+(row.year||row.id.slice(0,7))+'.jpg'),'subtle'));
       if(!active(row)){
         actions.append(button('deletePhoto',tr('Delete','删除'),()=>{
           if(confirm(tr('Delete this browser copy? This can’t be undone.','确定删除这张本机照片吗？此操作无法撤销。')))perform(async()=>{
             await local('remove',row.id,row);await list(tr('Photo deleted.','已删除本机照片。'))
           })
         },'danger'))
       }else fields.append(element('p','memHint',tr('To edit or delete this copy, withdraw the contribution first.','如需编辑或删除本机副本，请先撤回投稿。')));
       fields.append(actions)
    }
    async function makeFile(row,byline){
       // The contribution is a copy of ONE resized image. No local database
       // ID, other photos, original filename, timestamps or receipt are used.
       const packet={format:'sbu-memory-v1',id:crypto.randomUUID(),consent:'project-gallery-after-review-v1',
          place:row.place,year:row.year,caption:row.caption,byline,image:await asData(row.photo)};
       const file=new File([JSON.stringify(packet)],'SBU-memory-'+row.place+'-'+packet.id.slice(0,8)+'.json',{type:'application/json'});
       reset('handoff');breadcrumb();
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
       actions.append(button('finishSubmission',tr('Done','完成'),()=>detail(row),'subtle'));fields.append(actions)
    }
    function share(row){
       reset('offer');breadcrumb();
       const body=element('div','memForm'),view=element('div','memCanvas'),form=element('form','memFields');
       const preview=img(row.photo,name(place));preview.decoding='sync';
        view.append(preview);body.append(view,form);main.append(body);
       const by=input(tr('Public name · optional','公开署名（选填）'),'byline',null,42,tr('Anonymous','匿名'));
       by.f.autocomplete='off';
       const copy=element('div','memStory');
       copy.append(element('h3','',base?tr('Send for review?','确定要投稿吗？'):tr('Preview your contribution','预览投稿文件')));
       if(row.year||row.caption)copy.append(element('p','storyText',[(row.year||''),row.caption].filter(Boolean).join(' · ')));
       const confirm=element('label','memConsent'),check=element('input');check.type='checkbox';check.required=true;check.id='memConsent';
       confirm.append(check,element('span','',tr(
         'I have the right to share this photo and permission from the people shown. I agree to show it publicly at this location after review.',
         '我有权分享这张照片，已获得出镜者同意，并同意审核通过后在此地点公开展示。')));
       const submit=button('submitPhoto',base?tr('Send for review','确认投稿'):tr('Create submission file','生成投稿文件'),null,'primary');submit.type='submit';submit.disabled=true;
       const actions=element('div','memActions');
       actions.append(submit,button('cancelShare',tr('Keep private','保留私密'),()=>detail(row),'subtle'));
       form.append(copy,by.label,element('p','memHint',base?tr(
         'Only this resized image, place, year, story and name will be sent to the project’s photo desk. The reviewer can see them. If approved, anyone can see and save a copy. Avoid faces without permission and sensitive details. Pending entries expire after 30 days.',
         '只有这张缩放后的照片、地点、年份、故事和署名会发送给项目审核人。通过后任何人都能看到和保存，请检查照片中的人脸和隐私信息。待审核投稿 30 天后过期。'):tr(
         'Create a file on this device with this photo, location, year, story and name. You choose who receives it. Approved photos and text will be public on GitHub, including its version history. Copies may remain after removal.',
         '只在本机生成含这张照片、地点、年份、故事和署名的文件，由你自行发送。审核通过后，图文将在公开 GitHub 仓库和网页展示，下架后历史版本仍可能保留。')),
         confirm,actions);
       let seen=false;
        const current=token;
        check.disabled=true;
        preview.decode().then(()=>{
          if(current===token){seen=true;check.disabled=false}
        }).catch(()=>{if(current===token)say(tr('Unable to preview this photo. Please reopen it.','照片预览失败，请重新打开。'),true)});
        check.onchange=()=>{submit.disabled=!seen||!check.checked};
       form.onsubmit=e=>{
         e.preventDefault();if(!seen||!check.checked||busy)return;
         const byline=by.f.value.trim();
         if(!base)return perform(()=>makeFile(row,byline));
         const submission={id:crypto.randomUUID(),receipt:receipt(),state:'sending'};
         perform(async()=>{
            // Persist the capability BEFORE sending. A connection loss with
            // an uncertain server response must not strand an upload.
            const staged=await put({...row,submission});
            say(tr('Sending this photo for review…','正在发送这张投稿…'));
            let result;
            try{
              result=await request('submit',{...keys(submission),place:row.place,year:row.year,caption:row.caption,byline,
                consent:'publish-after-review-v1',photo:row.photo});
              if(!['pending','saving','public'].includes(result.state))throw Error('network')
            }catch(error){
              let item=staged;
              if(error.message!=='network')item=await put({...staged,submission:{...submission,state:'failed'}});
              detail(item,false);
              say(error.message==='network'?tr(
                'Delivery is uncertain. Use Check status before trying again. Your withdrawal key is saved here.',
                '暂时无法确认投稿是否送达。请先查询状态，撤回凭证已保存在本机。'):errorText(error),true);return
            }
            let saved=staged;
            try{saved=await put({...staged,submission:{...submission,state:result.state}})}catch{}
            detail(saved,false,tr('Sent for review. Nothing is public until approved.','已提交审核，通过后才会公开。'))
         })
       }
    }
    function withdraw(submission,row){
       if(!confirm(tr('Withdraw this submission and remove the online photo? This keeps your private copy.','确定撤回并删除线上投稿吗？本机照片会保留。')))return;
       perform(async()=>{
          const result=await request('withdraw',keys(submission));
          if(result.state!=='removed')throw Error('network');
          if(row){
            const updated=await put({...row,submission:{...keys(submission),state:'removed'}});
            detail(updated,false,tr('Withdrawn. Your private copy is still here.','已撤回，本机副本仍然保留。'))
          }else{
            tab='mine';await list(tr('Withdrawal processed.','已处理撤回申请。'))
          }
       })
    }
    function restore(){
       reset('key');breadcrumb();
       const title=element('h3','',tr('Withdraw with a saved key','凭保存的凭证撤回投稿'));
       const hint=element('p','memHint',tr('Choose the private JSON key saved after sending a photo. It contains no photo.','选择投稿后保存的 JSON 撤回凭证。凭证文件不含照片。'));
       const file=element('input');file.type='file';file.id='memKeyFile';file.accept='application/json,.json';
       const result=element('div','memActions');
       file.onchange=async()=>{
          const f=file.files[0];if(!f)return;
          result.replaceChildren();say('');
          try{
             if(f.size>2048)throw Error();
             const item=JSON.parse(await f.text());
             if(!Object.hasOwn(placeList,item.place)||!/^[0-9a-f-]{36}$/.test(item.id)||!/^[0-9a-f]{64}$/.test(item.receipt))throw Error();
             result.append(element('b','',name(item.place)),button('memKeyWithdraw',tr('Withdraw submission','撤回该投稿'),()=>{
               const row=mine.find(x=>x.submission?.id===item.id);withdraw(item,row)
             },'danger'))
          }catch{say(tr('That is not a valid withdrawal key.','没有读到有效的撤回凭证。'),true)}
       };
       main.append(title,hint,file,result)
    }
    try{
      if(!lookup)lookup=fetch('tour/album-places.json?v=loop3').then(r=>{if(!r.ok)throw Error('load');return r.json()});
      [placeList]=await Promise.all([lookup,css]);
      if(!Object.hasOwn(placeList,place))place='west-campus';
      if(draft instanceof Blob)edit(null,draft);
      else await list();
    }catch{
      lookup=null;say(tr('Cannot load campus locations. Try reopening the album.','地点列表暂时无法加载，请重新打开相册。'),true)
    }
    if(!dialog.isConnected||document.querySelector('#memories[open]')){dialog.remove();return}
    dialog.showModal()
 }
 return {open}
})();
