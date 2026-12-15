/** V2 scene unit. Arrive only after all the campus dependencies are ready.
 *  node capture.cjs unit tests dusk landscape 1152 2 survey:0,119 spire:0,50
 *  node capture.cjs unit print long01 landscape 3840 auto survey
 *  node capture.cjs unit print short01 portrait 1080 auto survey
 * A clip is usable after both the FFV1 stream and frame ledger close cleanly.
 */
const fs=require('fs'), {once}=require('events'), {spawn}=require('child_process'),path=require('path');
const folder=path.resolve(__dirname,'web');
const bs=path.resolve('.tools/imageio_ffmpeg/binaries');
const ff=path.join(bs,fs.readdirSync(bs).find(k=>k.endsWith('.exe')));
const clock=()=>Date.now()*.001;
function specs(val,n){
 if(!val)return Array.from({length:n},(_,j)=>j);
 const chosen=val.split(',').flatMap(v=>{
    if(!v.includes('-'))return [+v];
    let [a,b]=v.split('-').map(Number);return Array.from({length:1+b-a},(_,i)=>i+a);
 });
 for(let id of chosen)if(!Number.isInteger(id)||id<0||id>=n)throw Error('Invalid clip length or index '+id+'/'+n);
 return chosen;
}
async function move(p,name,data){
 const file=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
 await p.evaluate(([n,len])=>{window.filmParts[n]=new Uint8Array(len)},[name,file.byteLength]);
 for(let i=0;i<data.length;i+=2077152){
   const a=Buffer.from(file.buffer,file.byteOffset+i,Math.min(2077152,file.byteLength-i));
   await p.evaluate(([n,j,b])=>filmParts[n].set(Uint8Array.fromBase64(b),j),[name,i,a.toString('base64')]);
 }
}
function save(dir,name,records){
 let file=path.join(dir,name+'.json');
 fs.writeFileSync(file+'.pending',JSON.stringify(records,null,1));
 fs.renameSync(file+'.pending',file);
}
module.exports=async function(p,args){
 const [task,group,orientation,width,rays,...list]=args;
 if(!['landscape','portrait'].includes(orientation)||!['tests','print','proof','redo'].includes(task)||
    !/^[A-Za-z0-9_-]+$/.test(group)||!list.length)throw Error('Expected task, group, orientation, width, rays, shot list');
 const portrait=orientation==='portrait',w=Number(width),h=Math.round(w*(portrait?16/9:9/16));
 const dest=path.join(folder,group);
 fs.mkdirSync(dest,{recursive:true});
 const size=[w,h],K=rays==='auto'?0:+rays;
 const chart=JSON.parse(fs.readFileSync('picture/grades/AgX.json'));
 await p.addScriptTag({path:'picture/moves.js'});await p.addScriptTag({path:'picture/lens.js'});
 await p.evaluate(dim=>{window.filmParts={dimension:dim}},chart.grid);
 await move(p,'curve',fs.readFileSync('picture/grades/AgX.bin'));
 if(list.some(a=>/^(returns|traces|survey|ground|relief|blocks)(:|$)/.test(a))){
    await p.addScriptTag({path:'picture/section.js'});
    await p.addScriptTag({path:'picture/survey.js'});
    await move(p,'las',fs.readFileSync('lidar/returns.bin'));
    await p.evaluate(d=>filmParts.relief=d,JSON.parse(fs.readFileSync('relief/profile.json')));
 }
 const inventory=await p.evaluate(unit=>{
    window.unitCam=photography(filmParts,unit);unitCam.init();
    return unitCam.inventory();
 },{size,task,group});
 console.log('Camera',task,dest,w,h,K,'lenses',Object.keys(inventory).length);
 let warm=false;
 for(let request of list){
   let [name,spec]=request.split(':'),n=inventory[name];
   if(!n)throw Error('Unknown camera '+name);
   const ids=specs(spec,n),records=[];
   const movie=task==='print'||task==='redo',key=path.join(dest,name);
   let stream,pipeExit,start=clock();
   if(movie){
     if(ids[0]!==0||ids.some((id,j)=>id!==j))throw Error('Movie frame numbers must be consecutive and start at zero');
     if(task==='print'&&fs.existsSync(key+'.mkv')&&fs.existsSync(key+'.json')){
        let ledger=JSON.parse(fs.readFileSync(key+'.json'));
        if(ledger.length!==ids.length||ledger[0].size[0]!==w)throw Error('Source collision. Choose a new folder or explicit redo.');
        console.log('Present',name);continue;
     }
     stream=spawn(ff,['-v','error','-y','-threads','3','-framerate','24','-f','image2pipe','-vcodec','png','-i','pipe:0','-an',
             '-filter_threads','2','-vf','format=bgr0','-c:v','ffv1','-threads','4','-level','3','-coder','0','-context','0','-slices','16','-g','1',
             '-color_range','pc','-colorspace','rgb','-color_primaries','bt709','-color_trc','iec61966-2-1',key+'.pending.mkv'],
             {windowsHide:true,stdio:['pipe','ignore','inherit']});
     pipeExit=once(stream,'close');
     stream.stdin.on('error',e=>console.error('Lossless pipe',e.message));
   }
   try{
     for(let id of ids){
        const entry=await p.evaluate(async([name,id,K,raw])=>{
          const m=unitCam.frame(name,id,K);
          const blob=await new Promise(ok=>canvas3.toBlob(ok,raw?'image/png':'image/jpeg',raw?undefined:.966));
          const bytes=new Uint8Array(await blob.arrayBuffer());
          return {m,buffer:bytes.toBase64()};
        },[name,id,K,task!=='tests']);
        const buf=Buffer.from(entry.buffer,'base64');
        const obj={...entry.m,size,bytes:buf.length,clock:clock()-start};
        if(buf.length<4000)throw Error('Abnormally small frame '+buf.length);
        if(movie){
          if(stream.exitCode!==null||stream.stdin.destroyed)throw Error('Encoder stopped');
          if(!stream.stdin.write(buf))await once(stream.stdin,'drain');
        }else{
           const path=key+'_'+String(id).padStart(4,'0')+(task==='tests'?'.jpg':'.png');
           fs.writeFileSync(path,buf);
        }
        records.push(obj);
        if(!warm||!movie||records.length%10===0)console.log(name,id,'K',obj.samples,'tri',obj.triangles,'sec',obj.clock.toFixed(2),buf.length);
        warm=true;
     }
   }finally{
     if(stream)stream.stdin.end();
   }
   if(stream){
      const [status]=await pipeExit;
      if(status!==0)throw Error('FFV1 encoder '+status);
      fs.renameSync(key+'.pending.mkv',key+'.mkv');
   }
   save(dest,name,records);
   console.log('Finished',name,records.length,Number(clock()-start).toFixed(1));
 }
}
