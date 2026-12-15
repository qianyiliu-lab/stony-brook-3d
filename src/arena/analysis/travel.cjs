/* Low-memory walk solver during full campus renders.
 * This stage skips pixel generation. Use arena/check.cjs for actual textures.
 */
'use strict';
const T=require('../../three.min.js'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(f,'utf8'),D=JSON.parse(read('campus.json'));
const source=process.argv[2]||'arena/analysis/candidate.js';
const noop=()=>{};
const pixels=new Uint8ClampedArray(1792*2944*4);pixels.fill(255);
function canvas(){
   const grad=()=>({addColorStop:noop}),img=()=>({data:pixels});
   const c=new Proxy({createImageData:img,getImageData:img,createLinearGradient:grad,
      createRadialGradient:grad,measureText:()=>({width:70,actualBoundingBoxAscent:70,actualBoundingBoxDescent:2})},
      {get:(obj,key)=>obj[key]??noop});
   return {getContext:()=>c}
}
const before={room:{solid:()=>true},id:'existing'};
D.rooms={at:(x,z,y)=>y===878?before:null};
const world=read('world.js');
const check=read('arena/check.cjs');
const walk=check.slice(check.indexOf('const q=campusWalk(D)'),check.indexOf('    fs.writeFileSync(path.join(work,\'paths.json\')')).split('\n    });')[0];
const create=new Function('D','THREE','T','document',[
   read('relief/grade.js'),world.slice(world.indexOf('function inside'),world.indexOf('const scene=')),
   read('explore.js'),read(source),
   'const venue=addStadium(T,new T.Group(),D);venue.updateMatrixWorld(true);',
   'const result=(()=>{',walk,'})();return {venue,result}'].join('\n'));
const {venue,result}=create(D,T,T,{createElement:canvas});
if(D.rooms.at(-109,-431,878)!==before)throw Error('existing room displaced');
const dest=path.join(__dirname,'travel');
fs.mkdirSync(dest,{recursive:true});
const file=fs.openSync(path.join(dest,'triangles.bin'),'w'),ranges=[];
for(let o of venue.children){
   const p=o.geometry.attributes.position.array,i=o.geometry.index.array,out=new Float32Array(i.length*3);
   for(let j=0;j<i.length;j++){
      const k=i[j]*3;out[3*j]=p[k];out[3*j+1]=p[k+1];out[3*j+2]=p[k+2]
   }
   fs.writeSync(file,Buffer.from(out.buffer));ranges.push([o.name,i.length/3])
}
fs.closeSync(file);
fs.writeFileSync(path.join(dest,'ranges.json'),JSON.stringify(ranges));
fs.writeFileSync(path.join(dest,'paths.json'),JSON.stringify(result.segments));
delete result.segments;
fs.writeFileSync(path.join(dest,'walk.json'),JSON.stringify(result,null,2));
const bad=result.pathLog.filter(o=>o.blocked||o.error>.04||o.indoor||o.maxStep>.29);
const misses=result.routes.filter(o=>o.blocked||o.error>.04);
const triangles=venue.children.reduce((n,o)=>n+o.geometry.index.count/3,0);
console.log({triangles,paths:result.pathLog.length,failed:bad.length,misses,mem:Math.round(process.memoryUsage().rss/1048576)});
console.log(JSON.stringify(bad));
