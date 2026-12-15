const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const views={
 east:[[22,.18,17],[-23.9,7.36,8.3],51,.2],
 library:[[-7,1.57,7],[-24,4.35,4.6],55,.47],
 south:[[-78,2.13,79],[-74,4.35,64.5],53,.21],
 gate:[[-43.07,2.13,80.311],[-43.23,4.461,59.75],53,.26],
 gateClose:[[-43.112,2.13,66.14],[-43.2,2.173,59.78],52,.19],
 galleria:[[-44.519,1.97,28.831],[-44.318,9.286,10.651],67,.257],
 eastStep:[[8,1.44,17],[-24,5.36,4.6],47,.23],
 staller:[[17.268,-1.74,-26.058],[31.584,-1.74,-52.422],57.19,.32,.04],
 front:[[26,-2.48,-36],[30.4,.27,-52],51,.42],
 mall:[[22,1.98,25.52],[29,2.325,-52],35,.4],
 west:[[10,1.86,4],[49.2,4.05,-19],53,.32],
 roofs:[[53,107,83],[-31,6,-20],54,.42],
 close:[[-18,2.16,4.6],[-25.75,2.47,4.6],58,.28],
 evening:[[17,-1.70,-24.5],[31.58,1.35,-52.42],49,1.79],
 house:[[30.5,-2.53,-49],[30.5,-2.51,-55],56,.36],
 lobby:[[30.49,-2.52,-53.88],[30.46,-.69,-59.9],66,.35],
 foyer:[[26.33,-2.54,-56.66],[34,-2.41,-57],63,.49],
 rear:[[21.27,4.19,-62.03],[30.58,-1.31,-95.73],52,.35],
 pit:[[25.29,-3.742,-93.467],[30.87,-1.67,-99.22],62,.35],
 stage:[[31.59,-2.563,-95.45],[30.56,1.01,-64],62,.35],
 concert:[[30.58,.891,-76.11],[30.58,-.99,-97.31],52,.35],
 piano:[[27.512,-2.61,-97.09],[30.58,-3.42,-98.913],48,.35],
 chairs:[[43.63,1.546,-74.41],[37,.35,-75.12],49,.46],
 landing:[[30.5,.59,-60.29],[20.88,3.04,-60.24],53,.46],
 overview:[[30.58,6.64,-68.1],[30.58,-2.67,-85.4],64,.4],
};
(async()=>{
 const args=process.argv.slice(2);
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:820}});
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,370))});
  p.on('pageerror',e=>console.error('Page script',e.stack.slice(0,960)));
  await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render'+(args.includes('model')?'&model':''));
  await p.waitForFunction(()=>window.ready||!document.getElementById('hud')?.children?.length,null,{timeout:110000});
  if(!await p.evaluate(()=>window.ready))throw Error(await p.evaluate(()=>document.getElementById('hud').textContent));
  if(!await p.evaluate(()=>D.rooms?.registry.has('theatre'))){
   await p.addScriptTag({path:path.resolve('frontage/theatre.js')});
   await p.evaluate(()=>{addTheatre(T,detail,D);D.rooms.frame(camera,night)})
  }
  console.log('Room',await p.evaluate(()=>{let r=D.rooms.registry.get('theatre'),tri=0;r.root.traverse(o=>{if(o.isMesh)tri+=(o.count||1)*(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return {tri,seating:r.root.userData.seating,views:r.views.map(a=>[a.en,r.floor(a.eye[0],a.eye[2],a.eye[1]-1.61),r.solid(a.eye[0],a.eye[2],a.eye[1]-1.61)])}}));
  console.log('OK',await p.evaluate(()=>{let s=detail.getObjectByName('Staller • arcade and gallery');let n=0,c=0;s.traverse(o=>{if(o.isMesh){n+=(o.count||1)*(o.geometry.index?.count||o.geometry.attributes.position.count)/3;c++}});return {n,c,renderer:renderer.info.render}}));
  let chosen=args.filter(v=>views[v]);if(!chosen.length)chosen=['east','staller','south','front','mall','roofs'];
  for(const key of chosen){
   const out=await p.evaluate(([eye,at,f,k,offset])=>{
    const W=1200,H=820;
    const cv=([u,y,v])=>[93+Math.cos(.157)*u-Math.sin(.157)*v,y,-46+Math.sin(.157)*u+Math.cos(.157)*v];
    renderer.setSize(W,H,false);camera.aspect=W/H;camera.clearViewOffset();
    light(k);pose(cv(eye),cv(at),f,56);
    if(offset)camera.setViewOffset(W,H,0,H*offset,W,H);
    draw(3.6);
    return canvas3.toDataURL('image/jpeg',.952)
   },views[key]);
   fs.writeFileSync(path.join(__dirname,key+'-view.jpg'),Buffer.from(out.split(',')[1],'base64'));
   console.log('Written',key);
  }
  if(args.includes('export-proof'))await require('./export-proof.cjs')(p);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
