/* Build camera LODs with the same vertex UVs, normals, colors and skin weights.
   Only run during production. Source and license of meshoptimizer in tools/. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MeshoptSimplifier} from '../tools/meshopt_simplifier.mjs';
await MeshoptSimplifier.ready;
const base=path.dirname(fileURLToPath(import.meta.url));
const folder=process.argv.includes('--staging')?path.join(base,'cache'):base;
const source=path.join(folder,'people-data.js');
const contents=fs.readFileSync(source,'utf8');
const start=contents.indexOf('window.SBU_CAST=')+'window.SBU_CAST='.length;
const cast=JSON.parse(contents.slice(start,contents.lastIndexOf(';')));
for(const row of cast.characters){
  const raw=Uint8Array.from(Buffer.from(row.data,'base64'));
  const n=row.nv,m=row.nt;let k=0;
  function slice(Type,length){const a=new Type(raw.buffer,k,length);k+=length*Type.BYTES_PER_ELEMENT;return a}
  const p=Float32Array.from(slice(Int16Array,n*3),x=>x/14000),uv=slice(Uint16Array,n*2);
  const ix=Uint32Array.from(slice(Uint16Array,m*3)),norm=slice(Int8Array,n*3),bones=slice(Uint8Array,n*4),weights=slice(Uint8Array,n*4);
  const ao=slice(Uint8Array,n),tint=slice(Uint8Array,n),features=Math.min(row.joints.length,26),channels=6+features,attr=new Float32Array(n*channels);
  for(let i=0;i<n;i++){
    const q=i*channels;
    for(let j=0;j<3;j++)attr[q+j]=norm[i*3+j]/127;
    for(let j=0;j<2;j++)attr[q+3+j]=uv[i*2+j]/65535;
    // Use a hand-specific metric for the digits, retaining all true weights in the final mesh.
    for(let j=0;j<4;j++){
      const joint=bones[i*4+j],chan=joint<24?joint:joint<29?24:25;
      if(joint<34)attr[q+5+chan]+=weights[i*4+j]/255;
      else{
        const parent=[5,11,8,14][joint-34];
        attr[q+5+parent]+=weights[i*4+j]/510;
        attr[q+6+parent]+=weights[i*4+j]/510
      }
    }
    attr[q+channels-1]=tint[i]/10;
  }
  const levels=[];
  row.lods=[];
  for(let [target,error] of [[9400,.013],[2900,.034]]){
    const [indices,deviation]=MeshoptSimplifier.simplifyWithAttributes(ix,p,3,attr,channels,
      [.002,.002,.002,.079,.079,...Array(features).fill(.022),.03],null,target*3,error,
      ['Prune','Permissive','RegularizeLight']);
    const binary=Buffer.from(Uint16Array.from(indices).buffer);
    row.lods.push(binary.toString('base64'));
    levels.push([indices.length/3,+deviation.toFixed(5)])
  }
  console.log(row.name,row.nt,levels)
}
const out=contents.slice(0,start)+JSON.stringify(cast)+';\n';
fs.writeFileSync(path.join(folder,'cast-lod.js'),out);
console.log('With levels',out.length)
