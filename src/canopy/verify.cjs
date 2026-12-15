/* Offline Chrome proof harness. Run from the campus root.
 *    node canopy/verify.cjs label [--site] [--compare] [--bench] [--stage] [--before] [ids...]
 * Without --site, only a controlled planting, light rig and a backdrop are rendered.
 * No source or campus data is altered. All output goes under canopy/proof/.
 */
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const os=require('node:os'),available=()=>+(os.freemem()/2**30).toFixed(2);
const args=process.argv.slice(2),tag=args.shift()||'trees',flag=s=>args.includes('--'+s);
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw Error('Use an alphanumeric tag');
const site=flag('site'),bench=flag('bench'),before=flag('before'),compare=flag('compare'),stage=flag('stage'),hd=flag('hd');
const live=flag('live');
const dir=path.resolve(__dirname,'proof',tag);fs.mkdirSync(dir,{recursive:true});
const sample=args.find(s=>s.startsWith('--sample='))?.slice(9);
if(sample&&!/^[a-zA-Z0-9_-]+$/.test(sample))throw Error('Unknown sample');
const sampleDir='canopy/proof/'+sample+'/';
const src=before?'canopy/proof/before.js':sample?sampleDir+'variant.js':stage?'canopy/candidate.js':'botany.js';
const header='<base href="../../../"><script>window.onerror=(msg,url,ln)=>window.qaIssue=String(msg)+" @ "+url+":"+ln;</script>';
function script(file){return '<script src="'+file+'"></script>'}
const reference=compare?fs.readFileSync(path.join(__dirname,'proof','before.js'),'utf8'):'';
const sampled=sample?['map','lamina'].filter(s=>fs.existsSync(sampleDir+s+'.png')).map(s=>
  '<script>window.SBU_WOODLAND.'+(s==='map'?'sprigs':s)+'="data:image/png;base64,'+
   fs.readFileSync(sampleDir+s+'.png').toString('base64')+'";</script>').join(''):'';
const bundle=flag('bundle');
const hullScript=sample&&fs.existsSync(sampleDir+'hulls.js')?sampleDir+'hulls.js':'canopy/proof/hulls.js';
if(live&&(!site||compare||stage||before||bundle||sample))throw Error('Use --site --live alone for the real entry point');
const shaders=script(bundle?'canopy/proof/bundle.js':'woodland/assets.js')+
  (compare?'<script>window.makeReference='+reference.slice(reference.indexOf('function addCanopies(parent)'))+'</script>':'')+
  (!bundle&&stage&&fs.existsSync('canopy/proof/pack.js')?script('canopy/proof/pack.js'):'')+
  (!bundle&&(stage||sample)&&fs.existsSync(hullScript)?script(hullScript):'')+sampled+script(src);
const html=path.join(dir,'check.html');
const pageHTML=site?fs.readFileSync('index.html','utf8').replace('<head>','<head>'+header)
    .replace(script('woodland/assets.js')+script('botany.js'),shaders)
    .replace('init().catch(e=>{','init().catch(e=>{window.qaIssue=String(e);'):
    '<!DOCTYPE html><html><head><meta charset="utf-8">'+header+'</head><body><canvas id="view"></canvas>'+
    ['three.min.js','data.js','relief/grade.js','world.js'].map(script).join('')+shaders+
    script('grade-view.js')+
    (flag('noaa')?'<script>'+fs.readFileSync('light.js','utf8').replace('antialias:true','antialias:false')+'</script>':script('light.js'))+
    script('canopy/isolate.js')+script('canopy/measure.js')+
    (flag('motion')?script('canopy/motion.js'):'')+
    (flag('stability')||flag('pan')?script('canopy/stability.js'):'')+'</body></html>';
