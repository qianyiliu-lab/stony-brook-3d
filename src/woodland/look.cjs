// Local QA harness. Writes only woodland/proof. Run from the project root.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dir=path.join(__dirname,'proof'),name=process.argv[2]||'test';
fs.mkdirSync(dir,{recursive:true});
const before=name==='old',testModel=['proxy','wcproxy','adproxy','treeproxy'].includes(name);
let html=fs.readFileSync('index.html','utf8').replace('<head>','<head><base href="../../"><script>window.onerror=(msg)=>window.problem=String(msg)</script>');
html=html.replace('init().catch(e=>{','init().catch(e=>{window.problem=String(e);');
html=html.replace('<script src="woodland/assets.js"></script>','');
html=html.replace('<script src="botany.js"></script>',before?'<script src="woodland/proof/botany-before.js"></script>':'<script src="woodland/assets.js"></script><script src="botany.js"></script>');
if(!before&&name!=='forest'&&fs.existsSync('relief/grove.json'))html=html.replace('<script src="world.js">','<script>if(!D.measuredGrove){D.measuredGrove='+fs.readFileSync('relief/grove.json','utf8')+';D.trees=D.trees.filter(([x,z])=>!(x>=-135&&x<=320&&z>=-145&&z<=158||x>=-165&&x<=10&&z>=260&&z<=430))}</script><script src="world.js">');
fs.writeFileSync(path.join(dir,'look.html'),html);
if(name.startsWith('tw')&&name!=='tw1'||name==='tqb')fs.writeFileSync(path.join(dir,'look.html'),html.replace('woodland/assets.js','woodland/proof/assets2.js'));
if(name.startsWith('expand'))fs.writeFileSync(path.join(dir,'look.html'),html.replace('src="botany.js"','src="woodland/proof/botany-expand.js"'));
if(name.startsWith('wct'))fs.writeFileSync(path.join(dir,'look.html'),html.replace('src="woodland/wang.js"','src="woodland/proof/wang2.js"').replace('src="features.js"','src="woodland/proof/plant-test.js"'));
if(name.startsWith('adt'))fs.writeFileSync(path.join(dir,'look.html'),html.replace('src="woodland/administration.js"','src="woodland/proof/admin2.js"').replace('src="woodland/skeleton.js"','src="woodland/proof/skeleton3.js"'));
let views=[[[116,2,29],[118,2,40],38,.46],[[155,13,56],[107,5,26],25,.71],[[225,70,116],[76,2,-11],32,.84],
  [[126,1.8,43],[124,5,59],49,.55],[[274,1,-23],[277,8,-90],39,.48],[[-82,3,343],[-70,1,338],43,.88],
  [[112,2,36],[94,3,41],52,.60],[[116,2,32],[108,8,58],52,.8],
  [[117,1.8,39],[124,4,48],56,.37],
  [[121.65,1.37,57.80],[124.2,2.6,59],53,.42],
  [[122,1.56,46.4],[123.46,3.7,48.17],56,.63],
  [[124.33,1.6,52.3],[124,8.2,60],54,.47],
  [[128.6,4,46.7],[130,5.4,49.2],45,.25],
  [[110,2,55],[125,6.4,62.3],46,.85],
  [[-70,127,364],[-70,0,364],48,.41],
  [[-44,1.6,367],[-54,1.1,371],43,.57],
  [[-81,2.6,406],[-85.1,1,399.3],44,.32],
  [[-49,1.6,329],[-54.7,.65,333.8],46,.71],
  [[121.4,1.24,45.5],[123.48,0,48.15],43,.53],
  [[139,1.68,45],[133.4,1,42.8],43,.74],
  [[121.4,1.64,-35],[52,4,-28],39,.79],
  [[-47,1.6,365],[-48,1.61,353],55,.62],
  [[155,24,56],[107,5,26],27,.71],
  [[-62.6,2.7,360],[-40,0,370],40,.8],
  [[-89.4,1.7,357],[-72,1.8,369],49,.52],
  [[112.0714,.18,-25.7693],[68.0962,7.36,-41.539],51,.2],
  [[92.173,2,-36.57],[75.852,7,-37.301],41,.55],
  [[82.264,2.68,-43.762],[76.32,8,-37.89],47,.38],
  [[110,.97,-22.211],[75.74,5.22,-42.23],46,.71],
  [[-79,.814,341],[-54.2,4,339.1],49,.52],
  [[-69,.947,341.07],[-55.61,5.21,330.42],42,.51],
  [[121.64,1.56,42.37],[127.45,4.421,59.83],49,.73]];
