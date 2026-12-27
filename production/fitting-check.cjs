// Compare identical live camera poses with both paths in the same draw loop.
const fs=require('fs'),path=require('path'),run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const mobile=!!process.env.MOBILE;
 const p=await b.newPage({viewport:mobile?{width:394,height:816}:{width:1216,height:722},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||/INVALID_(VALUE|OPERATION)|FRAMEBUFFER_INCOMPLETE/.test(m.text()))errors.push(m.text().slice(0,180))});
 // Keep the old meshes around only in this test page.
 await p.route('**/hd-light.js*',async route=>{
   const r=await route.fetch(),js=await r.text();
   const capture='o.parent.add(batch);o.removeFromParent();o.dispose()';
   if(!js.includes(capture))throw Error('Missing cell implementation');
   await route.fulfill({response:r,body:js.replace(capture,'o.parent.add(batch);o.visible=false;(D.compareSets??=[]).push([o,batch])')})
 });
 await p.goto(base+'hd.html?walk=1&lang=en&wild=16874023#roth-pond');
 await p.waitForFunction(()=>window.ready&&D.deer?.loaded,null,{timeout:150000});
 const sets=await p.evaluate(()=>{
   const groups=D.compareSets;
   for(const [a,b] of groups){
     const ordered=o=>Array.from({length:o.count},(_,i)=>[
       ...o.instanceMatrix.array.subarray(i*16,i*16+16),...(o.instanceColor?.array.subarray(i*3,i*3+3)||[])
     ].join(','));
     const src=new Set(ordered(a));
     for(const copy of b.children)if(ordered(copy).some(key=>!src.has(key)))throw Error('Changed transform or colour in '+a.name)
   }
   return D.fittingTiles
 });
 console.log(sets);
 const places=JSON.parse(fs.readFileSync('docs/tour/places.json'));
 const selected=['west-campus','east-walk','roth-pond','reading-break','wang-center','melville','steps','fountain'];
 const all=await p.evaluate(()=>campusSeats.list.map(v=>campusSeats.locationOf(D,v)));
 const poses=[...all,...places.filter(o=>process.env.ALL||selected.includes(o.id))];
 const rows=[];
 for(const v of poses){
   const result=await p.evaluate(({eye,aim,fov,id})=>{
     const gl=renderer.getContext(),w=canvas3.width,h=canvas3.height,n=w*h*4;
     pose(eye,aim,fov||56);camera.near=.06;camera.updateProjectionMatrix();shadows(eye[0],eye[2],55);
     const orig=renderer.renderBufferDirect;
     let counter;
     renderer.renderBufferDirect=function(c,s,g,m,o,group){
       if(/^(?:(?:Architectural metal|Luminaires|Stone and concrete|Gallery • (?:dark aluminium|shadowed reveals|anodized silver)) × |Melville • sculpted keycaps|Staller • (?:house seats|hinged pads) • )/.test(o.name)&&o.isInstancedMesh){
         const key=c===camera?'main':c===sun.shadow.camera?'shadow':'reflection';
         counter[key]+=o.count*(g.index?.count||g.attributes.position.count)/3;counter.calls++
       }
       return orig.apply(this,arguments)
     };
     const drawSet=enable=>{
       counter={calls:0,main:0,shadow:0,reflection:0};
       for(let [a,b] of D.compareSets){a.visible=!enable;b.visible=enable}
       displayView.invalidate();draw(6.3);
       const pixels=new Uint8Array(n);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       return {pixels,stats:counter}
     };
     try{
       drawSet(false);drawSet(false);
       const a=drawSet(false),b=drawSet(true),c=drawSet(false);
       let drift=0,peak=0,bad=0,delta=0;
       for(let i=0;i<n;i++){
         const err=Math.abs(a.pixels[i]-b.pixels[i]),noise=Math.abs(a.pixels[i]-c.pixels[i]);
         drift=Math.max(drift,noise);delta+=err;peak=Math.max(peak,err);if(err>8&&err>noise+4)bad++
       }
       return {id,old:a.stats,new:b.stats,peak,drift,mae:delta/(w*h*3),bad,gl:gl.getError()}
     }finally{
       renderer.renderBufferDirect=orig;
       for(let [a,b] of D.compareSets){a.visible=false;b.visible=true}
     }
   },v);
   if(result.gl||result.bad)console.log(result.id,result.gl,result.bad,result.peak,result.drift);
   if(result.gl||result.bad>0)errors.push(result.id+' mismatch '+result.bad);
   rows.push(result)
 }
 fs.writeFileSync(path.join(out,'fittings.json'),JSON.stringify({sets,rows},null,1));
 const total=k=>rows.reduce((s,r)=>s+r[k].main+r[k].shadow+r[k].reflection,0);
 console.log(rows.length,total('old'),total('new'),Math.max(...rows.map(r=>r.peak)));
 if(errors.length)throw Error(errors.slice(0,4).join(', '));
 await p.close()
}).catch(e=>{console.error(e.message);process.exitCode=1})
