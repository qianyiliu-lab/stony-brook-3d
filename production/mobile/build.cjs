'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {objects,rooms,env,functions,actors,read,put,pack,original,root,mb}=require('./source.cjs');
const readScript=n=>fs.readFileSync('docs/tour/'+n+'.js','utf8');
const lines=(i,a,b)=>original(i).replaceAll('\r','').split('\n').slice(a-1,b).join('\n');
const block=(s,a,b)=>s.replaceAll('\r','').split('\n').slice(a-1,b).join('\n');
const nav=read('nav'),tiles=read('tiles'),maps=read('maps'),sky=read('sky');
function streets(){
 const {ground,relief,...site}=env;
 const file=pack();
 const lanes=zlib.gunzipSync(fs.readFileSync('docs/tour/lanes.dat'));
 const busLanes=[file.add(lanes),lanes.length];
 const groundBase=[file.add(Float32Array.from(ground)),ground.length];
 const grids=relief.map(row=>{
   const buf=Buffer.from(row[6],'base64');
   return [...row.slice(0,6),file.add(buf),buf.length/2]
 });
 const all=zlib.gunzipSync(fs.readFileSync(path.join(root,nav.name))),n=all.readUInt32LE(),base=4+4*Math.ceil(n/4);
 const yard=JSON.parse(all.toString('utf8',4,n+4));
 const yards=[];
 for(const [x,z,offset]of yard.records){
    const data=new Int16Array(all.buffer,all.byteOffset+base+offset,40000);
    const runs=[];
    for(let i=0,last=null;i<data.length;i++)if(data[i]!==last){last=data[i];runs.push(i,last)}
    yards.push([x,z,file.add(Uint16Array.from(runs)),runs.length])
 }
 const interior=rooms.map(r=>{
   const {floor,root,lights,...rest}=r;
   const lamps=lights.map(k=>{
     const q=objects[k];
     return {...q.light,p:q.matrix.slice(12,15)}
   });
   return {...rest,lamps}
 });
 // Positions and flags are sufficient for deciding whether a seat is occupied.
 const residents=actors.map(({id,sit,path,avatar,host,phone,root,scale})=>({id,sit,path,avatar,host,phone,scale}));
 const data=file.encode({...site,busLanes,groundBase,grids,interior,yards,residents,curbs:nav.curb,
    interiorPeople:nav.people,gallery:nav.gallery,tiles:tiles.info,...maps,...sky});
 console.log('Data',mb(data.transfer),'MiB',mb(data.bytes),'MiB decoded');
 return data
}
function design(){
 const walkFloor=id=>rooms.find(r=>r.id===id).floor;
 const fns=[
   '// Generated from the public walk archive by production/mobile/build.cjs.',
   "'use strict';",
   'const D=window.phoneHD.data;',
   lines(2,1,25).replace(/const bytes=Uint8Array\.from\(atob[\s\S]+?x=>x\*\.001\);/,'const vals=txt;'),
   '  D.layers=layers;',lines(2,72,158),
   lines(3,1,34),'const opal={};',original(4),
   lines(7,1,155).replace('D.interiorPeople=[]','D.interiorPeople??=[]'),
   original(70),original(71),
   'function phoneFloor(room){',
   'const {abs,PI,min,max,floor:down}=Math,clip=(n,a=0,b=1)=>clamp(n,a,b);',
   'const ground=(u,v)=>D.g(...room.world(u,v));',
   "if(room.id==='wang'){",
   lines(27,5,5),lines(27,380,381),lines(27,404,411),lines(27,1348,1348),
   lines(27,1447,1447),lines(27,1774,1774),
   'return '+walkFloor('wang')+'}',
   "if(room.id==='admin'){",
   'const W=-.112,N=-3.414,top=-37.215,end=-39.038,threshold=-4.221,stairs0=2.302,stairs1=9.182,num=21;',
   'return '+walkFloor('admin')+'}',
   "if(room.id==='sac'){",
   lines(56,11,13),lines(56,16,17),'const portals=[];',
   'function doorway(u,v,a,w,depth,y,slot,length){',
   'const ct=cos(a),st=sin(a),at=(du,h,dv)=>[u+ct*du-st*dv,h,v+st*du+ct*dv];',
   lines(56,108,111),'}',
   lines(56,134,138),lines(56,150,152),
   'return '+walkFloor('sac')+'}',
   "if(room.id==='theatre'){",
   lines(12,13,14),lines(12,36,40),lines(12,50,50),
   'return '+walkFloor('theatre')+'}',
   "if(room.id==='library'){",
   'const {X,Y,Z}=D.door,inRoom=D.door.inRoom='+env.door.contains+';',
   'const {run,end,mezz,phases,stairX}=D.gallery,base=.48,H=base,M=mezz,left=stairX-1.327,right=stairX+1.327;',
   lines(10,5,7),lines(10,126,126),lines(10,458,469),'const annex={at};',
   block(readScript('melville'),536,548),'const previous=floorAt;return '+walkFloor('library')+'}',
   'throw Error(room.id)}',
   'function localHeights(){const C=cos(.159),S=sin(.159),ca=cos(.157),sa=sin(.157),abs=Math.abs;',
   'D.gardenFloor='+functions.gardenFloor+';',
   'D.garageBarrier='+functions.garageBarrier+';}',
   ''
 ];
 const src=fns.join('\n').replaceAll('\r','');
 new (require('node:vm').Script)(src,{filename:'generated-campus.js'});
 return put(Buffer.from(src),'js')
}
const core=design(),manifest={core,site:streets()};
for(const n of ['garden','cast','birds','auxiliary'])manifest[n]=read(n);
const src='// Generated from the same metres, surfaces and room graph as the desktop walk.\nwindow.mobileCatalogue='+JSON.stringify(manifest)+';\n';
fs.writeFileSync('docs/tour/mobile/catalogue.js',src);