if(!live){
 if(!pageHTML.includes(shaders))throw Error('Campus script order changed');
 fs.writeFileSync(html,pageHTML)
}
const wanted=args.filter(a=>/^\d+$/.test(a)).map(Number);
const views=[
 [[-141.630092,116.058562,-150.198295],[-30.438999,63.214334,-61.04658],36.625925,.36,5.08],
 [[105,39,111],[70.06,14.878,67.57],27.67,.712,8.42],
 [[46.50542,6.969,26.3461],[53.673572,2.126,11.572176],44,.64,3],
 [[322,181,283],[28,1,-40],45,.83],
 [[225,70,116],[76,2,-11],32,.62],
 [[144,1.3,42],[114,2.6,40],38,.33],
 [[112.0714,.18,-25.7693],[68.0962,7.36,-41.539],51,.2],
 [[92.173,2,-36.57],[75.852,7,-37.301],41,.55],
 [[82.264,2.68,-43.762],[76.32,8,-37.89],47,.38],
 [[116,2,32],[108,8,58],52,.8],
 [[121.4,1.24,45.5],[123.48,2.8,48.15],43,.53],
 [[121.65,1.57,57.80],[124.2,4.6,59],53,.42],
 [[124.33,1.6,52.3],[124,8.2,60],54,.47],
 [[-82,.57,343],[-70,-.46,338],48,.56],
 [[-81,2.6,406],[-85.1,1,399.3],44,.32],
 [[-79,.814,341],[-54.2,4,339.1],49,.52],
 [[-90,27,278],[-66,5,368],41,.57],
 [[-241,112,303],[-337,4,291],42,.58],
 [[-134,109,-321],[-94,5,-456],47,.61],
 [[-347,68,390],[-713,18,693],42,.4],
 [[-1122,94,466],[-902,11,564],46,.61],
 [[184,516,1118],[47,-17,-120],51,.47],
 [[-316,4.5,-405],[-177,5,-458],59,.71],
 [[-926,11,806],[-981,7,851],49,.57],
 [[126,1.8,43],[124,5,59],49,.55],
 [[-49,1.6,329],[-54.7,.65,333.8],46,.71],
 [[139,1.68,45],[133.4,1,42.8],43,.74],
 [[110,2,55],[125,6.4,62.3],46,.85],
 [[121.4,1.24,45.5],[117.88,1.27,41.98],48,.7],
 [[162.02,10.7,4.73],[117.881,2.4,41.98],28,.42],
 [[95,20,61],[180,9,-11],49,.36],
 [[126.14,3.373,53.15],[124.331,4.14,55.36],35,.46],
 [[122.69,2.57,46.49],[123.334,4.22,48.17],39,.56],
 [[137,3.6,43],[133,4.3,43],36,.48],
 [[110,24.3,55.1],[124,12.1,55.6],43,.63],
 [[162.72,7.66,4.25],[117.88,2.07,41.98],28.1,.78],
 [[-212.2,-1.42,-19.6],[-187,1.1,-16.32],57,.43],
 [[-194.4,-1.58,-9.3],[-186,1.9,-16.5],58,.68],
 [[172.9,9.2,-4.5],[117.88,2.94,41.98],30.5,.42],
 [[96.5,16,60.1],[180,7,-11],43,.5],
 [[-219.009,-1.885,-49.07],[-200.046,4.1,-62.085],46.332,.421],
 [[90,20,59.3],[181,13,-12],48,.42],
 [[86,23,67],[178,17,-4],43,.44],
 [[194,13.2,-22],[116.61,2.69,41.42],31,.42],
 [[188,10.7,-17.3],[117.88,1.7,41.98],26,.65],
 [[-214.994,-1.76,-50.5],[-204.2,7.5,-59.08],57,.39],
 [[101.641,18.1,64.708],[201.514,15,-18.86],56,.47],
 [[201,7.9,-28],[118,1.6,42],24,.56],
 [[114,12,-10],[118,7,64],34,.22],
 [[116,38,10],[118,3,63],39,.5],
 [[98.58,106,52],[110,1,51],47,.38],
 [[88,1.6,-34],[77,12,-30],55,.57],
 [[125.2,1.71,60.2],[123.34,11,60.1],59,.55],
 [[116.4,1.6,67],[113,7,63],56,.6],
 [[-53,18,354],[-93,6,352],45,.3],
 [[122,1.6,36],[125,9,55],52,1.84],
 [[187,46,33],[117,9,44],41,1.15],
 [[110,1.7,40],[113,9,63],57,.4],
 [[83,1.65,-26],[78,5.3,-33],43,.68],
 [[64,6.3,1.3],[62,11,10],52,.37],
 [[111.4,6.2,57.71],[112.84,8.61,61],47,.43],
 [[110.31,5.7,58.46],[112.84,7.25,62.3],43,.48],
 [[118.46,8.16,59.7],[114.8,8.9,62.3],37,.39],
 [[116.8,3.1,43.1],[112.84,9.7,63.01],44,.52],
 [[116.8,3.1,37.9],[112.84,9.7,63.01],44,.52],
 [[116.8,3.1,33.8],[112.84,9.7,63.01],44,.52],
 [[126.7,6.33,53.02],[125.5,8.35,57.4],45,.67],
 [[127.2,8.14,54.69],[125.3,8.85,57.86],43,.67],
 [[124.9,13.4,51.6],[124.3,11.9,59.1],41,.81],
 [[128.8,1.62,53.4],[124.3,10.8,59.1],59,.44],
 [[79,5.85,-35.6],[76.74,5.96,-37.7],54,.57],
 [[117,2.1,35],[112,7.8,67],45,.11],
 [[57,2.3,11],[82.41,6.5,31.7],52,.57],
 [[57,2.3,11],[82.41,6.5,31.7],52,1.76],
 [[-252,66,-454],[-167,-4,-430],45,.56],
 [[-195,47,-524],[-162,-3,-492],46,.44],
 [[-192,14,-472],[-174,-2,-440],51,.65],
 [[-213,25,-379],[-175,-6,-389],49,.56],
 [[-177.6,-2.23,-511.4],[-158,.43,-491],53,.52],
 [[-178.5,-2.3,-455.4],[-170,1.48,-440],48,.21],
 [[-195,-5.64,-364],[-175,-3.5,-383],49,.34],
 [[-92.13,38,-418],[-168,-1.53,-425],42,.52],
 [[-177,87,-433],[-165,-4.16,-434],63,.55]
];
(async()=>{
 const launch=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files'];
 const browser=await chromium.launch({channel:'chrome',headless:true,args:launch});
 const issues=[],result={tag,site,bench,src,compare,live,issues,views:{},freeGiB:[available()]};
 const save=()=>fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(result,null,2));
 try{
  const page=await browser.newPage({viewport:hd?{width:1856,height:1044}:site?{width:1280,height:720}:{width:1000,height:680}});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,4500));issues.push(m.text().slice(0,5000))}});
  page.on('pageerror',e=>{console.error(e.stack);issues.push(e.stack)});
  await page.goto(pathToFileURL(live?path.resolve('index.html'):html).href+'?render');
  if(site)await page.waitForFunction(()=>window.ready||window.qaIssue,{},{timeout:78000});
  result.info=await page.evaluate(async({site,compare,small})=>{
   if(window.qaIssue)throw Error(window.qaIssue);
   if(!site)await isolatedSetup(small);
   await branches.ready;
   window.variants={current:branches};
   if(compare){
    const ground=addStemZones,water=addWaterfront;
    addStemZones=()=>{};addWaterfront=()=>{};
    try{variants.old=window.makeReference(flora);await variants.old.ready}
    finally{addStemZones=ground;addWaterfront=water}
   }
   const gl=renderer.getContext();
   return {source:T.REVISION,width:innerWidth,height:innerHeight,ms:+performance.now().toFixed(2),all:branches.counts.all,
     msaa:gl.getContextAttributes().antialias,attributes:gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
     gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),
     views:site?null:window.isolatedViews?.length}
  },{site,compare,small:flag('small')});
  console.log(result.info);
  result.freeGiB.push(available());
  if(!site&&flag('pan')){
   result.pan=await page.evaluate(()=>measurePan());
   if(issues.length)throw Error('Chrome errors');
   console.log('Measured',result.pan.length,'subpixel pans');
   return
  }
  if(!site&&flag('stability')){
   result.stability=await page.evaluate(large=>measureStability(large),hd);
   if(issues.length)throw Error('Chrome errors');
   console.log('Measured',result.stability.length,'roll and wind sequences');
   return
  }
  if(!site&&flag('motion')){
   result.motion=await page.evaluate(()=>measureMotion());
   if(issues.length)throw Error('Chrome errors');
   console.log('Measured',result.motion.length,'dolly sweeps');
   return
  }
  if(!site&&flag('metrics')){
   result.metrics=await page.evaluate(extra=>measureTiers(extra),flag('newangles'));
   if(issues.length)throw Error('Chrome errors');
   console.log('Measured',result.metrics.length,'tier pairs');
   return
  }
  if(!wanted.length)wanted.push(...Array(site?views.length:result.info.views).keys());
  for(const index of wanted){
   const item=await page.evaluate(async({site,index,view,bench,skip,plain,warm,wood})=>{
    if(site){light(view[3]);pose(...view.slice(0,3))}
    const gl=renderer.getContext(),pixel=new Uint8Array(4),logs={};
    const show=(key,t)=>{
     branches=variants[key];
     for(const b of Object.values(variants))b.woods.visible=b===branches;
     if(site&&variants.old)renderer.shadowMap.needsUpdate=true;
     if(site)draw(t);else isolatedRender(index,t,plain,null,wood);
    };
    const frames=Object.keys(variants),t=view?.[4]??3;
    for(const key of frames){
      if(warm){
        show(key,t);
        await new Promise(requestAnimationFrame);
        show(key,t);
        await new Promise(requestAnimationFrame)
      }
      show(key,t);
      let stems=0,leaf=0;
      branches.woods.traverseVisible(o=>{
       if(!o.isInstancedMesh)return;
       const n=(o.geometry.index?.count||o.geometry.attributes.position.count)*o.count/3;
       if(o.userData.woodPart==='leaf')leaf+=n;else stems+=n
      });
      const jpeg=skip?null:canvas3.toDataURL('image/jpeg',.972);
      logs[key]={stems,leaf,total:renderer.info.render.triangles,calls:renderer.info.render.calls,counts:branches.counts,ms:[],jpeg}
    }
    if(bench)for(let f=0;f<4;f++)for(const key of (f%2?frames.slice().reverse():frames)){
     const t0=performance.now();show(key,t+.0167*f);
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     logs[key].ms.push(+(performance.now()-t0).toFixed(2))
    }
    if(gl.isContextLost())throw Error('Context lost');
    if(window.qaIssue)throw Error(window.qaIssue);
    return logs
   },{site,index,view:site?views[index]:null,bench,skip:flag('skip'),plain:flag('plain'),wood:flag('wood'),warm:site&&(wanted[0]===index||flag('warm'))});
   for(const [key,log]of Object.entries(item)){
     if(log.jpeg)fs.writeFileSync(path.join(dir,(key==='old'?'old-':'')+index+'.jpg'),Buffer.from(log.jpeg.split(',')[1],'base64'));
     delete log.jpeg
   }
   result.views[index]={view:site?views[index]:null,...item};
   result.freeGiB.push(available());
   if(index%5===0)save();
   console.log(index,'leaf',item.current.leaf,'total',item.current.total,...item.current.ms,'old',...item.old?.ms||[]);
   if(issues.length)throw Error('Chrome errors');
  }
  if(!site&&flag('probe')){
   result.metrics=await page.evaluate(extra=>measureTiers(extra),flag('newangles'));
   if(issues.length)throw Error('Chrome errors');
  }
 }finally{save();await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

