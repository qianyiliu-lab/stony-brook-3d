// The end of the bill moves with all six morph targets. During the lift,
// attached beads move with the tomium, then follow a short ballistic arc.
function billAnchor(T,e){
 const attr=e.mesh.geometry.attributes.position,morph=e.mesh.geometry.morphAttributes.position;
 const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),rot=new T.Euler();
 let depth=-Infinity;
 for(let i=0;i<attr.count;i++)depth=Math.max(depth,attr.getZ(i));
 const length=e.big?.146:.095;
 const candidates=[];
 for(let i=0;i<attr.count;i++)if(attr.getZ(i)>depth-length)candidates.push(i);
 const nodes=[0,.037,-.044,.186,-.193,.28,-.298,.387,-.406].map((h,k)=>{
   // Candidate depth along the bill and lateral offset. Use actual lower
   // profile vertices where water will hang by surface tension.
   let best=-1,err=Infinity;
   for(const i of candidates){
      const dz=depth-attr.getZ(i);
      const dx=attr.getX(i)-length*.21*Math.sign(h)*(k<3?.31:.74);
      let v=1.45*Math.abs(dz-length*(.038+Math.abs(h)))+1.613*Math.abs(dx)+attr.getY(i);
      if(v<err){err=v;best=i}
   }
   const off=morph.map(f=>new T.Vector3().fromBufferAttribute(f,best));
   return {i:best,base:new T.Vector3().fromBufferAttribute(attr,best),off};
 });
 function at(t,k=0){
   const pose=e.poseAt(t),q=nodes[k];
   a.copy(q.base);
   for(let j=0;j<q.off.length;j++)a.addScaledVector(q.off[j],pose.morph[j]);
   rot.set(pose.pitch,pose.yaw,pose.roll,'YXZ');
   return p.copy(a).multiplyScalar(e.size).applyEuler(rot).add(b.set(pose.x,pose.y,pose.z)).clone()
 }
 return {at,nodes,depth}
}

function wetBills(T,group,entries,water,model){
 const pitch=[.394,.226,.186,.151,.236,.117,.074,.083,.039];
 const scale=[.00248,.00155,.00136,.00207,.00113,.00142,.00112,.00134,.00116];
 const units=entries.map((e,id)=>{
   const tip=billAnchor(T,e),epoch=6.32+id*5.87,period=16.35+.79*id;
   function offset(t,k){
     const u=(t+epoch+110*period)%period;
     return u-(e.big?2.189:2.337)-pitch[k]*(.893+.176*Math.sin(id+.716*k));
   }
   function bead(t,k){
      const dt=offset(t,k),r=scale[k]*(e.big?1.451:1)*e.size;
      if(dt> .302||dt<-.528)return;
      const p=tip.at(Math.min(t,t-dt),k);
      const bulge=Math.max(0.,1.-Math.abs(dt+.004)/.056);
      const stretch=1.14+.73*bulge*bulge;
      const follow=Math.min(1.,Math.max(.0,1.+dt/.48));
      p.y-=r*(.82+.74*bulge+.28*follow);
      if(dt>0){
         // The released bead retains the velocity of the bill at break-off.
         const start=t-dt;
         let v=tip.at(start+.009,k).sub(tip.at(start-.009,k)).multiplyScalar(1/.018);
         v.y=Math.min(.27,Math.max(-.28,v.y*.774));
         p.addScaledVector(v,dt);p.y-=4.903325*dt*dt;
      }
      if(p.y<water-.009)return;
      let f=Math.min(1.,Math.max(0.,(p.y-water+.009)/.014));
      const pulse=(.714+.286*follow)*(1.+.036*Math.sin(t*51.+k*3.));
      const area=r*Math.sqrt(f/Math.sqrt(stretch))*pulse;
      return [p.x,p.y,p.z,area,area*stretch]
   }
   return {bead,offset,period,epoch}
 });
 const zeros=new T.Matrix4().makeScale(0.,0.,0.);
 const stamp=new T.Matrix4();
 let drops=null;
 if(!model){
   const lens=new T.MeshPhysicalMaterial({color:0xd2ebef,transparent:true,opacity:.708,roughness:.085,
         metalness:.14,clearcoat:.925,clearcoatRoughness:.031,ior:1.333,emissive:0x25383c});
   lens.name='Roth • clear bill beads';
   drops=new T.InstancedMesh(new T.SphereGeometry(1,11,8),lens,units.length*9);
   drops.name='Roth • wet bills';drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
   drops.frustumCulled=false;drops.renderOrder=16;group.add(drops)
 }
 function update(t){
   if(!drops)return;
   let n=0;
   for(let i=0;i<units.length;i++){
     const e=entries[i];
     if(!e.down.visible)continue;
     for(let k=0;k<9;k++){
        const q=units[i].bead(t,k);
        if(!q)continue;
        stamp.makeScale(q[3],q[4],q[3]);stamp.setPosition(...q.slice(0,3));
        drops.setMatrixAt(n++,stamp);
     }
   }
   if(n<drops.count)drops.setMatrixAt(n,zeros);
   drops.visible=!!n;drops.count=n;
   if(n)drops.instanceMatrix.needsUpdate=true
 }
 function trace(seconds=60){
   // Evaluate a pair of subframes per still. The compact representation
   // carries the exact source positions and radii in metres.
   const fps=48,digits=n=>Math.round(n*1000000)/1000000;
   return {seconds,fps,drops:units.map((unit,id)=>Array.from({length:9},(_,k)=>{
      const anim=[];
      for(let f=-1;f<=fps*seconds+1;f++){
         const b=unit.bead(f/fps,k);
         if(!b)continue;
         anim.push([f,...b.map(digits)]);
      }
      return anim;
   }))}
 }
 return {units,trace,update}
}
