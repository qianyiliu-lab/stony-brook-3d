// Standalone deterministic headless site proof runner. Usage: node inspect.cjs lawn 1400 [model]
const {chromium}=require('playwright'), fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const name=process.argv[2]||'lawn', width=Number(process.argv[3])||1408,flags=process.argv.slice(4);
const root=flags.includes("old")?'history/first-edition/Release/site':flags.includes("published")?'Release/site':'.';
const out='proof/'+name+(flags.includes("old")?'-old':'')+(flags.includes("model")?'-model':'');
fs.mkdirSync(out,{recursive:true});
const sets={
 lawn:[
   [[127,1.07,-34],[124,-1.47,-85],52],
   [[127,-2.59,-84],[112,-.86,-27],55],
   [[108,1,-35],[70,3.43,-43],57],
   [[75,2.09,-44],[122,-1.1,-55],57],
   [[139,9,-8],[105,-.3,-57],62],
   [[113,29,-48],[111,-3,-54],72],
   [[115,.13,-50],[126,-1.95,-77],63],
   [[115,1.01,-26],[73,4.5,-38],49]],
 pond:[
   [[-82,.73,343],[-70,-.43,338],52],
   [[-92,2.3,334],[-70,-.43,336],54],
   [[-62,3.3,318],[-80,-.63,349],53],
   [[-61,12.3,428],[-71,-.44,351],53],
   [[-74,.34,340],[-72,-.65,337],42]],
 mall:[
   [[148,3.8,18],[118,2,40],48],[[125,1.14,41],[117.88,.91,42],52],
   [[138,1.29,36],[124,1,42],48],[[157.1,1.25,17],[174,-1.11,3],53],
   [[167,6,19],[172,-1,2],65],[[222,1,-20],[224,-2,-40],52],[[277,3,-23],[277,8,-91],44]],
 campus:[
   [[236,143,224],[28,2,-35],46],[[81,48,96],[20,8,-41],43],[[107,21,14],[117,4,-56],56],
   [[277,3,-23],[277,8,-91],44],[[-45,32,-6],[-44,4,55],54],[[0,3.22,34],[-35,7,53],57],[[168,1,20],[205,6,43],51]],
};
(async()=>{
 let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--allow-file-access-from-files']});
 try{
 let p=await browser.newPage({viewport:{width,height:Math.round(width*9/16)}}),issues=[];
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')issues.push(m.text().slice(0,4200));else console.log(m.text().slice(0,190));if(m.type()==='error')console.error(m.text().slice(0,490))});
 p.on('pageerror',e=>{console.error(e.stack?.slice(0,760));issues.push(String(e.stack))});
 if(flags.includes('brook'))for(const [url,file] of [['flow','brookFlow'],['cascade','brookFall'],['spray','brookSpray']])
    if(fs.existsSync('proof/'+file+'.js'))await p.route('**/lagoon/'+url+'.js',route=>route.fulfill({path:path.resolve('proof/'+file+'.js'),contentType:'application/javascript'}));
 await p.goto(pathToFileURL(path.resolve(root,'index.html')).href+'?render'+'&'+flags.join('&'));
 await p.waitForFunction(()=>window.ready||(document.getElementById('hud')?.textContent?.trim()&&!document.getElementById('hud')?.children.length),{},{timeout:195000});
 if(!await p.evaluate(()=>!!window.ready))throw Error(await p.evaluate(()=>document.getElementById('hud').innerText.slice(0,280)));
 const list=fs.existsSync('proof/'+name+'.json')?JSON.parse(fs.readFileSync('proof/'+name+'.json')):sets[name];
 const log=[];
 for(let i=0;i<list.length;i++){
    let item=list[i];
    const result=await p.evaluate(async it=>{
      let [eye,aim,fovy,l=.76,t=2.34,follow=-1,roll=0]=it;
      if(follow>=0){const h=D.flock.entries[follow].poseAt(t),pt=([u,v,w])=>[h.x+u*Math.cos(h.yaw)+w*Math.sin(h.yaw),h.y+v,h.z-u*Math.sin(h.yaw)+w*Math.cos(h.yaw)];eye=pt(eye);aim=pt(aim)}
      light(l);pose(eye,aim,fovy);if(roll)camera.rotateZ(roll*Math.PI/180);
      for(let k=0;k<3;k++)draw(t);
      return {jpg:renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1],tri:renderer.info.render.triangles,calls:renderer.info.render.calls,ground:D.g(eye[0],eye[2]),floor:D.floorY?.(eye[0],eye[2]),room:D.rooms?.at(eye[0],eye[2],eye[1]-1.68)?.id}
    },item);
    fs.writeFileSync(out+'/'+i+'.jpg',Buffer.from(result.jpg,'base64'));delete result.jpg;
    log.push({item,...result});if(i===0)console.log(out,result);
 }
 fs.writeFileSync(out+'/log.json',JSON.stringify({log,issues},null,2));
 console.log('Issues',issues.length,issues.slice(0,2).join('').slice(0,1000))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
