/*
 * Headless diagnostics for the Wang exterior. By default, render only the
 * isolated building in software. --campus exercises the whole site.
 */
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dir=path.join(__dirname,'proof'),args=process.argv.slice(2),tag=args.shift()||'survey';
if(!/^[a-z0-9_-]+$/i.test(tag))throw Error('Use a short tag.');
const ask=name=>args.includes('--'+name),full=ask('campus'),out=ask('glb'),before=ask('old'),live=ask('live');
if(full&&out)throw Error('Isolated export only.');
const name=s=>path.join(dir,tag+s);
fs.mkdirSync(dir,{recursive:true});
const width=ask('hd')?1920:ask('draft')?832:full?1344:1104;
const size={width,height:Math.round(width*9/16)};
const target='woodland/wang.js',js=live?target:'spire/proof/'+(before?'prior':'stage')+'.js';
const published='spire/exterior.js',moduleName=ask('candidate')?'spire/proof/candidate.js':published;
const fallback=before||ask('fallback');
const scripts=['three.min.js','data.js','relief/grade.js','world.js','fabric.js',
               'cast/indoor-ao.js','cast/sac-ambient.js','interiors/rooms.js','woodland/zodiac.js',js];
if(!fallback)scripts.push(moduleName);
if(!out)scripts.push('light.js');
const hook='<base href="../../"><script>window.onerror=msg=>window.problem=String(msg)</script>';
let text='<head><meta charset="utf-8">'+hook+'</head><body><canvas id="view"></canvas>'+
  scripts.map(x=>'<script src="'+x+'"></script>').join('')+'</body>';
