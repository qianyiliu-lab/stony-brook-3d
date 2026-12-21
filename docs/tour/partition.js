// Re-index complete, static triangle lists by local cells. Each part references
// the original attributes (including UVs, tangents, normals and baked lighting).
// Three tests each sphere independently against both view and shadow frusta.
function partitionStatic(T,root,interiorOnly=false){
 const candidates=[];
 root.traverse(o=>{
   const g=o.geometry,m=o.material;
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.frustumCulled||o.children.length||
     !g.index||g.index.count<54000||g.groups.length||g.drawRange.count!==Infinity||
     Array.isArray(m)||m.transparent||o.morphTargetInfluences||m.isShaderMaterial||
     o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender||
     g.attributes.position.isInterleavedBufferAttribute||g.attributes.position.normalized||
     /feather|canop|bird|shore wave|fur|cast|people|body|spray|wind|foliage|plumage/i.test(o.name))return;
   candidates.push(o)
 });
 let parts=0;
 for(const o of candidates){
   const g=o.geometry,p=g.attributes.position.array,ids=g.index.array;
   if(!g.boundingBox)g.computeBoundingBox();
   const extent=g.boundingBox.getSize(new T.Vector3()),span=Math.max(extent.x,extent.z);
   if(span<17)continue;
   const size=interiorOnly?Math.max(12,span/7):Math.max(25,span/(span>650?7:4));
   const bins=new Map();
   for(let i=0;i<ids.length;i+=3){
     const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3;
     const tag=Math.floor((p[a]+p[b]+p[c])/(3*size))*4096+Math.floor((p[a+2]+p[b+2]+p[c+2])/(3*size));
     let cell=bins.get(tag);
     if(!cell){cell={indices:[],bounds:new T.Box3()};bins.set(tag,cell)}
     cell.indices.push(ids[i],ids[i+1],ids[i+2]);
     const {min,max}=cell.bounds;
     for(let j=i;j<i+3;j++){
       let k=ids[j]*3,x=p[k],y=p[k+1],z=p[k+2];
       min.x=Math.min(min.x,x);min.y=Math.min(min.y,y);min.z=Math.min(min.z,z);
       max.x=Math.max(max.x,x);max.y=Math.max(max.y,y);max.z=Math.max(max.z,z)
     }
   }
   if(bins.size<2)continue;
   const parent=new T.Group();parent.name=o.name+' / culling';parent.position.copy(o.position);parent.scale.copy(o.scale);parent.quaternion.copy(o.quaternion);parent.visible=o.visible;
   let tally=0;
   for(const {indices,bounds} of bins.values()){
      const copy=new T.BufferGeometry();copy.attributes={...g.attributes};copy.setIndex(new T.BufferAttribute(new ids.constructor(indices),1));
      copy.boundingBox=bounds;copy.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      const sub=new T.Mesh(copy,o.material);sub.name=o.name;sub.castShadow=o.castShadow;sub.receiveShadow=o.receiveShadow;
      sub.customDepthMaterial=o.customDepthMaterial;sub.customDistanceMaterial=o.customDistanceMaterial;sub.layers.mask=o.layers.mask;
      sub.renderOrder=o.renderOrder;sub.matrixAutoUpdate=false;parent.add(sub);
      tally+=indices.length;parts++
   }
   if(tally!==ids.length)throw Error('Partition error '+o.name);
   o.parent.add(parent);o.removeFromParent()
 }
 return parts
}
