// Verify opt-in and export isolation without opening WebGL.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert').strict;
const T=require('../../three.min.js');
const script=fs.readFileSync(path.join(__dirname,'_work','probes.js'),'utf8');
async function test(mode){
 let decoded=0;
 const runtime={
   location:{search:mode==='model'?'?render&model':mode==='capture'?'?render&melvilleCapture':'?render'},document:{},
   matchMedia:q=>({matches:mode==='mobile'}),
   skyU:{night:{value:.22}},
   Image:class{
      async decode(){
        decoded++;assert(this.src.startsWith('data:image/webp;base64,'));
        if(mode==='legacy')throw Error('Unsupported codec');
        assert.equal(Buffer.from(this.src.split(',')[1],'base64').toString('ascii',8,12),'WEBP');
        this.naturalWidth=512;
      }
   },
 };
 vm.createContext(runtime);vm.runInContext(script,runtime);
 const room={},D={galleryReflections:async()=>57},stage=D.galleryReflections,parent=new T.Group();
 for(const key of ['East','South'])for(const finish of ['gallery glass','clear glazing']){
   let m=new T.MeshStandardMaterial();m.name=key+' reading room • '+finish;
   parent.add(new T.Mesh(new T.PlaneGeometry(1,1),m))
 }
 for(const key of ['room partitions','opal roof diffuser','Blown glass globe','Oxide red risers','diffuser • prismatic grid','satin plaster','Waxed quarter-sawn oak','Crimson embossed treads','Brushed tubular rail']){
   let m=new T.MeshStandardMaterial();m.name='Melville • '+key;
   parent.add(new T.Mesh(new T.PlaneGeometry(1,1),m))
 }
 runtime.melvilleGlazing(T,parent,D,room);
 assert.equal(await D.galleryReflections(),57);
 if(mode==='model'||mode==='capture'){
    assert.equal(D.galleryReflections,stage);assert.equal(decoded,0);return
 }
 if(mode==='legacy'){
    assert.equal(room.radiance.mode,'standard');return
 }
 assert.equal(room.radiance.maps,mode==='mobile'?7:9);
 assert.equal(decoded,room.radiance.maps);assert.equal(room.radiance.materials,mode==='mobile'?10:13);
 const templates=new Set();
 for(const o of parent.children){
   const mat=o.material,key=mat.customProgramCacheKey();
   if(!key.includes('room radiance'))continue;
   const shader={...T.ShaderLib.standard,uniforms:{}};
   mat.onBeforeCompile(shader,{});
   assert(shader.vertexShader.includes('varying vec3 mgPosition;'));
   assert(!shader.fragmentShader.includes('undefined'));
   assert.equal(shader.uniforms.mgNight.value,.22);
   for(const slot of shader.fragmentShader.match(/mg_\w+/g)||[]){
      assert(shader.uniforms[slot]?.value?.isTexture,'Unbound sampler '+slot)
   }
   assert.equal(shader.fragmentShader.split('#include <opaque_fragment>').length,2);
   assert.equal(shader.fragmentShader.split('vec3 mp=mgLocal').length,2);
   assert(!templates.has(key));templates.add(key)
 }
 assert.equal(templates.size,room.radiance.materials)
}
(async()=>{
  for(const mode of ['model','capture','desktop','mobile','legacy']){await test(mode);console.log('Optics',mode,'OK')}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
