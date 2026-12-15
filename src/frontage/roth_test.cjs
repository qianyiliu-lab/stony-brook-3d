const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const views={
 mount:[60922577,.163499,[[4.21,3.051,24.2],[2.14,4.93,2.23],42,.27]],
 ridge:[60922577,.163499,[[40.9,2.419,26.741],[26.65,4.789,6.16],50,.193]],
 dorm:[60922577,.163499,[[62.21,1.12,3.841],[15.14,4.133,-1.13],31,.36]],
 hendrix:[60922585,.156345,[[-59,1.715,-16.4],[-19,4.52,-8.21],28,.45]],
 hendrixIn:[60922585,.156345,[[4.74,2.96,21.51],[2.616,3.806,2.26],40,.43]],
 whitman:[60922576,.162428,[[-4.15,4.493,-26.118],[-1.116,6.178,-5.02],47,1.18]],
 cardozo:[60922579,.151703,[[-1.66,6.74,-35.543],[-1.494,8.38,-4.92],42,.49]],
 gershwin:[60922584,.143834,[[-14.774,4.627,-1.81],[-5.119,5.388,-1.774],44,.45]],
 hall:[60922584,.143834,[[-45.31,3.465,-2.118],[-5.119,8.283,-1.774],38,.26]],
 cafe:[60922575,.1452259,[[1.99,2.928,-61.37],[-1.384,8.658,-17.742],32,.56]],
 cafedoor:[60922575,.1452259,[[-36.112,6.812,.534],[-24.471,9.18,-3.117],56,.57]],
 dining:[60922575,.1452259,[[37.16,6.743,-6.822],[24.1,9.141,-1.618],53,.42]],
 pond:[0,0,[[-63,.36,331],[-73,4.23,451],39,.4]],
 fromCafe:[0,0,[[-65,11.46,446],[-62,2.893,268],42,.51]],
 overhead:[0,0,[[-18,211,547],[-57,5.613,397],54,.54]],
 cse:[0,0,[[-61,1.928,318],[-58,7.448,245],27,.43]],
 entry:[529707497,.149854,[[18.631,1.783,55.859],[.202,5.898,34.749],39,.48]],
 entryNear:[529707497,.149854,[[6.592,1.618,46.661],[.78,4.287,34.726],59,.34]],
 entryWest:[529707497,.149854,[[-46.115,2.068,47.836],[-12.605,5.581,8.611],31,.59]],
 court:[529707497,.149854,[[29.224,1.863,7.569],[8.378,6.121,-11.806],43,.44]],
 oldcs:[54719325,.1634394,[[-35.226,2.191,45.413],[-18.658,3.591,18.036],33,.39]],
 research:[54719325,.1634394,[[-6.768,2.443,-12.418],[-12.658,4.212,-1.858],42,.41]],
 science:[0,0,[[-1.242,2.103,312],[43.572,4.233,280],31,.21]],
 north:[0,0,[[-58.93,1.62,379],[-56,4.65,264],32,.23]]
};
(async()=>{
 const args=process.argv.slice(2);
 if(args.includes('quads'))Object.assign(views,require('./quad_cameras.cjs'));
 if(args.includes('northward'))Object.assign(views,require('./north_cameras.cjs'));
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
  const p=await browser.newPage({viewport:{width:1160,height:726}});
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,325))});
  p.on('pageerror',e=>console.error('Page script',e.stack.slice(0,887)));
  await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render'+(args.includes('model')?'&model':''));
  await p.waitForFunction(()=>window.ready||!document.getElementById('hud')?.children?.length,null,{timeout:110000});
  if(!await p.evaluate(()=>window.ready))throw Error(await p.evaluate(()=>document.getElementById('hud').textContent));
  let chosen=args.filter(v=>views[v]);if(!chosen.length)chosen=['mount','dorm','hendrix','gershwin','cardozo','pond','overhead'];
  console.log('groups',await p.evaluate(()=>detail.children.filter(o=>/Quad|Roth/.test(o.name)).map(o=>[o.name,o.children.map(k=>k.name)])));
  if(args.includes('atlas')){
   let atlas=await p.evaluate(()=>{
    let map;
    detail.traverse(o=>{if(o.material?.name==='Quad • entrance glazing')map=o.material.map});
    return map?.image.toDataURL?.('image/jpeg',.96);
   });
   if(atlas)fs.writeFileSync(path.join(__dirname,'view-atlas.jpg'),Buffer.from(atlas.split(',')[1],'base64'));
  }
  for(const key of chosen){
   const shot=await p.evaluate(([id,a,[eye,at,f,k,rise,wide]])=>{
    const W=1160,H=726,b=D.b.find(v=>v.id===id)||{x:0,z:0};
    const cv=([u,y,v])=>[b.x+Math.cos(a)*u-Math.sin(a)*v,y,b.z+Math.sin(a)*u+Math.cos(a)*v];
    renderer.setSize(W,H,false);camera.aspect=W/H;camera.clearViewOffset();
    light(k);pose(cv(eye),cv(at),f,wide||56);
    if(rise)camera.setViewOffset(W,H,0,-H*rise,W,H);
    draw(3.61);
    const [x,,z]=cv(eye);
    return [canvas3.toDataURL('image/jpeg',.953),g(x,z),renderer.info.render.triangles]
   },views[key]);
   fs.writeFileSync(path.join(__dirname,(args.includes('initial')?'initial-':'view-')+key+'.jpg'),Buffer.from(shot[0].split(',')[1],'base64'));
   console.log('Written',key,'ground',shot[1],'triangles',shot[2]);
  }
  if(args.includes('export-proof'))await require('./export-proof.cjs')(p,true);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
