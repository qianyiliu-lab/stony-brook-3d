function stampAtCenter(goSpot){
 const zh=document.documentElement.lang.startsWith('zh'),tr=(a,b)=>zh?b:a;
 const $=id=>modal.querySelector('#'+id),isc={en:'International Student Center',name:'国际学生中心'},current=isc;
 const c=canvas3,room=D.library.center,render=()=>draw(performance.now()*.001);
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 let memory;try{memory=JSON.parse(localStorage.getItem('sbu-isc-pin'))}catch{}
 const modal=document.createElement('dialog');modal.id='roomPass';
 modal.innerHTML='<button style="float:right" aria-label="Close">×</button><section></section>';
 document.body.appendChild(modal);const sheet=modal.querySelector('section');
 modal.querySelector('button').onclick=()=>modal.close();modal.onclose=()=>modal.remove();
 function dialog(content){sheet.innerHTML=content;if(!modal.open)modal.showModal()}
 function localDate(){const d=new Date();return new Date(+d-60000*d.getTimezoneOffset()).toISOString().slice(0,10)}
function checkIn(){
 goSpot(3);
 dialog('<h2>'+tr('Where is home?','你的家乡在哪里？')+'</h2><p>'+tr('Tap the map, then save your stamp. Your approximate pin stays on this device.','点选家乡的大致位置，再盖章。标记只保存在本机。')+'</p><canvas id="board" width="1000" height="500" tabindex="0"></canvas><button class="primary" id="stampISC">'+tr('Save stamp','盖章留念')+'</button> <button id="noPin">'+tr('Skip the pin','仅盖章')+'</button>');
 let b=$('board'),ctx=b.getContext('2d'),point=memory?.u!=null?memory:null;
 function paint(){
   ctx.fillStyle='#24495e';ctx.fillRect(0,0,1000,500);ctx.fillStyle='#e6c590';
   for(const poly of continents){ctx.beginPath();for(const [lon,lat] of poly)ctx.lineTo((lon+180)*1000/360,(90-lat)*500/180);ctx.closePath();ctx.fill()}
   if(point){ctx.beginPath();ctx.arc(point.u*1000,point.v*500,14,0,Math.PI*2);ctx.fillStyle='#be1732';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke()}
   $('stampISC').disabled=!point;$('stampISC').style.opacity=point?1:.48
 }
 b.onclick=e=>{const r=b.getBoundingClientRect();point={u:(e.clientX-r.left)/r.width,v:(e.clientY-r.top)/r.height};paint()};paint();
 function stamp(pt){
   memory={...pt,date:localDate()};
   const saved=write('sbu-isc-pin',JSON.stringify(memory));
   if(pt)room.pin(pt.u,pt.v);else room.clearPin();
   goSpot(pt?3:1);
   dialog('<h2>'+tr('Stamped at S-1450','已在 S-1450 盖章')+'</h2><p>'+tr('Melville Library · International Student Center','梅尔维尔图书馆 · 国际学生中心')+'<br>'+memory.date+(saved?'':'<br>'+tr('Session only','仅此会话有效'))+'</p><button class="primary" id="souvenir">'+tr('Make a postcard','制作明信片')+'</button> <button id="back">'+tr('Explore','继续探索')+'</button>');
   const album=document.createElement('button');album.id='iscPhotos';album.textContent=tr('Campus memories','回忆相册');
   album.onclick=()=>campusVisits.photos('isc');$('back').before(album);
   $('souvenir').onclick=postcard;$('back').onclick=()=>modal.close()
 }
 $('stampISC').onclick=()=>stamp(point);$('noPin').onclick=()=>stamp(null)
}
function postcard(){
 render();
 const a=document.createElement('canvas'),w=a.width=1200,h=Math.round(w*c.height/c.width),p=a.height=h+220,d=a.getContext('2d');
 d.fillStyle='#f9f1df';d.fillRect(0,0,w,p);d.drawImage(c,20,20,w-40,h-20);
 d.fillStyle='#a32834';d.font='bold 23px Arial';d.fillText('COURTS OF LIGHT     /     STONY BROOK, NY',48,h+58);
 d.font='54px Georgia';d.fillStyle='#182c38';d.fillText(zh?current.name:current.en,46,h+126,860);
 d.font='24px Arial';d.fillText('© Qianyi Liu    /    OSM contributors    /    NYS ITS · USGS',48,h+181);
 d.save();d.translate(1066,h+111);d.rotate(-.15);d.strokeStyle=d.fillStyle='#992137';d.textAlign='center';
 for(let r of [83,89]){d.lineWidth=r===89?4:1.5;d.beginPath();d.arc(0,0,r,0,Math.PI*2);d.stroke()}
 const check=current===isc&&memory;
 d.font='bold 16px Arial';d.fillText(check?'CHECKED IN':'WEST CAMPUS',0,-31);d.font='bold 32px Georgia';d.fillText(current===isc?'S-1450':'SBU',0,9);d.font='bold 17px Arial';d.fillText(check?memory.date:localDate(),0,42);d.restore();
 dialog('<h2>'+tr('Your postcard','你的明信片')+'</h2><img id="preview" alt="Postcard"><a class="save" download="SBU-'+current.id+'.jpg">'+tr('Save image','保存图片')+'</a>');
 sheet.querySelector('.save').href=$('preview').src=a.toDataURL('image/jpeg',.93);
 campusVisits.cardButton(sheet,a,current.id||'isc')
}

 checkIn()
}
