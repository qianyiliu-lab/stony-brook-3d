/* Static contact lighting. The room geometry is the authority: moving furniture
 * invalidates its light data. A partial refit never leaves shadows of deleted objects.
 * The quantitative bake lives in cast/bake-room.py. Scene lengths are in metres.
 */
window.RoomAmbient=(()=>{
  const maxPixels=4096*4096;
  function encode(array){
    const data=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
    let s='';
    for(let k=0;k<data.length;k+=16384)s+=String.fromCharCode(...data.subarray(k,k+16384));
    return btoa(s)
  }
  // Run lengths encode the empty floor surrounding each connected space.
  function decode(blob,count){
    const src=atob(blob),dst=new Uint8Array(count);
    let i=0,j=0;
    while(i<src.length){
      const token=src.charCodeAt(i++);
      if(token<128)dst[j++]=token;
      else{
        const end=j+(token&127)+2;
        dst.fill(src.charCodeAt(i++),j,end);j=end
      }
    }
    if(j!==count)throw Error('Malformed architectural contact map');
    return dst
  }
  function meshes(T,room){
    const records=[];
    room.root.updateWorldMatrix(true,true);
    const inv=new T.Matrix4().copy(room.root.matrixWorld).invert();
    room.root.traverse(o=>{
      if(!o.isMesh||o.isSkinnedMesh||o.userData?.skipContact)return;
      const m=o.material,g=o.geometry;
      if(!m||Array.isArray(m)||m.transparent||m.opacity<.8||m.isMeshBasicMaterial)return;
      if(m.emissiveIntensity>.22&&m.emissive?.getHex())return;
      const p=g.getAttribute('position'),n=g.getAttribute('normal');
      if(!p||!n||p.count<3||p.isInterleavedBufferAttribute)return;
      const relative=inv.clone().multiply(o.matrixWorld);
      let h=2166136261;
      // The rounded transform is independent of the room's world pose.
      for(const v of relative.elements)h=Math.imul(h^Math.round(v*1e4),16777619);
      for(let i=0;i<p.array.length;i++)h=Math.imul(h^Math.round(p.array[i]*1e4),16777619);
      if(o.isInstancedMesh)for(const v of o.instanceMatrix.array)h=Math.imul(h^Math.round(v*1e4),16777619);
      const id=p.count+'-'+(h>>>0).toString(36);
      records.push({id,o,g,p,n,relative})
    });
    return records
  }
  function snapshot(T,room){
    const list=meshes(T,room);
    return {room:room.id,records:list.map(({id,o,g,p,n,relative})=>{
      const idx=g.getIndex();
      const ix=idx?Uint32Array.from(idx.array):Uint32Array.from({length:p.count},(_,i)=>i);
      const xyz=p.clone().applyMatrix4(relative).array;
      const floor=[];
      if(room.floor&&!o.isInstancedMesh)for(let j=0;j<ix.length;j+=3){
        const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3;
        if(Math.abs(xyz[a+1]-xyz[b+1])+Math.abs(xyz[a+1]-xyz[c+1])>.002)continue;
        const area=(xyz[b+2]-xyz[a+2])*(xyz[c]-xyz[a])-(xyz[b]-xyz[a])*(xyz[c+2]-xyz[a+2]);
        if(area<.012)continue;
        const y=xyz[a+1],x=(xyz[a]+xyz[b]+xyz[c])/3,z=(xyz[a+2]+xyz[b+2]+xyz[c+2])/3;
        const h=room.floor(x,z,y);
        if(h!=null&&Math.abs(y-h)<.035)floor.push([j/3,h])
      }
      let instances='';
      if(o.isInstancedMesh){
        const matrices=new Float32Array(o.count*16),m=new T.Matrix4(),inverse=relative.clone().invert();
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,m);m.premultiply(relative).multiply(inverse).toArray(matrices,i*16)
        }
        instances=encode(matrices)
      }
      return {id,name:o.name,floor,instances,points:encode(xyz),
        normals:encode(n.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(relative)).array),
        triangles:encode(ix),vertexTint:!!(o.material.vertexColors&&g.getAttribute('color'))}
    })}
  }
  function plane(T,room,map,bake,weight){
    const {w,h,box,raster}=map,[x0,z0,x1,z1,y]=box;
    if(!w||!h||w*h>maxPixels)throw Error('Contact projection exceeds texture budget');
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d'),rgba=ctx.createImageData(w,h),out=rgba.data;
    const a=decode(raster,w*h);
    for(let i=0,j=0;i<a.length;i++,j+=4){
      out[j]=25;out[j+1]=19;out[j+2]=16;out[j+3]=Math.min(255,a[i]*6)
    }
    ctx.putImageData(rgba,0,0);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=8;tex.name=room.id+' • floor occlusion '+y;
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:(bake?.162:.941)*weight,
      polygonOffset:true,polygonOffsetFactor:-.52,polygonOffsetUnits:-1});
    mat.name=room.id+' • baked floor contact';
    const mesh=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),mat);
    mesh.position.set((x0+x1)*.5,y,(z0+z1)*.5);
    mesh.rotation.x=-Math.PI*.5;mesh.name=tex.name+' ambient contact';mesh.userData.skipContact=true;
    mesh.castShadow=false;mesh.receiveShadow=false;
    room.root.add(mesh)
  }
  function apply(T,room,weight=1){
    const data=window.SBU_ROOM_AO?.[room.id];
    if(!data||room.ambient||!weight)return;
    if(data.version!==1)return;
    const list=meshes(T,room),bake=location.search.includes('model');
    const report=room.ambient={matched:0,total:list.length,vertices:0,floors:0};
    const modified=new WeakSet();
    for(const {id,g,p} of list){
      if(!(id in data.mesh))continue;
      report.matched++;
      const color=g.getAttribute('color');
      if(!color||!data.mesh[id]||modified.has(color))continue;
      const levels=decode(data.mesh[id],p.count),scale=(bake?.205:1)*weight/100;
      for(let i=0;i<p.count;i++){
        const v=1-levels[i]*scale;
        color.setXYZ(i,color.getX(i)*v,color.getY(i)*v,color.getZ(i)*v)
      }
      modified.add(color);color.needsUpdate=true;report.vertices+=p.count
    }
    if(report.matched!==report.total||report.matched!==data.n)return;
    for(const map of data.floors){plane(T,room,map,bake,weight);report.floors++}
  }
  return {apply,snapshot}
})();