if(full){
 text=fs.readFileSync('index.html','utf8').replace('<head>','<head>'+hook)
   .replace('init().catch(e=>{','init().catch(e=>{window.problem=String(e);');
 if(ask('deployed')){
    if(!live||fallback||moduleName!==published||!text.includes('src="'+moduleName+'"'))throw Error('Missing deployed exterior module');
 }else text=text
   .replace('<script src="'+published+'"></script>','')
   .replace('src="'+target+'"','src="'+js+'"'+(fallback?'':'></script><script src="'+moduleName+'"'));
 if(!text.includes('src="'+js+'"'))throw Error('Missing geometry source');
}
fs.writeFileSync(name('.html'),text);
const views=[
  [[294.114,23.312,-43.07],[276.615,17.624,-94.358],43.64,.358,true],
  [[279.731,.316,-29.737],[277.716,1.475,-70.12],33.672,.403,true],
  [[-.32,-1.36,63.55],[0,8.74,0],38,.15],
  [[24,27.8,12.6],[.16,21,.1],39,.17],
  [[7.596,10.88,12.674],[0,13.121,0],43,.42],
  [[-49.46,35.931,61.373],[-3.788,3,-3.662],54,.22],
  [[55.9,43.25,-27],[-12.23,1.431,-2.26],52,.513],
  [[-33.521,-3.54,34.776],[-20.07,-.06,18.11],48,.239],
  [[16.94,-2.92,37.159],[5.973,.62,18.38],49,.32],
  [[-2.556,-3.1,26.798],[-.548,.736,17.74],52,.365],
  [[-80.53,-2.24,44.925],[-59.37,.144,21.139],52,.6],
  [[84.2,-5.74,4.39],[51.29,-1.6,-14.74],52,.288],
  [[44.59,-6.131,38.268],[18.641,-.814,17.08],47,.527],
  [[-96.455,-2.172,-21.041],[-69.231,2.001,3.021],49,.461],
  [[1.369,68.42,80.68],[.6,-.025,-11.045],48,.288],
  [[-1.37,17.382,23.68],[.183,14.634,0],33,.621],
  [[-9.572,24.169,9.113],[.014,22.82,.017],35,.398],
  [[-4.9,-3.277,5.934],[.371,-2.368,-.93],62,.47],
  [[-.158,-3.25,5.936],[.117,6.711,.383],71,.46],
  [[17.29,10.813,39],[.433,2.883,16.7],45,1.83],
  [[-20.244,14.927,-18.336],[-1.124,5.316,.378],49,.8],
  [[9.097,15.229,-41.34],[-.972,.987,-6.048],59,.384],
  [[42.87,10.17,28.557],[30.2,2.817,10.276],51,.513],
  [[-54.699,22.641,19.636],[-29.067,3.618,1.629],47,.294],
  [[9.095,-1.617,23.205],[11.634,1.979,17.716],56,.347],
  [[-73.09,-3.614,34.377],[-58.113,-2.704,29.581],44,.313],
  [[-.73,52.521,-9.36],[.174,1.228,-5.571],75,.357],
  [[320.03,27.153,-44.269],[277.559,19.24,-94.72],43.64,.358,true],
  [[276.952,-1.507,-32.014],[277.51,.546,-77.56],33.672,.403,true],
  [[-7.337,9.941,9.348],[.442,7.221,.279],47,.53],
  [[-.14,-2.901,43.872],[.143,3.619,13.224],47,.727],
  [[.188,-2.775,28.673],[-.086,-2.958,12.154],45,1.776],
  [[-61.556,-2.289,41.372],[-61.383,-1.614,29.47],53,.395],
  [[76.568,-8.364,-16.443],[64.696,-6.642,-16.4],47,.294],
  [[72.578,-7.312,-29.788],[61.536,-5.997,-15.898],49,.361],
  [[-77.803,4.537,-39.862],[-48.455,1.871,-20.611],45,.316],
  [[-67.987,25.037,-53.531],[-37.951,-.224,-22.866],53,.38],
  [[54.437,18.131,-37.253],[39.855,.425,-3.665],52,.332],
  [[79.905,22.986,16.301],[39.417,-3.66,-7.33],52,.342],
  [[-52.81,12.642,43.279],[-49.893,-.023,21.718],51,.188],
  [[-73.773,-2.017,25.317],[-60.483,-1.639,28.94],55,.38],
  [[11.498,-1.098,-65.613],[-34.164,-.374,-38.46],48,.17],
  [[-31.367,-2.815,-15.628],[-38.192,-1.544,-10.936],64,.43],
  [[-53.576,-2.739,15.452],[-50.152,3.724,2.979],64,.482],
  [[9.353,-1.924,6.791],[15.484,-5.165,2.995],61,.307],
  [[14.604,-7.172,2.342],[16.2,-6.911,7.343],62,.439],
  [[-87.63,-2.019,19.877],[-73.284,2.266,4.146],48,.298],
  [[-26.96,-3.291,-41.807],[-32.777,-.975,-22.614],52,.661],
  [[40.769,-7.061,-51.832],[38.573,-2.248,-32.195],54,.477],
  [[-66.408,-1.994,39.829],[-61.571,-1.357,30.02],47,.573],
  [[71.635,-7.896,-8.777],[65.151,-6.393,-16.776],46,.359],
  [[-61.596,-1.976,36.834],[-61.149,-1.784,30.018],58,1.832],
  [[10.241,-7.54,10.648],[16.421,-6.244,10.674],49,.277],
  [[-7.751,-3.219,5.914],[-16.363,-2.031,8.313],51,.283],
  [[-30.637,-3.175,-6.532],[-20.293,-2.375,-9.313],53,.35],
  [[-35.932,-3.081,-15.26],[-39.513,-1.147,-10.998],62,.419]
];
if(fs.existsSync(path.join(dir,'pose.json'))){
  const {eye,aim,fov,shift}=JSON.parse(fs.readFileSync(path.join(dir,'pose.json'),'utf8'));
  for(let time of [.482,.843,1.795]){
      views.push([eye,aim,fov,time,false,shift])
  }
  for(let [dx,dz,light] of [[-.218,-.788,.482],[-.547,-.169,.72],[-.08,-1.769,.14]]){
      const p=[eye[0]+dx,eye[1],eye[2]+dz];
      views.push([p,[aim[0]+dx*.097,aim[1],aim[2]],fov*eye[2]/p[2],light,false,shift])
  }
}
views[62]=[[62.735,15.557,-67.813],[38.397,-3.948,-44.47],52,.591];
views[63]=[[38.263,12.839,-67.652],[16.897,-2.673,-36.147],52,.351];
views[64]=[[-35.735,14.871,-54.201],[-25.673,-3.13,-30.39],52,.374];
views[65]=[[-13.398,4.531,-52.346],[-30.487,-3.419,-33.982],53,.201];
views[66]=[[40.816,-5.151,-53.938],[34.912,-3.38,-39.125],61,.445];
views[67]=[[-23.694,-3.111,-40.13],[-29.552,-1.94,-26.59],55,.265];
views[68]=[[30.214,11.145,33.613],[32.52,-1.893,15.116],53,.35];
views[69]=[[54.712,-5.768,21.365],[42.118,-2.812,14.131],49,.53];
views[70]=[[-66.94,-1.83,-35.676],[-55.47,-3.496,-24.22],57,.24];
views[71]=[[12.32,-1.415,31.393],[14.225,.595,19.413],54,.549];
views[72]=[[-8.529,-4.417,36.015],[-.02,-3.224,31.904],62,.481];
views[73]=[[-4.818,.134,39.036],[-4.118,-5.185,35.587],66,.323];
views[74]=[[.121,9.13,52.819],[.122,-4.51,31.726],57,.448];
views[75]=[[7.829,-4.348,36.393],[.145,-1.423,23.851],52,.573];
views[76]=[[-26.864,.448,-30.381],[-20.993,-5.832,-32.41],58,.419];
views[77]=[[-25.752,1.879,-21.034],[-23.77,-1.632,-13.901],58,.46];
views[78]=[[48.876,2.636,.819],[47.383,-1.899,6.331],53,.44];
views[79]=[[50.866,1.514,-28.758],[46.001,-2.292,-15.139],52,.317];
views[80]=[[2.181,-3.124,29.89],[.026,-2.529,17.671],45,.271];
views[81]=[[-44.684,4.528,-27.255],[-49.792,1.062,-16.573],54,.495];
views[82]=[[-72.261,11.683,-9.641],[-71.719,-3.468,1.937],58,.416];
views[83]=[[-71.168,-2.715,-6.732],[-71.94,-4.629,3.765],59,.478];
views[84]=[[-72.395,-4.166,10.918],[-71.742,-4.9,-4.384],62,.262];
views[85]=[[-37.234,21.924,7.854],[-22.89,-1.419,6.038],67,.378];
views[86]=[[-33.743,-1.448,-43.034],[-28.373,-4.992,-34.431],59,.432];
views[87]=[[-71.542,-5.021,-6.269],[-71.896,-5.341,1.629],53,.523];
views[88]=[[-70.576,-4.801,-3.629],[-71.974,-5.602,1.327],47,.313];
views[89]=[[-70.404,-4.723,9.699],[-71.71,-5.437,-3.744],56,.413];
views[90]=[[-70.491,-5.236,.25],[-71.71,-5.653,1.367],54,.416];
views[91]=[[-71.278,12.83,3.756],[-71.461,-4.371,1.68],52,.362];
views[92]=[[-77.114,-3.574,-12.459],[-72.283,-2.754,-6.234],63,.499];
views[93]=[[-76.465,-3.774,16.207],[-72.414,-1.996,9.172],58,.627];
views[94]=[[-70.077,-4.955,-6.634],[-71.478,-4.232,3.592],60,.874];
views[95]=[[-70.425,-5.039,3.681],[-72.447,-5.666,1.482],58,.475];
const ids=args.filter(i=>/^\d+$/.test(i)).map(Number);
if(!ids.length&&!out&&!ask('stats'))ids.push(0,1,2,3,4,14,17);
const flags=full?['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']:
 out||ask('stats')?['--disable-gpu']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:[...flags,
      '--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
  const pg=await browser.newPage({viewport:size});
  let errors=[];
  pg.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack?.slice(0,850))});
  pg.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,630))}});
  await pg.goto(pathToFileURL(name('.html')).href+'?render'+(out?'&model':''));
  if(full)await pg.waitForFunction(()=>window.ready||window.problem,null,{timeout:178000});
  if(out){
    const src=fs.readFileSync('GLTFExporter.js','utf8').replace('import {','const {')
       .replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'')
       .replace('export { GLTFExporter };','window.Converter=GLTFExporter;');
    await pg.addScriptTag({content:'(function(){'+src+'})()'});
  }
   const report=await pg.evaluate(async({full,out,stats,terrainPreview})=>{
     if(window.problem)throw Error(window.problem);
     if(full)await branches.ready;
     const t=performance.now(),seedBefore=seed;
     if(!full){
       D.interiorPeople=[];
       addWangCenter(T,detail,D);
       if(!out&&!stats){
         const env=canvas(512,256,(ctx,w,h)=>{
           const grad=ctx.createLinearGradient(0,0,0,h);
           for(const [u,v] of [[0,'#7ea6df'],[.307,'#bcd3f0'],[.49,'#f2f0e8'],[.5,'#7e8179'],[.63,'#706962'],[1,'#978471']])grad.addColorStop(u,v);
           ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
           for(let i=0;i<22;i++){
              ctx.fillStyle=i%2?'#6e6c58':'#51534a';
              ctx.fillRect(i*24,117+Math.sin(i*217)*5,6+i%19,12+i%31)
           }
           ctx.fillStyle='#ffffff';ctx.fillRect(72,43,21,84)
         },false);
         env.mapping=T.EquirectangularReflectionMapping;
         scene.environment=env;
         detail.traverse(o=>{
           const m=o.material;if(!m)return;
           if(/silver|metal|aluminium/i.test(m.name))Object.assign(m,{roughness:.32,metalness:.57,envMapIntensity:.62});
           if(/glazing|curtain|skylight|blinds|glass|atrium/i.test(m.name))Object.assign(m,{roughness:.159,metalness:.28,envMapIntensity:.68});
         });
         sun.shadow.mapSize.setScalar(2048);
         if(terrainPreview){
            const grid=new T.PlaneGeometry(216,181,216,181);
            grid.rotateX(-Math.PI*.5);
            const pos=grid.attributes.position;
            for(let i=0;i<pos.count;i++)pos.setY(i,(D.groundAt||D.g)(277+pos.getX(i),-93+pos.getZ(i)));
            grid.computeVertexNormals();
            const bed=mesh(scene,'Site ground',grid,new T.MeshStandardMaterial({color:0x75754b}),false);
            bed.position.set(277,0,-93)
         }else{
            const bed=mesh(scene,'Context ground',new T.PlaneGeometry(800,800),new T.MeshStandardMaterial({color:0x75754b}),false);
            bed.rotation.x=-Math.PI*.5;bed.position.set(277,-7.76,-93);
         }
       }
     }
     scene.updateMatrixWorld(true);
     const room=D.wangRoom,W=room.root.parent;
     const ret={revision:T.REVISION,ms:Math.round(performance.now()-t),tri:0,verts:0,area0:[],wrong:[],mesh:0,
                ao:room.ambient,by:{},shots:[],bounds:{},bad:[],tests:{}};
     ret.random={before:seedBefore,after:seed};
     ret.contact=Object.fromEntries(D.rooms.entries.map(r=>[r.id,{
        expected:window.SBU_ROOM_AO?.[r.id]?.n??null,
        floorsExpected:window.SBU_ROOM_AO?.[r.id]?.floors?.length??null,...(r.ambient||{})
     }]));
     ret.incomplete=Object.entries(ret.contact).filter(([id,a])=>a.expected!=null&&
        (a.matched!==a.expected||a.matched!==a.total||a.floors!==a.floorsExpected)).map(([id])=>id);
     if(ret.incomplete.length)console.warn('Indoor AO mismatch '+ret.incomplete.join(', '));
     const terrain=(u,v)=>Math.round(100*(D.groundAt||D.g)(277+Math.cos(.157)*u-Math.sin(.157)*v,-93+Math.sin(.157)*u+Math.cos(.157)*v))/100;
     for(const [name,X,Z]of [
        ['west',[-71,-67,-65,-63,-61,-59,-57,-55],[24,26,28,30,32,34,36,38,40,42]],
         ['pocket',[-75,-74.5,-74,-73.5,-73,-72,-71,-70,-69.5,-69],[-9,-8,-7,-6,-4,-2,0,2,4,6,8,10,11,12,13,14]],
        ['east',[60,62,64,66,68,70,72,74,76],[-24,-22,-20,-18,-16,-14,-12,-10,-8]],
        ['south',[-48,-43,-39,-25,-16,0,16,21,27,33,37,46,51],[23,26,29,32,35]]
     ])ret.tests[name]={X,Z,heights:Z.map(z=>X.map(x=>terrain(x,z)))};
     const v=new T.Vector3,b=v.clone(),c=v.clone(),n=v.clone(),a=v.clone();
     W.traverse(o=>{
       if(!o.isMesh)return;
       const g=o.geometry,p=g.attributes.position,N=g.attributes.normal,idx=g.index?.array??Uint32Array.from({length:p.count},(_,i)=>i);
       let issues=0,flips=0;
       for(const attr of Object.values(g.attributes))if(!attr.array.every(Number.isFinite))throw Error(o.name+' nonfinite');
       for(let i=0;i<idx.length;i+=3){
         v.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);
         const cross=b.sub(v).cross(c.sub(v));
         if(cross.lengthSq()<1.e-23)issues++;
         if(N&&o.parent.name.includes('outer envelope')){
            n.fromBufferAttribute(N,idx[i]).add(a.fromBufferAttribute(N,idx[i+1])).add(a.fromBufferAttribute(N,idx[i+2]));
            if(cross.dot(n)<-1e-9)flips++
         }
       }
       if(issues)ret.area0.push([o.name,issues]);
       if(flips)ret.wrong.push([o.name,flips]);
       if(o.parent.name.includes('outer envelope')){g.computeBoundingBox();ret.bounds[o.name]=g.boundingBox.toJSON?.()||g.boundingBox}
       ret.tri+=idx.length/3;ret.verts+=p.count;ret.mesh++;ret.by[o.name]=(ret.by[o.name]||0)+idx.length/3;
     });
     for(const v of D.rooms.views.filter(s=>s.id==='wang')){
       const [x,y,z]=v.eye;
       if(!D.rooms.clear(x,z,y-1.64))ret.bad.push(v.name)
     }
     if(out)for(const point of room.lights)point.visible=true;
     return ret
  },{full,out,stats:ask('stats'),terrainPreview:ask('terrain')});
  report.sources=Object.fromEntries((fallback?[js]:[js,moduleName]).map(f=>
     [f,require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
  console.log(tag,'assembly or load ms',report.ms,'triangles',report.tri,'vertices',report.verts,'meshes',report.mesh,'new',Object.keys(report.bounds).map(k=>[k.slice(7),report.by[k]]));
  if(out){
    const payload=await pg.evaluate(async()=>{
       const glb=await new Converter().parseAsync(detail,{binary:true,onlyVisible:true,maxTextureSize:4096,trs:true});
       const link=await new Promise(ok=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.readAsDataURL(new Blob([glb]))});
       return link.split(',')[1];
    });
    const bytes=Buffer.from(payload,'base64');
    fs.writeFileSync(name('.glb'),bytes);
    const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    report.gltf={bytes:bytes.length,meshes:doc.meshes.length,images:doc.images.length,ext:doc.extensionsUsed};
    console.log(report.gltf);
  }
  for(const id of ids){
    const rec=await pg.evaluate(({full,view})=>{
      if(!view)throw Error('unknown view');
      const W=D.wangRoom.root.parent,[from,to,fov,sunTime,world,shift]=view;
      const convert=p=>world?p:D.wangRoom.world3(p);
      const p=convert(from),q=convert(to);
      const saved=renderer.getSize(new T.Vector2()),aspect=camera.aspect;
      if(shift!=null){
        renderer.setSize(800,856,false);
        camera.aspect=800/856;
      }
      light(sunTime);pose(p,q,fov);
      if(shift!=null){
         camera.projectionMatrix.elements[9]=shift;
         camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      }
      const start=performance.now();
      if(full)draw(3);
      else{
         shadows(q[0],q[2],Math.max(23,Math.min(113,Math.hypot(...p.map((u,i)=>u-q[i])))));
         sky.position.copy(camera.position);renderer.render(scene,camera)
      }
      const image=canvas3.toDataURL('image/jpeg',.955);
      const result={p,q,fov,sunTime,ms:Math.round(performance.now()-start),
        tri:renderer.info.render.triangles,calls:renderer.info.render.calls,image,modelTri:0,cost:0};
      const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      W.traverseVisible(o=>{if(o.isMesh&&fr.intersectsObject(o)){
        result.modelTri+=(o.geometry.index||o.geometry.attributes.position).count/3;result.cost++;
      }});
      if(shift!=null){
          renderer.setSize(saved.x,saved.y,false);
          camera.aspect=aspect;
          camera.updateProjectionMatrix()
      }
      return result
    },{view:views[id],full});
    fs.writeFileSync(name('-'+id+'.jpg'),Buffer.from(rec.image.split(',')[1],'base64'));
    delete rec.image;
    report.shots[id]=rec;
    console.log('View',id,rec.ms+'ms',rec.modelTri,rec.cost);
  }
  if(full&&ask('film')){
    for(const path of ['picture/moves.js','picture/lens.js'])await pg.addScriptTag({path});
    const {grid}=JSON.parse(fs.readFileSync('picture/grades/AgX.json','utf8'));
    const bytes=fs.readFileSync('picture/grades/AgX.bin').toString('base64');
    await pg.evaluate(({grid,bytes,size})=>{
      window.filmParts={dimension:grid,curve:Uint8Array.fromBase64(bytes)};
      window.unitCam=photography(filmParts,{size:[size.width,size.height],task:'tests',group:'facade'});
      unitCam.init()
    },{grid,bytes,size});
    report.film={};
    for(const label of ['spire','arch'])for(let id of [0,59]){
      const run=await pg.evaluate(([label,id])=>{
          const metrics=unitCam.frame(label,id,2);
          return {metrics,image:canvas3.toDataURL('image/jpeg',.966)}
      },[label,id]);
      fs.writeFileSync(name('-'+label+'-'+id+'.jpg'),Buffer.from(run.image.split(',')[1],'base64'));
      report.film[label+id]=run.metrics;
      console.log(label,id,Math.round(run.metrics.drawMs)+'ms')
    }
  }
  if(report.incomplete.length)errors.push({ambientMismatch:report.incomplete});
  if(report.area0.length||report.bad.length||report.wrong.length)errors.push({degenerate:report.area0,winding:report.wrong,locations:report.bad});
  report.errors=errors;
  fs.writeFileSync(name('.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(JSON.stringify(errors).slice(0,1100));
 }finally{if(browser)await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
