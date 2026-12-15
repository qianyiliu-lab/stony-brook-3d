// Orthographic top raster for in-sample roof residual checks. Two coverage
// areas share the same 20 cm sample interval and 2451 by 2301 grid.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
const ctx=vm.createContext({T,D,console,facade:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()],canvas:()=>new T.Texture(),g:()=>0});
for(let file of ['fabric.js','frontage/roth.js','frontage/quads.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
const root=new T.Group();
ctx.addQuadFrontage(T,root,D);
const north=process.argv.includes('--north');
const originX=north?-416:-190,originZ=north?-353:40;
const width=2451,depth=2301,cap=new Float32Array(width*depth);
root.traverse(o=>{
 if(!o.isMesh)return;
 const v=o.geometry.attributes.position.array,F=o.geometry.index.array;
 for(let i=0;i<F.length;i+=3){
  const [a,b,c]=[F[i]*3,F[i+1]*3,F[i+2]*3];
  const y=v[a+1],Y=v[b+1],Z=v[c+1];
  if(Math.max(y,Y,Z)<(north?.321:2.99))continue;
  const x=(v[a]-originX)*5,z=(v[a+2]-originZ)*5,ux=(v[b]-v[a])*5,uz=(v[b+2]-v[a+2])*5,vx=(v[c]-v[a])*5,vz=(v[c+2]-v[a+2])*5;
  let det=ux*vz-uz*vx;
  if(Math.abs(det)<.0001)continue;
  const x0=Math.max(0,Math.floor(x+Math.min(0,ux,vx))),x1=Math.min(width-1,Math.ceil(x+Math.max(0,ux,vx)));
  const z0=Math.max(0,Math.floor(z+Math.min(0,uz,vz))),z1=Math.min(depth-1,Math.ceil(z+Math.max(0,uz,vz)));
  for(let u=x0;u<=x1;u++)for(let t=z0;t<=z1;t++){
   let U=((u-x)*vz-(t-z)*vx)/det,V=((t-z)*ux-(u-x)*uz)/det;
   if(U<-.000001||V<-.000001||U+V>1.000001)continue;
   const ix=u+t*width;
   cap[ix]=Math.max(cap[ix],y+(Y-y)*U+(Z-y)*V)
  }
 }
});
fs.writeFileSync(north?'frontage/north-check.f32':'frontage/roof-check.f32',Buffer.from(cap.buffer));
