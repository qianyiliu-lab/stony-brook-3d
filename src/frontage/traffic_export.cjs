// Isolated vehicle and asphalt export, using the project's exporter and
// redirecting only this test to frontage/parking. Never touch release files.
const fs=require('fs');
module.exports=async p=>{
 const source=fs.readFileSync('export.cjs','utf8').replace(/^\s*fs\.writeFileSync\('(?:lagoon\/pose|interiors\/shots)\.json'.*$/gm,'');
 const start=source.indexOf(' lm.update('),end=source.indexOf(' // glTF caps');
 if(start<0||end<start)throw Error('Updated campus exporter. Check proof redirection.');
 const stage=source.slice(0,start)+
  ' const layer=D.traffic.root,grp=layer.clone(false);out.add(grp);clone(layer,grp);\n'+
  source.slice(end).replaceAll('StonyBrook.glb','frontage/parking/fleet.glb');
 if(stage.includes('StonyBrook.glb')||stage.includes('fs.writeFileSync'))throw Error('Unredirected scene output');
 const stream=fs.readFileSync('glb-stream.cjs','utf8')
  .replace('const extras=motions(doc);','const extras=[];')
  .replace("fs.copyFileSync(out,'StonyBrook.glb');",'')
  .replace('doc.animations[0].channels.length','0')
  .replaceAll('blender_proofs/binary-buffer.bin','frontage/parking/fleet.bin')
  .replaceAll('blender_proofs/campus-rebuilt.glb','frontage/parking/fleet.glb');
 if(/blender_proofs|StonyBrook\.glb|extras=motions\(doc\)/.test(stream))throw Error('Unredirected stream');
 const proxy={},local={};
 new Function('module','require',stream)(proxy,require);
 new Function('module','require',stage)(local,k=>k==='./glb-stream.cjs'?proxy.exports:require(k));await local.exports(p);
 const summary=await p.evaluate(()=>{
   const doc=window.glbDocument;
   const linked=doc.nodes.filter(n=>n.mesh!=null);
   const names=doc.materials.map(m=>m.name);
   const count=linked.length;
   const meshes=doc.meshes.length;
   const groups=doc.meshes.map(m=>m.primitives.length);
   if(count<D.traffic.stats.retained||meshes>415||Math.max(...groups)<4)throw Error('Lost linked materials');
   return {linked:count,meshCount:meshes,materials:names.length,images:doc.images.length,maxSlots:Math.max(...groups)}
 });
 console.log('Road layer',summary)
}
