const fs=require('fs');
module.exports=async p=>{
 let source=fs.readFileSync('GLTFExporter.js','utf8').replace('import {','const {').replace("} from 'three';","}=THREE;").replace(/^import .*TextureUtils.*$/m,'').replace('export { GLTFExporter };','window.Converter=GLTFExporter;');
 source=source.replace("const blob = new Blob( buffers, { type: 'application/octet-stream' } );","const blob={size:buffers.reduce((n,b)=>n+b.byteLength,0)};").replace("if ( options.binary === true ) {","if ( options.binary === true ) { onDone({json,buffers});return;");
 await p.addScriptTag({content:'(function(){'+source+'})()'});

 fs.writeFileSync('interiors/shots.json',await p.evaluate(()=>JSON.stringify(D.rooms.views,null,2)));
 fs.writeFileSync('lagoon/pose.json',await p.evaluate(()=>JSON.stringify(D.flock.trace(8,60))));
 await p.evaluate(async()=>{
 let out=new T.Scene();
 for(let r of (D.rooms?.entries||[])){r.root.visible=true;for(let l of r.lights||[])l.visible=true}
 function bake(obj,parent){
 const b=obj.geometry,base=b.attributes,idx=b.index?.array||Array.from({length:base.position.count},(_,i)=>i),np=base.position.count;
 for(let i=0;i<obj.count;){
 let n=Math.min(obj.count-i,Math.max(1,Math.floor(120000/np))),geo=new T.BufferGeometry(),pos=new Float32Array(np*n*3),nor=new Float32Array(pos.length),col=new Float32Array(pos.length),uv=new Float32Array(np*n*2),ix=new Uint32Array(idx.length*n),v=V(),m=new T.Matrix4(),nm=new T.Matrix3(),color=new T.Color();
 for(let j=0;j<n;j++,i++){
 obj.getMatrixAt(i,m);nm.getNormalMatrix(m);if(obj.instanceColor)obj.getColorAt(i,color);
 for(let k=0;k<np;k++){
 let ptr=(j*np+k)*3;v.fromBufferAttribute(base.position,k).applyMatrix4(m).toArray(pos,ptr);
 v.fromBufferAttribute(base.normal,k).applyNormalMatrix(nm).toArray(nor,ptr);
 col[ptr]=color.r*(base.color?base.color.getX(k):1);col[ptr+1]=color.g*(base.color?base.color.getY(k):1);col[ptr+2]=color.b*(base.color?base.color.getZ(k):1);
 uv[(j*np+k)*2]=base.uv.getX(k);uv[(j*np+k)*2+1]=base.uv.getY(k)
 }
 for(let k=0;k<idx.length;k++)ix[j*idx.length+k]=j*np+idx[k]
 }
 for(let [a,data,size]of [['position',pos,3],['normal',nor,3],['color',col,3],['uv',uv,2]])geo.setAttribute(a,new T.BufferAttribute(data,size));
 geo.setIndex(new T.BufferAttribute(ix,1));
 let mtl=obj.material.clone();mtl.vertexColors=true;
 if(mtl.isMeshLambertMaterial)mtl=new T.MeshStandardMaterial({map:mtl.map,alphaTest:.43,side:T.DoubleSide,vertexColors:true});
 mesh(parent,obj.name,geo,mtl)
 }}
 function clone(src,dst){for(let obj of src.children){
 if(/soft contact|individual maple|Light pools|ambient contact/i.test(obj.name))continue;
 if(!obj.visible||obj.isPoints||obj.isLine||obj.isSprite)continue;
 if(obj.isInstancedMesh){bake(obj,dst);continue}
 let c=obj.clone(false);dst.add(c);if(obj.children.length)clone(obj,c)
 }}
 lm.update(2,.04);people?.update(2,.04);air?.update(2,.04);branches.woods.visible=false;for(let m of branches.original)m.visible=true;
 for(let o of [land,blocks,detail,civic,flora,street])clone(o,group(o.name,out));
 // glTF caps vertex reflectance at 1. Bake measured brightness into the sRGB albedo.
 let seen=new Set;
 out.traverse(o=>{
  if(!o.isMesh)return;
  let attr=o.geometry.attributes.color;if(!attr||seen.has(attr))return;seen.add(attr);
  let a=attr.array,factor=1;
  for(let i=0;i<a.length;i++)if(a[i]>factor)factor=a[i];
  if(factor===1)return;
  if(o.material.map&&attr.itemSize===3&&/Precast panels|Roof membrane|Brick bond/.test(o.material.name)){
   const mt=o.material=o.material.clone(),src=mt.map,im=src.image;
   const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;
   const ct=cv.getContext('2d');ct.filter='brightness('+Math.pow(factor,1/2.2)+')';ct.drawImage(im,0,0);
   let tex=mt.map=new T.CanvasTexture(cv);
   tex.colorSpace=src.colorSpace;tex.repeat.copy(src.repeat);tex.wrapS=src.wrapS;tex.wrapT=src.wrapT;
   for(let i=0;i<a.length;i++)a[i]/=factor;
  }else for(let i=0;i<a.length;i++)a[i]=Math.max(0,Math.min(1,a[i]))
 });
 let total=0;out.traverse(o=>{if(o.isMesh)total+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});console.log('Export triangles',total);

 const {json,buffers}=await new Converter().parseAsync(out,{binary:true,onlyVisible:true,maxTextureSize:5760,trs:true});
 if(!buffers||buffers.length!==json.bufferViews.length)throw Error("Streaming GLB writer mismatch");
 for(let x of json.accessors)if([...(x.min||[]),...(x.max||[])].some(v=>!Number.isFinite(v)))throw Error('Non-finite GLB accessor');
 window.glbDocument=json;window.glbBuffers=buffers;window.currentOffset=0;
 let size=0;window.bufferOffsets=buffers.map(b=>{let x=size;size+=b.byteLength;return x});
 console.log("Payload",size,buffers.length,json.images.length)
 });
 return require('./glb-stream.cjs')(p);
}
