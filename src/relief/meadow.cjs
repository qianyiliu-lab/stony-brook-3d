// Identical random numbers, point distribution and ground equation in both editions.
const fs=require('fs'),vm=require('vm');
const D=JSON.parse(fs.readFileSync('campus.json','utf8'));
let ctx=vm.createContext({D,THREE:{},atob});
vm.runInContext(fs.readFileSync('relief/grade.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('relief/meadow.js','utf8'),ctx);
let sample=ctx.StallerTurf(D),vals=[];
for(let i=-4;i<=16;i++)for(let j=-17;j<=10;j++)sample.scatter(i,j,(x,y,z,a,w,h,r,g,b)=>{vals.push(x,-z,y,a,w,h,r,g,b)});
const out=new Float32Array(vals);
if(out.some(x=>!Number.isFinite(x)))throw Error('Bad turf coordinate');
fs.writeFileSync('relief/turf.bin',new Uint8Array(out.buffer));
console.log('Blender native lawn points',out.length/9)
