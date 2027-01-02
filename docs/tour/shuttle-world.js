'use strict';
window.shuttleWorld=(()=>{
 const version='ride4';
 const get=async(name,binary=false)=>{
   const r=await fetch('tour/'+name+'?v='+version,{cache:'default'});
   if(!r.ok)throw Error('Transit asset '+name+' ('+r.status+')');
   return binary?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():r.json()
 };
 // The phone pack has the identical uncompressed road mesh. Finish reading
 // it before constructing canvas signs and the coach. In WebKit a second
 // in-flight gzip response here sometimes terminated the whole web process.
 const layout=get('loops.json').catch(()=>null);
 const pavement=window.phoneHD?null:get('lanes.dat',true).catch(()=>null);
 const color={I:'#fac444',O:'#08704b'};
 function road(T,D,land,buf){
   if(!buf)return;
   const [n,len]=new Uint32Array(buf,0,2),rows=new Int32Array(buf,8,n*3),index=new Uint32Array(buf,8+12*n,len);
   const xyz=new Float32Array(n*3),rgb=new Float32Array(n*3),uv=new Float32Array(n*2);
   const colors=[0x696969,0x898582,0xe6b55e,0xd7d4c6,0xc4b8a6,0x908678,0xe1a849].map(c=>new T.Color(c));
   const bias=[.012,.016,.024,.027,.041,.047,.048];
   for(let i=0;i<n;i++){
     const j=i*3,x=rows[j]/100,z=rows[j+1]/100,k=rows[j+2];
     xyz[j]=x;xyz[j+1]=D.groundAt(x,z)+bias[k];xyz[j+2]=z;
     colors[k].toArray(rgb,j);uv[2*i]=x/5.967;uv[2*i+1]=z/5.967;
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.BufferAttribute(xyz,3));geom.setAttribute('color',new T.BufferAttribute(rgb,3));
   geom.setAttribute('uv',new T.BufferAttribute(uv,2));geom.setIndex(new T.BufferAttribute(index,1));geom.computeVertexNormals();
   // A small tiling luminance map gives the road paint the same grain and
   // shadow response as the asphalt, without a separate material per strip.
   const px=new Uint8Array(256*256*4);let seed=758;
   for(let i=0;i<px.length;i+=4){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const v=210+(seed>>>27)+(seed%43===0?-54:0);
     px[i]=px[i+1]=px[i+2]=v;px[i+3]=255;
   }
   const map=new T.DataTexture(px,256,256,T.RGBAFormat);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.anisotropy=4;
   map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
   const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.925,metalness:0}));
   mesh.receiveShadow=true;mesh.name='Circle Road • bus bays and lane markings';land.add(mesh);
 }
 // The same dimensions drive the model and the walkable footprint.
 function shelter(s){
   if([2,20,23].includes(s.id)||s.key==='I-1')return null;
   return {x:-3.36,w:[1,4,5,6].includes(s.id)?2.78:3.66}
 }
 function stopModel(T,D,kit,parent,s,ids){
    const {group,batch,label}=kit;
    const root=group(s.label+' • bus stop',parent);
    const {tx,tz}=s.pose,[x,z]=s.pad;
    const floor=D.groundAt(x,z)+.04;
    root.position.set(x,floor,z);root.rotation.y=-Math.atan2(tz,tx);
    const h=(u,v)=>D.groundAt(x+tx*u-tz*v,z+tz*u+tx*v)+.042-floor;
    const base=batch(root),{box:B,rod:R}=base;
    const a=1.667,b=.712,y=h(a,b);
    R('steel',0x474e54,[a,y-.105,b],[a,y+2.037,b],.045,12,.034);
    R('body',0x313439,[a,y,b],[a,y+.2,b],.084);
    B('body',0x213447,a,y+2.603,b,.716,1.18,.061,.024);
    const board=(c,w,h)=>{
      c.fillStyle='#132d3f';c.fillRect(0,0,w,h);c.fillStyle='#f0eee6';
      c.font='bold 126px Arial';c.fillText('SBU',w*.29,h*.095,w*.47);
      c.font='bold 64px Arial';c.fillText('TRANSIT',w*.749,h*.102,w*.387);
      c.fillStyle='#f3f0e3';c.fillRect(0,h*.184,w,h*.81);
      c.fillStyle='#10283c';c.font='bold 107px Arial';
      const pieces=s.label.split(' '),half=pieces.length>1?Math.ceil(pieces.length/2):1;
      c.fillText(pieces.slice(0,half).join(' '),w/2,h*(pieces.length===1?.35:.3),w*.91);
      c.fillText(pieces.slice(half).join(' '),w/2,h*.396,w*.91);
      ids.forEach((id,i)=>{
        const z=h*(.496+i*.162);c.fillStyle=color[id];c.fillRect(.073*w,z,w*.212,h*.135);
        c.fillStyle=id==='O'?'#fff':'#19262d';c.font='bold 133px Arial';c.fillText(id,w*.179,z+h*.072);
        c.fillStyle='#1e3344';c.font='bold 84px Arial';c.fillText(id==='I'?'Inner Loop':'Outer Loop',w*.634,z+h*.075,w*.595);
      });
      c.fillStyle='#ab1c38';c.fillRect(w*.07,h*.847,w*.86,h*.011);
      c.fillStyle='#1b3042';c.font='bold 56px Arial';c.fillText('WEST CAMPUS',w*.5,h*.925);
    };
    const sign=label(root,a,y+2.604,b+.032,.695,1.155,0,'#162f43',null);
    const back=sign.mesh.clone();back.rotation.y=Math.PI;back.position.z=b-.032;
    root.add(back);
    let size=1;
    root.userData.lettering=distance=>{
      const res=distance<13**2?768:distance<43**2?256:distance<125**2?96:1;
      if(res!==size){sign(board,res);size=res}
    };
    B('body',0x4a5458,a,y+1.427,b,.319,.481,.085,.022);
    B('body',0xede7d0,a,y+1.429,b-.045,.284,.439,.009);
    for(let i=0;i<9;i++)B('body',i===0?0xb51938:0x909da2,a,y+1.585-i*.039,b-.052,.235,i===0?.036:.01,.003);
    const frame=shelter(s);
    if(frame){
       const {x,w}=frame;
       const level=h(x,1);
       for(const u of [x-w/2,x+w/2])for(const v of [.294,1.62]){
         const foot=h(u,v);
         B('steel',0x34464c,u,(foot+level+2.4)/2-.02,v,.075,level-foot+2.48,.075);
       }
       B('glass',0x789392,x,level+1.299,1.61,w,2.02,.024);
       for(const u of [x-w/2,x+w/2])B('glass',0x789392,u,level+1.32,.949,.024,1.983,1.295);
       for(const k of [.341,1.063,2.298])B('steel',0x526160,x,level+k,1.613,w,.049,.047);
       B('steel',0x405457,x,level+1.385,1.615,.037,2.129,.03);
       B('body',0x48625f,x,level+2.412,.955,w+.32,.196,1.829,.061);
       for(const s of [-1,1])B('body',0x557071,x,level+2.587,.962+s*.449,w+.277,.082,.997,.025,s*.177);
       for(const u of [x-.813,x+.813]){
         B('steel',0x383f42,u,level+.261,1.17,.065,.585,.076);
         B('steel',0x383f42,u,level+.053,1.17,.096,.105,.449);
       }
       for(let i=0;i<5;i++)B('body',0x8d6749,x,level+.493,.972+.098*i,2.24,.064,.085,.015);
       for(let i=0;i<3;i++)B('body',0x8b6143,x,level+.659+.116*i,1.431,2.24,.106,.041,.018);
       for(const u of [x-.813,x+.813])B('steel',0x303e42,u,level+.699,1.458,.065,.496,.053);
    }
    base.finish();
    return root;
 }
 async function prepare(T,D,street,land){
   const data=await Promise.race([layout,new Promise(ok=>setTimeout(()=>ok(null),3600))]);
   if(!data)return;
   const routes={I:new CampusLoop(data,'I'),O:new CampusLoop(data,'O')};
   const platforms=[...routes.I.stops,...routes.O.stops.filter(s=>s.id===1||s.id>8)];
   const moves=new Map(data.fixtures.map(row=>[row[0]+','+row[1],row.slice(2)]));
   D.lamps=D.lamps.map(([x,z])=>moves.get(x+','+z)||[x,z]).filter(p=>p.length===2);
   D.inBusZone=(x,z)=>{
      if(!(x< -206 && x> -402 && z< -655 && z> -906))return false;
      const p=routes.O.data.line;
      for(let i=0;i<p.length;i+=2)if((p[i]-x)**2+(p[i+1]-z)**2<4.62**2)return true;
      return platforms.some(s=>(x-s.pad[0])**2+(z-s.pad[1])**2<8.3**2);
   };
   const group=new T.Group();group.name='Campus transit';street.add(group);
   const clock=new ShuttleClock(routes.I);
   const model=campusCoach(T,D,group);
   const stands=platforms.map(s=>({s,frame:shelter(s),object:stopModel(T,D,model,group,s,s.id>=4&&s.id<=8?['I','O']:[s.key[0]])}));
   if(pavement)pavement.then(buf=>road(T,D,land,buf)).catch(()=>{});
   else road(T,D,land,phoneHD.view(Uint8Array,...D.busLanes).slice().buffer);
   let wasVisible=false,lastX=Infinity,lastZ=Infinity;
   function update(camera,night){
      const {x,z}=camera.position;
      if(Math.abs(x-lastX)+Math.abs(z-lastZ)>6){
        for(const {s,object} of stands){
          const distance=(x-s.pad[0])**2+(z-s.pad[1])**2;
          object.visible=distance<207**2;object.userData.lettering(distance)
        }
        lastX=x;lastZ=z;
      }
      const [bx,bz]=clock.line.at(clock.d),visible=(bx-x)**2+(bz-z)**2<346**2;
      if(visible||wasVisible)model.sync(clock,night,visible);
      wasVisible=visible;
   }
   let at,route,body;
   function vehicle(){
      if(route!==clock.line||at!==clock.d){
        route=clock.line;at=clock.d;body=route.pose(at)
      }
      return body;
   }
   function blocked(x,z){
      const p=vehicle(),a=x-p.x,b=z-p.z;
      if(Math.abs(a)<6&&Math.abs(b)<6&&Math.abs(a*p.tx+b*p.tz)<5.27&&Math.abs(b*p.tx-a*p.tz)<1.5)return true;
      for(const {s,frame} of stands){
        const a=x-s.pad[0],b=z-s.pad[1];
        if(Math.abs(a)>6.2||Math.abs(b)>6.2)continue;
        const {tx,tz}=s.pose,u=a*tx+b*tz,v=b*tx-a*tz;
        if((u-1.667)**2+(v-.712)**2<.35**2)return true;
        if(!frame||v<.05||v>1.86)continue;
        const edge=Math.abs(u-frame.x);
        if(edge<frame.w/2+.23&&(edge>frame.w/2-.23||v>1.38||edge<1.35&&v>.69))return true;
      }
      return false
   }
   // Avoid driving through someone walking across the lane. Test the curved
   // approach as well as the current body, leaving the kerb free for boarding.
   function yieldsTo(x,z){
      const p=vehicle(),a=x-p.x,b=z-p.z;
      if(a*a+b*b>13**2)return false;
      if(Math.abs(b*p.tx-a*p.tz)<1.51&&a*p.tx+b*p.tz<5.4&&a*p.tx+b*p.tz>-5.26)return true;
      const look=clock.line.pose(clock.d+Math.min(1.6,clock.v*.13+.18));
      const i=x-look.x,j=z-look.z;
      return Math.abs(j*look.tx-i*look.tz)<1.52&&i*look.tx+j*look.tz<5.48&&i*look.tx+j*look.tz>0;
   }
   D.shuttle={clock,routes,platforms,model,stands,update,blocked,yieldsTo};
 }
 return {prepare};
})();
