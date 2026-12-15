/* Verify that a second pass through the production CPU animation solver exactly
   matches the samples that were actually bound in Blender. Keep the output in
   memory so this can run during an export without touching any workspace files.
*/
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const parent=path.resolve(__dirname,'..');
const src=path.join(parent,'sample-motion.cjs');
const inherited=require('module').createRequire(src);
const files=new Map();
const io={
 readFileSync:fs.readFileSync,
 openSync(name,mode){
  if(mode!=='w'||path.dirname(name)!==path.join(parent,'cache'))throw Error('Unexpected write mode or destination');
  files.set(name,crypto.createHash('sha256'));return name;
 },
 writeSync(file,data){files.get(file).update(data);return data.length},
 closeSync(){},
 writeFileSync(name,data){this.writeSync(this.openSync(name,'w'),data)}
};
const stage={
 require:name=>name==='fs'?io:inherited(name),__dirname:parent,process,console,Buffer,atob,URLSearchParams
};
vm.runInNewContext(fs.readFileSync(src,'utf8'),stage,{filename:src});
if(files.size!==2)throw Error('Expected samples plus a manifest');
for(const [dst,hash] of files){
 const current=hash.digest('hex'),expected=crypto.createHash('sha256').update(fs.readFileSync(dst)).digest('hex');
 if(current!==expected)throw Error('Solver drift: '+path.basename(dst)+' '+current+' expected '+expected);
 console.log(path.basename(dst),current,'verified')
}
