// Extend the existing tree-only integrity check with reproducible geometry
// hashes, vertex-attribute validation and optional before/after comparisons.
const fs=require('fs'),path=require('path'),Module=require('module');
const args=process.argv.slice(2);
const target=args.includes('--stage')?'canopy/candidate.js':args.includes('--before')?'canopy/proof/before.js':'botany.js';
const test=path.resolve(__dirname,'../woodland/checktrees.cjs');
const tag=args.find(s=>!s.startsWith('--'))||'audit';
if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw Error('Use an alphanumeric label');
const out=path.join(__dirname,'proof',tag);
fs.mkdirSync(out,{recursive:true});
const results=JSON.stringify(path.join(out,'poses.json'));
const verifySlots=String.raw`
function testSlots(tree,stats,accum){
 const paired=new Map(),counts=stats.byLOD;
 let staged=0,visible=0,base=0,extra=0;
 const rank=['near','mid','far','stand','skyline'];
 for(const item of tree.woods.children){
  if(!item.isInstancedMesh||item.userData.woodPart!=='leaf')continue;
  const [species,tier]=item.name.split(' • ')[1].split(' / ');
  const baseCount=counts[species+'/'+tier],m=item.instanceMatrix.array;
  const flags=item.geometry.attributes.sbuFade?.array;
  const stem=tree.woods.children.find(t=>t.name===item.name.replace(' / leaf',' / bole'));
  if(item.count<baseCount||item.count*16>m.length||!stem||stem.count!==baseCount)throw Error('Pool capacity on '+item.name);
  const faces=item.geometry.index.count/3;
  visible+=baseCount;
  staged+=item.count-baseCount;
  base+=baseCount*faces;
  extra+=(item.count-baseCount)*faces;
  for(let i=0;i<item.count;i++){
   const j=i*16,fade=flags?.[i]||0;
   if(i<baseCount){
    for(let k=0;k<16;k++)if(m[j+k]!==stem.instanceMatrix.array[j+k])throw Error('Stem mismatch');
    if(fade<0)throw Error('Invalid primary rank');
   }else if(fade>=0)throw Error('Invalid staged rank');
   if(!fade)continue;
   const key=species+' '+m[j+12]+' '+m[j+14]+' '+m[j];
   if(fade>0){
    if(paired.has(key))throw Error('Duplicate staged tree');
    paired.set(key,{item,i,fade,tier});
   }else{
    const match=paired.get(key);
    if(!match||rank.indexOf(tier)!==rank.indexOf(match.tier)+1||match.fade!==-fade)throw Error('No matched tier');
    for(let k=0;k<16;k++)if(m[j+k]!==match.item.instanceMatrix.array[match.i*16+k])throw Error('Staged matrix mismatch');
    for(let k=0;k<3;k++)if(item.instanceColor.array[i*3+k]!==match.item.instanceColor.array[match.i*3+k])throw Error('Staged colour mismatch');
    if(item.geometry.attributes.sbuForm.array[i]!==match.item.geometry.attributes.sbuForm.array[match.i])throw Error('Staged species mismatch');
    paired.delete(key)
   }
  }
 }
 if(paired.size||visible!==stats.active||staged!==(stats.blended||0))throw Error('Transition accounting mismatch');
 accum.poses++;accum.regular+=visible;accum.staged+=staged;
 accum.baseFaces+=base;accum.extraFaces+=extra;
}
const totals={poses:0,regular:0,staged:0,baseFaces:0,extraFaces:0};
`;
function checksum(THREE,parent,output){
 const hash=require('crypto').createHash('sha256');
 const byteSize={};let count=0,triangles=0;
 const update=a=>hash.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
 parent.traverse(o=>{
  if(!o.isInstancedMesh||o.material.name==='Autumn foliage')return;
  const p=o.geometry.attributes.position;
  const attrs=o.geometry.attributes;
  for(const [name,attr] of Object.entries(attrs)){
   if(!attr.isInstancedBufferAttribute&&attr.count!==p.count)throw Error(o.name+' attribute length '+name);
   if(!attr.array.every(Number.isFinite))throw Error(o.name+' non-finite '+name);
   if(name==='uv'&&o.userData.woodPart==='leaf'&&attr.array.some(x=>x<0||x>1))throw Error(o.name+' atlas range');
   update(attr.array);byteSize[name]=(byteSize[name]||0)+attr.array.byteLength;
  }
  update(o.geometry.index.array);update(o.instanceMatrix.array);
  if(o.instanceColor)update(o.instanceColor.array);
  hash.update(o.name+' '+o.material.name+' '+o.material.alphaTest+' '+o.count);
  triangles+=o.geometry.index.count/3;
  count++;
 });
 const report={digest:hash.digest('hex'),count,triangles,byteSize};
 require('fs').writeFileSync(output,JSON.stringify(report,null,2));
 console.log(report)
}
const original=fs.readFileSync(test,'utf8'),marker='const original=a.counts;';
if(!original.includes(marker)||!original.includes("const input='botany.js'"))throw Error('Check the baseline runner');
const program=original.replace("const input='botany.js'","const input='"+target+"'")
 .replace("let ms=[],active=[],move=0;",verifySlots+"let ms=[],active=[],move=0;")
 .replace("const s=a.counts;const counts=","const s=a.counts;testSlots(a,s,totals);const counts=")
 .replace("if(move)throw Error(","console.log(totals);if(move)throw Error(")
 .replace("vm.runInThisContext(fs.readFileSync(input,'utf8'));",
  (args.includes('--stage')?['pack','hulls'].map(key=>"if(fs.existsSync('canopy/proof/"+key+".js'))vm.runInThisContext(fs.readFileSync('canopy/proof/"+key+".js','utf8'));").join('\n'):'')+
  "vm.runInThisContext(fs.readFileSync(input,'utf8'));")
 .replace(marker,marker+'\n('+checksum.toString()+')(T,parent,'+JSON.stringify(path.join(out,'check.json'))+');\n')+
 "\nfs.writeFileSync("+results+",JSON.stringify({...totals,sum,zero,active:q(active),ms:q(ms),samePoseReassignments:move,sites:original.all},null,2));";
const m=new Module(test,module);
m.filename=test;m.paths=module.paths;m._compile(program,test)

