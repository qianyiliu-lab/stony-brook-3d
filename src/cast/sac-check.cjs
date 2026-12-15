const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
  fs.mkdirSync(path.resolve('cast/cache'),{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--allow-file-access-from-files']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.on("console",m=>console.log(m.text().slice(0,850)));
  p.on("pageerror",e=>console.error(e.stack));
  if(!process.argv.includes('release')){
    const src=fs.readFileSync('cast/sac-interior-dev.js','utf8')+'\n'+fs.readFileSync('cast/sac-finish.tmp','utf8');
    Function(src);
    if(fs.existsSync('cast/cache/sac-ambient-preview.js'))await p.route('**/sac-ambient.js',route=>route.fulfill({path:path.resolve('cast/cache/sac-ambient-preview.js'),contentType:'text/javascript'}));
    await p.route('**/sac-room.js',route=>route.fulfill({body:src,contentType:'text/javascript'}));
    await p.route('**/sac.js',route=>route.fulfill({path:path.resolve('cast/sac-dev.js'),contentType:'text/javascript'}))
  }
  if(process.argv.includes('picnic'))await p.route('**/people.js',route=>route.fulfill({path:path.resolve('cast/people-dev.js'),contentType:'text/javascript'}));
  if(process.argv.includes('desks')){
    for(let name of ['joinery','reading'])await p.route('**/'+name+'.js',route=>route.fulfill({path:path.resolve('cast/cache/'+name+'-dev.js'),contentType:'text/javascript'}))
  }
  const campus=process.argv.includes('campus');
  await p.goto(pathToFileURL(path.resolve(campus?'index.html':'cast/sac-fitting.html')).href+'?render');
  await p.waitForFunction(()=>window.ready||typeof addSAC==='undefined',{},{timeout:campus?85000:16000});
  console.log(await p.evaluate(()=>{
    const room=D.rooms.registry.get('sac');
    let faces=0,verts=0,bad=[];
    room.root.traverse(o=>{if(o.isMesh){
       const g=o.geometry;faces+=g.index.count/3;verts+=g.attributes.position.count;
       if(g.index.array.some(k=>k>=g.attributes.position.count)||g.attributes.position.array.some(x=>!isFinite(x)))bad.push(o.name)
    }});
    const views=room.views.map(v=>[v.en,room.floor(v.eye[0],v.eye[2],v.eye[1]-1.6),room.solid(v.eye[0],v.eye[2],v.eye[1]-1.6)]);
    const assigned={};
    for(const actor of people.actors)if(actor.path.indoors){
      const id=actor.host?.id||'untagged';
      assigned[id]=(assigned[id]||0)+1
    }
    console.log('AO',JSON.stringify(D.rooms.entries.map(r=>[r.id,r.ambient])));
    console.log('Interior occupants',JSON.stringify(assigned));
    return {people:people.count,ambient:room.ambient,lights:room.lights.length,obstacles:room.walls.length,faces,verts,bad,views}
  }));
  if(process.argv.includes('trace')){
    const raw=await p.evaluate(()=>{
      for(const r of D.rooms.entries)r.root.visible=true;
      people.update(2,0);
      return JSON.stringify({interiorPeople:D.interiorPeople,shoreSeats:D.shoreSeats,
       actors:people.actors.map(p=>({id:p.id,avatar:p.avatar,host:p.host?.id,sit:p.sit,
        name:p.model.row.name,position:p.mesh.position.toArray(),yaw:p.mesh.rotation.y,
        scale:p.scale,activity:p.path.activity,seatAdjust:p.seatAdjust}))})
    });
    fs.writeFileSync(path.resolve('cast/cache/scene-actors.json'),raw)
  }
  if(process.argv.includes('audit')){
    const status=await p.evaluate(()=>D.rooms.entries.map(room=>({
      id:room.id,...room.ambient,expected:window.SBU_ROOM_AO?.[room.id]?.n,
      planes:window.SBU_ROOM_AO?.[room.id]?.floors.length
    })));
    const required=campus?['sac','wang','admin','theatre','library']:['sac'];
    const missing=required.filter(id=>!status.some(row=>row.id===id));
    const stale=status.filter(row=>required.includes(row.id)&&(!row.matched||row.matched!==row.total||
      row.total!==row.expected||!row.floors||row.floors!==row.planes)).map(row=>row.id);
    fs.writeFileSync(path.resolve('cast/cache/room-audit.json'),JSON.stringify({status,missing,stale},null,2));
    if(missing.length||stale.length)throw Error('Missing rooms '+JSON.stringify(missing)+' | rebake '+JSON.stringify(stale));
    console.log('Verified',status.reduce((a,b)=>a+(b.matched||0),0),'material groups and',
      status.reduce((a,b)=>a+(b.floors||0),0),'floor projections');
  }
  if(process.argv.includes('audit')||process.argv.includes('summary'))return;
  let shots=process.argv.filter(s=>s.startsWith('[')).map(s=>JSON.parse(s));
  if(!shots.length)shots=[
     [[-68.63,1.192,23.83],[-60,2.03,3.10],64,'foyer'],
     [[-65.17,1.226,-4.68],[-59.91,1.99,8.14],68,'fromNorth'],
     [[-72.37,1.181,14.24],[-55.51,1.95,7.15],70,'fromWest'],
     [[-54.76,2.21,4.29],[-69.2,1.3,13.83],68,'foyerTop'],
     [[-58.3,1.21,6.34],[-53.11,2.89,6.98],82,'stairs']
  ];
  for(const item of shots){
    const [data,tris]=await p.evaluate(([a,b,fov,label,t=3,local='sac',height=1.39,eye=1.515,F=47])=>{
      const room=D.rooms.registry.get(typeof a==='string'?a:local);
      if(local==='lawn'){
        const convert=([u,h,v])=>{const [x,z]=D.fromLawn(u,v);return [x,D.floorY(x,z)+h,z]};
        pose(convert(a),convert(b),fov);
      }else if(a==='actor'){
        for(const r of D.rooms.entries)r.root.visible=true;
        people.update(t,0);
        const actor=people.actors[b],p=actor.mesh.position,h=actor.mesh.rotation.y+fov;
        pose([p.x+local*Math.sin(h),p.y+eye,p.z+local*Math.cos(h)],[p.x,p.y+height,p.z],F)
      }else if(typeof a==='string'){
        const v=room.views[b];pose(room.world3(v.eye),room.world3(v.aim),fov||v.fov)
      }else pose(room.world3(a),room.world3(b),fov);
      D.rooms.frame(camera,0);draw(t);
      if(people.actors.some(p=>p.host&&p.host.root.visible!==p.mesh.visible))throw Error('Mismatched actor draw distance at '+label);
      return [renderer.domElement.toDataURL('image/jpeg',.959),renderer.info.render.triangles]
    },item);
    console.log(item[3],tris);
    fs.writeFileSync(path.resolve('cast/'+item[3]+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
