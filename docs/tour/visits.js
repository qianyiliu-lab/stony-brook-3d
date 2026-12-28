'use strict';
window.campusVisits=(()=>{
 const tr=(en,zh)=>document.documentElement.lang.startsWith('zh')?zh:en;
 const svg=path=>'<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+path+'</svg>';
 const bus=svg('<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 7h16M4 14h16M7 19v2m10-2v2M7 16.5h1m8 0h1M2 8v3m20-3v3"/>');
 const album=svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 17 5-5 4.5 4.5 3.5-4 5 5"/><circle cx="14" cy="9" r="1.6"/>');
 let promise,albumScript;
 function photos(place,draft){
   if(document.getElementById('memories')?.open)return;
   if(!albumScript)albumScript=new Promise((ok,bad)=>{
     const tag=document.createElement('script');
     tag.onload=ok;tag.onerror=()=>{albumScript=null;bad()};tag.src='tour/memories.js?v=loop3';document.head.append(tag)
   });
   albumScript.then(()=>window.campusMemories.open(place,draft)).catch(()=>alert(tr('The album could not open. Please retry.','相册暂时无法打开，请重试。')));
 }
 function title(id){return id==='I'?tr('Inner Loop','内环'):tr('Outer Loop','外环')}
 function stopName(id){return id==='I'?tr('SAC · Inner bay','SAC · 内环站台'):tr('SAC · Outer bay','SAC · 外环站台')}
 function pick({line='I',stop=1,choose,lines,mb=0,onboard=false}){
   if(document.querySelector('#loopPick[open]'))return;
   const panel=document.createElement('dialog');panel.id='loopPick';panel.setAttribute('aria-labelledby','loopTitle');document.body.appendChild(panel);
   panel.innerHTML='<div class="loopTop"><div><small>SBU &nbsp; / &nbsp; WEST CAMPUS</small><h2 id="loopTitle">'+(onboard?tr('Choose where to get off','选择下车站'):tr('Ride the campus bus','坐校巴逛校园'))+'</h2></div><button class="loopClose" aria-label="'+tr('Close','关闭')+'">×</button></div><div class="loopContent" role="status">'+tr('Loading the route map…','正在加载线路图…')+'</div>';
   let resize;
   panel.onclose=()=>{resize?.disconnect();panel.remove()};panel.querySelector('.loopClose').onclick=()=>panel.close();
   panel.showModal();
   function display(data){
     if(!panel.open)return;
     const route=data[line],names=route.stops;
     const act=names.find(s=>s.id===stop)||names[0];stop=act.id;
     const path=route.data?.line||route.line;
     const pts=[];
     for(let i=0;i<path.length;i+=6)pts.push([path[i],path[i+1]]);
     const box=line==='I'?[-1172,-102,1137,725]:[-1210,-1150,1820,1870];
     const points=pts.map(p=>p.map(Math.round).join(',')).join(' ');
     const view='<svg class="loopDiagram" aria-hidden="true" viewBox="'+box.join(' ')+'"><polyline points="'+points+' '+points.split(' ')[0]+'" fill="none" stroke="currentColor" stroke-linejoin="round" vector-effect="non-scaling-stroke" stroke-width="2.45"/><g class="leaders"></g>'+
        names.map((s,i)=>'<g class="stopDot"><title>'+(s.id===1?stopName(line):s.label)+'</title><circle r="'+(s===act?12:9.5)+'" fill="'+(s===act?'currentColor':'#193443')+'" stroke="currentColor" stroke-width="1.6"/><text text-anchor="middle" dy="3.85" font-size="11.35" font-weight="650" fill="'+(s===act?'#132635':'#fff')+'">'+(i+1)+'</text></g>').join('')+'</svg>';
     // A point on the line is the actual door pad. Only the labels move to
     // maintain legibility when two platforms fall within one touch target.
     function arrange(){
       if(!panel.open)return;
       const svg=panel.querySelector('.loopDiagram'),rect=svg.getBoundingClientRect();
       const scale=Math.min(rect.width/box[2],rect.height/box[3]);if(!scale)return;
       const unit=1/scale,dx=(rect.width/scale-box[2])*.5,dz=(rect.height/scale-box[3])*.5;
       const nodes=names.map(s=>[...s.pad]);
       const min=23.8*unit,pad=13.2*unit;
       for(let step=0;step<48;step++){
         for(let i=0;i<nodes.length;i++){
           const a=nodes[i];
           for(let j=i+1;j<nodes.length;j++){
             const b=nodes[j],x=a[0]-b[0],z=a[1]-b[1],gap=Math.hypot(x,z);
             if(gap>0&&gap<min){
               const k=(min-gap)/gap*.51;
               a[0]+=x*k;a[1]+=z*k;b[0]-=x*k;b[1]-=z*k;
             }
           }
           a[0]=Math.max(box[0]-dx+pad,Math.min(box[0]+box[2]+dx-pad,a[0]));
           a[1]=Math.max(box[1]-dz+pad,Math.min(box[1]+box[3]+dz-pad,a[1]));
         }
       }
       let leads='';
       svg.querySelectorAll('.stopDot').forEach((g,i)=>{
          const [x,z]=nodes[i],p=names[i].pad;
          g.setAttribute('transform','translate('+x+' '+z+') scale('+unit+')');
          if(Math.hypot(p[0]-x,p[1]-z)>9*unit)leads+='<path d="M'+p.join(' ')+' L'+x+' '+z+'" stroke="currentColor" stroke-width="'+(1.3*unit)+'"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(2.8*unit)+'" fill="currentColor"/>'
       });
       // Small direction arrows between labels are independent of visit order.
       let dist=50*unit;
       for(let i=1;i<pts.length;i++){
         const [x,z]=pts[i],[a,b]=pts[i-1],u=x-a,v=z-b;
         dist+=Math.hypot(u,v);
         if(dist<82*unit||nodes.some(([a,b])=>Math.hypot(a-x,b-z)<19*unit))continue;
         leads+='<path d="M-4 -4 L2 0 L-4 4" transform="translate('+x+' '+z+') rotate('+(Math.atan2(v,u)*180/Math.PI)+') scale('+unit+')" fill="none" stroke="currentColor" stroke-width="2.45" stroke-linejoin="round"/>';
         dist=0;
       }
       svg.querySelector('.leaders').innerHTML=leads
     }
     const tab=id=>'<button type="button" aria-pressed="'+(line===id)+'" data-route="'+id+'"><b class="lineBadge '+id+'">'+id+'</b>'+title(id)+'</button>';
     const content=panel.querySelector('.loopContent');
     content.removeAttribute('role');
     content.innerHTML='<div class="loopTabs">'+(onboard?tab(line):tab('I')+tab('O'))+'</div>'+
       '<div class="loopLayout"><div class="loopPlan '+line+'"><div class="loopMeta">'+(route.length/1000).toFixed(2)+' km &nbsp; / &nbsp; '+names.length+tr(' stops',' 站')+'<span>N ↑</span></div>'+view+
       '<div class="loopNotice">'+tr('Simulated campus service. The bus returns to SAC.','校园模拟环线，终点返回 SAC。')+'</div></div>'+
       '<div class="chooseBay"><p>'+(onboard?tr('Select a stop on this loop','选择本环线的一站'):tr('Choose your boarding stop','选择上车站'))+'</p><div class="bayList">'+
       names.map((s,i)=>'<button data-bay="'+s.id+'" aria-pressed="'+(s.id===stop)+'"><b>'+(i+1)+'</b>'+(s.id===1?stopName(line):s.label)+'</button>').join('')+'</div></div></div>'+
       '<div class="loopFoot"><p>'+(onboard?tr('You’ll step off when the doors open at this stop.','车门打开后，你会自动在所选站台下车。'):mb?tr('HD walk loads once · about '+mb+' MB','高清步行首次加载约 '+mb+' MB'):tr('Board at the sign on the right side of the bus.','请在车身右侧的站牌旁上车。'))+'</p>'+
       '<button id="gotoBay">'+(onboard?tr('Set stop','确认下车站'):tr('Go to stop','前往站台'))+' &nbsp; →</button></div>';
     const list=panel.querySelector('.bayList');
     if(onboard)panel.querySelector('[data-route]').disabled=true;
     resize?.disconnect();arrange();
     if('ResizeObserver' in window){resize=new ResizeObserver(arrange);resize.observe(panel.querySelector('.loopDiagram'))}
     const change=id=>{stop=id;
       list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.bay===id));
       panel.querySelectorAll('.loopDiagram .stopDot').forEach((g,i)=>{
          const ok=names[i].id===id,c=g.querySelector('circle');
          c.setAttribute('fill',ok?'currentColor':'#193443');c.setAttribute('r',ok?12:9.5);g.querySelector('text').setAttribute('fill',ok?'#132635':'#fff')
       })
     };
     list.querySelectorAll('button').forEach(b=>b.onclick=()=>change(+b.dataset.bay));
     panel.querySelectorAll('.loopDiagram .stopDot').forEach((g,i)=>g.onclick=()=>{
       change(names[i].id);list.children[i].scrollIntoView({block:'nearest'})
     });
     if(act!==names[0])list.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'});
     panel.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
       if(line===b.dataset.route)return;
       line=b.dataset.route;display(data);panel.querySelector('[data-route="'+line+'"]').focus({preventScroll:true})
     });
     panel.querySelector('#gotoBay').onclick=()=>{panel.close();choose(line,stop)}
   }
   if(lines)return display(lines);
   if(!promise)promise=fetch('tour/loops.json?v=loop3').then(r=>{if(!r.ok)throw Error();return r.json()});
   promise.then(d=>display(d.lines)).catch(()=>{
      promise=null;if(panel.open)panel.querySelector('.loopContent').textContent=tr('The routes could not load. Check your connection and reopen the map.','地图加载失败，请检查网络后重新打开。')
   })
 }
 function links(parent,onRide,onAlbum){
   const root=document.createElement('div');root.className='visitLinks';parent.append(root);
   const button=(id,icon,fn)=>{
     const b=document.createElement('button');b.type='button';b.id=id;b.innerHTML=icon+'<span></span>';b.onclick=fn;
     b.setAttribute('aria-haspopup','dialog');root.append(b);return b;
   };
   const a=button('rideBus',bus,onRide),b=button('photoAlbum',album,onAlbum);
   function labels(){
     for(const [el,en,zh] of [[a,'Campus bus','坐校巴'],[b,'Photos','回忆相册']]){
       el.title=el.ariaLabel=el.querySelector('span').textContent=tr(en,zh)
     }
   }
   labels();
   return {root,labels};
 }
 function cardButton(parent,canvas,place){
    const b=document.createElement('button');b.id='memPostcard';b.type='button';
    b.textContent=tr('Add to album','存到回忆相册');
    b.onclick=()=>{
      b.disabled=true;
      canvas.toBlob(blob=>{
        b.disabled=false;
        if(!b.isConnected||!b.closest('dialog')?.open)return;
        if(blob)photos(place,blob);
        else alert(tr('Please try creating the postcard again.','请重新制作明信片。'))
      },'image/jpeg',.93)
    };
    parent.append(b)
 }
 return {pick,links,title,stopName,photos,bus,album,cardButton};
})();
