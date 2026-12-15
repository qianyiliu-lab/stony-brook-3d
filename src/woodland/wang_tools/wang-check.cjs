// Whole-site gallery geometry and frame-time checks. Does not write outside woodland/proof.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dir=path.resolve(__dirname,'../proof'),args=process.argv.slice(2);
fs.mkdirSync(dir,{recursive:true});
const label=args.shift()||'wtest';
if(!/^[a-z0-9_-]+$/i.test(label))throw Error('Use a short output label');
let site=fs.readFileSync('index.html','utf8')
 .replace('<head>','<head><base href="../../"><script>window.onerror=(msg)=>window.problem=String(msg)</script>')
 .replace('init().catch(e=>{','init().catch(e=>{window.problem=String(e);');

if(!args.includes('--actual')){
 site=site.replace('src="woodland/wang.js"','src="woodland/proof/wang-stage.js"');
 if(!site.includes('proof/wang-stage.js'))throw Error('Wang not in DOM')
}
if(args.includes('--ambient'))site=site.replace('src="cast/sac-ambient.js"','src="cast/sac-ambient.js"></script><script src="woodland/proof/wang-ambient.js"');
const filename=path.join(dir,label+'.html');fs.writeFileSync(filename,site);
const views=[];
const F=-4.86,L=-9.18;
for(let [a,b,f,k]of [
 [[.36,F+1.59,15.677],[-.12,F+1.31,3.087],59,.48],
 [[-4.9,F+1.583,5.934],[.371,F+2.492,-.93],62,.47],
 [[-18.731,F+1.63,2.352],[-33.87,F-1.131,-1.097],56,.47],
 [[-23.76,F+1.57,-10.982],[-31.76,F+1.314,-17.983],57,.47],
 [[-10.94,L+1.553,9.691],[2.988,L+1.941,13.302],51,.47],
 [[0,-3.725,36.113],[.35,-.85,16.103],53,.48],
 [[.181,-3.314,25.181],[.27,-2.91,5.537],64,.55],
 [[-5.714,-3.371,23.164],[.025,-2.411,15.931],51,.47],
 [[-.158,F+1.61,5.936],[.117,6.711,.383],71,.46],
 [[.239,F+1.615,-2.19],[.242,F+1.536,12.671],63,.47],
 [[-9.219,L+1.583,12.676],[-4,L+1.052,12.514],52,.41],
 [[.36,F+1.59,15.677],[-.12,F+1.31,3.087],59,.89],
 [[-4.9,F+1.583,5.934],[.371,F+2.492,-.93],62,.89],
 [[-10.94,L+1.553,9.691],[2.988,L+1.941,13.302],51,.89],
 [[-23.76,F+1.57,-10.982],[-31.76,F+1.314,-17.983],57,.89],

// 15–19 registration, lower lightwell and threshold details
 [[.082,F+1.522,14.38],[-6.823,L+2.706,14.35],61,.22],
 [[-9.511,L+1.588,11.672],[-4.911,L+2.158,14.122],59,.515],
 [[9.598,L+1.547,11.454],[2.189,L+1.781,12.77],58,.283],
 [[-7.513,L+1.606,12.027],[-5.544,L+2.514,14.17],36,.231],
 [[-3.311,L+1.585,8.19],[.845,F+1.118,13.713],67,.187],
// 20–24 central newel, exhibits and lantern ceiling
 [[9.199,F+1.583,.006],[-5.454,F+1.977,.105],64,.141],
 [[6.721,F+1.614,-.842],[7.548,F+4.113,-3.337],41,.515],
 [[-.118,F+1.586,-.075],[5.839,F+3.21,3.133],58,.521],
 [[-3.338,F+1.244,-3.183],[-5.183,F+.835,-4.23],36,.284],
 [[-14.213,F+1.546,1.811],[7.173,F+1.948,.946],55,.374],
// 25–29 skylight and displays
 [[-19.89,F+1.531,-3.417],[-32.978,F+1.856,2.474],65,.038],
 [[-19.646,L+1.574,.033],[-38.537,L+2.981,.203],63,.058],
 [[-34.738,L+1.155,-.018],[-19.19,L+1.432,.022],57,.141],
 [[-38.615,F+1.585,1.515],[-24.118,L+2.077,2.509],57,.117],
 [[-51.213,F+1.586,5.392],[-50.872,F+1.911,19.472],67,.042],
// 30–34 Jasmine and approach
 [[-30.72,F+1.561,-5.021],[-31.035,F+2.054,-14.572],62,.14],
 [[-31.373,F+1.523,-10.226],[-31.155,F+1.345,-21.448],61,.22],
 [[-34.07,F+1.638,-18.283],[-29.251,F+1.267,-21.111],59,.508],
 [[-27.11,F+1.593,-16.554],[-28.333,F+1.669,-20.827],53,.451],
 [[-39.327,F+1.635,-17.821],[-26.1,F+1.219,-14.718],58,.716],
// 35–39 threshold and exterior
 [[-1.776,F+1.573,19.868],[.617,F+1.402,16.817],54,.48],
 [[.036,F+1.584,18.222],[.026,F+1.536,30.869],52,.538],
 [[.744,F+1.557,11.272],[.155,F+2.114,.113],61,.081],
 [[-12.518,F+1.893,36.362],[.032,F+2.364,18.292],58,.515],
 [[.598,F+1.527,8.632],[-1.138,F+1.518,24.141],59,.519],
// 40–44 after dark
 [[-9.918,L+1.585,9.713],[2.131,L+2.457,13.599],64,1.932],
 [[-4.9,F+1.583,5.934],[.371,F+2.492,-.93],62,1.938],
 [[-18.731,F+1.63,2.352],[-33.87,F-1.131,-1.097],56,1.939],
 [[-23.76,F+1.57,-10.982],[-31.76,F+1.314,-17.983],57,1.938],
 [[.148,-3.756,34.553],[.12,-.544,13.187],53,1.936],
// 45–49 skylight end walls, corridor and columns
 [[-50.988,F+1.547,4.396],[-51.2,F+2.393,-10.113],68,.038],
 [[-50.174,F+1.587,14.578],[-50.944,F+2.013,19.667],61,.097],
 [[-37.811,L+1.583,3.783],[-46.104,L+1.556,1.813],51,.369],
 [[-22.53,L+1.586,5.944],[-26.129,L+1.774,8.597],41,.355],
 [[-29.721,F+1.614,-4.998],[-28.988,L+.926,.176],58,.398],
// 50–54 ceramic counter and entrance details
 [[-36.213,F+1.588,-19.664],[-34.217,F+1.009,-20.65],52,.49],
 [[-28.045,F+1.603,-6.016],[-28.282,F+2.664,-10.988],58,.355],
 [[.37,F+1.604,19.884],[1.862,F+1.372,17.593],56,.438],
 [[-3.027,F+1.618,-4.516],[-5.301,F+.981,-4.216],36,.37],
 [[-6.039,F+1.588,.522],[7.671,F+3.041,1.954],51,.267],
// 55–59 details in the pool and zodiac bronze
 [[-20.251,L+1.788,4.192],[-22.075,L-.062,.011],31,.157],
 [[-36.217,L+1.558,1.753],[-31.174,L+.163,.105],49,.221],
 [[-6.183,L+1.577,11.337],[-5.785,L+2.675,14.267],32,.366],
 [[3.212,L+1.596,10.183],[4.319,L+1.985,14.447],52,.365],
 [[-1.619,L+1.592,11.747],[-1.213,F+2.437,14.754],66,.238],
// 60–64 architecture and the longer campus approach
 [[.246,-3.915,48.913],[.021,-1.096,21.762],40,.401],
 [[-.091,-3.299,59.312],[.064,.836,16.288],42,.177],
 [[-4.235,F+1.229,30.817],[1.014,F+1.892,23.67],54,.414],
 [[.162,F+1.568,24.676],[.085,F+1.569,31.11],64,.482],
 [[4.614,-3.997,36.256],[7.122,-4.421,29.771],57,.379],
// 65–69 eye-level long-axis and under-glass
 [[10.019,F+1.536,-4.758],[11.816,F+1.131,-1.214],52,.47],
 [[2.461,F+1.585,5.798],[5.114,F+1.72,8.877],56,.473],
 [[4.91,F+1.58,.084],[8.692,F+3.355,4.671],64,.549],
 [[-51.122,L+1.026,16.311],[-51.418,L+2.446,-3.171],54,.12],
 [[-49.721,F+1.589,3.887],[-48.388,F+5.673,-9.751],50,.131],
// 70–74 lens matching for Zodiac well, bridge and opening below the galleries
 [[-9.479,L+1.512,8.227],[10.453,L+1.636,13.817],45,.154],
 [[-8.379,L+1.47,9.1],[10.634,L+1.703,15.432],44,.289],
 [[2.958,L+1.583,11.749],[-30.62,L+1.589,3.924],54,.208],
 [[4.147,L+1.584,11.446],[-19.615,L+1.604,5.741],49,.216],
 [[7.572,L+1.469,10.033],[-17.083,L+1.541,7.245],49,.108],
// 75–79 atrium wall and ceremony
 [[-19.736,L+1.354,-.038],[-39.384,L+2.47,.273],54,.151],
 [[-33.816,L+1.627,4.531],[-27.16,L+1.157,.001],38,.271],
 [[-48.719,F+1.612,5.467],[-54.811,F+3.123,18.786],53,.184],
 [[-12.426,F+1.557,-3.273],[7.812,F+3.156,4.048],54,.179],
 [[.345,F+1.62,25.161],[.551,F+1.412,9.081],64,1.953],
// 80–89 footway and ground junction
 [[.3,-3.595,46.091],[.034,-5.971,39.897],68,.296],
 [[.022,-4.517,41.157],[.07,-2.098,18.463],55,.493],
 [[-5.184,-4.514,44.118],[1.488,-5.873,40.157],52,.196],
 [[6.048,-4.496,40.009],[-.048,-5.937,42.535],59,.524],
 [[2.709,-4.314,37.738],[7.73,-5.227,29.174],60,.277],
 [[-1.054,-4.009,33.677],[-7.933,-4.811,29.515],57,.47],
 [[3.12,-4.237,30.147],[5.564,-5.014,33.866],52,.293],
 [[.108,-4.588,38.481],[.076,-6.161,44.944],55,.319],
 [[1.958,-4.081,39.842],[.141,-2.073,24.116],42,.267],
 [[-.021,-4.059,42.879],[.027,-4.562,32.721],49,1.842],
// 90–95 doors
 [[-.587,F+1.546,18.628],[.107,F+1.305,13.131],62,.322],
 [[-24.379,F+1.544,-7.241],[-24.388,F+1.659,-16.834],64,.44],
 [[-32.219,F+1.567,-10.484],[-31.434,F+1.751,-6.005],64,.415],
 [[11.917,F+1.548,6.087],[11.798,L+1.799,-3.468],62,.14],
 [[8.183,L+1.538,10.622],[16.171,L+2.667,10.698],56,.42],
 [[-35.589,F+1.546,-4.79],[-35.352,L+2.186,-.478],51,.339],
 // 96–111 north garden through glass, bamboo, south threshold and plinths
 [[.041,F+1.596,-9.083],[.041,F+1.29,-39.704],48,.316],
 [[2.699,F+1.39,-9.02],[1.584,F+.507,-33.419],38,.211],
 [[-11.582,F+1.566,-9.059],[-8.694,F+.183,-27.703],56,.144],
 [[2.192,F+1.571,7.806],[-4.814,F+1.147,-8.264],46,.264],
 [[.322,F+1.677,17.884],[.271,F+.063,15.564],49,.203],
 [[.578,F+1.411,16.347],[1.144,F+1.108,12.927],53,.727],
 [[.553,F+1.597,9.579],[.117,F+1.456,20.668],47,.357],
 [[-.38,F+1.679,19.224],[-.34,F+1.103,14.315],53,.529],
 [[-1.137,F+1.677,13.58],[-1.97,F+.63,13.653],59,.37],
 [[7.129,F+1.632,-9.116],[8.182,F+1.341,-17.729],41,.58],
 [[-.119,-3.226,-18.881],[-.131,-4.296,-38.732],47,.249],
 [[-1.971,-2.444,-29.188],[-10.274,-3.819,-42.593],54,.217],
 [[-2.015,-3.615,-35.618],[2.245,-3.412,-17.332],53,.283],
 [[3.646,24.999,-17.731],[-.346,-6.226,-33.83],49,.426],
 [[-1.067,F+1.579,-8.262],[.273,-.677,-28.949],57,1.938],
 [[-2.158,F+1.557,15.553],[2.211,F+.297,14.541],49,.169],
 // 112–120 measured eastern bridge and northern trellis
 [[4.3,28.1,-33.88],[4.275,-5.635,-34.44],61,.249],
 [[13.225,-3.751,-28.223],[13.667,-4.92,-39.146],59,.323],
 [[7.387,-3.742,-44.379],[-3.693,-5.394,-47.534],57,.437],
 [[7.18,-3.731,-45.154],[12.293,-5.43,-34.515],59,.799],
 [[2.263,-3.748,-51.564],[-4.039,-3.693,-51.624],63,.107],
 [[4.136,-3.739,-47.789],[1.123,-4.28,-3.197],52,.27],
 [[-10.648,-3.702,-17.373],[-3.593,-6.349,-28.321],53,.419],
 [[-2.117,-3.703,-19.167],[-.213,-5.569,-34.569],58,.321],
 [[13.239,-2.927,-17.77],[14.287,-3.203,-36.224],60,.473]
]){
 const world=([x,y,z])=>[277+Math.cos(.157)*x-Math.sin(.157)*z,y,-93+Math.sin(.157)*x+Math.cos(.157)*z];
 views.push([world(a),world(b),f,k,1])
}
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
    window.gallery=D.wangRoom.root.parent;
    if(!window.gallery)throw Error('No gallery');
    const G=window.gallery;
    let zero=0,total=0,unique=0,seen=new Set,errors={};
    const a=new T.Vector3,b=a.clone(),c=a.clone();
    G.traverse(o=>{
      if(!o.isMesh)return;
      const q=o.geometry;
      if(seen.has(q))return;
      seen.add(q);const p=q.attributes.position,ix=q.index?.array||Uint32Array.from({length:p.count},(_,i)=>i);
      for(const val of Object.values(q.attributes))if(!val.array.every(Number.isFinite))throw Error('Nonfinite '+o.name);
      for(let i=0;i<ix.length;i+=3){
         a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2]);
         if(b.sub(a).cross(c.sub(a)).lengthSq()<1.e-23){zero++;errors[o.name]=(errors[o.name]||0)+1}
      }
      total+=ix.length/3;unique++
    });
    if(zero)throw Error(zero+' zero-area triangles '+JSON.stringify(errors));
    window.galleryTest={total,unique,zero};

    return {revision:T.REVISION,ms:Math.round(performance.now()),counts:window.galleryTest}
  });
  console.log('Loaded',actual.loaded.ms,actual.loaded.counts.total);
  actual.routes=await page.evaluate(()=>{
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
   // Walk through the inner and outer side of both open passageways.
   for(let u of [-.523,0,.523]){
     lines.push([[u,43.48],[u,40.53],[u,30.2],[u,27.57],[u,17.69],[u,15.514],[u,4.189],[u,0]]);
   }
   for(let x of [-32.237,-24.425]){
    for(let d of [-.62,0,.62])
      lines.push([[x+d,-6.168],[x+d,-8.941],[x+d,-10.131],[x+d,-11.295]]);
   }
   for(let u of [11.326,12.414])
     lines.push([[u,6.21],[u,4.886],[u,-2.881],[u,-5.128]]);
   const walkSurface=[];
   const walkway=Array.from({length:7},(_,n)=>(n-3)*1.258);
   const decks=a.root.parent.children.filter(o=>/limestone pavers|banded brick/.test(o.name));
   for(const u of walkway){
    let maxDrop=0,last=-99,air=0,penetration=0,missing=0;
    for(let i=0;i<=124;i++){
      const v=40.447+i*.0248;
      const y=a.floor(u,v,-6.13),[x,z]=a.world(u,v);
      const near=D.outdoorY(x,z);
      const ground=y==null?near:y;
      const left=Math.max(0,near-ground);
      const ray=new T.Raycaster(new T.Vector3(x,ground+.286,z),new T.Vector3(0,-1,0),.001,.969);
      const hit=ray.intersectObjects(decks,false)[0];if(!hit)missing++;
      if(hit)air=Math.max(air,Math.abs(hit.point.y-ground));
      if(i)maxDrop=Math.max(maxDrop,Math.abs(ground-last));
      penetration=Math.max(penetration,left);last=ground
    }
    walkSurface.push({u,maxDrop,air,penetration,missing})
   }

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

   // Clip the triangle set to a shallow box over the bridge. Evaluate the
   // actual exported surfaces as well as the separate eye-level collision model.
   const fall={tested:0,missing:0,high:0,low:0,step:0,min:0,max:0,objects:{}};
   const near=[],inv=a.root.parent.matrixWorld.clone().invert();
   a.root.parent.traverse(o=>{
    if(!o.isMesh||o.material.transparent)return;
    const g=o.geometry,p=g.attributes.position,idx=g.index;
    const K=inv.clone().multiply(o.matrixWorld),v=new T.Vector3(),pos=[];
    const xyz=[];
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(K);
     xyz.push([v.x,v.y,v.z])
    }
    const n=(idx||p).count;
    for(let j=0;j<n;j+=3){
      const A=xyz[idx?idx.getX(j):j],B=xyz[idx?idx.getX(j+1):j+1],C=xyz[idx?idx.getX(j+2):j+2];
      if(Math.min(A[0],B[0],C[0])>1.51||Math.max(A[0],B[0],C[0])< -1.51||
         Math.min(A[2],B[2],C[2])>17.97||Math.max(A[2],B[2],C[2])<9.29||
         Math.min(A[1],B[1],C[1])>F+.34||Math.max(A[1],B[1],C[1])<F-.32)continue;
      pos.push(...A,...B,...C)
    }
    if(pos.length){
     const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     const m=new T.Mesh(h,new T.MeshBasicMaterial({side:T.DoubleSide}));m.name=o.name;
     near.push(m)
    }
   });
   for(const u of [-1.361,-1.127,-.733,-.566,-.242,-.011,0,.061,.271,.534,.693,1.18,1.373]){
    let last;
    for(let i=0;i<=1736;i++){
      const v=9.29+i*.005;
      if(Math.abs(u)>.813&&v>16.484)continue; // door swings
      const ray=new T.Raycaster(new T.Vector3(u,F+.359,v),new T.Vector3(0,-1,0),.001,.681);
      const hit=ray.intersectObjects(near,false)[0];fall.tested++;
      if(!hit){fall.missing++;continue}
      const h=hit.point.y-F;fall.objects[hit.object.name]=(fall.objects[hit.object.name]||0)+1;
      if(h>.032)fall.high++;
      if(h<-.012)fall.low++;
      if(last!=null)fall.step=Math.max(fall.step,Math.abs(h-last));
      fall.min=Math.min(h,fall.min);fall.max=Math.max(h,fall.max);
      last=h;
    }
   }

   return {fall,routeTest,badViews,mesh,tri,roof,ao:a.ambient,walkSurface}
  });
  console.log('Bridge',actual.routes.fall);
  if(actual.routes.fall.missing||actual.routes.fall.low||actual.routes.fall.high)throw Error('Gap or raised threshold');
  console.log('Routes',actual.routes.routeTest.reduce((a,t)=>a+t.n,0),JSON.stringify(actual.routes.ao));
  if(actual.routes.badViews.length||actual.routes.routeTest.some(t=>t.events))console.warn('Detected collision',JSON.stringify(actual.routes.routeTest),actual.routes.badViews)

  for(const id of ids){
   const result=await page.evaluate(({entry,sample,debug})=>{
     const [from,target,fov,k,world]=entry;
     const xyz=([u,y,v])=>{if(world)return [u,y,v];const [x,z]=D.fromLawn(u,v);return [x,y,z]};
     light(k);pose(xyz(from),xyz(target),fov);if(debug)scene.traverse(o=>{if(o.name.startsWith('Near trees'))o.visible=false;});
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
     const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
     window.gallery.traverseVisible(o=>{if(!o.isMesh||!fr.intersectsObject(o))return;
      const name=o.material.name,n=(o.geometry.index||o.geometry.attributes.position).count/3;
      tiers[name]=(tiers[name]??0)+n;tri+=n;if(o.castShadow)shadow+=n
     });
     return {total:renderer.info.render.triangles,tri,tiers,shadow,ms,first,jpeg}
   },{entry:views[id],sample,debug:args.includes('--survey')});
   fs.writeFileSync(path.join(dir,label+'-'+id+'.jpg'),Buffer.from(result.jpeg.split(',')[1],'base64'));
   delete result.jpeg;actual.views[id]={pose:views[id],...result};
   console.log(id,'gallery',result.tri,'total',result.total,'first',result.first,...result.ms)
  }
  fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify(actual,null,2));
  if(issues.length)throw Error(JSON.stringify(issues));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
