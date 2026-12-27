// Prepare the CC0 Mint doe (mesh, albedo, normals) for the walk.
// Original download and license at https://mint.gg/free-3d-models/white-tailed-doe
// Pass the downloaded static .glb as the first argument. No network calls.
// Source GLB https://cdn.mint.gg/owned-artifacts/0053dd9b79f4554d44a1cbbebf7f8a87c9059585025b1fba7076cda978d764bf
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const assert=require('node:assert/strict'),sha=require('node:crypto').createHash;
const out=process.argv[3]||'docs/tour/fauna';
const f=fs.readFileSync(process.argv[2]);
assert.equal(sha("sha256").update(f).digest("hex"),"a4db7d9c5add5097aa296b566bea6a1fec47b1676bd4ce71aaa305150c0e3838","Unrecognized source");
const end=20+f.readUInt32LE(12),g=JSON.parse(f.slice(20,end));
const data=i=>{const a=g.bufferViews[i],start=end+8+(a.byteOffset||0);return f.subarray(start,start+a.byteLength)};
const attr=(i,Type=Float32Array)=>{const a=data(i);return new Type(a.buffer,a.byteOffset,a.length/Type.BYTES_PER_ELEMENT)};
const p=attr(0),n=attr(1),uv=attr(2),ix=attr(3,Uint32Array);
const V=p.length/3,I=ix.length;
assert(V<65536&&ix.every(i=>i<V)&&p.every(v=>Math.abs(v)<=1)&&uv.every(v=>v>=0&&v<=1));
fs.mkdirSync(out,{recursive:true});
(async()=>{
  // Fixed-width 16 byte vertices, metre-scale precision within 16 microns.
  const xyz=new Int16Array(p.length),normal=new Int16Array(n.length),st=new Uint16Array(uv.length);
  p.forEach((v,i)=>{xyz[i]=Math.round(32767*v);normal[i]=Math.round(32767*n[i])});
  uv.forEach((v,i)=>{st[i]=Math.round(65535*v)});
  const diffuse=data(4);
  const relief=await sharp(data(6)).resize(1280).webp({quality:89,smartSubsample:true}).toBuffer();
  const header=new Uint32Array([0x31425457,V,I,diffuse.length,relief.length]);
  const bundle=Buffer.concat([header,xyz,normal,st,new Uint16Array(ix)].map(a=>Buffer.from(a.buffer)).concat([diffuse,relief]));
  console.log(V,I/3,bundle.length);
  fs.writeFileSync(path.join(out,'whitetail.bin'),bundle)
})().catch(err=>{console.error(err);process.exitCode=1})
