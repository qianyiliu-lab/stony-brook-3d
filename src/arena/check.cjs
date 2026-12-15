/* Independent stadium and campus QA. Run from project root with Playwright.
   node arena/check.cjs quick proof01 oblique field east south
   node arena/check.cjs campus proof02 movie4 movie50 entrance
   node arena/check.cjs model proof03
   All output goes under arena/proof. Set ARENA_SOURCE to test a stage file.
 */
'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const [run='quick',label='qa',...requests]=process.argv.slice(2);
if(!['campus','quick','model','checks'].includes(run)||!/^[-a-zA-Z0-9_]+$/.test(label))throw Error('check mode or output name');
const campus=run==='campus',source=path.resolve(process.env.ARENA_SOURCE||'stadium.js');
const work=path.resolve(__dirname,'proof',label);
fs.mkdirSync(work,{recursive:true});
const width=Number(process.env.ARENA_WIDTH|| (campus?1344:1024)),height=Math.round(width*.5625);
const local={
  oblique:[[89.1,95.7,167.5],[5.8,2.3,23.1],34,.703],
  wide:[[17,96,191],[0,8,0],42,.62],
  north:[[-58,50,-150],[0,3,-18],49,.54],
  press:[[-55,27,-54],[59,11,0],29,.38],
  field:[[-18,1.72,-45],[33,7,-1.5],58,.22],
  end:[[12,15,72],[0,3,-49],42,.41],
  scoreboard:[[23,2,-32],[0,7,-74],40,.2],
  east:[[113,25,45],[61,14,-3],41,.17],
  entrance:[[88,8.35,12],[66,12,-1],55,.21],
  gallery:[[56,6,49],[60,10,26],50,.43],
  boxes:[[27,11,38],[58,17,-5],38,.67],
  narrow:[[-7,5.79,64],[40,8,24],51,.88],
  south:[[-10,6.1,118],[0,7,84],42,.48],
  portals:[[41,13,108],[4,7,83],40,.22],
  plaza:[[59,6,101],[37,6,80],56,.45],
  tunnel:[[-14,1.7,45],[-39,2,57],43,.29],
  gate:[[-52,6,82],[-24,2.5,59],51,.64],
  lower:[[44.8,6,-13],[-9,0,9],60,.21],
  stands:[[-2,2,-17],[51,10,3],46,.23],
  bench:[[34,1.7,-18],[38,1.5,-8],59,.55],
  upper:[[50,10,28],[57,13,16],55,.61],
  northwalk:[[3,8,-72],[-24,7,-94],55,.36],
  snacks:[[-27,7.71,-71],[-26,8.3,-92],57,.3],
  ramp:[[-36,1.7,59],[-51,2,76],55,.38],
  sideline:[[-33,1.7,-37],[-15,3,10],57,.3],
  drone:[[20,80,214],[-42,7,-75],42,.52],
  midgate:[[91,9.13,-2],[64,11,12],45,.16],
  dome:[[121,23,-163],[55,12,-229],39,.23],
  track:[[-111,114,24],[-198,3,-84],49,.34],
  lanes:[[-155,5.71,-31],[-173,5,-91],48,.37],
  finish:[[-160.2,6.7,-17.6],[-161.1,4.19,-30],50,.33],
  curb:[[-175,9.11,-159],[-174.2,3.41,-179],48,.27],
  angle:[[-219.4,6.86,-13],[-239.2,4.75,-35],50,.32],
  wire:[[44.941,5.89,-7.71],[42.817,3.784,-5.149],43,.51],
  shadow:[[42.891,5.98,7.09],[44.778,4.542,6.24],49,.39],
  shadowOff:[[42.891,5.98,7.09],[44.778,4.542,6.24],49,.39],
  arm:[[40.71,2.882,-7.04],[41.58,2.907,-6.636],48,.43],
  rung:[[39.4,3.016,-14.814],[41.19,3.18,-15.446],52,.57],
  portalbase:[[56.7,6.03,-15.24],[48.38,8.53,-15.24],57,.39],
  porch:[[48.381,9.12,-10.1],[48.56,8.94,-19],49,.43],
  sidestep:[[48.39,9.16,-17.28],[52.28,11.73,-17.32],62,.44],
  return:[[52.89,12.05,-17.318],[52.97,11.73,-12.4],58,.36],
  high:[[59.43,16.18,-15.671],[0,2,.01],57,.33],
  mastbase:[[60.73,6.49,32.74],[63.9,6.58,28.824],49,.33],
  lampfront:[[52.85,29.25,17.15],[63.884,31.43,28.82],35,.39],
  jump:[[-96,42,-74],[-152,4,-134],49,.37],
  courts:[[63,38,-142],[121,5,-215],43,.55],
  racquet:[[106,7,-151],[128,5,-208],48,.56],
  basketball:[[-111,31,132],[-166,3,92],40,.52],
  seatfront:[[38.056,2.58,5.726],[41.77,3.105,7.88],45,.43],
  seatrear:[[44.941,5.89,-7.71],[42.817,3.784,-5.149],43,.23],
  wing:[[66.4,4.81,66.63],[40,5.147,33.811],54,.34],
  steps:[[93.7,6.67,-1.234],[77,7.209,-1.4],53,.34],
  lamp:[[87.44,23.75,54.24],[63.66,31.249,28.61],26,.39],
  blue:[[2.473,1.841,29.632],[.014,8.173,79.172],47,.51],
  eastnight:[[113,25,45],[61,14,-3],41,1.78],
  night:[[-52,39,89],[0,5,5],51,1.87],
  run:[[-160,109,55],[-210,6,-124],47,.35],
  sports:[[117,137,-1],[-96,8,-177],56,.45],
  practice:[[-28,31,-132],[32,10,-240],42,.35],
  top:[[0,248,.001],[0,0,0],44,.04],
};
const escapeUrl=f=>pathToFileURL(path.resolve(f)).href;
const sourceTag='<script src="'+escapeUrl(source)+'"></script>';
let html;
if(campus)html=fs.readFileSync('index.html','utf8').replace('<head>','<head><base href="'+escapeUrl('index.html')+'">')
  .replace('<script src="stadium.js"></script>',sourceTag);
