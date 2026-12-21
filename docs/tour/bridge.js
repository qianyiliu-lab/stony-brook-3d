// Links from full 3D back to the mobile tour and the library threshold.
(()=>{
 const get=id=>document.getElementById(id);
 const bar=document.createElement('div'),center=document.createElement('a'),quick=document.createElement('a');
 if(window!==top){quick.target='_top';center.target='_top'}
 bar.id='roomLinks';bar.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0;font:600 13px system-ui';
 for(const el of [center,quick]){
   el.style.cssText='cursor:pointer;padding:10px 12px;letter-spacing:normal;background:#702538;color:white;border-radius:12px;pointer-events:auto;text-decoration:none';
   bar.append(el)
 }
 quick.style.background='#153344';
 center.onclick=e=>{if(typeof D!=='undefined'&&D.journey?.door){e.preventDefault();D.journey.door()}};
 const refresh=()=>{
   const zh=document.documentElement.lang.startsWith('zh'),base='./?lang='+(zh?'zh':'en');
   let stamped=false;
   try{stamped=!!localStorage.getItem('sbu-isc-pin')}catch{}
   center.textContent=(stamped?'✓ ':'')+(zh?'国际学生中心 · S-1450':'International Student Center · S-1450');
   center.href=base+'#isc';quick.textContent=zh?'轻量漫游':'Quick tour';quick.href=base+location.hash
 };
 function attach(){
   if(get('picker')){
    if(!get('picker').contains(bar))get('picker').querySelector('.kinds').before(bar);
   }else if(get('splash')&&!get('splash').contains(bar))get('splash').append(bar);
   refresh()
 }
 const root=get('hud');
 new MutationObserver(attach).observe(root,{childList:true});
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(refresh).observe(root,{subtree:true,attributeFilter:['hidden'],attributes:true});
 attach()
})();
