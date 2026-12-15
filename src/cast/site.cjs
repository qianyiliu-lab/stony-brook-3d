const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--allow-file-access-from-files']});
 try {
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.on("console",m=>console.log(m.text().slice(0,320)));p.on("pageerror",e=>console.error(e.stack));
  if(!process.argv.includes('release'))await p.route('**/people.js',route=>route.fulfill({path:path.resolve('cast/people-dev.js'),contentType:'text/javascript'}));
  await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render');
  await p.waitForFunction(()=>window.ready,{},{timeout:100000});
  console.log(await p.evaluate(()=>({people:people.count,seats:D.shoreSeats?.length,rooms:D.interiorPeople?.length,guests:people.actors.filter(p=>p.sit).map(p=>[p.id,+p.x.toFixed(1),+p.z.toFixed(1),p.model.row.name,p.read,p.phone])})));
  let shots=process.argv.filter(s=>s.startsWith('[')).map(s=>JSON.parse(s));
  if(!shots.length)shots=[
    [[127,1.07,-34],[124,-1.47,-85],52,'staller'],
    [[127,-2.59,-84],[112,-.86,-27],55,'staller2'],
    [[101,.84,-36],[104.78,-.12,-33.8],38,'picnic'],
    [[114,.65,-23.9],[117.9,-.04,-24.9],39,'chat'],
    [[111,-1.07,-61],[113.8,-1.42,-55.9],48,'terrace'],
    [[117,1.3,49],[120,.69,46.3],45,'rim'],
    [[78.3,1.55,23.5],[81.55,.87,19.19],43,'bench']
  ];
  for(let item of shots){
    const [image,tris]=await p.evaluate(([a,b,fov,label,t=2])=>{
      pose(a,b,fov);draw(t);return [renderer.domElement.toDataURL('image/jpeg',.953),renderer.info.render.triangles]
    },item);
    console.log(item[3],tris);
    fs.writeFileSync(path.resolve('cast/'+item[3]+'.jpg'),Buffer.from(image.split(',')[1],'base64'))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
