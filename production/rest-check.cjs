// Run from the repository root. Use QUICK_ONLY=1 for just the panoramic UI.
// The test also exercises a touch viewport. It does not emulate a phone GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const run=require('./browser.cjs'),sharp=require('sharp');
const seats=require('../docs/tour/seats.js');
const opts=process.env;
run(async({b,out,base,errors})=>{
 const report=[];
 for(const phone of (opts.DESKTOP_ONLY?[false]:opts.PHONE_ONLY?[true]:[false,true])){
   const width=+(opts.W||0)||(phone?390:1440),height=+(opts.H||0)||(phone?844:810);
   const language=opts.LANGX||(phone?'zh':'en'),tag=(phone?'touch':'desktop')+'-'+language;
   const ctx=await b.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1,
     reducedMotion:opts.REDUCED?'reduce':'no-preference',acceptDownloads:true});
   const p=await ctx.newPage();p.setDefaultTimeout(14000);
   const pause=n=>p.waitForTimeout(n),key=v=>p.keyboard.press(v),suffix='?lang='+language+'&v=grove3';
   const click=(s,f=p)=>phone?f.locator(s).tap():f.locator(s).click();
   p.on('pageerror',e=>errors.push(e.message.slice(0,320)));
   p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-100))});
   p.on('console',m=>{const s=m.text();if(m.type()==='error'||/INVALID_OPERATION|INVALID_VALUE|INCOMPLETE_FRAMEBUFFER/.test(s))errors.push(s.slice(0,240))});
   async function shot(id,f=p){
     await pause(155);
     const file=path.join(out,tag+'-'+id+'.jpg');
     const data=await p.screenshot({path:file,quality:94,scale:'css'});
     const levels=await sharp(data).resize(48,32).greyscale().raw().toBuffer();
     assert(levels.filter(v=>v>12).length>levels.length*.4,'Dark frame at '+id);
     const layout=await f.evaluate(()=>{
       const buttons=[...document.querySelectorAll('button,a.save')].filter(b=>{
         const r=b.getBoundingClientRect();return r.width&&r.height&&r.left>=-1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1
       });
       const hits=[];
       for(const b of buttons){
         if(b.closest('dialog:not([open])')||document.querySelector('dialog[open]')&&!b.closest('dialog'))continue;
         if(b.closest('.pane')||b.closest('dialog')||b.disabled)continue;
         const r=b.getBoundingClientRect(),v=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
         if(!b.contains(v)&&v?.closest('button')&&!v.closest('.pane'))hits.push([b.id,v.closest('button').id])
       }
       return {w:innerWidth,h:innerHeight,scroll:document.body.scrollWidth,hits}
     });
     if(layout.hits.length||layout.scroll>layout.w+1)errors.push(id+': '+JSON.stringify(layout));
     report.push({tag,id,layout})
   }
   let f=p;
   try{
    if(!opts.DIRECT_ONLY){
      const quick=id=>p.waitForFunction(id=>location.hash==='#'+id&&document.documentElement.dataset.view===id&&document.getElementById('loading').hidden&&document.querySelector('h1').textContent.length>0,id,{timeout:55000});
      await p.goto(base+suffix+'#west-campus',{waitUntil:'domcontentloaded',timeout:70000});
      await quick('west-campus');await shot('quick');
      await click('#takeSeat');await shot('choices');
      assert.equal(await p.locator('[data-seat]').count(),4);
      await click('[data-seat="sit-pond"]');
      for(const v of seats.featured){
        await quick(v.id);
        await p.waitForFunction(v=>[v.en,v.name].includes(document.querySelector('h1').textContent),v);
        await pause(435);await shot(v.id);
        if(v!==seats.featured.at(-1))await click('#next')
      }
      await click('#visit');await quick('steps');
      await key('r');await click('[data-seat="sit-lawn"]');await quick('sit-lawn');
      await click('#visit');await quick('melville');
      await click('#language');await shot('lang');await click('#language');
      await click('#places');await p.locator('dialog [data-open="sit-pond"]').click();await quick('sit-pond');
      if(opts.QUICK_ONLY){console.log(tag,'four quick views passed');continue}
      if(opts.WILD_ROUTE){
        await click('#takeSeat');await click('#watchWild')
      }else await click('#act');
      await p.waitForSelector('#fullStage.active',{state:'attached',timeout:205000});
      f=p.frames().find(frame=>frame.url().includes('hd.html'));assert(f,'No HD frame')
    }else await p.goto(base+'hd.html'+suffix+'&walk=1#sit-pond',{waitUntil:'domcontentloaded',timeout:70000});
    await f.waitForFunction(()=>window.ready||document.querySelector('#splash > a'),null,{timeout:190000});
    if(!await f.evaluate(()=>window.ready))throw Error(await f.locator('body').innerText());
    const tap=s=>click(s,f),snap=id=>shot(id,f);
    const state=()=>f.evaluate(()=>({...D.journey.shot(),pos:camera.position.toArray(),fov:camera.fov,
      stable:displayView?.stable,drawSize:[canvas3.width,canvas3.height]}));
    const settled=(delta={})=>f.waitForFunction(changes=>{
      if(!window.ready||!D.journey)return false;
      const v=D.journey.shot();
      return !v.sitting&&Object.keys(changes).every(k=>v[k]===changes[k])
    },delta);
    const aim=async(x1,y1,x2,y2)=>{
      // Exercise the real pointer path for look and page turning.
      if(phone){
        const client=await ctx.newCDPSession(p);
        const send=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
        await send('touchStart',x1,y1);
        for(let i=1;i<=6;i++)await send('touchMove',x1+(x2-x1)*i/6,y1+(y2-y1)*i/6);
        await send('touchEnd');await client.detach()
      }else{
        await p.mouse.move(x1,y1);await p.mouse.down();
        await p.mouse.move(x2,y2,{steps:6});await p.mouse.up()
      }
    };
    const jump=async id=>{await f.evaluate(id=>{location.hash=id},id);await settled({seat:id})};
    if(opts.WILD_ROUTE&&!opts.DIRECT_ONLY){
      await settled({deer:0});await snap('wild-deer');await tap('#deerLens');await settled({deerLens:0});
      await pause(800);await snap('wild-portrait');await tap('#shortcut');await settled({deerLens:1});
      await tap('#deerLens');await settled({deerLens:null});await tap('#rest');
      await tap('[data-seat="sit-pond"]')
    }
    const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    const bird=async i=>{await settled({bird:i});await pause(950)};
    await settled({seat:'sit-pond'});await pause(610);await snap('bench');
    const start=await state();
    assert(start.walk&&!start.anchor.id);
    assert(Math.abs(start.pos[1]-start.anchor.floor-1.243)<.16,'Bench height');
    await aim(.36*width,.48*height,.68*width,.46*height);await pause(280);
    const rotated=await state();
    assert(distance(start.looking,rotated.looking)>.1,'Drag to look');
    assert(distance(start.pos,rotated.pos)<.001,'Sliding on the bench');
    await tap('#seatFocus');await bird('g3');await snap('bird0');
    assert((await state()).fov<(phone?53:21));
    await tap('#seatNext');await bird('g4');await snap('bird1');
    await tap('#seatNext');await bird('g0');await snap('swimmer');
    assert(distance((await state()).pos,start.pos)>2.6,'Missing shore camera');
    const pending=p.waitForEvent('download');await tap('#sitCard');
    const file=await pending,dest=path.join(out,tag+'-waterbirds.jpg');
    await file.saveAs(dest);assert.match(file.suggestedFilename(),/sit-pond[.]jpg/);
    const img=sharp(dest),meta=await img.metadata();
    assert.equal(meta.width,start.drawSize[0]);assert(meta.height>start.drawSize[1]);
    const light=await img.resize(90,68).greyscale().raw().toBuffer();
    assert(light.filter(v=>v>20).length>light.length*.48,'Blank photo');
    await key('Escape');await settled({bird:null});
    assert(distance((await state()).pos,start.pos)<.002,'Did not return to the bench');
    assert(distance((await state()).looking,rotated.looking)<.006,'Lost view after binoculars');
    await tap('#walk');await settled({seat:null,nearby:'sit-pond'});await snap('standing');
    const standing=await state();
    assert(Math.abs(standing.pos[1]-standing.anchor.floor-1.65)<.018,'Standing height');
    await tap('#sitHere');await settled({seat:'sit-pond'});
    assert(distance(start.pos,(await state()).pos)<.002,'Reseating drift');
    await tap('#rest');await snap('hd-choices');await tap('[data-seat="sit-lawn"]');
    await settled({seat:'sit-lawn'});await snap('grass');
    const lawn=await state();
    assert(Math.abs(lawn.pos[1]-lawn.anchor.floor-.771)<.016,'Grass height');
    await key('r');await settled({seat:null,nearby:'sit-lawn'});
    const a=await state();
    // Move away from the preset, then sit where the visitor chose.
    await p.keyboard.down('d');await pause(230);await p.keyboard.up('d');await pause(200);
    const walk=await state();
    assert(distance(walk.pos,a.pos)>.15,'No walk after standing');
    assert.equal(walk.nearby,'sit-lawn');
    await key('r');await settled({seat:'sit-lawn'});const custom=await state();
    assert(Math.abs(custom.pos[1]-walk.anchor.floor-.771)<.019);
    assert(Math.hypot(custom.pos[0]-walk.pos[0],custom.pos[2]-walk.pos[2])<.002);
    await key('j');await settled({page:1});await pause(210);await snap('book');
    await aim(.7*width,.44*height,.31*width,.44*height);
    await settled({page:2});await pause(855);await snap('turned');await tap('#noteZoom');await snap('zoom');
    await tap('#locale');await pause(210);await snap('translated');
    await key('ArrowLeft');await settled({page:1});await pause(841);
    await tap('#light');await snap('night');await tap('#light');await snap('day');
    if(opts.LOSS){
      await f.evaluate(()=>{
        const ext=renderer.getContext().getExtension('WEBGL_lose_context');
        if(!ext)throw Error('WEBGL_lose_context unavailable');
        ext.loseContext();setTimeout(()=>ext.restoreContext(),1450)
      });
      await f.waitForFunction(()=>!window.ready&&!document.querySelector('#hdRecovery').hidden);
      await snap('recovering');
      await f.waitForFunction(()=>window.ready&&document.querySelector('#hdRecovery').hidden,undefined,{timeout:90000});
      await settled({seat:'sit-lawn',page:1});await snap('restored')
    }
    await tap('#noteZoom');await tap('#locale');await tap('#light');
    await tap('#bookEnd');await settled({page:null});
    assert(distance(custom.looking,(await state()).looking)<.01);
    await key('Escape');await settled({seat:null});
    assert(distance(walk.pos,(await state()).pos)<.024,'Walk anchor moved');
    await tap('#rest');await tap('[data-seat="sit-picnic"]');await settled({seat:'sit-picnic'});
    await f.waitForFunction(()=>people.group.userData.sewing.active>=2);await snap('picnic');
    const budget=await f.evaluate(()=>people.group.userData.sewing);
    assert(budget.cloth?.hits>100&&budget.pool<=budget.limit,'Wardrobe/cloth');
    await jump('sit-steps');await snap('steps');
    await tap('#walk');await settled({seat:null,nearby:'sit-steps'});
    await tap('#sitHere');await settled({seat:'sit-steps'});await snap('rest-on-step');
    for(const where of ['east','south','walk']){
      await jump('sit-'+where);await snap(where);
      if(where==='walk'){assert(await f.locator('#seatFocus').isHidden());continue}
      await key('b');await bird(where==='east'?6:9);await snap(where+'-bird');
      await key('b');await settled({bird:null})
    }
    if(phone&&opts.SIZE){
      for(const [w,h]of [[320,568],[844,390],[568,320],[360,800],[390,844]]){
        await p.setViewportSize({width:w,height:h});await pause(290);
        await snap('park-'+w);
        await tap('#rest');await snap('menu-'+w);await tap('#breaks .close');
        await tap('#readNotes');await settled({page:0});await snap('note-'+w);
        await tap('#bookEnd');await settled({page:null})
      }
      await p.setViewportSize({width,height});await pause(315)
    }
    await key('j');await settled({page:0});await key('m');await settled({page:null});
    assert(await f.locator('#picker').isVisible());await key('Escape');
    await tap('#next');await settled({seat:null});
    await f.evaluate(()=>D.journey.door());await f.waitForFunction(()=>!document.querySelector('#reachCenter').hidden);
    await snap('library');await tap('#reachCenter');
    await f.waitForFunction(()=>document.getElementById('reachCenter').textContent.match(/打卡|Check in/));
    await snap('center');
    const gl=await f.evaluate(()=>renderer.getContext().getError());assert.equal(gl,0,'WebGL error');
    report.push({tag,start,custom,budget,gl,meta:[meta.width,meta.height]});
    console.log(tag,'7 direct seats, local lawn, ledge, notebook, birding, camera photo, library passed')
   }catch(err){
     await p.screenshot({path:path.join(out,tag+'-failure.jpg'),quality:88,scale:'css'}).catch(()=>{});
     console.error(tag,p.url(),errors);throw err
   }finally{
     fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({report,errors},null,2));
     await ctx.close()
   }
 }
 if(errors.length)throw Error(errors.slice(0,6).join(' / '))
}).catch(err=>{console.error(err);process.exitCode=1})
