// Use the warm exposure as the high-frequency layer. The other six frames
// are encoded as RGB log gains so the same detailed grass, window mullions
// and branch coverage survive a lighting change. The dome is drawn live.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||'docs/tour/lawn');
const alt=['day','four','late','rose','blue','dusk'],faces=[0,1,2,3,5];
const cell=Number(process.env.CELL||512),tile=Number(process.env.TILE||448);
const gainQuality=Number(process.env.GQ||88);
const join=(buffers,side,channels)=>sharp({create:{width:3*side,height:2*side,channels,background:{r:128,g:128,b:128,alpha:0}}})
 .composite(buffers.map(([i,input])=>({input,raw:{width:side,height:side,channels},left:i%3*side,top:Math.floor(i/3)*side})));
const save=(pic,fn,quality)=>pic.webp({effort:5,quality,alphaQuality:96,smartSubsample:true}).toFile(path.join(out,fn+'.webp'));
async function bake(){
 fs.mkdirSync(out,{recursive:true});
 const atlas=[],sheets=[],box={};
 const normals=JSON.parse(fs.readFileSync(path.join(root,'normals.json'),'utf8'));
 if(normals.length!==2)throw Error('Check the reading room / theatre axes');
 let W=0,H=0;
 await save(sharp(path.join(root,'high-haze.png')),'veil',82);
 for(const i of faces){
   // Solve the foreground in display space using the measured background
   // transmission. Opaque surfaces keep the exact graded reference, even
   // under alpha-tested foliage. Store the sky nowhere in the opaque pass.
   const size=2048,mask=await sharp(path.join(root,'coverage-'+i+'.png')).extractChannel(0).raw().toBuffer();
   if(mask.length!==size*size)throw Error('Requires full-sized passes');
   const read=(key,ext)=>sharp(path.join(root,key+'-'+i+'-'+ext+'.png')).removeAlpha().raw().toBuffer();
   // Measure the angular window response independently of the baked
   // foreground. Pack tight strips at source resolution to retain mullions.
   const [dark,lit]=await Promise.all([read('warm','black'),read('warm','unit')]);
   const coeff=Buffer.alloc(dark.length);
   for(let k=2;k<coeff.length;k+=3)coeff[k]=128;
   let left=size,top=size,right=-1,bottom=-1;
   for(let k=0;k<size*size;k++){
     const j=3*k,r=lit[j]-dark[j],g=lit[j+1]-dark[j+1];
     if(Math.max(r,g)<6)continue;
     const x=k%size,y=Math.floor(k/size);
     left=Math.min(left,x);top=Math.min(top,y);
     right=Math.max(right,x);bottom=Math.max(bottom,y);
     coeff[j+(g>r?1:0)]=2*Math.round(Math.max(r,g)/2)
   }
   const layer=async key=>{
     const [src,sky]=await Promise.all([read(key,'quiet'),read(key,'sky')]);
     const rgba=Buffer.alloc(size*size*4);
     for(let pix=0;pix<mask.length;pix++){
       const a=mask[pix],j=3*pix,b=4*pix;
       if(!a)continue;
       for(let c=0;c<3;c++){
         const v=src[j+c],s=sky[j+c];
         rgba[b+c]=a===255?v:Math.round(Math.min(255,Math.max(0,s+255*(v-s)/a)))
       }
       rgba[b+3]=a
     }
     return sharp(rgba,{raw:{width:size,height:size,channels:4}})
   };
   const src=await layer('warm');
   const buffer=(img,r)=>img.clone().resize(r,r,{kernel:'lanczos3'}).ensureAlpha().raw().toBuffer();
   const base=await buffer(src,tile),list=[];
   for(const [k,t] of alt.entries()){
     const q=await buffer(await layer(t),tile),diff=Buffer.alloc(tile*tile*3);
     for(let pix=0;pix<tile*tile;pix++){
       const j=4*pix,solid=Math.min(1,base[j+3]/42,q[j+3]/42);
       for(let c=0;c<3;c++){
         const code=128+solid*64*Math.log2((q[j+c]+21)/(base[j+c]+21));
         diff[3*pix+c]=Math.max(0,Math.min(255,Math.round(code)))
       }
     }
     list.push([k,diff])
   }
   if(right>=0){
     // At dusk the glow from a reading room can change by several
     // stops across a two-pixel mullion. A single signed high-frequency
     // correction in B stops the coarse RGB gains bleeding across it.
     const warm=await read('warm','quiet'),dusk=await read('dusk','quiet'),gain=list[5][1];
     const site=(x,y,c)=>gain[3*(Math.min(tile-1,Math.max(0,y))*tile+Math.min(tile-1,Math.max(0,x)))+c];
     const mix=(a,b,t)=>a+(b-a)*t;
     for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
       const j=3*(x+y*size),u=(x+.5)*tile/size-.5,v=(y+.5)*tile/size-.5;
       const X=Math.floor(u),Y=Math.floor(v);
       let delta=0;
       for(let c=0;c<3;c++){
         const top=mix(site(X,Y,c),site(X+1,Y,c),u-X);
         const bottom=mix(site(X,Y+1,c),site(X+1,Y+1,c),u-X);
         const c0=(warm[j+c]+21)*Math.pow(2,(mix(top,bottom,v-Y)-128)/64)-21;
         delta+=(dusk[j+c]-c0)*[.31,.54,.15][c]
       }
       if(mask[j/3]===255&&Math.abs(delta)>8){
         const value=Math.max(-126,Math.min(126,Math.round(delta*.98)));
         coeff[j+2]=128+Math.round(value/2)*2
       }
     }
     const width=right-left+1,height=bottom-top+1;
     const input=await sharp(coeff,{raw:{width:size,height:size,channels:3}})
        .extract({left,top,width,height}).png().toBuffer();
     sheets.push({input,left:0,top:H+2});box[i]=[left,top,width,height,H+2];
     W=Math.max(W,width);H+=height+4
   }
   const g=await save(join(list,tile,3),'g'+i,gainQuality);
   atlas.push([i,await buffer(src,cell)]);
   const v=process.env.ONLY_GAIN?{size:0}:await save(src,'view'+i,89);
   console.log(i,g.size,v.size)
 }
 const mirror=await sharp({create:{width:W,height:H,channels:3,background:'#000080'}})
   .composite(sheets).webp({lossless:true,effort:5}).toFile(path.join(out,'glass.webp'));
 fs.writeFileSync(path.join(out,'glass.json'),JSON.stringify({normals,box})+'\n');
 console.log('glass transfer',mirror.width,mirror.height,mirror.size);
 const sheet=await save(join(atlas,cell,4),'lawn',84);
 console.log('initial',sheet.size)
}
bake().catch(e=>{console.error(e);process.exitCode=1})
