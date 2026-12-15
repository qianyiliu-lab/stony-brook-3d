/* Shared indoor navigation, using real metre coordinates, through open doors.
 * Each public area registers a local floor query, oriented collision solids and viewpoints.
 * Hidden rooms are still present and editable in the native Blender project.
 */
function installPublicRooms(T,D){
  D.interiorPeople=[];
  const views=[],entries=[],registry=new Map();
  const project=(c,s,x,z)=>[x*c-z*s,z*c+x*s];
  const grid=3;
  // Changing the number of punctual lights in three.js recompiles every
  // affected material (also in a mirror pass). Keep the shader sizes stable
  // along a walk, while retaining all sources in the native scene export.
  let bank=null;
  const scope=location.search;
  const native=scope.includes('model');
  function reserve(scene){
    if(native||bank||scope.includes('varlights'))return;
    const points=[],spots=[],group=new T.Group();
    group.name='Public rooms • photometric pool';scene.add(group);
    const capacity=matchMedia('(pointer:coarse)').matches?6:9;
    const allocate=(lamp,slot)=>{
       lamp.name='Daylight • active slot '+(slot.length+1);
       lamp.position.set(0,0,-5050);lamp.visible=true;lamp.intensity=0;
       group.add(lamp);
       if(lamp.isSpotLight){
          group.add(lamp.target);lamp.target.position.set(0,-1,-5050)
       }
       slot.push(lamp);
    };
    for(let i=0;i<capacity;i++)allocate(new T.PointLight(0xffffff,0,1,2),points);
    for(let i=0;i<2;i++)allocate(new T.SpotLight(0xffffff,0,1,.6,.4,2),spots);
    bank={group,points,spots,active:0};
    for(let r of entries){
        // Keep source objects in place for onFrame, which can adjust their
        // intensity, colour and visibility. The visitor camera uses layer 0.
        for(const o of r.lights||[])o.layers.set(29);
    }
  }
  function transfer(room,camera){
    if(!bank)return;
    const lights=room?.lightActive?room.lights.filter(o=>o.visible):[];
    let pts=0,sps=0;
    if(lights.length>bank.points.length){
       for(let o of lights){
           const p=o.getWorldPosition(_tmp);
           let r2=p.distanceToSquared(camera.position);
           o.userData._priority=o.intensity/(1.+r2)*Math.min(1,(o.distance**2+1.)/(r2+1.))
       }
       lights.sort((a,b)=>b.userData._priority-a.userData._priority)
    }
    for(const o of lights){
      const isSpot=o.isSpotLight,copy=isSpot?bank.spots[sps++]:bank.points[pts++];
      if(!copy)continue;
      copy.color.copy(o.color);copy.intensity=o.intensity;copy.distance=o.distance;copy.decay=o.decay;
      o.getWorldPosition(copy.position);
      if(isSpot){
        copy.angle=o.angle;copy.penumbra=o.penumbra;
        o.target.getWorldPosition(copy.target.position);
      }
    }
    bank.active=Math.min(pts,bank.points.length)+Math.min(sps,bank.spots.length);
    for(;pts<bank.points.length;pts++){
       let b=bank.points[pts];b.intensity=0;b.distance=.01;b.position.set(0,0,-5050);
    }
    for(;sps<bank.spots.length;sps++){
       let b=bank.spots[sps];b.intensity=0;b.distance=.01;b.position.set(0,0,-5050);b.target.position.set(0,-1,-5050)
    }
  }
  const _tmp=new T.Vector3();
  const api={
    views,entries,registry,reserve,activeCount:()=>bank?.active,
    add(room){
      if(registry.has(room.id))throw Error('Duplicate room '+room.id);
      registry.set(room.id,room);entries.push(room);
      const [x,z,angle]=room.origin,c=Math.cos(angle),s=Math.sin(angle);
      room.local=(X,Z)=>project(c,-s,X-x,Z-z);
      room.world=(u,v)=>{const [dx,dz]=project(c,s,u,v);return [x+dx,z+dz]};
      room.world3=([u,y,v])=>{const [X,Z]=room.world(u,v);return [X,y,Z]};
      for(const view of room.views||[]){
        const data={...view,eye:room.world3(view.eye),aim:room.world3(view.aim),id:room.id};
        views.push(data);
      }
      room.refresh=function(){
        const buckets=new Map();
        for(const [u,v,w,d,a=0,bot=-Infinity,top=Infinity] of room.walls||[]){
          if(![u,v,w,d,a].every(Number.isFinite))throw Error('Bad wall '+room.id);
          const ct=Math.cos(a),st=Math.sin(a),r1=(w*Math.abs(ct)+d*Math.abs(st))*.5+.35,r2=(d*Math.abs(ct)+w*Math.abs(st))*.5+.35;
          const box={u,v,x:w/2,z:d/2,ct,st,bot,top};
          for(let i=Math.floor((u-r1)/grid);i<=Math.floor((u+r1)/grid);i++)
            for(let j=Math.floor((v-r2)/grid);j<=Math.floor((v+r2)/grid);j++){
              const id=i+10000*j;
              if(!buckets.has(id))buckets.set(id,[]);
              buckets.get(id).push(box)
            }
        }
        room.solid=(u,v,y,r=.25)=>{
          const boxes=buckets.get(Math.floor(u/grid)+10000*Math.floor(v/grid));
          if(!boxes)return false;
          for(const b of boxes){
            if(b.bot>y+1.69||b.top<y+.16)continue;
            let x=u-b.u,z=v-b.v;
            const gapU=Math.max(0,Math.abs(x*b.ct+z*b.st)-b.x);
            const gapV=Math.max(0,Math.abs(z*b.ct-x*b.st)-b.z);
            if(gapU*gapU+gapV*gapV<r*r)return true;
          }
          return false
        };
      };
      room.refresh();
      globalThis.RoomAmbient?.apply(T,room);
      for(const obj of room.lights||[])obj.visible=false;
      room.root.userData.room=room.id;
      room.root.updateWorldMatrix(true,true);
      room.box=new T.Box3().setFromObject(room.root);
      room.box.expandByScalar(6);
      return room
    },
    at(x,z,y){
      for(const room of entries){
        const b=room.box;
        if(!b.isEmpty()&&(x<b.min.x||x>b.max.x||z<b.min.z||z>b.max.z))continue;
        const [u,v]=room.local(x,z),floor=room.floor(u,v,y);
        if(floor==null||!Number.isFinite(floor))continue;
        return {id:room.id,room,u,v,floor}
      }
      return null
    },
    clear(x,z,y,r=.25){
      const hit=api.at(x,z,y);
      if(!hit)return null;
      return !hit.room.solid(hit.u,hit.v,hit.floor,r)
    },
    frame(camera,night,draft=false){
      const p=camera.position;
      let closest=Infinity,current=null;
      const asModel=native;
      for(const room of entries){
        const dist=room.box.distanceToPoint(p);
        room.root.visible=asModel||(!draft&&dist<(room.drawDistance||100));
        if(dist<closest){closest=dist;current=room}
      }
      for(const room of entries){
        const on=room===current&&closest<19&&!draft;
        if(room.lightActive!==on){
          for(const obj of room.lights||[])obj.visible=on;
          room.lightActive=on
        }
        if(room.root.visible)room.onFrame?.(camera,night)
      }
      transfer(current,camera)
    }
  };
  D.rooms=api;return api
}
installPublicRooms(THREE,D);
