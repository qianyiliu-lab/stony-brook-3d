'use strict';
const {webkit,devices}=require('playwright'),fs=require('node:fs'),path=require('node:path'),run=require('../browser.cjs');
const phone=devices['iPhone 14'],safari=phone.userAgent;
const uas=[safari,safari.replace(/Version\/[\d.]+/,'CriOS/132.0.0.0'),safari.replace(/Version.*/,'Mobile/15E148 MicroMessenger/8.0.62 NetType/WIFI Language/zh_CN'),safari+' [LinkedInApp]/9.31',safari.replace(/Version.*/,'Mobile/15E148 xiaohongshu/8.60.0'),safari.replace(/Version\/[\d.]+/,'EdgiOS/132.0')];
const env=process.env,places=(env.LOCATIONS||'roth-pond,staller,melville-library-galleria,steps,west-campus,concert-grand,lavalle,sac,roth-pond,staller').split(',');
run(async({base,out,b})=>{
 const engine=env.ENGINE==='chrome'?'Chrome':'WebKit',worker=engine==='WebKit'?await webkit.launch():b;
 const list=[];
 try{
  for(const [i,place]of places.entries()){
    const direct=env.DIRECT?env.DIRECT==='1':i%2===0||/galleria|concert-grand/.test(place);
    const who=i%uas.length,at=Date.now();
    let row={engine,i,place,entry:direct?'direct':'landing',ua:uas[who],marks:[],js:[],warnings:[],http:[],desktop:0,mb:0,ok:false};
    const page=await worker.newPage({...phone,userAgent:uas[who],locale:i%2?'zh-CN':'en-US'});page.setDefaultTimeout(+env.TIMEOUT||55000);
    page.on('crash',()=>row.crash=true);
    page.on('pageerror',e=>row.js.push(e.message));
    page.on('console',e=>{
       if(e.text().startsWith('MARK'))row.marks.push(e.text().slice(5));
       else if(e.type()==='error'||/paused|delayed|unavailable|CONTEXT LOST|program error/i.test(e.text()))row.warnings.push(e.text().slice(0,180))
    });
    page.on('response',r=>{
      if(!r.url().startsWith('http'))return;
      row.mb+=(+r.headers()['content-length']||0)/1048576;
      if(r.status()>=400)row.http.push([r.status(),r.url()]);
      if(/\/chunks\/|\/walk-pack|\/walk-parts/.test(r.url()))row.desktop++
    });
    await page.addInitScript(()=>{
       window.timing=n=>console.log('MARK '+n+' / '+Math.round(performance.now()));
       addEventListener('webglcontextlost',()=>console.warn('CONTEXT LOST'),true)
    });
    try{
      await page.goto(base+(direct?'hd.html?walk=1&':'?')+'lang='+(i%2?'zh':'en')+'&v='+(env.RELEASE||'album5')+(env.ARGS||'')+'#'+place,{waitUntil:'domcontentloaded'});
      if(!direct)await page.tap('#act');
      await page.waitForFunction(()=>window.ready||window.hdNotice||document.querySelector('#splash>a'));
      row.ms=Date.now()-at;
      if(!await page.evaluate(()=>!!window.ready))throw Error(await page.evaluate(()=>window.hdNotice||document.querySelector('#status')?.textContent));
      await page.waitForTimeout(+env.HOLD||1000);
      if(env.SHOTS)await page.screenshot({path:path.join(out,engine+'-'+i+'-'+place+'.jpg'),quality:93,scale:'css'});
      row.state=await page.evaluate(()=>({ready:window.ready,place:location.hash,phone:!!window.phoneHD,stats:window.phoneHD?.stats,px:[canvas3.width,canvas3.height],programs:renderer.info.programs.length,frame:renderer.info.render.frame,lost:renderer.getContext().isContextLost(),light:lightState}));
      row.ok=!!(row.state.ready&&row.state.phone&&row.state.frame>0&&!row.state.lost&&!row.desktop&&!row.http.length&&!row.warnings.length&&!row.js.length&&!row.state.stats?.errors)
    }catch(e){row.problem=e.message.slice(0,250)}
    finally{await page.close().catch(()=>{})}
    list.push(row);
    fs.writeFileSync(path.join(out,'arrivals.json'),JSON.stringify(list,null,1));
    console.log(engine,i,place,row.entry,row.ok?'pass':JSON.stringify([row.crash,row.problem,row.marks.at(-1),row.js[0],row.warnings[0],row.http[0]]),row.ms||'-',Math.round(row.mb)+'MB')
  }
 }finally{if(worker!==b)await worker.close()}
 if(list.some(r=>!r.ok))process.exitCode=1
}).catch(e=>{console.error(e);process.exitCode=1});
