const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const p=await b.newPage({viewport:{width:1280,height:768}});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,250))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,130));console.log('ERROR',m.text().slice(0,210))}});
 await p.goto(base+'hd.html?render&lang=en'+(process.env.BAKED?'&baked':''));await p.waitForFunction(()=>window.ready,undefined,{timeout:180000});
 console.log('ready',await p.evaluate(()=>[Math.round(performance.now()),D.surfaceBytesSaved,D.roughnessBytesSaved,campusLight.stats,people.group.userData.tailoring]));
 const catalog=JSON.parse(fs.readFileSync('docs/tour/places.json'));
 if(process.env.SUN)await p.evaluate(n=>light(n),Number(process.env.SUN));
 const slugs=(process.env.VIEWS||'west-campus,academic-mall,melville,steps,reading-break,wang-center,east-walk,sac,roth-pond,mallard,fountain,the-brook,main-stage,sac-market,zodiac-gallery,north-reading-room,administration,lavalle,staller-lobby,west-apartments').split(',');
 for(const id of slugs){
   const v=catalog.find(q=>q.id===id);
   const img=await p.evaluate(v=>{
     camera.up.set(0,1,0);pose(v.eye,v.aim,v.fov);camera.near=v.indoor?.04:.06;
     camera.updateProjectionMatrix();draw(6.3);draw(6.3);
     return canvas3.toDataURL('image/jpeg',.97).split(',')[1]
   },v);
   fs.writeFileSync(path.join(out,id+'.jpg'),Buffer.from(img,'base64'));
 }
 for(const sun of [.12,.83,1.72]){
   for(const v of catalog.filter(x=>['wang-center','east-walk','melville'].includes(x.id))){
     const data=await p.evaluate(({v,sun})=>{
        light(sun);pose(v.eye,v.aim,v.fov);camera.near=.06;camera.updateProjectionMatrix();draw(6.3);
        return canvas3.toDataURL('image/jpeg',.94).split(',')[1]
     },{v,sun});
     fs.writeFileSync(path.join(out,v.id+'-'+sun+'.jpg'),Buffer.from(data,'base64'))
   }
 }
 const probe=await p.evaluate(()=>{let q;scene.traverse(o=>{if(o.material?.name==='East reading room • gallery glass')q=o.material.map.image});return q?.toDataURL('image/jpeg',.9).split(',')[1]});
 if(probe)fs.writeFileSync(path.join(out,'reflection.jpg'),Buffer.from(probe,'base64'));
 const wrong=await p.evaluate(()=>{
    const bad=new Set();
    scene.traverse(o=>{
      const m=o.material;
      if(m?.roughnessMap?.format===T.RedFormat&&m.roughnessMap.name.endsWith('-Rough')&&
          !m.customProgramCacheKey().includes('-rough-r8'))bad.add(m.name)
    });
    return [...bad]
 });
 assert.deepEqual(wrong,[],'Unbound single-channel finish');
 const groups=await p.evaluate(()=>{
    let list={};
    scene.traverse(o=>{if(o.material?.name)list[o.material.name]=(list[o.material.name]||0)+1});
    return list
 });
 fs.writeFileSync(path.join(out,'materials.json'),JSON.stringify(groups,null,1));assert.deepEqual(errors,[])
}).catch(e=>{console.error(e);process.exitCode=1})
