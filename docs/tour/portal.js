// Same floor and door in the campus and room-only renderers.
// Metres in the local axes of the gallery. The doorway position is an estimate.
function linkS1450(T,D,hall,existing){
 const X=-35.465,Z=47.56,Y=.48;
 const rig=new T.Group();
 const center=existing||studentCenter(rig,()=>{},false,true);
 if(!existing){
    hall.root.add(center.root);center.root.position.set(X,Y,Z);
    for(const light of [...rig.children])if(light.isPointLight){
      hall.root.add(light);light.position.add(new T.Vector3(X,Y,Z));light.userData.candela=light.intensity;
      light.visible=false;hall.lights.push(light)
    }
    try{const q=JSON.parse(localStorage.getItem('sbu-isc-pin'));if(q?.u!=null)center.pin(q.u,q.v)}catch{}
 }
 const previous=hall.floor,clear=hall.solid;
 const inRoom=(x,z)=>x>=-3.79&&x<3.49&&z> -6.18&&z<6.48;
 hall.floor=(u,v,y)=>inRoom(u-X,v-Z)?Y:previous(u,v,y);
 hall.solid=(u,v,y,r=.23)=>{
    const x=u-X,z=v-Z;
    if(x> -4.1&&x<3.95&&z> -7.04&&z<6.98){
       if(x>=-3.79&&!inRoom(x,z))return true;
       if(Math.abs(x+3.75)<r+.067&&(z< -3.58+r||z> -2.51-r))return true;
       if(x>-3.79)return center.solids.some(([l,h,a,b])=>x>l-r&&x<h+r&&z>a-r&&z<b+r);
    }
    return clear(u,v,y,r)
 };
 hall.center=center;
 hall.door={X,Y,Z,inRoom,approach:[X-7.45,Y+1.65,Z-3.04],aim:[X-1,Y+1.54,Z-3.04]};
 return hall
}
