'use strict';
const vm=require('node:vm'),sharp=require('sharp');
const {original,pack,save,put,mb}=require('./source.cjs');
const {WILDFOWL,FOLDED_WINGS,PLUMAGE,BARBS}=vm.runInNewContext(original(39)+'\n'+original(40)+'\n;({WILDFOWL,FOLDED_WINGS,PLUMAGE,BARBS})',{window:{}});
const file=pack(),data=s=>Buffer.from(s.split(',').at(-1),'base64');
const attach=a=>[file.add(a),a.length];
const web=async(buf,size)=>put(await sharp(buf).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:91}).toBuffer(),'webp');
async function model(base){
 const buf=data(base),n=buf.readUInt32LE(12),start=28+n,meta=JSON.parse(buf.toString('utf8',20,20+n));
 const arrays=meta.bufferViews.map(r=>buf.subarray(start+r.byteOffset,start+r.byteOffset+r.byteLength));
 const geo=arrays.slice(0,4).map(buf=>[file.add(buf),buf.length/4]);
 return {geo,bump:await web(arrays[6],448)}
}
function wings(w,which){
 const arrays=Object.fromEntries(Object.entries(w).map(([k,v])=>[k,new (k==='i'?Uint16Array:Float32Array)(new Uint8Array(data(v)).buffer)]));
 if(which===0){
    // Keep complete connected feather islands. Preserve the large folded
    // flight feathers, distribute smaller secondary vanes through both wings.
    const n=arrays.p.length/3,src=arrays.i,bag=new Uint32Array(n),size=new Uint32Array(n);
    for(let i=0;i<n;i++)bag[i]=i;
    function root(i){return bag[i]===i?i:bag[i]=root(bag[i])}
    for(let j=0;j<src.length;j+=3){bag[root(src[j])]=root(src[j+1]);bag[root(src[j+2])]=root(src[j+1])}
    for(let i=0;i<n;i++)size[root(i)]++;
    const ids=[],remap=new Map(),old=[];
    for(let j=0;j<src.length;j+=3){
       const i=root(src[j]);
       if(size[i]<174&&((Math.imul(i,2654435761)>>>0)%10)>0)continue;
       for(let z=0;z<3;z++){
          const a=src[j+z];if(!remap.has(a)){remap.set(a,remap.size);old.push(a)}
          ids.push(remap.get(a))
       }
    }
    arrays.i=Uint16Array.from(ids);
    for(const k of ['p','n','c','u']){
       const orig=arrays[k],stride=k==='u'?2:3;
       const dst=new Float32Array(old.length*stride);
       for(let i=0;i<dst.length;i++)dst[i]=orig[old[Math.floor(i/stride)]*stride+i%stride];
       arrays[k]=dst
    }
 }
 return Object.fromEntries(Object.entries(arrays).map(([k,v])=>[k,attach(v)]))
}
async function build(){
 const rows=original(42).replaceAll('\r','').split('\n');
 const cut=(a,b)=>rows.slice(a-1,b).join('\n');
 // Publish the tiny camera splines separately so a jump to the lake can
 // start before the heavy feather assets arrive.
 const stub=['window.swimmerPaths=function(){',cut(81,82),cut(230,242),cut(288,290),cut(304,326),
  'entries.push({poseAt,kind,size,big});} return {entries,tracks}};'].join('\n');
 const route=put(Buffer.from(stub),'js');
 const lib=[original(41),cut(1,84),
  '   const [p,nm,uv,faces]=src.geo;',
  '   const normal=await loader.loadAsync(src.bump);normal.flipY=false;',
  '   const m=new T.MeshStandardMaterial({normalMap:normal,normalScale:new T.Vector2(.567,-.567),vertexColors:true,metalness:.018});',
  cut(98,214),'const item=FOLDED_WINGS[key],array=k=>item[k];',cut(216,328),
  'articulatePond(T,entries,D.siteSurvey.pond);',cut(329,354),original(43)].join('\n')
  .replace('const n=goose?18742:24400','const n=goose?1280:1632')
  .replace('return {matrix,tex:tex.texture,capture,sheets};',
    "const canvas=renderer.domElement,drop=()=>tex.dispose();canvas.addEventListener('webglcontextlost',drop);return {matrix,tex:tex.texture,capture,sheets,release(){canvas.removeEventListener('webglcontextlost',drop);sheets.clear();drop()}};")
  .replace('new T.WebGLRenderTarget(1280,720,{type:T.HalfFloatType','new T.WebGLRenderTarget(4,4,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType')
  .replace('Math.floor(dims.x*.85)','Math.floor(dims.x*.67)')
  .replace('Math.min(offline?1740:1160','Math.min(offline?1740:768');
 const code='window.phoneBirds=function({WILDFOWL,FOLDED_WINGS,PLUMAGE,BARBS}){\n'+lib+'\n return {createFlock,makeWaterMirror,buildRoth,billAnchor};\n};';
 new vm.Script(stub);new vm.Script(code);
 const models=await Promise.all(WILDFOWL.map(model)),wing=FOLDED_WINGS.map(wings);
 const coat=await Promise.all(PLUMAGE.map(c=>web(data(c),896))),barbs=await web(data(BARBS),512);
 const info=file.encode({models,wing,coat,barbs});
 save('birds',{info,route,script:put(Buffer.from(code),'js')});
 console.log('Roth',mb(info.bytes),mb(info.transfer))
}
build().catch(e=>{console.error(e);process.exitCode=1});
