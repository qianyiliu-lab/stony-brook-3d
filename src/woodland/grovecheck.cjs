// Whole-site tree geometry and frame-time checks. Does not write outside woodland/proof.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dir=path.join(__dirname,'proof'),args=process.argv.slice(2);
fs.mkdirSync(dir,{recursive:true});
const label=args.shift()||'grove';
if(!/^[a-z0-9_-]+$/i.test(label))throw Error('Use a short output label');
let site=fs.readFileSync('index.html','utf8')
 .replace('<head>','<head><base href="../../"><script>window.onerror=(msg)=>window.problem=String(msg)</script>')
 .replace('init().catch(e=>{','init().catch(e=>{window.problem=String(e);');
if(args.includes('--stage'))site=site.replace('src="botany.js"','src="woodland/proof/proto.js"');
if(args.includes('--stage-asset'))site=site.replace('src="woodland/assets.js"','src="woodland/proof/assets2.js"');
const filename=path.join(dir,label+'.html');fs.writeFileSync(filename,site);
const views=[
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
 [[201,7.9,-28],[118,1.6,42],24,.56]
];
const ids=args.filter(x=>/^\d+$/.test(x)).map(Number);
if(!ids.length)ids.push(...views.keys());
const sample=args.includes('--bench')?4:0;
const actual={views:[],label};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
  const page=await browser.newPage({viewport:args.includes('--hd')?{width:1920,height:1080}:{width:1280,height:720}});
  let issues=[];
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,950));issues.push(m.text().slice(0,150))}});
  page.on('pageerror',e=>{console.error(e.stack);issues.push(e.stack)});
  await page.goto(pathToFileURL(filename).href+'?render');
  await page.waitForFunction(()=>window.ready||window.problem||document.getElementById('hud')?.textContent?.includes('Error'),{},{timeout:185000});
  actual.loaded=await page.evaluate(async()=>{
    if(!window.ready)throw Error(window.problem||document.getElementById('hud').textContent);
    await branches.ready;
    return {revision:T.REVISION,ms:Math.round(performance.now()),counts:branches.counts}
  });
  console.log('Loaded',actual.loaded.ms,actual.loaded.counts.all);
  for(const id of ids){
   const result=await page.evaluate(({entry,sample})=>{
     const [from,target,fov,k]=entry;light(k);pose(from,target,fov);
     let start=performance.now();draw(3);
     const jpeg=canvas3.toDataURL('image/jpeg',.954);
     const first=Math.round(performance.now()-start),ms=[];
     const gl=renderer.getContext(),pixels=new Uint8Array(4);
     for(let frame=0;frame<sample;frame++){
       start=performance.now();draw(3+frame*.0167);
       gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       ms.push(Math.round(performance.now()-start))
     }
     const tiers={};let tri=0,shadow=0;
     branches.woods.traverseVisible(o=>{if(!o.isInstancedMesh)return;
      const name=o.name.split(' / ')[1],n=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      tiers[name]=(tiers[name]??0)+n;tri+=n;
      if(o.castShadow)shadow+=n
     });
     return {total:renderer.info.render.triangles,tri,tiers,shadow,ms,first,counts:branches.counts,jpeg}
   },{entry:views[id],sample});
   fs.writeFileSync(path.join(dir,label+'-'+id+'.jpg'),Buffer.from(result.jpeg.split(',')[1],'base64'));
   delete result.jpeg;actual.views[id]={pose:views[id],...result};
   console.log(id,'trees',result.tri,'total',result.total,'first',result.first,...result.ms)
  }
  fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify(actual,null,2));
  if(issues.length)throw Error(JSON.stringify(issues));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
