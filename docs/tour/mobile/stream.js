/* Bounded, distance-based streaming. The bytes backing a mesh are owned by
 * its tile. Dropping the tile releases both the CPU views and GL buffers.
 * A map has one owner irrespective of the number of visible uses. */
phoneHD.streaming=function(){
 'use strict';
 const hd=phoneHD,stats=hd.stats,MiB=1048576;
 const meshLimit=(hd.compact?33:46)*MiB,mapLimit=(hd.compact?20:34)*MiB;
 const tiles=new Map(),maps=new Map(),materials=new Map(),failed=new Map();
 const pending=new Map(),jobs=new Map(),world=new T.Group();world.name='West Campus • streamed';scene.add(world);
 const p=camera.position,eye=new T.Vector3(),frustum=new T.Frustum(),vp=new T.Matrix4();
 let goal=[],mapGoal=[],bytes=0,textureBytes=0,started=false,updating=0;
 const time=()=>performance.now();
 const keys=['map','alphaMap','emissiveMap','normalMap'];
 const stamp=document.createElement('div');
 stamp.id='localProgress';stamp.setAttribute('role','status');stamp.hidden=true;
 const status=document.createElement('span'),retry=document.createElement('button');
 retry.type='button';retry.hidden=true;
 retry.onclick=()=>{failed.clear();updating=0;retry.hidden=true;fill()};
 stamp.append(status,retry);
 document.body.append(stamp);
 const distance=([x,y,z,X,Y,Z])=>Math.hypot(Math.max(0,x-p.x,p.x-X),Math.max(0,y-p.y,p.y-Y),Math.max(0,z-p.z,p.z-Z));
 const bb=new T.Box3();
 function inView(b){
   bb.min.set(b[0],b[1],b[2]);bb.max.set(b[3],b[4],b[5]);return frustum.intersectsBox(bb)
 }
 function config(tex,d){
    tex.colorSpace=d.srgb?T.SRGBColorSpace:T.NoColorSpace;
    tex.wrapS=d.repeat[0];tex.wrapT=d.repeat[1];tex.matrixAutoUpdate=false;
    tex.matrix.fromArray(d.matrix);tex.needsUpdate=true;return tex
 }
 function entry(id){
   if(maps.has(id))return maps.get(id);
   const d=D.maps[id],base=config(hd.preview(id),d);
   base.flipY=d.flip;base.minFilter=base.magFilter=T.LinearFilter;
   const rec={id,d,base,tex:null,refs:[],size:Math.ceil(5.34*d.w*d.h),score:Infinity};
   maps.set(id,rec);return rec
 }
 function bind(r){
   for(const [m,k]of r.refs)m[k]=r.tex||r.base
 }
 function acquire(q){
   const key=q.m+'_'+(q.r||1)+'_'+(q.c||0);
   let row=materials.get(key);
   if(row){row.count++;return row}
   const spec=D.material[q.m];
   const unlit=spec.type==='MeshBasicMaterial';
   const mt=unlit?new T.MeshBasicMaterial():new T.MeshStandardMaterial();
   mt.name=spec.name;mt.vertexColors=!!q.c;
   for(const k of ['side','transparent','opacity','depthWrite','depthTest','polygonOffset','polygonOffsetUnits','polygonOffsetFactor','blending','toneMapped','premultipliedAlpha','colorWrite','metalness','roughness','emissiveIntensity']){
      if(k in mt&&k in spec)mt[k]=spec[k]
   }
   mt.alphaTest=spec.alphaTest||0;
   if(spec.color)mt.color.fromArray(spec.color);
   if(q.r)mt.color.multiplyScalar(q.r);
   if(spec.emissive)mt.emissive?.fromArray(spec.emissive);
   if(spec.normalScale)mt.normalScale?.fromArray(spec.normalScale);
   if(!unlit&&/glass|glaz|window|metal|anodized|chrome|brass|steel|aluminium/i.test(spec.name)&&hd.env){
      mt.envMap=hd.env;mt.envMapIntensity=mt.transparent?.84:.39
   }
   if(!unlit)hd.bounce(mt);
   if(mt.transparent)mt.forceSinglePass=true;
   const slots=[];
   for(const k of keys){
     const id=spec[k];if(id==null||!D.maps[id]||!(k in mt))continue;
     const r=entry(id);r.refs.push([mt,k]);slots.push(r);mt[k]=r.tex||r.base
   }
   row={key,mt,spec,slots,count:1};materials.set(key,row);return row
 }
 function release(row){
   if(--row.count)return;
   for(const r of row.slots){
     r.refs=r.refs.filter(([mt])=>mt!==row.mt);
     if(!r.refs.length&&!r.tex&&!jobs.has(r.id)){r.base.dispose();maps.delete(r.id)}
   }
   row.mt.dispose();materials.delete(row.key)
 }
 function texturePlan(){
   for(const r of maps.values())r.score=Infinity;
   for(const tile of tiles.values()){
     if(!tile.root.visible)continue;
     for(const part of tile.parts){
        const {slots}=part.row;if(!slots.length)continue;
        const s=part.sphere,view=frustum.intersectsSphere(s),d=Math.max(0,p.distanceTo(s.center)-s.radius);
        if(d>138||(!view&&d>48))continue;
        for(const r of slots){
           const quality=r.id===part.row.spec.normalMap?5:0;
           const primary=part.row.spec.name;
           const sign=r.d.sign||/sign|programme|letter|ticket|banner|display|flag|glass|inscription/i.test(primary);
           const masonry=/(brick bond|concrete|pavers|precast|brick|plaster)/i.test(primary);
           const toCentre=p.distanceTo(s.center);
           const score=Math.max(d,Math.min(toCentre*.34,d+26))+(!view?56:0)+quality*2.4-
                (sign&&view?17:0)-(masonry?4:0)-(r.tex?4:0)+(r.size/MiB)*.59;
           if(score<r.score)r.score=score
        }
     }
   }
   let n=0;mapGoal=[];
   for(const r of [...maps.values()].filter(r=>r.score<145).sort((a,b)=>a.score-b.score)){
     if(n+r.size>mapLimit)continue;
     n+=r.size;mapGoal.push(r)
   }
   for(const r of maps.values())if(!mapGoal.includes(r)){
     if(r.tex){const old=r.tex;r.tex=null;bind(r);old.dispose();textureBytes-=r.size}
     if(jobs.has(r.id))jobs.get(r.id).abort();
     if(!r.refs.length&&!jobs.has(r.id)){r.base.dispose();maps.delete(r.id)}
   }
   loadImages()
 }
 const backoff=new Map();
 function loadImages(){
   if(document.hidden||renderer.getContext().isContextLost())return;
   for(const r of mapGoal){
      if(jobs.size>=(hd.compact?1:2))return;
      if(jobs.has(r.id)||r.tex||!r.refs.length||(backoff.get(r.id)||0)>time())continue;
      const ctrl=new AbortController();jobs.set(r.id,ctrl);
      hd.image(r.d.file,ctrl.signal).then(img=>{
         if(ctrl.signal.aborted||!r.refs.length||!mapGoal.includes(r)||r.size+textureBytes>mapLimit)return;
         const tex=config(new T.Texture(img),r.d);
         tex.flipY=r.d.flip;tex.anisotropy=4;tex.name='Campus • '+r.id;
         r.tex=tex;bind(r);textureBytes+=r.size;displayView?.invalidate()
      }).catch(e=>{
         if(ctrl.signal.aborted)return;
         backoff.set(r.id,time()+30000);stats.errors++;console.warn('Retrying material later',r.id,e.message)
      }).finally(()=>{jobs.delete(r.id);loadImages()})
   }
 }
 // Three reuses one depth material for all opaque shadow casters. If an
 // ordinary colour map gets into its uniforms it can be uploaded again
 // after eviction. Only cutouts need their colour map during this pass.
 function opaqueShadow(renderer,mesh,camera,shadow,geometry,depth){
    depth.map=null;depth.alphaMap=null
 }
 function build(info,{data,view,release:discard}){
    const root=new T.Group(),parts=[];
    root.name='Campus • '+info.key;
    for(const q of data){
       const g=new T.BufferGeometry(),[pos,nor,col,uv,index]=q.attr;
       const attr=(name,Type,k,n,norm=false)=>g.setAttribute(name,new T.BufferAttribute(view(Type,k,q.v*n),n,norm));
       attr('position',Uint16Array,pos,3,true);attr('normal',Int8Array,nor,3,true);
       if(col>=0)attr('color',Uint8Array,col,q.c,true);
       if(uv>=0)attr('uv',Float32Array,uv,2);
       g.setIndex(new T.BufferAttribute(view(Uint16Array,index,3*q.t),1));
       const row=acquire(q),m=row.mt;
       let o;
       if(q.inst){
          const [n,matrix,colors]=q.inst,src=view(Float32Array,matrix,n*16);
          const local=new T.Matrix4().makeScale(q.s,q.s,q.s).setPosition(...q.b);
          const tmp=new T.Matrix4();
          o=new T.InstancedMesh(g,m,n);
          for(let i=0;i<n;i++)o.setMatrixAt(i,tmp.fromArray(src,16*i).multiply(local));
          if(colors>=0)o.instanceColor=new T.InstancedBufferAttribute(view(Float32Array,colors,3*n),3);
          o.computeBoundingSphere()
       }else{
          o=new T.Mesh(g,m);o.position.fromArray(q.b);o.scale.setScalar(q.s);
          g.computeBoundingSphere()
       }
       o.name=m.name;o.castShadow=!!(q.mask&1);o.receiveShadow=!!(q.mask&2);
       if(o.castShadow&&!m.alphaTest)o.onBeforeShadow=opaqueShadow;
       o.renderOrder=q.o||0;o.matrixAutoUpdate=false;o.updateMatrix();
       const sphere=q.inst?o.boundingSphere.clone():g.boundingSphere.clone().applyMatrix4(o.matrix);
       parts.push({o,row,sphere,contact:q.contact});root.add(o)
    }
    if(info.room)D.rooms.registry.get(info.room).root.add(root);else world.add(root);
    tiles.set(info,{root,parts,info,discard});bytes+=info.bytes;renderer.shadowMap.needsUpdate=true;
    displayView?.invalidate()
 }
 function drop(info){
   const tile=tiles.get(info);
   tile.root.removeFromParent();
   for(const {o,row}of tile.parts){
      if(o.isInstancedMesh)o.dispose();
      o.geometry.dispose();release(row)
   }
   tile.root.clear();tile.discard();tiles.delete(info);bytes-=info.bytes;
   renderer.shadowMap.needsUpdate=true;displayView?.invalidate()
 }
 function plan(){
    camera.updateMatrixWorld(true);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
    const shot=D.journey.shot(),view=D.journey.items[shot.idx];
    const inside=shot.anchor?.id||(!shot.free&&view?.indoor?view.zone:null);
    const fly=p.y>35,limit=hd.compact?[305,81,35,13]:[446,109,51,20];
    const list=[];
    for(const q of D.tiles){
       const d=q.dist=distance(q.box),live=tiles.has(q)||pending.has(q);
       const ahead=q.ahead=inView(q.box);
       if(q.room){
          if(q.room!==inside&&(d>=(live?15:8)||inside||fly))continue;
          q.priority=q.room===inside?-14:35+d;
          q.critical=q.room===inside
       }else{
          const l=q.level,r=limit[l]*(fly&&l<=1?2.3:1)*(ahead?1:l===0?.94:.70);
          if(d>r+(live?[44,14,6,3][l]:0))continue;
          q.critical=l<=1&&(d<30||ahead&&d<104)||l===2&&d<23&&ahead;
          q.priority=(l===0?-5:l===1?4:l===2?15:23)+d*[.053,.29,.51,.87][l]+(ahead?0:12)-(live?5:0);
          if(inside&&l>1)q.priority+=32
       }
       list.push(q)
    }
    list.sort((a,b)=>a.priority-b.priority);
    let n=0;goal=[];
    for(const q of list)if(n+q.bytes<=meshLimit){goal.push(q);n+=q.bytes}
    for(const q of tiles.keys())if(!goal.includes(q))drop(q);
    for(const [q,c]of pending)if(!goal.includes(q))c.abort();
    for(const {root,info}of tiles.values())root.visible=info.room?info.room===inside||info.dist<12:true;
    texturePlan()
 }
 function request(q){
    const c=new AbortController();pending.set(q,c);
    const task=hd.unpack(q,c.signal).then(data=>{
       if(!c.signal.aborted&&goal.includes(q)&&!tiles.has(q)&&bytes+q.bytes<=meshLimit)build(q,data);
       else data.release();
       failed.delete(q)
    }).catch(error=>{
       if(c.signal.aborted)return;
       failed.set(q,time()+12000);stats.errors++;
       console.warn('Area unavailable',q.key,error.message)
    }).finally(()=>{
       pending.delete(q);updating=0;
       if(started)fill()
    });
    return task
 }
 function fill(){
    if(document.hidden||renderer.getContext().isContextLost())return;
    for(const q of goal){
       if(pending.size>=(hd.compact?1:2))break;
       if(!tiles.has(q)&&!pending.has(q)&&!(failed.get(q)>time()))request(q)
    }
 }
 async function initial(){
    plan();
    const list=goal.filter(q=>q.critical);
    let i=0,present=0;
    async function next(){
       while(i<list.length){
         await request(list[i++]);
         hd.mark(3.7+2.9*(++present)/list.length,'Loading nearby buildings','正在载入附近建筑');
         await hd.pause()
       }
    }
    await Promise.all(Array.from({length:hd.compact?1:2},next));
    if(!tiles.size||list.some(q=>(q.room||q.level<2&&q.dist<30)&&!tiles.has(q)))throw Error('Required campus area unavailable');
    texturePlan();started=true;updating=0
 }
 let last=0,oldLight=-1,blocked=false,covered=false,fence=null;
 function clearFence(){
    if(!fence)return;
    const gl=renderer.getContext();
    if(!gl.isContextLost())gl.deleteSync(fence);
    fence=null
 }
 function reveal(){
    covered=false;canvas3.classList.remove('areaPending');stamp.hidden=true;retry.hidden=true;last=0
 }
 function progress(now,jump){
    const missing=goal.filter(q=>q.critical&&!tiles.has(q));
    blocked=missing.length>0;
    if(!blocked){
       if(!covered)reveal();
       return
    }
    clearFence();
    if(!last)last=now;
    // Keep the last composited picture when teleporting across the campus.
    // Movement and small incremental detail requests stay fully live.
    if((jump||missing.some(q=>q.room))&&window.ready){
       covered=true;
       canvas3.classList.add('areaPending')
    }
    if(!covered&&now-last<550)return;
    const bad=missing.some(q=>failed.get(q)>now);
    stamp.hidden=false;
    const pick=campusLanguage.choose;
    const message=bad?pick('Connection interrupted','网络中断'):pick('Loading this area…','正在载入附近场景…');
    if(status.textContent!==message)status.textContent=message;
    retry.hidden=!bad;
    if(bad)retry.textContent=pick('Retry','重试')
 }
 // A texture upload or shader compilation can still be pending after the
 // network has settled. Reveal the first complete view without a blocking wait.
 function presented(){
    if(!covered||blocked||!window.ready)return;
    const gl=renderer.getContext();
    if(gl.isContextLost())return;
    if(!fence&&gl.fenceSync){
       fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
       if(fence){gl.flush();return}
    }
    if(fence&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return;
    clearFence();reveal()
 }
 canvas3.addEventListener('webglcontextlost',()=>{fence=null;reveal()});
 function tick(t){
    const now=time();
    if(now>updating||p.distanceToSquared(eye)>36){
       const jump=eye.distanceToSquared(p)>14*14;
       plan();updating=now+265;eye.copy(p);fill();
       stats.tiles=tiles.size;stats.geometry=bytes;stats.texture=textureBytes;
       stats.maps=[...maps.values()].filter(r=>r.tex).length;
       stats.pending=jobs.size+pending.size;
       progress(now,jump)
    }
    for(const {parts,root}of tiles.values())if(root.visible){
       for(const {o,contact}of parts)if(contact!=null)o.visible=p.y>contact+.21
    }
    if(oldLight!==lightState){
       for(const {mt,spec}of materials.values()){
         if(spec.glow)mt.emissiveIntensity=spec.glow===2?.16+night*2.6:.032+Math.min(lightState,1)*.096+night*(mt.name.includes('Washi')?.72:1.69)
       }
       oldLight=lightState
    }
 }
 return {initial,tick,tiles,plan,meshLimit,mapLimit,presented,get covered(){return covered}}
};
