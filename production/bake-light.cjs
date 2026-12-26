// Bake the original window reflections with all four source cameras per
// venue. Keep GL row order for the same assembly code used by live captures.
// Store the campus environment as exact compressed RGBA half-floats.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),sharp=require('sharp'),run=require('./browser.cjs');
function manifest(out){
 const names=['env.bin'];
 for(let i=0;i<16;i++)names.push('ref-'+i+'.webp','small-'+i+'.webp');
 const map={};
 for(const file of names){
   const bytes=fs.readFileSync(path.join(out,file));
   map[file]=[bytes.length,require('node:crypto').createHash('sha256').update(bytes).digest('hex')]
 }
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(map)+'\n')
}
run(async({b,base,out,errors})=>{
 const w=1440;
 const p=await b.newPage({viewport:{width:w,height:900},deviceScaleFactor:1});
 await p.addInitScript(()=>{
   window.grabs=[];
   window.timing=phase=>{
     if(phase==='materials'){
       const old=renderer.readRenderTargetPixels;
       renderer.readRenderTargetPixels=function(o,x,y,w,h,array,...rest){
         const result=old.apply(this,arguments);
         grabs.push({w,h,type:array.constructor.name,buf:array.slice()});
         return result
       }
     }
   }
 });
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.goto(base+'hd.html?render&lang=en&probe');
 await p.waitForFunction(()=>window.ready,null,{timeout:150000});
 const meta=await p.evaluate(()=>{
   let tex;
   const probes=new Map();
   scene.traverse(o=>{const m=o.material;
     if(m?.envMap?.isCubeTexture&&m.envMap.isRenderTargetTexture)probes.set(m.envMap,1+(probes.get(m.envMap)||0));
   });
   tex=[...probes.keys()].sort((a,b)=>probes.get(b)-probes.get(a))[0];
   console.log('environment probes',...[...probes.values()]);
   const pm=new T.PMREMGenerator(renderer);
   const dst=pm.fromCubemap(tex);pm.dispose();
   const data=new Uint16Array(dst.width*dst.height*4);
   renderer.readRenderTargetPixels(dst,0,0,dst.width,dst.height,data);
   dst.dispose();
   window.hdr={width:dst.width,height:dst.height,data:new Uint8Array(data.buffer)};
   window.getData=(arr)=>{
     const chunk=24576;let b='';
     for(let start=0;start<arr.length;start+=chunk)b+=btoa(String.fromCharCode(...arr.subarray(start,start+chunk)));
     return b
   };
   return {grabs:grabs.map(({w,h,type})=>[w,h,type]),e:[hdr.width,hdr.height,tex.name,tex.type,probes.get(tex)]}
 });
 if(meta.grabs.length!==17||meta.e[0]!==768||meta.e[1]!==1024||meta.e[4]<8)throw Error('Unexpected reflection layout');
 console.log('size',meta.grabs.length,JSON.stringify(meta.e),JSON.stringify(meta.grabs.map(([w,h])=>w+'x'+h)));
 if(errors.length)throw Error(errors.join(' '));
 const env=Buffer.from(await p.evaluate(()=>getData(hdr.data)),'base64');
 if(!env.some(Boolean)||env.length!==768*1024*8)throw Error('Invalid reflection texture');
 // NaNs in one face propagate to many lower levels of the PMREM atlas.
 // Reject any invalid binary16 component before packaging or publishing it.
 for(let k=0;k<env.length;k+=2)if((env.readUInt16LE(k)&0x7c00)===0x7c00)
   throw Error('Non-finite glass environment at texel '+Math.floor(k/8));
 const packed=zlib.gzipSync(env,{level:9});fs.writeFileSync(path.join(out,'env.bin'),packed);
 let bytes=packed.length;console.log('env',bytes);
 for(const [i,[w,h,type]] of meta.grabs.entries()){
   if(i===16)break;
   if(type!=='Uint8Array'||w!==[1536,832,736,624][Math.floor(i/4)]||h!==(i<4?960:w))throw Error('Unexpected face '+i);
   let data=Buffer.from(await p.evaluate(i=>getData(grabs[i].buf),i),'base64');
   const web=await sharp(data,{raw:{width:w,height:h,channels:4}}).removeAlpha().webp({lossless:true,effort:5}).toBuffer();
   fs.writeFileSync(path.join(out,'ref-'+i+'.webp'),web);
   const small=[672,384,352,320][i>>2];
   const mobile=await sharp(web).resize({width:small,kernel:'lanczos3'}).webp({lossless:true,effort:5}).toBuffer();
   fs.writeFileSync(path.join(out,'small-'+i+'.webp'),mobile);
   bytes+=web.length
 }
 manifest(out);
 console.log('Desktop reflection bytes',bytes);
 await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
