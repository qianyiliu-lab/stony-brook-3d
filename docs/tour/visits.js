'use strict';
window.campusVisits=(()=>{
 const tr=(en,zh)=>document.documentElement.lang.startsWith('zh')?zh:en;
 const svg=path=>'<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+path+'</svg>';
 const bus=svg('<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 7h16M4 14h16M7 19v2m10-2v2M7 16.5h1m8 0h1M2 8v3m20-3v3"/>');
 const album=svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 17 5-5 4.5 4.5 3.5-4 5 5"/><circle cx="14" cy="9" r="1.6"/>');
 let promise,albumScript;
 function photos(place,draft,sharedId){
   if(document.getElementById('memories')?.open)return;
   if(!albumScript)albumScript=new Promise((ok,bad)=>{
     const tag=document.createElement('script');
     tag.onload=ok;tag.onerror=()=>{albumScript=null;bad()};tag.src='tour/memories.js?v=album5';document.head.append(tag)
   });
   albumScript.then(()=>window.campusMemories.open(place,draft,sharedId)).catch(()=>alert(tr('The album could not open. Please retry.','相册暂时无法打开，请重试。')));
 }
 function title(id){return id==='I'?tr('Inner Loop','内环'):tr('Outer Loop','外环')}
 function stopName(id){return id==='I'?tr('SAC · Inner bay','SAC · 内环站台'):tr('SAC · Outer bay','SAC · 外环站台')}
 function duration(seconds){
   const s=Math.max(1,Math.round(seconds));
   if(s<60)return tr(s+'s',s+' 秒');
   if(s%60<1)return tr(Math.floor(s/60)+' min',Math.floor(s/60)+' 分');
   return tr(Math.floor(s/60)+'m '+s%60+'s',Math.floor(s/60)+' 分 '+s%60+' 秒')
 }
 function distance(d){return d<1000?Math.max(1,Math.round(d))+' m':(d/1000).toFixed(2)+' km'}
 function busLink(line,start,end,board){
   return 'bus-'+line+'-'+start+(end?'-to-'+end:'')+(board?'-ride':'');
 }
 function parseRide(id){
   const m=/^bus(?:-([IO])-(\d+)(?:-to-(\d+))?(-ride)?)?$/.exec(id);
   return m?{line:m[1]||'I',stop:+m[2]||1,to:+m[3]||0,board:!!m[4]}:null;
 }
 const stopLabel=(s,line)=>s.id===1?stopName(line):s.label;
 function routes(){
   if(promise)return promise;
   const load=typeof CampusLoop!=='undefined'?Promise.resolve():new Promise((ok,bad)=>{
     const tag=document.createElement('script');
     tag.src='tour/loop-motion.js?v=ride4';tag.onload=ok;tag.onerror=bad;
     document.head.append(tag)
   });
   promise=Promise.all([fetch('tour/loops.json?v=ride4').then(r=>{if(!r.ok)throw Error();return r.json()}),load])
      .then(([data])=>({I:new CampusLoop(data,'I'),O:new CampusLoop(data,'O')}))
      .catch(e=>{promise=null;throw e});
   return promise
 }
 function pick({line='I',stop=1,to=0,choose,lines,mb=0,clock=null,rate=1,origin=null}){
   if(document.querySelector('#loopPick[open]'))return;
   const onboard=!!clock;
   const panel=document.createElement('dialog');panel.id='loopPick';panel.setAttribute('aria-labelledby','loopTitle');document.body.appendChild(panel);
   panel.classList.toggle('onRoute',onboard);
   panel.innerHTML='<div class="loopTop"><div><small>SBU &nbsp; / &nbsp; WEST CAMPUS</small><h2 id="loopTitle">'+(onboard?tr('Choose where to get off','选择下车站'):tr('Ride the campus bus','坐校巴逛校园'))+'</h2></div><button class="loopClose" aria-label="'+tr('Close','关闭')+'">×</button></div><div class="loopContent" role="status">'+tr('Loading the route map…','正在加载线路图…')+'</div>';
   let resize,editEnd=onboard;
   panel.onclose=()=>{resize?.disconnect();panel.remove()};panel.querySelector('.loopClose').onclick=()=>panel.close();
   panel.showModal();
   let closest;
   function display(data){
     if(!panel.open)return;
     if(origin&&!closest&&!onboard){
       // No geolocation access. Use the visitor's current position in the
       // model, with a tie-break for stops served by both routes.
       const [x,z]=origin;
       for(const k of [line,line==='I'?'O':'I'])for(const s of data[k].stops){
         const d=Math.hypot(s.pad[0]-x,s.pad[1]-z);
         if(!closest||d<closest.d-.5)closest={d,id:s.id,line:k}
       }
       if(closest){line=closest.line;stop=closest.id}
     }
     const route=data[line],names=route.stops;
     let start=clock?.current||names.find(s=>s.id===stop)||names[0];
     let end=names.find(s=>s.id===to);
     const allowed=s=>s!==start||onboard&&!clock.inBay;
     if(end&&!allowed(end))end=null;
     if(onboard&&!end)end=clock.next;
     const path=route.data.line;
     const pts=[];
     for(let i=0;i<path.length;i+=6)pts.push([path[i],path[i+1]]);
     const box=line==='I'?[-1172,-102,1137,725]:[-1210,-1150,1820,1870];
     const points=pts.map(p=>p.map(Math.round).join(',')).join(' ');
     const view='<svg class="loopDiagram" aria-hidden="true" viewBox="'+box.join(' ')+'"><polyline class="ring" points="'+points+' '+points.split(' ')[0]+'" fill="none" stroke="currentColor" stroke-linejoin="round" vector-effect="non-scaling-stroke" stroke-width="2.4"/><polyline class="portion" stroke-linejoin="round" fill="none" stroke="currentColor" stroke-width="3.5" vector-effect="non-scaling-stroke"/><g class="leaders"></g>'+
        names.map((s,i)=>'<g class="stopDot"><title>'+stopLabel(s,line)+'</title><circle r="9.5" stroke-width="1.6"/><text text-anchor="middle" dy="3.85" font-size="11.35" font-weight="650">'+(i+1)+'</text></g>').join('')+'</svg>';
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
       if(clock&&!clock.inBay){
         const [x,z]=route.at(clock.d);
         if(!nodes.some(([a,b])=>Math.hypot(a-x,b-z)<16*unit)){
           leads+='<circle cx="'+x+'" cy="'+z+'" r="'+(5.4*unit)+'" fill="#de4937" stroke="#fff8e1" stroke-width="'+(1.9*unit)+'"/>'
         }
       }
       svg.querySelector('.leaders').innerHTML=leads
     }
     const tab=id=>'<button type="button" aria-pressed="'+(line===id)+'" data-route="'+id+'"><b class="lineBadge '+id+'">'+id+'</b>'+title(id)+'</button>';
     const content=panel.querySelector('.loopContent');
     content.removeAttribute('role');
     const badge='<b class="lineBadge '+line+'">'+line+'</b>';
     const planButton=(id,text)=>'<button id="'+id+'" type="button"><small>'+text+'</small><strong></strong></button>';
     content.innerHTML=(onboard?
       '<div class="onRouteHead">'+badge+'<div><b>'+title(line)+'</b><small>'+tr('Ride paused while you choose','选站期间已暂停行驶')+'</small></div></div>':
       '<div class="loopTabs">'+tab('I')+tab('O')+'</div>')+
       '<div class="loopLayout"><div class="loopPlan '+line+'"><div class="loopMeta">'+(route.length/1000).toFixed(2)+' km &nbsp; / &nbsp; '+names.length+tr(' stops',' 站')+'<span>N ↑</span></div>'+view+
       '<div class="loopNotice"></div></div>'+
       '<div class="chooseBay">'+(onboard?'<p>'+tr('Upcoming stops in travel order','按行车顺序选择下车站')+'</p>':
         '<div class="tripInputs">'+planButton('fromBay',tr('Board at','上车站'))+'<span>→</span>'+planButton('toBay',tr('Get off at','下车站'))+'</div>')+
       '<div class="bayList"></div></div></div>'+
       '<div class="loopFoot"><p role="status" id="tripSummary"></p><div class="loopCommit">'+
       (onboard?(to?'<button id="clearBay">'+tr('Cancel stop','取消预约')+'</button>':''):'<button id="gotoBay">'+tr('Go to stop','前往站台')+'</button>')+
       '<button id="'+(onboard?'gotoBay':'startRide')+'" class="go">'+(onboard?tr('Set stop','确认下车站'):tr('Board now','直接上车'))+' &nbsp; →</button></div></div>';
     const get=q=>panel.querySelector(q),list=get('.bayList'),from=get('#fromBay'),dest=get('#toBay');
     const alert=get('#tripSummary'),hint=get('.loopNotice');
     function update(){
       if(!onboard){
         const nearby=closest&&closest.id===start.id&&closest.line===line;
         from.querySelector('small').textContent=nearby?tr('Nearby stop','附近上车站'):tr('Board at','上车站');
         from.querySelector('strong').textContent=stopLabel(start,line);
         dest.querySelector('strong').textContent=end?stopLabel(end,line):tr('Ride freely','随车游览');
         from.title=from.textContent;dest.title=dest.textContent;
         from.setAttribute('aria-pressed',!editEnd);dest.setAttribute('aria-pressed',editEnd);
       }
       const journey=end&&route.travel(start,end,rate,clock),section=[];
       if(journey){
          const d=clock?clock.d:start.d;
          for(let j=0;j<journey.meters;j+=5)section.push(route.at(d+j).map(Math.round).join(','));
          section.push(route.at(end.d).map(Math.round).join(','))
       }
       get('.portion').setAttribute('points',section.join(' '));
       get('.ring').setAttribute('opacity',journey?'.26':'.95');
       const detail=journey?journey.count+tr(journey.count===1?' stop':' stops',' 站')+' · '+distance(journey.meters)+' · '+tr('~','约 ')+duration(journey.seconds):
          tr('Hop off at any stop','沿途可随时选择下车站');
       alert.replaceChildren();
       const strong=document.createElement('strong');strong.textContent=detail;alert.append(strong);
       const detailLine=document.createElement('small');
       detailLine.textContent=mb?tr('HD walk · first visit ~'+mb+' MB','高清步行首次加载约 '+mb+' MB'):
          onboard?tr('You’ll step off at ','到站开门后自动下车 · ')+stopLabel(end,line):
          end?tr('Automatic stop at ','到站自动下车 · ')+stopLabel(end,line):
            tr('Front door · right side of the bus','在行车方向右侧的前门上车');
       alert.append(detailLine);
       hint.textContent=onboard?tr('Next stop · ','下一站 · ')+stopLabel(clock.next,line):
          (editEnd?tr('Tap a stop to get off there','点选下车站，到站自动下车'):tr('Tap a stop to board there','点选上车站，再选下车站或直接上车'));
       list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.bay===(editEnd?end?.id||0:start.id)));
       panel.querySelectorAll('.loopDiagram .stopDot').forEach((g,i)=>{
          const a=names[i]===start,z=names[i]===end;
          g.classList.toggle('origin',a);g.classList.toggle('arrival',z);
          g.classList.toggle('unavailable',editEnd&&!allowed(names[i]));
          g.querySelector('circle').setAttribute('r',a||z?12:9.5)
       })
     }
     function change(s){
       if(editEnd){if(s&&!allowed(s))return;end=s}
       else {start=s;if(end===start)end=null}
       update()
     }
     function scrollToPick(){
       const b=list.querySelector('[aria-pressed=true]');if(!b)return;
       const y=b.getBoundingClientRect().top-list.getBoundingClientRect().top;
       if(y<0||y+b.offsetHeight>list.clientHeight)list.scrollTop+=y-(list.clientHeight-b.offsetHeight)/2
     }
     function populate(){
       const seq=editEnd?route.upcoming(start).filter(allowed):names;
       const any=!onboard&&editEnd?'<button data-bay="0"><b>∞</b>'+tr('Ride freely','随车游览')+'</button>':'';
       list.innerHTML=any+seq.map((s,i)=>'<button data-bay="'+s.id+'"><b>'+(s.index+1)+'</b><span>'+stopLabel(s,line)+'</span>'+
         (editEnd?'<small>'+(i?tr('+'+(i+1)+' stops',(i+1)+' 站后'):tr('Next','下一站'))+'</small>':
           closest?.line===line&&s.id===closest.id?'<small>'+tr('Nearby','附近')+'</small>':'')+'</button>').join('');
       list.querySelectorAll('button').forEach(b=>b.onclick=()=>change(names.find(s=>s.id===+b.dataset.bay)));
       list.scrollTop=0;update();scrollToPick()
     }
     if(!onboard){
       from.onclick=()=>{editEnd=false;populate()};
       dest.onclick=()=>{editEnd=true;populate()}
     }
     panel.querySelectorAll('.loopDiagram .stopDot').forEach((g,i)=>g.onclick=()=>{change(names[i]);scrollToPick()});
     panel.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
       if(line===b.dataset.route)return;
       stop=start.id;to=end?.id||0;line=b.dataset.route;
       editEnd=false;display(data);get('[data-route="'+line+'"]').focus({preventScroll:true})
     });
     const done=(board,clear=false)=>{
       panel.close();
       choose(line,start.id,clear?0:end?.id||0,board,{line,from:start.label,to:end?.label})
     };
     get('#gotoBay').onclick=()=>done(false);
     if(get('#startRide'))get('#startRide').onclick=()=>done(true);
     if(get('#clearBay'))get('#clearBay').onclick=()=>done(false,true);
     resize?.disconnect();populate();arrange();
     if('ResizeObserver' in window){resize=new ResizeObserver(arrange);resize.observe(get('.loopDiagram'))}
   }
   if(lines)return display(lines);
   routes().then(display).catch(()=>{
      if(panel.open)panel.querySelector('.loopContent').textContent=tr('The routes could not load. Check your connection and reopen the map.','地图加载失败，请检查网络后重新打开。')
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
     for(const [el,en,zh] of [[a,'Campus bus','坐校巴'],[b,'Shared photos','共享相册']]){
       el.title=el.ariaLabel=el.querySelector('span').textContent=tr(en,zh)
     }
   }
   labels();
   return {root,labels};
 }
 function cardButton(parent,canvas,place){
    const b=document.createElement('button');b.id='memPostcard';b.type='button';
    b.textContent=tr('Submit this postcard','投稿这张明信片');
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
 return {pick,links,title,stopName,parseRide,busLink,duration,distance,photos,bus,album,cardButton};
})();
