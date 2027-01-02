/* One instance list per species and detail tier. Matrix records are the
 * original survey transforms. The largest crown is resident only up close. */
phoneHD.garden=async function(){
 'use strict';
 const hd=phoneHD,recipe=mobileCatalogue.garden;
 const images={},wind={value:0},sunDirection=V(),look={value:V(.822,.682,.068)},aa={value:0};
 const textures=Object.entries(recipe.files);
 async function fetchMaps(){
    while(textures.length){
       const [k,d]=textures.shift();
       const t=new T.Texture(await hd.image(d.file));t.flipY=false;t.needsUpdate=true;
       if(!d.sprig){t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping}
       t.anisotropy=2;images[k]=t
    }
 }
 const [{data,view}]=await Promise.all([hd.unpack(recipe.data),hd.load(recipe.shader),fetchMaps(),fetchMaps()]);
 const {n,species}=data,positions=view(Float32Array,data.p,n*8),kinds=view(Uint8Array,data.k,n);
 const colors=view(Uint32Array,data.c,n),shapes=view(Uint8Array,data.s,n);
 const placements=new T.Matrix4(),tint=new T.Color(),grove=new T.Group(),table=new Map();
 grove.name='October • survey canopy';flora.add(grove);
 const channels=new Map(),limits={near:2,mid:56,far:175,stand:480,skyline:1500};
 const active=new Set();
 let discard,foreground=-1,loading=false,at=0,last=-1,requested=-1,nearSince=0,plate;
 const sway=treeSurface(T,look,wind,aa,null,sunDirection);
 function setup(mesh,buffer,shader){
    for(const item of mesh){
       const {piece,tier,tree}=item,key=tree+'/'+tier,leaf=piece==='leaf';
       if(!table.has(key))table.set(key,{id:tree,tier,objs:[],used:0,cap:limits[tier]});
       const batch=table.get(key);
       const attr=([type,k,length,size,norm])=>new T.BufferAttribute(buffer(globalThis[type],k,length),size||1,!!norm);
       const g=new T.BufferGeometry();
       g.setIndex(attr(item.index));
       for(const [k,v]of Object.entries(item.attrs))g.setAttribute(k,attr(v));
       g.setAttribute('sbuForm',new T.InstancedBufferAttribute(new Uint8Array(batch.cap),1));
       if(leaf)g.setAttribute('sbuFade',new T.InstancedBufferAttribute(new Int16Array(batch.cap),1,true));
       const map=images[item.map];
       const opts={map,color:new T.Color().fromArray(item.c),side:T.DoubleSide};
       const mt=piece==='bole'?new T.MeshStandardMaterial({...opts,roughness:.873}):
             new T.MeshLambertMaterial({...opts,vertexColors:leaf,alphaTest:item.cut});
       shader(mt,leaf,false,tier);
       const o=new T.InstancedMesh(g,mt,batch.cap);o.count=0;o.frustumCulled=false;
       if(leaf)o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(batch.cap*3),3);
       o.visible=false;o.castShadow=!['stand','skyline'].includes(tier);o.receiveShadow=o.castShadow;
       o.customDepthMaterial=shader(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map:leaf?map:null,alphaTest:item.cut}),leaf,true,tier);
       o.name='Campus trees • '+species[tree]+' / '+tier+' / '+piece;
       batch.objs.push(o);grove.add(o)
    }
 }
 setup(data.mesh,view,sway);
 function release(){
    const key=foreground+'/near',batch=table.get(key);if(!batch)return;
    for(const o of batch.objs){
      o.removeFromParent();o.dispose();o.geometry.dispose();o.material.dispose();o.customDepthMaterial.dispose()
    }
    discard?.();discard=null;
    active.delete(batch);table.delete(key);foreground=-1
 }
 async function priority(id){
    if(loading||id===foreground||hd.compact)return;
    if(id<0){release();return}
    loading=true;
    try{
       if(!plate){plate=new T.Texture(await hd.image(recipe.leaf));plate.flipY=false;plate.needsUpdate=true}
       const extra=await hd.unpack(recipe.batches[id]);
       if(id!==requested){extra.release();return}
       release();discard=extra.release;setup(extra.data,extra.view,treeSurface(T,look,wind,aa,plate,sunDirection));
       foreground=id;last=-1;renderer.shadowMap.needsUpdate=true
    }catch(e){console.warn('Tree detail delayed',e.message);nearSince=performance.now()+12000}
    finally{loading=false}
 }
 function matrix(i,m){
    const a=i*8,t=positions;
    return m.set(t[a],0,t[a+3],t[a+5],0,t[a+2],0,t[a+6],t[a+1],0,t[a+4],t[a+7],0,0,0,1)
 }
 const stems={count:n,geometry:{attributes:{position:{count:202}}},getMatrixAt:matrix};
 const f=new T.Frustum(),proj=new T.Matrix4(),cpos=V(1e4,1e4,1e4),dir=new T.Quaternion();
 const ball=new T.Sphere();
 function update(t){
    wind.value=t;sunDirection.copy(skyU.sun.value);
    const p=camera.position,now=performance.now();
    if(last>=0&&Math.abs(dir.dot(camera.quaternion))>.99997&&cpos.distanceToSquared(p)<.16&&camera.fov===last&&now<at)return;
    at=now+480;last=camera.fov;dir.copy(camera.quaternion);cpos.copy(p);
    camera.updateMatrixWorld(true);proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);f.setFromProjectionMatrix(proj);
    for(const batch of active)batch.used=0;
    const zoom=clamp(51/camera.fov,.78,1.78);
    let nVisible=0,nearest=1e6,wish=-1,midCount=0;
    for(let i=0;i<n;i++){
       const v=i*8,h=positions[v+2],x=positions[v+5],y=positions[v+6]+h*.56,z=positions[v+7];
       const d2=(x-p.x)**2+(z-p.z)**2+(y-p.y)**2;
       if(d2>1670**2)continue;
       ball.center.set(x,y,z);ball.radius=h*.77+1.48;
       const visible=f.intersectsSphere(ball);
       if(!visible&&d2>80*80)continue;
       const d=Math.sqrt(d2)/zoom,kind=kinds[i];
       if(visible&&d<Math.min(16,h*1.7+3)&&d<nearest){nearest=d;wish=kind}
       let tier=visible&&d<17&&kind===foreground?'near':d<Math.min(55,5*h)&&midCount<30?'mid':d<Math.min(133,10*h+17)?'far':d<255?'stand':'skyline';
       let batch=table.get(kind+'/'+tier);
       if(!batch||batch.used>=batch.cap){
          tier=tier==='near'?'mid':'skyline';batch=table.get(kind+'/'+tier);
          if(!batch||batch.used>=batch.cap)continue
       }
       if(tier==='mid')midCount++;
       active.add(batch);
       const slot=batch.used++;
       matrix(i,placements);tint.setHex(colors[i]);nVisible++;
       for(const o of batch.objs){
          o.setMatrixAt(slot,placements);
          o.geometry.attributes.sbuForm.setX(slot,shapes[i]);
          if(o.instanceColor)o.setColorAt(slot,tint)
       }
    }
    hd.stats.trees=nVisible;
    if(wish!==requested){requested=wish;nearSince=now}
    if(window.ready&&now-nearSince>(wish<0?2200:370)&&foreground!==wish)priority(wish);
    for(const batch of active){
       for(const o of batch.objs){
          o.count=batch.used;o.visible=!!batch.used;
          if(!o.visible)continue;
          o.instanceMatrix.needsUpdate=true;o.geometry.attributes.sbuForm.needsUpdate=true;
          if(o.instanceColor)o.instanceColor.needsUpdate=true
       }
       if(!batch.used)active.delete(batch)
    }
 }
 return {woods:grove,original:[stems],update}
};
