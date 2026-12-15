// Headless geometry test. Ignore all texture painting but run the same JS.
'use strict';
const T=require('../three.min.js'),fs=require('fs'),path=require('path');
const D={captureEast:true},q=new T.Group();
global.document={createElement:()=>({getContext(){return {
  getImageData:(x,y,w,h)=>({data:new Uint8Array(w*h*4)}),putImageData(){},fillRect(){},
  createLinearGradient:()=>({addColorStop(){}})
}}})};
const build=Function(fs.readFileSync(path.join(__dirname,'skyline.js'),'utf8')+';return addEastSilhouette')();
const sky=build(T,q,D);
let coords=[],normals=[],bands=[],num=0,v=0,bad=0,long=0;
for(const o of sky.children){
 let g=o.geometry;
 coords.push(Buffer.from(g.attributes.position.array.buffer));normals.push(Buffer.from(g.attributes.normal.array.buffer));
 if(!Number.isFinite(g.boundingSphere.radius))throw Error(o.name);
 num+=g.index.count/3;v+=g.attributes.position.count;
 const triangles=new Float32Array(g.index.count*3);
 const P=g.attributes.position,points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 for(let i=0;i<g.index.count;i+=3){
   for(let j=0;j<3;j++){
      const idx=g.index.getX(i+j);
      if(idx>=P.count)throw Error(o.name);
      points[j].fromBufferAttribute(P,idx).toArray(triangles,(i+j)*3)
   }
   if(new T.Triangle(...points).getArea()<1e-9)bad++;
 }
 bands.push(Buffer.from(triangles.buffer));
}
if(bad)throw Error('Degenerate '+bad);
fs.mkdirSync(path.join(__dirname,'check'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'check','high.bin'),Buffer.concat(bands));
fs.writeFileSync(path.join(__dirname,'check','skin.json'),JSON.stringify(D.eastSkinWitness));
fs.writeFileSync(path.join(__dirname,'check','vertices.bin'),Buffer.concat(coords.concat(normals)));
console.log({triangles:num,vertices:v,groups:sky.children.length,bounds:new T.Box3().setFromObject(q)});
