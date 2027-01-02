'use strict';
// Preserve the literal URLs on already published films, posts and print cards.
// v=album5 etc. identify these original links, not an engine selection.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,devices}=require('playwright'),run=require('../browser.cjs');
const env=process.env,profile=devices[env.DEVICE||'iPhone 14'],apple=profile.userAgent;
const ua={
 safari:apple,linked:apple+' [LinkedInApp]/9.31',
 xhs:apple.replace(/Version.*/,'Mobile/15E148 xiaohongshu/8.60.0'),wx:apple.replace(/Version.*/,'Mobile/15E148 MicroMessenger/8.0.62 NetType/WIFI Language/zh_CN'),
 chrome:apple.replace(/Version\/[\d.]+/,'CriOS/132.0.0.0'),edge:apple.replace(/Version\/[\d.]+/,'EdgiOS/132.0'),
 android:devices['Pixel 7'].userAgent,
 desktopSite:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15'
};
const links=[
 ['post','?lang=en&v=album5#staller','linked','#act','staller'],
 ['film','?lang=en&v=album5#staller','safari','#act','staller'],
 ['zh','?lang=zh&v=album5#staller','xhs','#act','staller'],
 ['post-wx','?lang=zh&v=album5#staller','wx','#act','staller'],
 ['campus','','safari','#act','west-campus'],
 ['center','#isc','wx','','isc'],
 ['classic','?lang=zh#staller','chrome','#act','staller'],
 ['album','?lang=en&v=album5#photos-all','linked','','photos'],
 ['bus-en','?lang=en&v=loop3#bus','safari','#startRide','bus'],
 ['bus-zh','?lang=zh&v=loop3#bus','wx','#startRide','bus'],
 ['sky-en','sky.html?lang=en#s=2042,322,880,830,63','safari','#walk','clouds'],
 ['sky-zh','sky.html?lang=zh#s=2042,322,880,830,63','xhs','#walk','clouds'],
 ['film-en','between-classes/?lang=en','edge','#enter','geese'],
 ['film-zh','between-classes/?lang=zh','safari','#enter','geese'],
 ['clouds-en','between-classes/?lang=en#sky','safari','#enter','clouds'],
 ['clouds-zh','between-classes/?lang=zh#sky','wx','#enter','clouds'],
 ['android','?lang=zh&v=album5#staller','android','#act','staller'],
 ['request-desktop','?lang=en&v=album5#staller','desktopSite','#act','staller'],
 ['direct','hd.html?walk=1&v=album5&lang=zh#staller','safari','direct','staller']
];
run(async({base,b,out})=>{
 const engine=env.ENGINE==='chrome'?'Chrome':'WebKit',browser=engine==='Chrome'?b:await webkit.launch();
 const log=[];
 try{
 for(const [label,link,client,tap,expect]of links){
   if(env.ONLY&&!env.ONLY.split(',').includes(label))continue;
   const target=new URL(link,base),view=client==='android'?devices['Pixel 7']:profile;
   const row={label,url:target.href,client,engine,valid:false,from:'',loads:0,errors:[],http:[],warnings:[],desktop:[],hd:[]};
   const p=await browser.newPage({...view,userAgent:ua[client],locale:target.searchParams.get('lang')==='zh'?'zh-CN':'en-US'});
   if(client==='desktopSite')await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'}));
   p.setDefaultTimeout(58000);
   p.on('pageerror',e=>row.errors.push(e.message));
   p.on('crash',()=>row.errors.push('crash'));
   p.on('console',m=>{if(/GL_INVALID|INVALID_VALUE|CONTEXT LOST|program error|rendering paused/i.test(m.text()))row.warnings.push(m.text().slice(0,125))});
   p.on('request',r=>{
     const u=new URL(r.url());
     if(r.isNavigationRequest()&&r.frame()===p.mainFrame())row.loads++;
     if(/chunks\/|walk-pack|walk-parts|lanes\.dat/.test(u.pathname))row.desktop.push(u.pathname);
     if(u.pathname.endsWith('mobile/entry.js'))row.hd.push(r.url())
   });
   p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))row.http.push([r.status(),r.url()])});
   const t=Date.now();
   try{
     await p.goto(target.href,{waitUntil:'domcontentloaded'});
     if(!tap){
        if(expect==='isc')await p.waitForFunction(()=>document.documentElement.dataset.view==='isc'&&document.getElementById('loading').hidden);
        else await p.waitForSelector('#memories[open]');
        row.from=await p.evaluate(()=>document.documentElement.dataset.view);
        row.lang=await p.evaluate(()=>document.documentElement.lang);
        assert.equal(row.loads,1);
        if(expect==='isc')assert.equal(row.from,'isc')
     }else{
        if(tap!=='direct'){
           if(tap==='#act')await p.waitForFunction(()=>document.documentElement.dataset.view&&document.getElementById('loading').hidden);
           await p.waitForSelector(tap+':visible');
           row.from=await p.evaluate(()=>document.documentElement.dataset.view||location.hash);
           if(tap==='#act')assert.equal(row.from,expect);
           await p.tap(tap)
        }
        await p.waitForURL(/\/hd\.html(?:\?|#)/,{waitUntil:'domcontentloaded'});
        await p.waitForFunction(()=>window.ready||document.querySelector('#splash>a')||window.hdNotice);
        await p.waitForTimeout(1050);
        const state=await p.evaluate(()=>({
          lang:document.documentElement.lang,ready:!!window.ready,phone:!!window.phoneHD,place:location.hash,
          inside:window.ready?D.journey.shot().anchor?.id:null,bird:window.ready?D.journey.shot().bird:null,
          ride:window.ready?D.journey.ride.riding:false,sky:window.ready?D.journey.shot().sky:false,
          frame:window.ready?renderer.info.render.frame:0,failed:window.phoneHD?.stats.errors,
          lost:window.ready?renderer.getContext().isContextLost():null,exit:document.getElementById('status')?.textContent
        }));
        Object.assign(row,state);
        assert(state.ready&&state.phone&&!state.lost&&!state.failed&&state.frame>0);
        assert.equal(row.loads,tap==='direct'?1:2);
        assert.equal(row.hd.length,1);
        if(expect==='bus')assert(state.ride);
        else{
          assert.equal(state.place,'#'+expect);
          if(expect==='clouds')assert(state.sky);
          if(expect==='geese')assert(state.bird)
        }
     }
     if(target.searchParams.get('lang'))assert(row.lang.startsWith(target.searchParams.get('lang')));
     assert(!row.errors.length&&!row.warnings.length&&!row.http.length&&!row.desktop.length);
     row.valid=true
   }catch(err){row.reason=err.message.slice(0,230)}
   finally{
     row.ms=Date.now()-t;
     if(env.SHOTS||!row.valid)await p.screenshot({path:path.join(out,label+'.jpg'),quality:90,scale:'css'}).catch(()=>{});
     await p.close().catch(()=>{})
   }
   log.push(row);fs.writeFileSync(path.join(out,'shared.json'),JSON.stringify(log,null,2));
   console.log(engine,label,row.valid?'ok':JSON.stringify([row.reason,row.errors[0],row.warnings[0],row.http[0]]),row.place||row.from,row.ms)
 }
 }finally{if(browser!==b)await browser.close()}
 assert(log.length&&log.every(r=>r.valid))
}).catch(e=>{console.error(e.stack);process.exitCode=1})