else html='<!doctype html><meta charset="utf-8"><canvas id="view"></canvas>'+
    ['three.min.js','data.js','relief/grade.js','world.js','explore.js',source,'light.js'].map(f=>'<script src="'+escapeUrl(f)+'"></script>').join('');
const pageFile=path.join(work,'local-test.html');
fs.writeFileSync(pageFile,html);
async function exportTest(p){
  let script=fs.readFileSync('GLTFExporter.js','utf8').replace('import {','const {').replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'').replace('export { GLTFExporter };','window.Converter=GLTFExporter;');
  await p.addScriptTag({content:'(function(){'+script+'})()'});
  const size=await p.evaluate(async()=>{
    const out=new T.Scene();out.add(window.venue.clone());
    window.parts=new Uint8Array(await new Converter().parseAsync(out,{binary:true,onlyVisible:true,trs:true,maxTextureSize:5760}));
    return window.parts.length
  });
  const sink=fs.openSync(path.join(work,'venue.glb'),'w');
  try{
    for(let j=0;j<size;j+=1024*1024){
      const b=await p.evaluate(i=>parts.slice(i,i+1024*1024).toBase64(),j);
      fs.writeSync(sink,Buffer.from(b,'base64'));
    }
  }finally{fs.closeSync(sink)}
  const glb=fs.readFileSync(path.join(work,'venue.glb'));
  if(glb.readUInt32LE(8)!==glb.length||glb.readUInt32LE(0)!==0x46546c67)throw Error('GLB length');
  const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString('utf-8'));
  for(let a of json.accessors)if([...(a.min||[]),...(a.max||[])].some(n=>!Number.isFinite(n)))throw Error('Bad accessor');
  const stats={bytes:glb.length,meshes:json.meshes.length,images:json.images.length,materials:json.materials.length};
  console.log(stats);fs.writeFileSync(path.join(work,'model.json'),JSON.stringify(stats,null,2));
}
async function film(p){
  const chart=JSON.parse(fs.readFileSync('picture/grades/AgX.json'));
  await p.addScriptTag({path:'picture/moves.js'});await p.addScriptTag({path:'picture/lens.js'});
  const bin=fs.readFileSync('picture/grades/AgX.bin');
  await p.evaluate(({grid,bytes,size})=>{
    window.filmParts={dimension:grid,curve:Uint8Array.fromBase64(bytes)};
    window.filmCam=photography(filmParts,{size,task:'tests',group:'stadium'});filmCam.init();
  },{grid:chart.grid,bytes:bin.toString('base64'),size:[width,height]});
}
async function main(){
  const args=['--ignore-gpu-blocklist','--disable-background-networking','--allow-file-access-from-files',
      '--disable-background-timer-throttling','--disable-renderer-backgrounding','--num-raster-threads=2','--renderer-process-limit=2'];
  if(campus||process.env.ARENA_GPU)args.push('--enable-gpu','--use-angle=d3d11');
  else args.push('--use-angle=swiftshader','--enable-unsafe-swiftshader');
  const browser=await chromium.launch({channel:'chrome',headless:true,args});
  const errors=[];
  try {
    let p=await browser.newPage({viewport:{width,height}});
    p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
    p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,800));errors.push(m.text().slice(0,300))}});
    await p.goto(escapeUrl(pageFile)+'?render&serial');
    if(campus)await p.waitForFunction(()=>window.ready,{},{timeout:185000});
    const stats=await p.evaluate(async({campus,run,width,height})=>{
       const t=performance.now();
       if(!campus){
          D.rooms={at:()=>null};
          window.venue=addStadium(T,civic,D);
          if(run==='quick'){
            const points=[],faces=[],uv=[];
            const pitch=2,w=276;
            for(let i=0;i<=w;i++)for(let k=0;k<=w;k++){
               let x=-438+pitch*k,z=-750+pitch*i;
               points.push(x,D.groundAt(x,z),z);uv.push(.5+x/(2*D.R),.5-z/(2*D.R));
               const n=i*(w+1)+k;
               if(i<w&&k<w)faces.push(n,n+w+1,n+1,n+1,n+w+1,n+w+2);
            }
            const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
            geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(faces);geom.computeVertexNormals();
            let tex=await new T.TextureLoader().loadAsync(D.atlas);tex.colorSpace=T.SRGBColorSpace;
            mesh(land,'Ground crop',geom,new T.MeshStandardMaterial({map:tex,roughness:.95}),false);
            sun.shadow.mapSize.setScalar(2048);
          }
       }else window.venue=civic.getObjectByName('Kenneth P. LaValle Stadium');
       if(!venue)throw Error('Unable to find the stadium group');
       venue.updateMatrixWorld(true);
       const info=[],geometries=new Set(),images=new Set(),matls=new Set();
       let size=0,triangles=0,invalid=0,degenerate=0;
       venue.traverse(o=>{
         if(!o.isMesh)return;
         const g=o.geometry,i=g.index,a=g.attributes,n=(i?i.count:a.position.count)/3;
         const mul=o.isInstancedMesh?o.count:1;
         triangles+=n*mul;
         matls.add(o.material);
         // Count the stadium's assets, excluding campus-wide sky probes.
         for(const [key,t] of Object.entries(o.material))
            if(key!=='envMap'&&t?.isTexture&&t.image?.width&&t.image.height)images.add(t.image);
         if(!geometries.has(g)){
            for(const attr of [...Object.values(a),i].filter(Boolean)){
              size+=attr.array.byteLength;
              for(let j=0;j<attr.array.length;j++)if(!Number.isFinite(attr.array[j]))invalid++;
            }
            if(i)for(let ptr=0;ptr<i.count;ptr+=3){
                let r=i.array[ptr],s=i.array[ptr+1],z=i.array[ptr+2];
                if(Math.max(r,s,z)>=a.position.count)invalid++;
                if(r===s||s===z||z===r)degenerate++;
            }
            geometries.add(g);
         }
         info.push({name:o.name,triangles:n*mul,vertices:a.position.count});
       });
       const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
       return {gl:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',ranMs:Math.round(performance.now()-t),
          meshes:info.length,triangles,materials:matls.size,images:images.size,invalid,degenerate,geometryBytes:size,
          vertices:info.reduce((n,p)=>n+p.vertices,0),samples:gl.getParameter(gl.SAMPLES),
          textureBytes:[...images].reduce((n,x)=>n+4*x.width*x.height,0),profile:info};
    },{campus,run,width,height});
    let brief={...stats};delete brief.profile;console.log(brief);
    fs.writeFileSync(path.join(work,'metrics.json'),JSON.stringify(stats,null,2));
    if(stats.invalid||stats.degenerate)throw Error('invalid geometry');
    if(run==='model')await exportTest(p);
    if(run==='quick'||run==='campus'){
      const views=requests.length?requests:['oblique','north','field','east','south'];
      if(views.some(n=>/^movie\d+$/.test(n)))await film(p);
      for(let name of views){
        const m=/^movie(\d+)$/.exec(name);
        if(!m&&!local[name])throw Error('Unknown view '+name);
        const result=await p.evaluate(([m,view,campus,wireCast])=>{
           let t=performance.now(),record;
           const wire=venue.children.find(o=>o.name.endsWith('Wire guards'));
           if(wire)wire.castShadow=wireCast;
           if(m!==null)record=filmCam.frame('athletic',m,2);
           else {
              const [eye,aim,ang,clock]=view;
              const world=v=>venue.localToWorld(new T.Vector3(...v)).toArray();
              light(clock);pose(world(eye),world(aim),ang);
              if(campus)draw(9.25);
              else {sky.position.copy(camera.position);renderer.render(scene,camera)}
           }
           const url=canvas3.toDataURL('image/jpeg',.956);
           return {data:url.split(',')[1],record,ms:Math.round(performance.now()-t)}
        },[m?Number(m[1]):null,local[name],campus,name!=='shadowOff']);
        const bytes=Buffer.from(result.data,'base64');
        console.log(name,result.ms,bytes.length);
        if(bytes.length<4000)throw Error('Empty frame');
        fs.writeFileSync(path.join(work,name+'.jpg'),bytes);
        if(result.record)fs.writeFileSync(path.join(work,name+'.json'),JSON.stringify(result.record,null,2));
      }
    }
    const walks=await p.evaluate(()=>{
       const q=campusWalk(D),mark=[];
       for(let [x,z] of [[0,0],[20,-50],[35,0],[37,0],[41,0],[46,12],[0,-69.5],[64,-8],[0,95],[-42,65],[-48,70],[4,-15]]){
         let w=venue.localToWorld(new T.Vector3(x,0,z));
         let valid=q.locate(w.x,w.z,w.y);mark.push({x,z,y:valid?Number((valid.floor-w.y).toFixed(3)):null});
       }
       let spawn=q.nearest(-112,-410,-10);
       let groundRange=[Infinity,-Infinity],pitchHigh=-Infinity;
       for(let x=-82;x<83;x++)for(let z=-100;z<99;z++){
         const w=venue.localToWorld(new T.Vector3(x,0,z)),h=D.groundAt(w.x,w.z)-w.y;
         if(absIn(x,37)&&absIn(z,60.9)&&Math.abs(x)+Math.abs(z)<91.8)pitchHigh=Math.max(pitchHigh,h);
         groundRange=[Math.min(groundRange[0],h),Math.max(groundRange[1],h)]
       }
       function absIn(v,t){return Math.abs(v)<t}
       const routes=[];
       for(let [name,x,z,u,v] of [
         ['tunnel',-52.3,76.1,-11,34.8],['visitor walkway',-46.29,49,-46.29,-49],
         ['home walkway',46.173,48,46.173,-48],['goalline',-21,45.72,21,45.72],
         ['players from sideline',-27.2,37.2,-27.2,-37.2],
         ['north walk',-31.1,-70.2,31.1,-70.2],
         ['south walk',-24,70.1,24,70.1],['south center door',0,94.4,0,85.84],
         ['east gate',78,-.1,70,-.1],['east steps',94,-1.234,70,-1.234]
       ]){
          const from=venue.localToWorld(new T.Vector3(x,0,z)),to=venue.localToWorld(new T.Vector3(u,0,v));
          const start=q.locate(from.x,from.z,from.y);
          if(!start){routes.push({name,blocked:'start'});continue}
          const end=q.move({...start,x:from.x,z:from.z},to.x-from.x,to.z-from.z);
          const error=Number(Math.hypot(end.x-to.x,end.z-to.z).toFixed(3));
          const stop=venue.worldToLocal(new T.Vector3(end.x,end.floor,end.z)).toArray().map(n=>Number(n.toFixed(3)));
          routes.push({name,error,stop});
       }
       const treeOffsets=[];
       for(const [u,v] of [[-59.384,65.659],[-59.31,-67.873],[-66.629,.633]]){
           const loc=venue.localToWorld(new T.Vector3(u,0,v));
           let closest=Infinity;
           for(const [x,z] of D.trees||[])closest=Math.min(closest,Math.hypot(x-loc.x,z-loc.z));
           treeOffsets.push({u,v,closestTrunk:Number(closest.toFixed(3))});
       }
       // Exercise the same campusWalk that handles keyboard motion. Keep
       // the incoming level on every leg, including the two overlapping decks.
       const pathLog=[],segments=[];
       const fold=(d,h,y)=>[-34.08+(h-d)/Math.SQRT2,57.88+(h+d)/Math.SQRT2,y];
       function trace(name,steps){
         for(const [direction,points] of [['up',steps],['down',steps.slice().reverse()]]){
            const [x,z,y]=points[0],from=venue.localToWorld(new T.Vector3(x,y,z));
            const start=q.locate(from.x,from.z,from.y);
            if(!start){pathLog.push({name,direction,blocked:'start'});continue}
            let last={...start,x:from.x,z:from.z},error=0,maxStep=0,indoor=0;
            const legs=[],samples=[];
            for(const [u,v,Y] of points.slice(1)){
               const target=venue.localToWorld(new T.Vector3(u,Y,v));
               const dx=target.x-last.x,dz=target.z-last.z,n=Math.ceil(Math.hypot(dx,dz)/.075);
               for(let j=0;j<n;j++){
                  const p=q.move(last,dx/n,dz/n);
                  if(p.id!==null)indoor++;
                  maxStep=Math.max(maxStep,Math.abs(p.floor-last.floor));
                  if(direction==='up')samples.push(venue.worldToLocal(new T.Vector3(p.x,p.floor,p.z)).toArray().map(x=>+x.toFixed(4)));
                  last=p
               }
               const misses=Math.hypot(last.x-target.x,last.z-target.z);
               error=Math.max(error,misses);
               const stop=venue.worldToLocal(new T.Vector3(last.x,last.floor,last.z)).toArray().map(x=>+x.toFixed(3));
               legs.push({stop,misses:+misses.toFixed(3)});
               if(misses>.091)break
            }
            if(direction==='up')segments.push({name,samples});
            pathLog.push({name,direction,error:+error.toFixed(4),maxStep:+maxStep.toFixed(4),indoor,legs})
         }
       }
       for(const s of [-1,1]){
          const z=s===-1?-15.24:30.48,side=z-s*2.021,rail=z-s*.418;
          const approach=s===-1?-22.695:24.123;
          trace('east tier '+s,[[46.154,approach,4.342],[54.38,approach,4.294],[54.38,z,4.294],
             [48.375,z,7.515],[48.375,side,7.515],[52.896,side,10.431],
             [52.896,rail,10.431],[59.48,rail,14.643]]);
          trace('lower side '+s,[[s*37.613,15.668,.88],[s*46.236,15.668,4.342]]);
          trace('lower end '+s,[[.418,s*61.418,.88],[.418,s*70.05,4.342]]);
       }
       trace('SW overpass',[fold(8.71,-11,4.342),fold(8.71,0,4.342),fold(8.71,11,4.342)]);
       trace('SW underpass',[fold(-6.17,.12,.066),fold(8.71,.12,.048),fold(17.062,.12,.032)]);
       return {mark,spawn,groundRange,pitchHigh,routes,treeOffsets,pathLog,segments}
    });
    fs.writeFileSync(path.join(work,'paths.json'),JSON.stringify(walks.segments));delete walks.segments;
    fs.writeFileSync(path.join(work,'walk.json'),JSON.stringify(walks,null,2));
    const failed=walks.pathLog.filter(x=>x.blocked||x.error>.05||x.indoor||x.maxStep>.29);
    console.log('pedestrian paths',walks.pathLog.length,'failed',failed.length);
    const original=walks.routes.filter(x=>x.blocked||x.error>.05);
    const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(source)).digest('hex');
    fs.writeFileSync(path.join(work,'status.json'),JSON.stringify({
      run,hash,width,height,requests,errors,failed:[...original,...failed].map(x=>[x.name,x.direction,x.blocked,x.error])
    },null,2));
    if(errors.length)throw Error('Chrome logged '+errors.length+' errors');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
