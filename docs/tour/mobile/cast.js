/* Keep the same cast, hand poses, walk cycles and reading animation.
 * Only the closest face needs the full set of garment and skin vertices. */
phoneHD.population=async function(){
 'use strict';
 const hd=phoneHD,recipe=mobileCatalogue.cast;
 const row=(meta,view)=>({...meta,data:view(Uint8Array,...meta.data),unpackedAO:meta.unpackedAO&&view(Uint8Array,...meta.unpackedAO),lods:meta.lods.map(r=>view(Uint16Array,...r))});
 const [{data,view}]=await Promise.all([hd.unpack(recipe.full),hd.load(recipe.script)]);
 const assets=Object.fromEntries(Object.entries(recipe.assets).map(([k,id])=>[k,hd.asset(id)]));
 const list=window.SBU_CAST={version:recipe.version,bones:recipe.bones,characters:data.map(r=>row(r,view)),...assets};
 const set=addPeople(T,street,D);
 await set.ready;
 enrichPeople(T,D,scene,set);
 const motion=set.update;
 let active,busy=false,pick,at=0,retry=0,refresh=0;
 function release(){
    if(!active)return;
    const {target,low,detail}=active;
    target.geometry=low;detail.dispose();active.discard();active=null
 }
 async function switchModel(person){
    if(busy||hd.compact||active?.id===person?.id)return;
    if(!person){release();return}
    const target=person.mesh.children.find(o=>o.isLOD)?.levels[0].object;
    if(!target?.isSkinnedMesh)return;
    busy=true;
    try{
       const {data,view,release:discard}=await hd.unpack(recipe.fine[person.avatar]);
       if(pick!==person){discard();return}
       const model=set.decode(row(data,view)),P={...person,model},detail=model.g;
       detail.setIndex(set.indicesFor(P,-1));
       detail.setAttribute('color',set.paint(model,P));
       detail.setAttribute('tailoring',new T.BufferAttribute(campusFaceMask(model,P.avatar),4));
       detail.setAttribute('expression',campusExpression(T,{update(){}}).weights(model,P.avatar));
       release();
       active={id:person.id,target,low:target.geometry,detail,discard};
       target.geometry=detail;displayView?.invalidate()
    }catch(e){console.warn('Portrait delayed',e.message);retry=performance.now()+20000}
    finally{busy=false}
 }
 const eye=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere();
 set.update=(t,night)=>{
    motion(t,night);
    const now=performance.now();
    if(now<refresh||!window.ready||now<retry)return;refresh=now+240;
    eye.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let closest=8.5,selected=null;
    for(const p of set.actors){
       if(!p.mesh.visible)continue;
       sphere.center.copy(p.mesh.position);sphere.center.y+=.94;sphere.radius=1;
       const d=sphere.center.distanceTo(camera.position)*(p===pick?.88:1);
       if(d<closest&&eye.intersectsSphere(sphere)){closest=d;selected=p}
    }
    if(selected!==pick){pick=selected;at=now}
    if(now-at>350)switchModel(pick)
 };
 return set
};
