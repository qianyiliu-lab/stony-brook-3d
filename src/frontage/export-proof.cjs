// Isolated GLB proof through exactly the campus exporter's batching and
// material logic. Redirect only the selected nodes and the output path.
const fs=require('fs'),path=require('path');
module.exports=async(p,includeRoth=false)=>{
 const source=fs.readFileSync('export.cjs','utf8').replace(/^\s*fs\.writeFileSync\('(?:lagoon\/pose|interiors\/shots)\.json'.*$/gm,'');
 const header=source.indexOf(' lm.update('),tail=source.indexOf(' // glTF caps');
 if(header<0||tail<header)throw Error('Campus exporter changed; inspect before adapting the proof');
 const stage=source.slice(0,header)+
  " let room=D.rooms.registry.get('theatre');room.root.visible=true; for(const lamp of room.lights)lamp.visible=true;\n"+
  " for(let node of [detail.getObjectByName('Staller • arcade and gallery'),room.root"+(includeRoth?",detail.getObjectByName('Roth • residential court and lakeside'),detail.getObjectByName('Quad • Academic Mall and south walk')":"")+"]){let m=node.clone(false);out.add(m);clone(node,m)}\n"+
  source.slice(tail).replaceAll('StonyBrook.glb','frontage/frontage-test.glb');
 if(stage.includes('StonyBrook.glb')||stage.includes('fs.writeFileSync'))throw Error('Unredirected campus output');
 const stream=fs.readFileSync('glb-stream.cjs','utf8')
  .replace("const extras=motions(doc);","const extras=[];")
  .replace("fs.copyFileSync(out,'StonyBrook.glb');","")
  .replace("doc.animations[0].channels.length","0")
  .replaceAll('blender_proofs/binary-buffer.bin','frontage/isolated.bin')
  .replaceAll('blender_proofs/campus-rebuilt.glb','frontage/frontage-test.glb');
 if(/blender_proofs|StonyBrook\.glb|extras=motions\(doc\)/.test(stream))throw Error('Unredirected stream');
 const proxy={},local={};
 new Function('module','require',stream)(proxy,require);
 new Function('module','require',stage)(local,k=>k==='./glb-stream.cjs'?proxy.exports:require(k));await local.exports(p);
 const inventory=await p.evaluate(includeRoth=>{
  const header=window.glbDocument;
  const selected=header.materials.filter(m=>/reading room|Theatre lobby|Arts studios/.test(m.name));
  if(selected.length<5||selected.some(m=>m.alphaMode!=='BLEND'||!m.pbrMetallicRoughness.baseColorTexture))throw Error('Missing textured glazing');
  if(!header.materials.some(m=>m.name.includes('opal roof diffuser')&&m.alphaMode==='BLEND'))throw Error('Missing translucent skylight');
  if(includeRoth){
   const extra=header.materials.filter(m=>m.name.startsWith('Roth • ')&&/atrium glazing|bronze window glass/.test(m.name));
   if(extra.length!==2||extra.some(m=>m.alphaMode!=='BLEND'||!m.pbrMetallicRoughness.baseColorTexture))throw Error('Missing textured Roth glazing');
   selected.push(...extra);
   const quads=header.materials.filter(m=>m.name.startsWith('Quad • ')&&/entrance glazing|silver window glass/.test(m.name));
   if(quads.length<2||quads.some(m=>m.alphaMode!=='BLEND'||!m.pbrMetallicRoughness.baseColorTexture))throw Error('Missing textured Quad glazing');
   selected.push(...quads);
  }
  const markers=header.nodes.filter(n=>n.name==='LIBRARY'||n.name==='STALLER CENTER FOR THE ARTS');
  if(markers.length!==3)throw Error('Missing extruded sign');
  return {meshes:header.meshes.length,images:header.images.length,glass:selected.length,letters:markers.length,lights:header.extensions?.KHR_lights_punctual?.lights?.length};
 },includeRoth);
 console.log('Portable output',inventory)
}
