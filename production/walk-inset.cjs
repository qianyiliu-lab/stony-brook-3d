// Regenerate the 440 by 362 campus inset with the same Canvas 2D crop as the walk.
// From the repository root run node production/walk-inset.cjs edition
const fs=require('node:fs'),z=require('node:zlib'),path=require('path'),crypto=require('crypto');
const html=fs.readFileSync('docs/hd.html','utf8'),chunks=JSON.parse(html.match(/const entries=(.+?), sizes=/)[1]),idx=JSON.parse(html.match(/const sizesJs=(.+?);/)[1]);
const input=Buffer.concat(chunks.map(([p,l,h])=>fs.readFileSync('docs/'+p)));
const raw=z.gunzipSync(input);
const scripts=idx.map(([a,b])=>raw.subarray(a,b));

const run=require('./browser.cjs');
const s=scripts[1].toString(),k=s.indexOf("D.survey='")+10,uri=s.slice(k,s.indexOf("'",k)),R=JSON.parse(s.slice(s.indexOf('{"R":'),s.indexOf(',"ground":'))+'}').R;
if(!uri.startsWith('data:image/png;base64,')||R!==1440)throw Error('R or src wrong '+uri.slice(0,50));
run(async({b,base,out})=>{
const p=await b.newPage({viewport:{width:880,height:720}});
const t=await p.evaluate(async({uri,R})=>{
 const img=new Image();img.src=uri;await img.decode();
 const a=document.createElement('canvas');a.width=440;a.height=362;
 const c=a.getContext('2d');c.fillStyle='#132531';c.fillRect(0,0,440,362);
 c.drawImage(img,(R-1260)*img.width/2880,(R-1140)*img.height/2880,2580*img.width/2880,2123*img.height/2880,0,0,440,362);
 const src=a.toDataURL('image/png'),im=new Image();im.src=src;await im.decode();
 const d=document.createElement('canvas');d.width=440;d.height=362;
 const v=d.getContext('2d');v.fillStyle='#132531';v.fillRect(0,0,440,362);
 v.drawImage(im,0,0);
 const orig=c.getImageData(0,0,440,362).data,next=v.getImageData(0,0,440,362).data;
 return {src,bad:orig.reduce((n,a,i)=>n+(a!==next[i]),0),R,srcDim:[img.width,img.height]};
},{uri,R});
const data=Buffer.from(t.src.split(',')[1],'base64');delete t.src;
if(t.bad)throw Error('Pixel mismatch');
fs.writeFileSync(path.join(out,'campus-inset.png'),data);
console.log(t,data.byteLength,crypto.createHash('sha256').update(data).digest('hex'));
}).catch(e=>{console.error(e);process.exitCode=1});