if(name.startsWith('bench'))views=[0,1,2,3,4,5,6,7].map((_,j)=>{let [x,z,a,b]=[[-85.23,400.1,.972,.235],[-84.48,396.8,.966,.259],[-50.92,370.7,-.999,.015],[-51.65,362.4,-.992,-.122],[-55.15,333.76,-.946,.325],[-100.32,332.12,.995,.099],[-115.83,379.21,.999,-.037],[-116.22,381.66,.999,.022]][j];return [[x+2.62*a-.88*b,1.45,z+2.62*b+.88*a],[x,.651,z],48,.635]});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('console',m=>console.log(m.text().slice(0,1300)));page.on('pageerror',e=>console.error(e.stack));
 console.log(await page.evaluate(()=>{let ctx=document.createElement('canvas').getContext('webgl2');return ctx?ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):'no WebGL'}));
 await page.goto(pathToFileURL(path.join(dir,'look.html')).href+'?render'+(testModel?'&model':''));
 await page.waitForFunction(()=>window.ready||window.problem||document.getElementById('hud')?.textContent?.includes('Error'),{},{timeout:145000});
 console.log(await page.evaluate(async()=>{if(!window.ready)throw new Error(document.getElementById('hud').textContent);
   await branches.ready;
   return {revision:T.REVISION,counts:branches.counts,inst:D.trees.length,measured:D.measuredGrove?.length,ms:performance.now()};
 }));
 if(name.startsWith('wc')){
  const result=await page.evaluate(()=>{
   const a=D.wangRoom,F=-4.86,L=-9.18;
   let routeTest=[],badViews=[];
   for(let item of D.rooms.views.filter(o=>o.id==='wang')){
    let [x,y,z]=item.eye;
    if(!D.rooms.clear(x,z,y-1.64))badViews.push(item.name)
   }
   const lines=[[[0,40.38],[0,17.1],[0,3.6],[0,0],[-17,0],[-17,6.15],[-31,6.31],[-40,6.37],[-40,4.86],[-54,4.86]],
     [[0,0],[-17,0],[-17,-6.31],[-32.22,-6.31],[-32.22,-10.64],[-32.22,-18.91]],
     [[0,0],[8,0],[8,6.32],[11.87,6.32],[11.87,-5]],
     [[11.87,6.32],[11.87,-7.244],[7.22,-7.244],[7.22,10.44],[-10.876,10.44],[-10.876,6.31],[-27.121,6.31],[-40,6.31],[-42.6,6.31],[-42.6,5.47]],
     [[11.87,6.32],[11.87,-7.244],[7.22,-7.244],[7.22,10.673],[15.707,10.673]],
     [[-40,-6.45],[-36.15,-6.45],[-36.15,-4.13],...Array.from({length:141},(_,i)=>{
      const phi=-Math.PI/2+5.298*i/140;
      return [-36.15+1.277*Math.cos(phi),-2.57+1.277*Math.sin(phi)]
     })]];
   for(const segments of lines){
    let last,y=F,errors=[],n=0,events=0;
    segments.push(...segments.slice(0,-1).reverse());
    for(let [x,z] of segments){
     if(!last){last=[x,z];y=a.floor(x,z);continue}
     const m=Math.ceil(Math.hypot(x-last[0],z-last[1])/.12);
     for(let i=1;i<=m;i++){
      let u=last[0]+(x-last[0])*i/m,v=last[1]+(z-last[1])*i/m,h=a.floor(u,v,y);
      n++;
      if(h==null||Math.abs(h-y)>.25||a.solid(u,v,h)||!D.rooms.clear(...a.world(u,v),y)){
       if(events++<2)errors.push([+u.toFixed(3),+v.toFixed(3),h,y,h&&a.solid(u,v,h)])
      }
      y=h
     }
     last=[x,z]
    }
    routeTest.push({n,final:y,events,errors})
   }
   let mesh=0,tri=0;
   a.root.parent.traverse(o=>{if(o.isMesh){mesh++;tri+=(o.geometry.index||o.geometry.attributes.position).count/3}});
   let roof=[];
   for(const [u,v] of [[5.922,13.66],[-4.963,13.815],[9.413,12.883],[.118,.147],[-30.82,-1.638]]){
    const ray=new T.Raycaster(new T.Vector3(...a.world3([u,L+.67,v])),new T.Vector3(0,1,0),.01,60);
    const hit=ray.intersectObject(a.root.parent,true).filter(it=>it.point.y>F+.61&&it.object.isMesh);
    roof.push([u,v,hit.map(it=>[it.object.name,+it.point.y.toFixed(3)])])
   }
   return {routeTest,badViews,mesh,tri,roof,views:[...a.views.map(o=>[o.eye,o.aim,o.fov,.43]),
    [[0,-4.16,39.75],[0,.48,16.75],47,.64],
    [[0,-3.134,25.67],[0,-3.135,5.72],57,.56],
    [[0,-3.226,13.653],[-6,-6.019,13.682],63,.67],
    [[-41.714,-3.393,4.855],[-54.31,-2.75,1.11],64,.37],
    [[-31.749,-3.54,6.464],[-23.472,-6.317,-2.466],56,.78],
    [[-16,-3.214,-6.47],[-30.78,-3.72,-6.204],54,.35],
    [[-2.97,-3.18,-6.5],[-2.31,-5.35,-26.885],61,.51],
    [[-.134,2.23,65.932],[0,6.647,-.43],46,.67],
    [[-62.53,56.93,88.23],[-2.34,1.26,-12.43],41,.58],
    [[18.776,92.77,-7.581],[0,0,-11.93],54,.73],
    [[-1.122,-3.243,7.792],[.148,-3.224,14.22],58,.93],
    [[-26.88,-3.65,5.582],[-31.845,-3.773,-1.532],54,.98],
    [[-35.85,-7.71,3.374],[-32.118,-5.515,-3.28],64,.47],
    [[-24.13,-3.245,-14.759],[-31.05,-3.569,-19.578],59,.73],
    [[.11,-3.223,-.11],[.084,4.51,-.444],73,.76],
    [[-47.124,-3.28,5.179],[-52.43,1.787,-14.255],61,.52],
    [[-51.312,-3.22,4.52],[-52.119,-4.7,-6.688],49,.412],
    [[.13,-3.224,6],[0,-3.21,18.4],60,.47],
    [[-23.663,-3.26,6.939],[-17.389,-4.01,-2.438],67,.58],
    [[-35.134,-3.14,-6.761],[-36.21,-6.381,-2.773],64,.717],
    [[-36.342,-7.57,.64],[-36.07,-5.99,-2.27],64,.73],
    [[-27.241,1.15,36.613],[-5.15,-1.62,12.61],54,.48],
    [[-6.3,-3.202,6.3],[1.18,-3.52,5.55],53,.52],
    [[0,-4.089,47.757],[0,4.83,14.921],54,.73],
    [[.52,-3.69,11.3],[6.321,-6.476,14.17],51,.22],
    [[-49.75,-3.35,4.94],[-51.175,-5.311,13.975],49,.36],
    [[-18.6,-3.07,.231],[-34.71,-5.713,-.328],54,.32],
    [[-33.983,-7.31,1.844],[-35.97,-4.433,-2.554],51,.445],
    [[-20.668,-3.337,-18.452],[-34.653,-3.325,-12.943],51,.644],
    [[.29,-3.188,8.362],[.167,-3.24,-5.25],46,.618],
    [[-11.005,L+1.507,10.604],[4.767,L+1.781,13.561],42,.49],
    [[10.899,L+1.668,10.628],[-4.749,L+2.711,11.921],47,.39],
    [[-10.93,L+1.794,11.883],[-7.679,L+2.352,14.019],44,.411],
    [[-8.59,L+1.583,12.027],[-6.111,L+2.648,14.324],35,.429],
    [[-3.985,L+1.671,12.017],[-4.311,L+2.661,14.283],24,.44],
    [[7.719,L+1.601,10.307],[8.176,L+2.818,13.927],51,.49],
    [[-10.91,L+1.902,7.032],[6.24,L+2.367,13.077],54,.51],
    [[11.811,L+1.613,-5.677],[8.953,L+1.713,-7.312],57,.39],
    [[-15.83,L+1.567,6.31],[-27.776,L+1.941,5.643],55,.39],
    [[-11.73,L+2.047,11.151],[-8.671,L+2.753,13.952],41,.64],
    [[-.4,F+1.477,12.319],[-7.221,F-.639,13.876],55,.653],
    [[-.07,F+1.474,12.637],[5.739,F+3.264,13.876],54,.48],
    ...Array.from({length:12},(_,j)=>{const u=(j<6?-1:1)*(2.75+1.574*(j<6?5-j:j-6));return [[u-.462,L+2.436,13.323],[u,L+2.67,14.303],31,.51]}),
    [[10.68,L+1.53,6.434],[13.676,L+2.597,10.73],54,.37],
    [[-11.797,L+1.534,9.743],[9.179,L+2.161,13.165],55,.273],
    [[-.691,F+1.611,16.34],[.014,F+1.636,1.48],48,.13],
    [[14.242,L+2.793,10.633],[2.212,L+1.653,13.869],57,.43],
    [[13.79,F+1.762,.074],[-4.987,F+2.476,.291],51,.351],
    [[9.655,F+1.634,-.076],[-2.121,F+2.634,.031],57,.286],
    [[-4.879,F+1.574,7.39],[-5.347,F+2.561,-1.535],57,.34],
    [[-18.656,F+1.73,-1.419],[-36.43,F+1.933,3.937],53,.25],
    [[-32.245,L+1.501,3.066],[-20.31,L+4.097,-1.022],67,.25],
    [[-14.338,-2.532,48.924],[-4.51,2.312,19.914],46,.275],
    [[1.103,-4.59,37.569],[0,-1.455,22.331],51,.386],
    [[.321,F+1.697,26.831],[-3.611,F+2.162,21.711],58,.343],
    [[1.127,F+1.508,19.906],[0,F+1.53,16.721],59,.607],
    [[-4.424,F+1.577,-7.783],[-7.213,F+1.353,-2.751],47,.35],
    [[-18.403,F+1.508,-1.54],[-31.915,F+.612,1.572],56,.136],
    [[-33.519,F+1.542,-7.849],[-29.677,F+3.373,4.851],53,.401],
    [[.045,F+1.476,14.257],[.211,F+1.57,3.022],52,.231],
    [[13.967,F+1.679,.079],[-5.446,F+2.198,.09],64,.29],
    [[-18.772,F+1.597,-1.219],[-34.437,F+1.18,2.705],59,.264],
    [[-33.858,L+1.82,.528],[-20.201,L+1.965,.274],53,.181],
    [[-29.367,L+1.723,4.903],[-26.897,L+1.384,-.416],44,.239],
    [[-25.64,L+1.578,5.775],[-32.479,L+2.477,-2.722],58,.414],
    [[-32.74,F+1.614,7.177],[-26.444,F+2.071,9.172],53,.404],
    [[-10.116,L+1.641,11.016],[5.714,L+2.038,13.298],51,1.82]
    ].map(([e,f,t,k])=>[a.world3(e),a.world3(f),t,k])}
  });
  views=result.views;delete result.views;console.log(JSON.stringify(result));fs.writeFileSync(path.join(dir,name+"-summary.json"),JSON.stringify({result,views},null,2))
 }
 if(name.startsWith('phy')){
   let summary=await page.evaluate(()=>{
     const x=-248.1,z=-97.7,gt=D.floorY(x,z),t=D.g(x,z);
     const q=[],m=new T.Matrix4();
     const sceneY=Math.max(gt,t)+3.87;
     pose([x+7,sceneY-.81,z-1.83],[x,sceneY,z],55);
     branches.update(2);
     flora.traverse(o=>{
      if(!o.isInstancedMesh||!o.visible)return;
      for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,m);let v=m.elements;
       if(Math.abs(v[12]-x)+Math.abs(v[14]-z)<.15)q.push([o.name,i,v[12],v[13],v[14],v[5]])
      }
     });
     const ray=new T.Raycaster(new T.Vector3(x,sceneY,z),new T.Vector3(0,1,0));
     let hit=ray.intersectObjects([blocks,detail],true).slice(0,5).map(h=>[h.object.name,h.point.y]);
     return {q,gt,t,hit};
   });
   console.log('Physics',JSON.stringify(summary));
   const x=-248.1,z=-97.7,y=summary.gt;
   views=[[[x+7.4,y+2.6,z-1.59],[x,y+3.86,z],54,.536],
    [[x-7.4,y+2.22,z-4.716],[x,y+3.654,z],53,.367],
    [[x+1,y+34.142,z-.08],[x,y+1.192,z],46,.459],
    [[x+29,y+19.185,z-29.414],[x,y+2.787,z],47,.426],
    [[x-8.425,-.941,z-4.734],[x,y+3.267,z],51,.472]]
  }
 if(name.startsWith('ad')){
   const result=await page.evaluate(()=>{
    const a=D.adminRoom,routeTest=[],badViews=[];
    const lines=[
     [[-45.8,1.406],[-27,1.406],[-21.98,3.71],[-19,5],[-9.199,5],[-9.199,-4.236],[26.546,-4.236],[26.546,-39.63]],
     [[-19,5],[-7.46,5],[-7.46,12.74],[-19,12.74],[-19,5]],
     [[26.546,-31.377],[26.546,-22.813],[24.515,-22.813],[24.515,-16.376],[26.546,-16.376],[26.546,-11]],
     [[26.546,-36.572],[34.414,-36.572],[34.414,-21.768]],
    ];
    for(let item of D.rooms.views.filter(o=>o.id==='admin')){
     let [x,y,z]=item.eye;
     if(!D.rooms.clear(x,z,y-1.64))badViews.push(item.name)
    }
    for(const line of lines){
     let prev,y,errors=[],n=0,events=0;
     for(let [x,z] of line.concat(line.slice(0,-1).reverse())){
      if(!prev){prev=[x,z];y=a.floor(x,z);continue}
      let samples=Math.ceil(Math.hypot(x-prev[0],z-prev[1])/.074);
      for(let j=1;j<=samples;j++){
       let u=prev[0]+(x-prev[0])*j/samples,v=prev[1]+(z-prev[1])*j/samples,h=a.floor(u,v,y);n++;
       if(h==null||Math.abs(h-y)>.25||a.solid(u,v,h)||!D.rooms.clear(...a.world(u,v),y)){
        if(events++<5)errors.push([+u.toFixed(3),+v.toFixed(3),h,y,h&&a.solid(u,v,h)])
       }
       y=h
      }
      prev=[x,z]
     }
     routeTest.push({n,events,errors})
    }
    let mesh=0,tri=0,badGeometry=[];
    a.root.parent.traverse(o=>{if(o.isMesh){mesh++;tri+=(o.geometry.index||o.geometry.attributes.position).count/3;for(let [k,b]of Object.entries(o.geometry.attributes))if(!b.array.every(Number.isFinite))badGeometry.push([o.name,k])}});
    const roof=[];
    for(let k=0;k<4;k++)for(let j=0;j<3;j++){
      let u=-19.114+k*4.127+.487,v=3.949+j*4.237+.271;
      const ray=new T.Raycaster(new T.Vector3(...a.world3([u,4.602,v])),new T.Vector3(0,1,0),.02,30);
      const q=ray.intersectObject(a.root.parent,true).filter(it=>it.object.isMesh);
      roof.push([u,v,q.map(it=>[it.object.name,+it.point.y.toFixed(3)])])
    }
    return {routeTest,badViews,mesh,tri,badGeometry,roof,views:[...a.views.map(o=>[o.eye,o.aim,o.fov,.46]),
     [[-73,1.37,6.01],[-33.75,2.812,1.45],34,.62],
     [[26.312,-2.518,-51.877],[26.61,-.728,-32.333],37,.48],
     [[-19.351,1.506,8.118],[-13.84,2.173,8.094],48,.58],
     [[-12.023,1.674,3.676],[-13.927,1.894,8.176],46,.61],
     [[-27.237,1.534,1.396],[-12.83,1.113,9.916],51,.21],
     [[-58.37,1.017,6.338],[-32.846,2.921,1.38],38,.61],
     [[-43.106,1.566,1.38],[-31.7,1.513,1.423],39,.61],
     [[-7.62,1.49,-4.137],[4.813,.309,-4.021],58,.47],
     [[11.825,-1.726,-4.118],[1.442,.61,-4.176],54,.49],
     [[26.566,-1.699,-31],[26.513,-1.611,-41.413],55,.64],
     [[27.139,-2.351,-43.081],[26.615,-1.971,-34.898],44,.64],
     [[-94.046,64.907,-93.531],[3.054,1.023,2.67],42,.612],
     [[-31.311,71.418,69.418],[24.457,2.443,18.975],47,.65],
     [[115.662,68.574,-59.976],[69.071,3.286,36.786],52,.67],
     [[128.722,-2.51,3.01],[91.64,1.356,42.861],46,.46],
     [[-16.956,1.574,5.91],[-15.471,2.728,8.121],39,.51],
     [[-11.117,1.503,3.224],[-13.131,2.215,8.22],41,.91],
     [[-60.136,1.01,14.227],[-32.176,2.403,6.113],41,.5],
     [[-66.13,1.07,5.694],[-62.785,1.141,4.869],51,.5],
     [[-9.15,1.506,2.623],[-8.13,1.431,-4.683],61,.47],
     [[-32.179,1.613,1.47],[-19.807,1.618,4.694],61,.47],
     [[26.523,-1.73,-34.45],[26.717,-1.86,-19.547],62,.47],
     [[-15.787,2.525,6.672],[-15.718,2.762,8.122],31,.448],
     [[-17.231,1.474,7.938],[-13.368,2.507,8.136],53,.517],
     [[-15.613,1.601,10.976],[-12.165,2.238,8.169],49,.367],
     [[-10.89,1.37,12.697],[-14.06,1.271,17.218],54,.308],
     [[-11.814,1.437,15.588],[-10.143,1.272,17.451],54,.454],
     [[-5.998,1.573,7.991],[-3.977,1.237,8.217],49,.544],
     [[-19.387,1.411,4.981],[-15.949,2.491,8.158],49,.341],
     [[-17.8,4.727,9.738],[-13.148,6.601,6.917],58,.41],
     [[24.88,-1.728,-39.177],[27.957,-.872,-35.176],47,.39],
     [[22.877,-2.176,-41.993],[26.485,-.996,-35.184],51,.683],
     [[-33.78,1.42,1.357],[-31.881,1.252,1.581],68,.41],
     [[-63.854,1.312,4.635],[-62.184,1.307,4.44],69,.42],
     [[-45.472,1.612,1.29],[-32.187,3.206,1.496],51,.52],
     [[24.781,-1.711,-21.295],[21.118,-2.124,-20.746],49,.45],
     [[27.813,-1.749,-14.497],[22.121,-1.392,-30.744],42,.37],
     [[26.446,-2.117,-39.94],[26.564,-1.514,-27.938],53,1.769],
     [[-18.457,1.58,5.416],[-14.288,2.561,8.584],45,1.68],
     [[-64.343,1.13,3.419],[-62.755,1.323,4.19],47,.256],
     [[-93.24,2.248,5.507],[-33.752,3.22,5.439],36,.41]
    ].map(([e,f,t,k])=>[a.world3(e),a.world3(f),t,k])}
   });
   views=result.views;delete result.views;fs.writeFileSync(path.join(dir,name+'-summary.json'),JSON.stringify({result,views},null,2));delete result.roof;console.log(JSON.stringify(result))
   if(fs.existsSync('proof/weirs.json')){
    const weirs=JSON.parse(fs.readFileSync('proof/weirs.json','utf8'));
    views.push(...[5,8,7,9,10].map(k=>weirs[k]))
   }
   views.push(...await page.evaluate(()=>[
    [[2.995,-3.206,12.913],[7.337,-8.521,13.236],59,.614],
    [[-28.543,-2.134,3.069],[-27.619,-8.427,.796],54,.66],
    [[-47.792,-2.164,5.826],[-50.875,-8.467,4.218],61,.59],
    [[-.489,-3.373,-16.386],[-.632,-7.381,-33.918],56,.61]
   ].map(([e,f,t,k])=>[D.wangRoom.world3(e),D.wangRoom.world3(f),t,k])));
 }
 if(name.startsWith('expand')||name.startsWith('tq')){
  const poses=require('../frontage/quad_cameras.cjs');
  poses.court=[529707497,.149854,[[29.224,1.863,7.569],[8.378,6.121,-11.806],43,.44]];
  const lineup=['court','a1','a2','humRoad','humNear','corner','courtB','b1','b2','hum','humNorth','weir5','weir8'];
  views=await page.evaluate(v=>v.map(([id,a,[e,t,f,k]])=>{
   if(!id)return [e,t,f,k];
   const b=D.b.find(b=>b.id===id),pt=([u,y,z])=>[b.x+u*cos(a)-z*sin(a),y,b.z+u*sin(a)+z*cos(a)];
   return [pt(e),pt(t),f,k]
  }),lineup.map(k=>poses[k]))
  views.push(
   [[-241,112,303],[-337,4,291],42,.58],
   [[327,199,319],[221,3,-37],47,.68],
   [[-134,109,-321],[-94,5,-456],47,.61],
   [[-354,74,-405],[-207,9,-462],44,.44],
   [[-347,68,390],[-713,18,693],42,.4],
   [[-1122,94,466],[-902,11,564],46,.61],
   [[-1204,52,673],[-1311,11,539],49,.25],
   [[184,516,1118],[47,-17,-120],51,.47],
   [[-326,13,383],[-211,2,405],56,.65],
   [[-316,4.5,-405],[-177,5,-458],59,.71],
   [[-926,11,806],[-981,7,851],49,.57],
   [[-90,27,278],[-66,5,368],41,.57])
 }
 const ids=process.argv.length>3?process.argv.slice(3).map(Number):Array.from(views.keys());
 for(const j of ids){
  const result=await page.evaluate(([eye,at,f,k])=>{
    let t=performance.now();if(f===48&&k===.635){const h=D.floorY(at[0],at[2]);eye[1]+=h;at[1]+=h}if(eye[0]==-82){const level=D.siteSurvey?.pond??g(-70,338);eye[1]=level+1.31;at[1]=level+.43}
    light(k);pose(eye,at,f);draw(3);
    let frame=canvas3.toDataURL('image/jpeg',.94);
    return {ms:Math.round(performance.now()-t),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,frame};
   },views[j]);
  console.log('View',j,result.ms,result.calls,result.tris);
  fs.writeFileSync(path.join(dir,name+j+'.jpg'),Buffer.from(result.frame.split(',')[1],'base64'))
 }
 if(testModel){
   let exporter=fs.readFileSync('export.cjs','utf8')
    .replace('[land,blocks,detail,civic,flora,street]','[flora]')
    .replace('if(/soft contact|',"if(src===flora&&!/^(Landscaping|Survey trees)/.test(obj.name))continue; if(/soft contact|");
   if(name==='wcproxy')exporter=exporter.replace('[flora]','[detail]')
    .replace("if(src===flora&&!/^(Landscaping|Survey trees)/.test(obj.name))","if(src===detail&&!/^Wang Center/.test(obj.name))")
    .replaceAll('StonyBrook.glb','Wang.glb');
   if(name==='adproxy')exporter=exporter.replace('[flora]','[detail]')
    .replace("if(src===flora&&!/^(Landscaping|Survey trees)/.test(obj.name))","if(src===detail&&!/^Administration/.test(obj.name))")
    .replaceAll('StonyBrook.glb','Admin.glb');
   if(name==='treeproxy')exporter=exporter.replace('Landscaping|Survey trees','Autumn foliage|Trunks|Survey trees')
    .replace('[flora]','[flora,detail]').replace("if(src===flora", "if(src===detail&&!/^Administration/.test(obj.name))continue; if(src===flora");
   fs.mkdirSync(path.join(dir,'lagoon'),{recursive:true});
   fs.mkdirSync(path.join(dir,'interiors'),{recursive:true});
   if(fs.existsSync('glb-stream.cjs')){
    const out=name==='adproxy'?'Admin.glb':name==='wcproxy'?'Wang.glb':name==='treeproxy'?'TreeProxy.glb':'StonyBrook.glb';
    const stream=fs.readFileSync('glb-stream.cjs','utf8').replace('const extras=motions(doc);','const extras=[];')
      .replaceAll('blender_proofs/campus-rebuilt.glb',out).replace("fs.copyFileSync(out,'StonyBrook.glb');",'')
      .replaceAll('doc.animations[0].channels.length','(doc.animations?.[0]?.channels.length||0)');
    fs.mkdirSync(path.join(dir,'blender_proofs'),{recursive:true});
    fs.writeFileSync(path.join(dir,'glb-stream.cjs'),stream);
   }
   fs.copyFileSync('GLTFExporter.js',path.join(dir,'GLTFExporter.js'));
   fs.writeFileSync(path.join(dir,'simulate.cjs'),exporter);
   process.chdir(dir);
   await require(path.join(dir,'simulate.cjs'))(page)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
