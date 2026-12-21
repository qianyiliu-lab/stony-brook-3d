function interiorWing(T,scene,center){
const D={localEdition:true,fromLawn:(x,z)=>[x,z]};
// Geometry tools shared by the public rooms, water works and site furniture.
// Dimensions are in metres. Positive planar rotation takes +X towards +Z.
class Fabric {
 constructor(T,root) {
   this.T=T;this.root=root;this.parts=new Map();this.rgb=new T.Color();
   this.p=new T.Vector3();this.q=new T.Vector3();this.r=new T.Vector3();
 }
 surface(name,options={}){
   const m=new this.T.MeshStandardMaterial({vertexColors:true,roughness:.78,...options});
   m.name=name;return m
 }
 part(m){
   if(!this.parts.has(m))this.parts.set(m,{p:[],n:[],c:[],i:[],t:[]});
   return this.parts.get(m)
 }
 pt(b,x,y,z,nx,ny,nz,col,u,v,strength=1){
   const c=typeof col==='number'?this.rgb.setHex(col):col;
   b.p.push(x,y,z);b.n.push(nx,ny,nz);b.t.push(u,v);
   b.c.push(c.r*strength,c.g*strength,c.b*strength);return b.p.length/3-1
 }
 quad(m,P,Q,R,S,color,scale=1,offset=[0,0],ao=[1,1,1,1]){
   const b=this.part(m);
   const east=this.p.fromArray(Q).sub(this.q.fromArray(P)),south=this.r.fromArray(S).sub(this.q);
   const n=this.q.crossVectors(east,south).normalize(),u=east.length()/scale,v=south.length()/scale;
   const [l,t]=offset,i=b.p.length/3;
   this.pt(b,...P,n.x,n.y,n.z,color,l,t,ao[0]);this.pt(b,...Q,n.x,n.y,n.z,color,l+u,t,ao[1]);
   this.pt(b,...R,n.x,n.y,n.z,color,l+u,t+v,ao[2]);this.pt(b,...S,n.x,n.y,n.z,color,l,t+v,ao[3]);
   b.i.push(i,i+1,i+2,i,i+2,i+3);
 }
 // Rounded edges follow a constant spherical radius even on slender pieces.
 block(m,col,x,y,z,w,h,d,a=0,bevel=0,scale=1,base=1){
   const b=this.part(m),e=[w*.5,h*.5,d*.5],r=Math.min(...e)*.96;
   if(r<=0)throw Error('Degenerate block '+m.name);
   const rad=Math.min(bevel,r),ct=Math.cos(a),st=Math.sin(a);
   const q=[0,0,0],g=[0,0,0],normal=[0,0,0];
   const uv0=x*.718+z*.312,uv1=y*.413+z*.182;
   for(let i=0;i<3;i++)for(let side=-1;side<=1;side+=2){
     const j=(i+(side>0?1:2))%3,k=3-i-j;
     const N=rad?4:2,o=b.p.length/3;
     for(let v=0;v<N;v++)for(let u=0;u<N;u++){
       q[i]=e[i]*side;
       q[j]=u===0?-e[j]:u===N-1?e[j]:(u===1?-1:1)*(e[j]-rad);
       q[k]=v===0?-e[k]:v===N-1?e[k]:(v===1?-1:1)*(e[k]-rad);
       if(!rad){
          g[0]=q[0];g[1]=q[1];g[2]=q[2];normal[i]=side;normal[j]=normal[k]=0;
       }else{
          for(let l=0;l<3;l++){
            g[l]=Math.max(-e[l]+rad,Math.min(e[l]-rad,q[l]));normal[l]=q[l]-g[l]
          }
          let len=Math.hypot(...normal);
          for(let l=0;l<3;l++){normal[l]/=len;g[l]+=normal[l]*rad}
       }
       this.pt(b,x+ct*g[0]-st*g[2],y+g[1],z+st*g[0]+ct*g[2],
          ct*normal[0]-st*normal[2],normal[1],st*normal[0]+ct*normal[2],col,
          (uv0+(i===0?g[2]:g[0]))/scale,(uv1+(i===1?g[2]:g[1]))/scale,1.-(1-base)*(.5-.5*g[1]/e[1]));
       if(u&&v){const off=o+u+N*v;b.i.push(off-1-N,off-N,off,off-1-N,off,off-1)}
     }
   }
 }
 beam(m,col,p,q,w,h,rad=0){
   const dx=q[0]-p[0],dz=q[1]-p[1];
   this.block(m,col,(p[0]+q[0])*.5,h[0],(p[1]+q[1])*.5,Math.hypot(dx,dz),h[1],w,Math.atan2(dz,dx),rad)
 }
 rod(m,col,P,Q,r,rb=r,N=10,caps=true){
   const b=this.part(m),ax=this.p.fromArray(Q).sub(this.q.fromArray(P)),L=ax.length();
   if(L<1e-5)return;ax.divideScalar(L);
   const sy=Math.abs(ax.y)<.92;
   let e=this.q.set(0,sy?1:0,sy?0:1).cross(ax).normalize(),f=this.r.crossVectors(ax,e);
   let o=b.p.length/3, slope=(r-rb)/L,t=1/Math.sqrt(1+slope*slope);
   for(let end=0;end<2;end++)for(let i=0;i<=N;i++){
     const angle=i*2*Math.PI/N,ct=Math.cos(angle),st=Math.sin(angle),g=end?rb:r,pt=end?Q:P;
     let nx=e.x*ct+f.x*st,ny=e.y*ct+f.y*st,nz=e.z*ct+f.z*st;
     this.pt(b,pt[0]+nx*g,pt[1]+ny*g,pt[2]+nz*g,(nx+slope*ax.x)*t,(ny+slope*ax.y)*t,(nz+slope*ax.z)*t,col,i/N,end*L);
     if(end&&i){let h=o+i;b.i.push(h-1,h,h+N+1,h-1,h+N+1,h+N)}
   }
   if(caps)for(let i=1;i<N-1;i++){let k=o+N+1;b.i.push(o,o+i+1,o+i,k,k+i,k+i+1)}
 }
 flush(){
   const T=this.T,list=[];
   for(let [mat,b] of this.parts){
     if(!b.p.length)continue;
     const geo=new T.BufferGeometry();
     for(let [key,field,d] of [['position','p',3],['normal','n',3],['color','c',3],['uv','t',2]])geo.setAttribute(key,new T.Float32BufferAttribute(b[field],d));
     geo.setIndex(b.i);geo.computeBoundingSphere();
     const o=new T.Mesh(geo,mat);o.name=mat.name;
     o.castShadow=!mat.transparent;o.receiveShadow=true;this.root.add(o);list.push(o)
   }
   this.parts.clear();return list
 }
}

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

// Ficus benjamina. Branch forks rise first and then trail below the terminal
// arch. Each alternate leaf has a folded blade, curved edge and pointed tip.
// The dimensions are in metres. No camera-facing planes are used.
function courtyardFig(F,T,material,u,y,v,height=3.88,pot=.407,seed=2331,density=1){
 const {PI,sin,cos,atan2,hypot,max,min}=Math,tau=2*PI,h=height,green=material.green,bark=material.bark,
       ceramic=material.ceramic,soil=material.soil,twig=material.twig||bark;
 const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rnd(),choose=a=>a[Math.floor(rnd()*a.length)];
 const pt=(a,b,f)=>a.map((x,i)=>x+f*(b[i]-x));
 function stem(P,Q,r,rt=r,col=0x6d5943,N=6,m=bark){F.rod(m,col,P,Q,r,rt,N,false)}
 function leaf(base,azimuth,pitch,roll,len,width,sun,col,young=false){
   const part=F.part(green),ca=cos(azimuth),sa=sin(azimuth),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
   const tangent=[ca*cp,sp,sa*cp],normal=[-ca*sp,cp,-sa*sp],edge=[-sa,0,ca];
   // Fold about the midrib in the plane of the lamina.
   const wdir=edge.map((x,i)=>x*cr+normal[i]*sr),nd=normal.map((x,i)=>x*cr-edge[i]*sr);
   const N=young?6:4,k=range(.137,.245),twist=range(-.205,.179),curl=range(.057,.159);
   for(let i=0;i<=N;i++){
     const t=i/N,breadth=width*(.006+.994*Math.pow(max(0,sin(PI*Math.pow(t,young?.649:.856))),young?.66:1.074));
     for(let j=-1;j<=1;j++){
       const d=j*breadth,fold=k*Math.abs(d)+t*twist*d,arc=len*curl*(3.6*t*(1.-t)-.32*t);
       const a=3.6*curl*(2*t-1)+.32*curl,b=-k*j-twist*t,s=1./hypot(a,b,1);
       const xyz=base.map((x,i)=>x+t*len*tangent[i]+(fold+arc)*nd[i]+d*wdir[i]);
       const n=nd.map((x,i)=>s*(x+a*tangent[i]+b*wdir[i]));
       let off=F.pt(part,...xyz,...n,col,t,.5+.5*j,sun*(.745+.251*t)*(j===0?1.1:1));
       if(i&&j!==-1)part.i.push(off-4,off-3,off,off-4,off,off-1)
     }
   }
 }
 const rim=pot*1.493,bottom=y+.018,throat=y+rim;
 const body=[[-.002,.92],[.023,.928],[.027,.984],[.034,.991],[.472,.996],[.945,1],[.974,1.018],[.996,1.013],[1.002,.99],[1.002,.959],[.986,.951],[.918,.946]];
 for(let i=0;i<body.length-1;i++){
   const [a,r]=body[i],[b,s]=body[i+1];
   stem([u,bottom+rim*a,v],[u,bottom+rim*b,v],pot*r,pot*s,i===0?0x0f1012:0x202828,48,ceramic)
 }
 F.rod(soil,0x423526,[u,throat-.068,v],[u,throat-.036,v],pot*.948,pot*.952,44,true);
 for(let i=0;i<140*density;i++){
   const a=rnd()*tau,L=pot*Math.sqrt(rnd())*.906,x=u+L*cos(a),z=v+L*sin(a),k=range(.009,.046);
   F.block(soil,choose([0x574332,0x5f4831,0x755939,0x443329,0x302823]),x,throat+range(-.039,-.032),z,k,.012,.019,rnd()*tau)
 }
 const wood=[0x574336,0x514135,0x5b4332,0x775f4a,0x6e5946];
 const greenHue=[0x397222,0x254b19,0x2f631b,0x58742e,0x385728,0x255022,0x37571d,0x2b692c];
 const lightHue=[0x87aa40,0x789535,0x66a139,0x919f43,0x80962c];
 const top=h-rim;
 for(let i=0;i<8;i++){
   const azimuth=i*2.411-rnd(),dx=cos(azimuth),dz=sin(azimuth),lean=h*(.037+.166*rnd())*(i<2?.39:1);
   const root=[u+dx*pot*.344,throat-.049,v+dz*pot*.353],H=top*(i===0?.978:i===1?.915:range(.601,.967)),
         end=[u+lean*dx,throat+H,v+lean*dz];
   let P=root,r=range(.011,.028)*Math.sqrt(h/4);
   for(let j=0;j<=8;j++){
     const f=(j+1)/9,Q=pt(root,end,f),dev=sin(PI*f)*.068;
     Q[0]+=cos(j*.57+azimuth)*dev;Q[2]+=sin(j*.57+azimuth)*dev;
     const rt=r*(.906-f*.19);
     stem(P,Q,r,rt,choose(wood),8);
     if(j>1||rnd()<.164){
       const a=azimuth+range(-1.794,1.807),ca=cos(a),sa=sin(a),
             len=range(.097,.226)*top*(1.-.43*f),drop=range(-.136,.338)*len,peak=range(.14,.39)*len;
       let q=P,R=rt*.679;
       for(let n=1;n<=5;n++){
         let t=n/5,sub=[P[0]+ca*len*t+range(-.043,.04),P[1]+drop*t+peak*sin(t*PI),P[2]+sa*len*t+range(-.03,.026)];
         const fillet=.001+.003*(1-t);
         stem(q,sub,R,fillet,choose(wood));
         let tw=n%2?1:-1;
         if(n>1||rnd()<.5){
           for(let m=0;m<(n===5?2:1);m++){
             let A=a+tw*range(.267,1.269),dL=range(.118,.37)*Math.sqrt(h/3.7),dy=-range(.14,.48)*Math.sqrt(h/3.74);
             let last=sub,Y=range(.045,.118),N=Math.max(5,Math.round(range(10,18)*density));
             let base=rnd()*tau;
             for(let k=0;k<N;k++){
               let g=(k+1)/N,angle=A+.346*sin(g*PI+tw);
               const p=[sub[0]+dL*g*cos(angle),sub[1]+g*dy+sin(PI*g)*Y,sub[2]+dL*g*sin(angle)];
               if(k===N-1||k%3===2){stem(last,p,.00166*(1-g)+.00055,.00126*(1-g)+.00032,0x52652e,4,twig);last=p}
               let young=(k===N-1&&rnd()<.66)||rnd()<.032,al=base+k*2.899+range(-.46,.46),l=range(.059,.14)*Math.sqrt(h/3.8),dl=1.-g*.161;
               const exp=.672+.128*t+.23*f+.114*g;
               leaf(p,al,range(-1.108,.326)-g*.49,range(-.785,.744),l*dl,l*range(.149,.217),exp,choose(young?lightHue:greenHue));
             }
             tw*=-1;
           }
         }
         R=fillet;q=sub
       }
     }
     P=Q;r=rt
   }
 }
 // Trailing heart-leaved ground cover at the foot of the tree.
 for(let i=0;i<9;i++){
    let a=i*2.413+range(-.287,.287),x=cos(a),z=sin(a),base=[u+x*.143,throat-.05,v+z*.143],p=base;
    const length=range(.11,.392),d=i===3||i===6?-.239:range(.011,.422);
    for(let j=1;j<=8;j++){
      const f=j/8,A=a+range(-.257,.186),q=[base[0]+length*f*cos(A),base[1]+d*f+.158*sin(PI*f),base[2]+length*f*sin(A)];
      stem(p,q,.0027,.002,0x6f963d,5,twig);
      let b=A+(j%2?1:-1)*range(.24,1.33),L=range(.069,.158);
      leaf(q,b,range(-.43,.767),range(-.41,.446),L,L*range(.286,.413),.938,choose(j>4?lightHue:greenHue),true);p=q
    }
 }
}

function melvilleStudio(T,D,root){
 const f=new Fabric(T,root),PI=Math.PI,tau=2*PI,co=Math.cos,si=Math.sin,walls=[],lights=[],views=[];
 const B=f.block.bind(f),Q=f.quad.bind(f);
 // Flat, separately shaded caps keep small brass fittings from looking
 // inflated. The original side vertices belong only to the smooth rim.
 function rod(m,col,P,S,r,rb=r,N=10,caps=true){
   const part=f.part(m),base=part.p.length/3;
   f.rod(m,col,P,S,r,rb,N,false);
   if(!caps||base===part.p.length/3)return;
   const dx=S[0]-P[0],dy=S[1]-P[1],dz=S[2]-P[2],inv=1/Math.hypot(dx,dy,dz);
   for(let k=0;k<2;k++){
     const d=k?inv:-inv,cap=part.p.length/3;
     for(let j=0;j<N;j++){
       const q=(base+k*(N+1)+j)*3;
       f.pt(part,part.p[q],part.p[q+1],part.p[q+2],dx*d,dy*d,dz*d,col,
          .5+.49*co(tau*j/N),.5+.49*si(tau*j/N));
       if(j>1){
         if(k)part.i.push(cap,cap+j-1,cap+j);
         else part.i.push(cap,cap+j,cap+j-1)
       }
     }
   }
 }
 let seed=377418;
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*next(),use=l=>l[(next()*l.length)|0];
 const rgba=(c,x=1)=>new T.Color(c).multiplyScalar(x);
 const material=(n,p={})=>f.surface('Melville • '+n,p);
 function texture(size,draw,name,col=true){
   const cv=document.createElement('canvas');cv.width=cv.height=size;
   draw(cv.getContext('2d'),size);
   const m=new T.CanvasTexture(cv);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;
   if(col)m.colorSpace=T.SRGBColorSpace;
   m.name='Galleria • '+name;return m;
 }
 // Procedural finishes share the same millimetre relief and mottling in
 // the online view and GLB export. Stable spatial seeds do not advance the
 // furniture generator, preserving every occupied chair and route.
 function grain(i,j=0,id=0){
   let t=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(id|0,1274126177);
   t=Math.imul(t^(t>>>13),1274126177);
   return ((t^(t>>>16))>>>0)/4294967296;
 }
 const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
 function marbling(u,v,n,m,id=0){
   let x=(1+u-Math.floor(u))%1*n,y=(1+v-Math.floor(v))%1*m;
   const ix=x|0,iy=y|0,i=(ix+1)%n,j=(iy+1)%m,s=ease(x-ix),t=ease(y-iy);
   return (grain(ix,iy,id)*(1-s)+grain(i,iy,id)*s)*(1-t)+(grain(ix,j,id)*(1-s)+grain(i,j,id)*s)*t
 }
 function relief(name,n,metres,pixel,opts={}){
   const rgb=new Uint8ClampedArray(n*n*4),rgh=new Uint8ClampedArray(n*n*4);
   const nor=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n);
   const [u,v]=Array.isArray(metres)?metres:[metres,metres];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const d=pixel((i+.5)/n,(j+.5)/n,i,j),l=j*n+i,k=l*4;
     rgb[k]=d[0];rgb[k+1]=d[1];rgb[k+2]=d[2];height[l]=d[4];
     rgh[k]=rgh[k+1]=rgh[k+2]=d[3]*255;
     rgb[k+3]=rgh[k+3]=nor[k+3]=255;
   }
   // Derivatives of relief heights in millimetres. Canvas V is upside down.
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const ix=j*n+i,k=ix*4;
     const dx=(height[j*n+(i+n-1)%n]-height[j*n+(i+1)%n])*n/(2000*u);
     const dy=(height[(ix+n)%(n*n)]-height[(ix+n*n-n)%(n*n)])*n/(2000*v);
     const len=126.9/Math.sqrt(dx*dx+dy*dy+1);
     nor[k]=127.5+dx*len;nor[k+1]=127.5+dy*len;nor[k+2]=127.5+len
   }
   function layer(p,nm,color=false){return texture(n,ctx=>{
     const im=ctx.createImageData(n,n);im.data.set(p);ctx.putImageData(im,0,0)
   },name+' • '+nm,color)}
   return material(name,{map:layer(rgb,'albedo',true),roughnessMap:layer(rgh,'roughness'),
     roughness:1,normalMap:layer(nor,'relief'),...opts})
 }
 // A single indexed sweep with transported cross sections keeps polished
 // aluminium, welt piping and electrical leads continuous through bends.
 function conduit(mat,color,points,radius,N=8,cap=true,scale=1){
   const part=f.part(mat),n=points.length;
   let previous=null,binormal=new T.Vector3(),total=0;
   const step=new T.Vector3(),cross=new T.Vector3(),tangent=new T.Vector3();
   const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3();
   for(let i=0;i<n;i++){
     const p=points[i],r=typeof radius==='number'?radius:radius[i];
     a.fromArray(points[Math.max(0,i-1)]);b.fromArray(points[Math.min(n-1,i+1)]);
     tangent.subVectors(b,a).normalize();
     if(i===0)axis.set(Math.abs(tangent.y)>.95?1:0,Math.abs(tangent.y)>.95?0:1,0);
     else total+=step.fromArray(p).distanceTo(a);
     binormal.crossVectors(tangent,axis).normalize();axis.crossVectors(binormal,tangent).normalize();
     let ring=part.p.length/3;
     for(let j=0;j<=N;j++){
       const phi=tau*j/N;
       cross.copy(axis).multiplyScalar(co(phi)).addScaledVector(binormal,si(phi));
       let k=f.pt(part,p[0]+r*cross.x,p[1]+r*cross.y,p[2]+r*cross.z,
          cross.x,cross.y,cross.z,color,total/scale,tau*r*j/N/scale);
       if(i&&j)part.i.push(previous+j-1,previous+j,k,previous+j-1,k,k-1)
     }
     previous=ring;
     if(cap&&(i===0||i===n-1)){
       const sign=i===0?-1:1;
       const k=f.pt(part,...p,tangent.x*sign,tangent.y*sign,tangent.z*sign,color,.5,.5);
       for(let j=0;j<N;j++){
         let q=(ring+j)*3;
         f.pt(part,part.p[q],part.p[q+1],part.p[q+2],tangent.x*sign,tangent.y*sign,tangent.z*sign,
            color,.5+.49*co(tau*j/N),.5+.49*si(tau*j/N));
         if(sign===1)part.i.push(k,k+1+j,k+1+(j+1)%N);
         else part.i.push(k,k+1+(j+1)%N,k+1+j)
       }
     }
   }
 }
 function curve(a,b,c,d,n,points=[]){
   for(let i=Number(points.length!==0);i<=n;i++){
     const t=i/n,s=1-t;
     points.push(a.map((x,k)=>x*s*s*s+b[k]*3*s*s*t+c[k]*3*t*t*s+d[k]*t*t*t))
   }
   return points
 }
 // The online renderer keeps the number of local light slots fixed, so a
 // distant wall light cannot depend on winning the distance sort. Project the
 // actual gallery globe positions and ceiling planes onto glossy surfaces in
 // local room coordinates. Cycles uses the physical lights and actual bounces.
 function interiorLight(m,style){
   if(location.search.includes('model'))return;
   const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+' • Melville v3 '+style;
   m.onBeforeCompile=function(shader,renderer){
     prior.call(this,shader,renderer);
     shader.vertexShader='varying vec3 melPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nmelPos=position;');
     const snippets={
       acoustic:`
         vec3 porous=totalDiffuse*vec3(.908,.996,1.094);
         float hot=max(0.,max(max(porous.r,porous.g),porous.b)-.616);
         outgoingLight=porous/(1.+.872*hot)+totalSpecular/(1.+1.722*totalSpecular);
       `,
       plaster:`
         if(p.y>4.5&&p.y<5.89&&p.x< -48.97&&p.x> -82.261){
           bool north=p.z< -40.;
           float z=north?-44.74:-35.266;
           float x=-81.515+5.83*clamp(floor((p.x+81.515)/5.83+.5),0.,4.);
           if(abs(p.z-z)<.138&&(north||x< -57.868)){
             vec2 delta=p.xy-vec2(x,5.279);
             float direct=exp(-dot(delta,delta)*6.43);
             float beam=(.074+max(.0,delta.y)*.4);
             float spill=smoothstep(-.071,.103,delta.y)*exp(-delta.x*delta.x/(beam*beam))*
                           exp(-abs(delta.y)*4.66);
             outgoingLight+=diffuseColor.rgb*vec3(1.,.765,.433)*(.414*direct+1.319*spill);
           }
         }
         float wear=.047*(1.-smoothstep(.51,1.391,p.y));
         outgoingLight*=1.-wear;
       `,
       globe:`
         float rim=pow(1.-max(0.,dot(V,normal)),2.47);
         float roof=smoothstep(.41,.443,R.y)*(1.-smoothstep(.692,.782,R.y));
         float strip=(1.-smoothstep(.027,.063,abs(R.x-.218)))*smoothstep(-.81,.58,R.y);
         float bulbs=pow(max(0.,dot(R,normalize(vec3(.21,.68,-.84)))),99.);
         outgoingLight+=vec3(.822,.916,1.)*(rim*.88+roof*.38+strip*.79+bulbs*1.17);
         diffuseColor.a+=.482*rim;
       `,
       brick:`
         bool west=p.x< -47.7;
         float z=-22.48+4.57*clamp(floor((p.z+22.48)/4.57+.5),0.,12.);
         bool clear=west?(abs(z-5.3)>2.54):(abs(z-4.32)>2.53&&(z<11.9||z>23.));
         if(clear && abs(p.y-3.11)<3.1){
           vec3 delta=vec3(west?-48.292:-39.504,west?3.11:3.154,z)-p;
           float r2=dot(delta,delta),r=sqrt(max(.011,r2));
           float projected=max(0.,dot(N,delta/r));
           float falloff=projected*min(1.31,.149/(r2+.027));
           float spec=max(0.,dot(R,delta/r));
           float lobe=pow(spec,1.85/max(.004,micro*micro+.0256/(.005+r2)));
           float glint=(.075+.149*F)*lobe/(.051+.691*r2*micro);
           outgoingLight+=vec3(1.,.815,.504)*(glint+falloff*diffuseColor.rgb);
         }
         // Subtle low-frequency soil close to the mop line.
         float plaster=.029*sin(p.z*.681+.412*p.y)+.022*cos(p.z*2.34-p.y*.437)+.018*sin(p.z*3.379+p.y*2.342);
         float oldLine=1.-smoothstep(.38,1.89,p.y);
         outgoingLight*=1.-(.153+.026*sin(p.z*2.2))*oldLine+plaster;`,
       tile:`
         float dy=max(.062,R.y-.3696068*R.x);
         float dt=(14.374+.3696068*(p.x+44.)-p.y)/dy;
         vec3 roof=p+R*dt;
         float blur=min(7.5,dt*micro*.85);
         float sky=(1.-smoothstep(2.72-blur,3.9+blur,abs(roof.x+44.5)))*
           (1.-smoothstep(28.-blur,30.3+blur,abs(roof.z-4.91)))*smoothstep(.035,.21,dy);
         float glint=0.;
         float t=2.63/max(.041,R.y);
         vec3 reflected=p+R*t;
         for(int i=0;i<2;i++){
           float z=-22.48+4.57*clamp(floor((reflected.z+22.48)/4.57+.5),0.,12.);
           if(i==0?(abs(z-5.3)>2.54):(abs(z-4.32)>2.53&&(z<11.9||z>23.))){
             vec2 q=reflected.xz-vec2(i==0?-48.292:-39.504,z);
             float width=.161+min(2.61,t*micro*.79);
             q.y*=max(.185,R.y);
             glint+=exp(-dot(q,q)/(width*width))*(.167/width)*smoothstep(.027,.139,R.y);
           }
         }
         float wear=clamp(1.-roughnessFactor*1.064,.0,.864);
         outgoingLight=totalDiffuse+totalSpecular/(1.+1.467*totalSpecular);
         outgoingLight+=wear*(F+.043)*2.13*(vec3(.88,.966,1.)*sky+.96*vec3(1.,.821,.611)*glint);
         outgoingLight*=1.-.151*(1.-smoothstep(0.,1.97,min(p.x+48.63,-39.16-p.x)));`,
       chair:`
         float sky=smoothstep(.01,.97,R.y);
         float lift=smoothstep(.029,.328,p.y-.47);
         outgoingLight+=lift*(.225+sky*.62)*F*vec3(.781,.852,.989)*clamp(1.-roughnessFactor,.0,.821);`,
       tread:`
         // The real matte crimson studs catch slim silver highlights.
         // Compress the small dynamic point source to a finite coffer,
         // rather than bleaching the whole tread at a glancing angle.
         vec3 ceiling=p+R*(8.12-p.y)/max(.068,R.y);
         vec2 cell=abs(fract((ceiling.xz-vec2(-49.541,-35.741))/vec2(.915,.942))-.5);
         float beam=1.-smoothstep(.223,.497,max(cell.x,cell.y));
         float reach=smoothstep(.097,.328,R.y);
         float line=exp(-abs(R.y-.214)*47.)*.32;
         float clear=clamp(1.06-roughnessFactor*1.64,.02,.73);
         vec3 luminous=totalSpecular/(1.+totalSpecular*1.96);
         outgoingLight=totalDiffuse*.801+luminous*.487;
         outgoingLight+=vec3(.942,.918,.887)*F*clear*(.088+.248*reach*beam+line);
       `,
       rail:`
         float broad=smoothstep(-.13,.28,R.y);
         float high=smoothstep(.2,.68,R.y);
         vec3 view=p+R*(8.16-p.y)/max(.083,R.y);
         vec2 cell=abs(fract((view.xz-vec2(-49.54,-35.74))/vec2(.915,.942))-.5);
         float mask=1.-smoothstep(.234,.49,max(cell.x,cell.y));
         float white=mix(.21,.86,broad)+.99*high*(.23+mask*.77);
         float seam=exp(-abs(R.y-.169)*38.);
         outgoingLight=totalDiffuse*.938+totalSpecular/(1.+totalSpecular*1.415);
         outgoingLight+=vec3(.98,.975,.951)*(.673*white+seam)*F*clamp(1.-roughnessFactor,.0,.847);`,
       steel:`
         float soft=smoothstep(-.44,.76,R.y),high=smoothstep(.1,.64,R.y);
         float seam=.426*exp(-abs(R.y-.227)*39.);
         float band=.297*exp(-abs(R.y+.337)*22.);
         float floorBand=.073*smoothstep(.76,.946,abs(R.z));
         float glint=.026+.087*soft+high*.064+seam+band+floorBand;
         outgoingLight=.518*totalDiffuse+totalSpecular/(1.+totalSpecular*1.72);
         outgoingLight+=vec3(.925,.975,1.)*glint*(.919+F);`,
       work:`
         float s=smoothstep(.032,.419,R.y);
         vec3 view=p+R*((p.z>0.?3.7:(p.y>4.55?8.12:4.32))-p.y)/max(.072,R.y);
         vec2 cell=abs(fract(view.xz/vec2(4.691,4.662))-.5);
         float panel=1.-smoothstep(.256,.52,max(cell.x,cell.y));
         outgoingLight+=s*vec3(.896,.913,.968)*F*(.192+.413*panel)*clamp(1.-roughnessFactor,0.,.71);`
     };
     shader.fragmentShader='varying vec3 melPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       {
         vec3 p=melPos;
         vec3 V=normalize(vViewPosition);
         vec3 d=inverseTransformDirection(reflect(-V,normal),viewMatrix);
         vec3 n=inverseTransformDirection(normal,viewMatrix);
         const mat2 rot=mat2(.9877,-.15636,.15636,.9877);
         vec3 R=d;R.xz=rot*d.xz;
         vec3 N=n;N.xz=rot*n.xz;
         float F=.038+.657*pow(1.-clamp(dot(normal,V),0.,1.),5.);
         float micro=max(.016,roughnessFactor*roughnessFactor);
         ${snippets[style]}
       }
       #include <opaque_fragment>`);
   };
 }
 const finishWork={grain,sat,ease,marbling,relief,conduit,curve,interiorLight};
 // Running bond on the painted walls, interleaved 2:1 fired pavers on
 // the gallery floor. A 1.76 m tile closes after sixteen transverse units.
 // Hash the actual origin of each stretcher, including repeats crossing UV=0.
 function ceramics(paver){
   // Freeze the layout stream from the earlier 1024 px material builder.
   for(let i=0;i<1048576+32*(paver?8:22);i++)next();
   const unit=paver?110:78.4,half=paver?110:107.8;
   return relief(paver?'brown ceramic pavers':'painted clay brick',1024,paver?1.76:1.725,
   (u,v,i,j)=>{
     let x=u*(paver?16:8),y=v*(paver?16:22);
     if(!paver){
       const n=marbling(u,v,25,35,184)-.5,edge=marbling(u,v,51,84,96)-.5;
       x=(x+8+.014*n+.007*edge)%8;y=(y+22+.048*n+.026*edge)%22;
       if((y|0)&1)x+=.5
     }
     let ix=x|0,iy=y|0,a=x-ix,b=y-iy;
     if(paver){
       const d=(ix-iy+16)%4;
       if(d<2){a=(a+d)*.5;ix=(16+ix-d)%16}
       else{const t=a;a=(b+3-d)*.5;b=t;iy=(iy+d-3+16)%16}
     }else ix%=8;
     const kiln=grain(ix,iy,386)-.5,heat=grain(ix,iy,104)-.5;
     const g=grain(i,j,88)-.5,f=marbling(u,v,271,262,42)-.5,
         bloom=marbling(u,v,43,44,34)-.5,cloud=marbling(u,v,7,11,29)-.5;
     // Physical rounded edge in mm. Blunted outer arris, a shallow slope
     // and uneven glaze prevent each light stretching into a perfect strip.
     const grit=(f*1.122+g*.528+bloom*.529)*(paver?.841:1.525);
     const erode=Math.max(0,-f-.249)*(paver?4:9);
     const X=(.5-Math.abs(a-.5))*2*half-3.2-grit-erode;
     const Y=(.5-Math.abs(b-.5))*unit-3.2-grit-erode;
     const xc=Math.max(0,3.5-X),yc=Math.max(0,3.5-Y);
     const d=xc+yc===0?Math.min(X,Y):3.5-Math.sqrt(xc*xc+yc*yc);
     const m=ease(sat((d+.87)/(paver?2.69:3.45)));
     const contact=ease(sat((d+2.91)/5.95));
     const eased=ease(sat(d/6.33));
     const warp=(a-.5)*kiln*1.27+(b-.5)*heat*.839+bloom*.184;
     if(paver){
       const wear=cloud*.146+f*.091+g*.059+bloom*.065;
       const value=177+35*kiln+14*heat+17*cloud+12*bloom+14*f+19*g;
       const joint=122+17*cloud+14*f+21*g;
       const W=value*m+joint*(1-m)-10*(1-contact);
       return [W+5*m,W-(7+14*heat)*m,W-(15+21*heat-3*kiln)*m,
          .766*(1-m)+m*(.395+wear+.115*kiln-.015*eased),
          (1.94+.37*eased+warp+.075*f)*m+g*.084+(1-m)*grit*.22]
     }
     const skim=marbling(u,v,78,387,151)-.5;
     const pinhole=Math.max(0,Math.max(-f-.352,g-.471))*9;
     const value=234+21*kiln+11*cloud+9*bloom+9*f+14*g+8*skim-28*pinhole+(1-eased)*4;
     const mortar=206+17*cloud+19*bloom+13*f+19*g;
     const W=value*m+mortar*(1-m)-13*(1-contact);
     // The glazed paint follows mortar relief with a soft meniscus.
     return [W,W-1-3*heat,W-4-6*heat,.632*(1-m)+m*(.336+g*.083+f*.093+bloom*.136+kiln*.147),
        (3.14+warp+eased*.417+f*.292+skim*.142-.386*pinhole)*m+g*.118+(1-m)*grit*.207]
   })
 }
 const tile=ceramics(true),brick=ceramics(false);
 const white=relief('satin plaster',512,.88,(u,v,i,j)=>{
   const g=grain(i,j,71)-.5,w=marbling(u,v,53,54,33)-.5,m=marbling(u,v,5,5,71)-.5;
   const brush=marbling(u,v,94,8,2)-.5,W=249+g*3+w*4+m*2+brush*2.2;
   return [W,W,W,.592+.048*g+.067*w+.11*brush,.057*g+.082*w+.032*brush]
 });
 interiorLight(white,'plaster');
 const matt=material('powder coat'),oxide=material('red enamel',{roughness:.50});
 const carpet=material('floor • carpet'),oak=material('joinery • oak'),walnut=material('millwork • veneer');
 const chrome=material('steel fitting',{roughness:.277,metalness:.64}),brass=material('patinated bronze',{roughness:.264,metalness:.58});
 const upholstered=material('lounge • leather'),soft=material('reading • upholstery'),resin=material('work surface',{roughness:.445});
 const glass=material('room partitions',{roughness:.173,metalness:.061,transparent:true,depthWrite:false,opacity:.143,side:T.DoubleSide});
 const paper=material('paper'),cloth=material('jacket cloth'),terrazzo=material('vestibule • terrazzo');
 const bulb=material('opal lamps',{emissive:0xffe4ae,emissiveIntensity:3.85,roughness:.3});
 const skylight=material('diffuser',{emissive:0xfff3dc,emissiveIntensity:1.49,roughness:.41});
 const chromeBlue=material('display panels',{emissive:0xe6f4ff,emissiveIntensity:.37});
 const screen=material('monitor',{emissive:0x99bbdd,emissiveIntensity:.21,roughness:.17});
 const leaves=material('potted foliage',{side:T.DoubleSide,roughness:.67});
 interiorLight(brick,'brick');interiorLight(tile,'tile');interiorLight(upholstered,'chair');
 interiorLight(resin,'work');interiorLight(terrazzo,'work');
 const mats={white,matt,oxide,carpet,oak,walnut,chrome,brass,upholstered,soft,resin,glass,paper,cloth,terrazzo,bulb,skylight,chromeBlue,screen,brick,tile,leaves};
 function wall(x,z,w,d,a=0,lo=-20,hi=45){walls.push([x,z,w,d,a,lo,hi])}
 function label(name,x,y,z,w,h,a=0,bg='#362f29',fg='#fff7e8',accent='#b52839'){

   const p=local(x,z,a);
   Q(signMat,p(-w*.5,y-h*.5,0),p(w*.5,y-h*.5,0),p(w*.5,y+h*.5,0),p(-w*.5,y+h*.5,0),0xffffff);
   signs.push({name,bg,fg,accent,w,h})
 }
 const signMat=material('campus wayfinding',{emissive:0xfff4de,emissiveIntensity:.15,roughness:.52}),signs=[];
 function printAtlas(){
   const n=2048,cols=3,rows=16;
   if(signs.length>cols*rows)throw Error('Too many sign labels');
   const p=f.part(signMat);
   signMat.map=signMat.emissiveMap=texture(n,ctx=>{
     ctx.textAlign='center';ctx.textBaseline='middle';
     signs.forEach(({name,bg,fg,accent,w,h},i)=>{
       let x=682*(i%cols),y=128*Math.floor(i/cols);
       ctx.fillStyle=bg;ctx.fillRect(x,y,682,128);ctx.fillStyle=accent;ctx.fillRect(x,117+y,682,10);
       const fs=Math.min(81,1090/Math.max(4,name.length));
       ctx.font='600 '+fs+'px "Segoe UI",sans-serif';ctx.fillStyle=fg;
       ctx.fillText(name,x+341,y+64,635);
       const s1=(x+2)/n,s2=(x+680)/n,t1=1-(y+126)/n,t2=1-(y+2)/n;
       p.t.splice(i*8,8,s1,t1,s2,t1,s2,t2,s1,t2)
     });
   },'typography')
 }
 const local=(u,v,a)=>{let ct=co(a),st=si(a);return (x,y,z)=>[u+x*ct-z*st,y,v+z*ct+x*st]};
 function roomLight(name,x,y,z,intensity,radius,color=0xffedcb){
   const o=new T.PointLight(color,intensity,radius,2);o.name='Melville • '+name;o.position.set(x,y,z);root.add(o);
   o.userData.candela=intensity;lights.push(o);return o;
 }
 function place(avatar,u,floor,v,angle,activity='read',seat=.46){
   const [x,z]=D.fromLawn(u,v);
   D.interiorPeople.push({room:'library',x,z,yaw:-angle-.157,floor,seat:seat==null?null:seat+floor,avatar,activity})
 }
 function round(m,col,x,y,z,r,h,N=16,cap=r){
    rod(m,col,[x,y,z],[x,y+h,z],r,cap,N,true)
 }
 // Analytic lathe with elliptical cross sections. Continuous normals across
 // longitude and a shaped rather than cubical shell for lounge seats.
 function turned(m,col,x,y,z,profile,n=16,d=1){
   const part=f.part(m),stride=n+1;
   for(let i=0;i<profile.length;i++){
     let [h,r]=profile[i],p=profile[Math.max(0,i-1)],q=profile[Math.min(profile.length-1,i+1)];
     const a=q[0]-p[0],b=p[1]-q[1],l=1/Math.max(.000001,Math.hypot(a,b));
     for(let j=0;j<=n;j++){
       const t=-tau*j/n,sx=co(t),sz=si(t);
       const k=f.pt(part,x+sx*r,y+h,z+sz*r*d,a*sx*l,b*l,a*sz*l,col,j/n,h);
       if(i&&j)part.i.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
     }
   }
 }
 // The gallery bake cannot resolve a 19 mm wheel at public-view density.
 // Paint the last few centimetres of occlusion only in the online model.
 // In Cycles the wheels cast their own physical contact shadows.
 const footTex=texture(64,(g,n)=>{
   const image=g.createImageData(n,n),a=image.data;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=(i+.5)*2/n-1,z=(j+.5)*2/n-1,d=x*x+z*z,k=(j*n+i)*4;
     a[k]=a[k+1]=a[k+2]=255;
     a[k+3]=Math.round(255*sat(.671*Math.exp(-7.7*d)+.329*Math.exp(-31*d)))
   }
   g.putImageData(image,0,0)
 },'Contact at glides');
 const shoeShadow=[.214,.568].map((opacity,i)=>{
   const m=new T.MeshBasicMaterial({map:footTex,transparent:true,depthWrite:false,
      opacity,color:0x14100d,polygonOffset:true,polygonOffsetFactor:-.211,polygonOffsetUnits:-1});
   m.name='Melville • '+(i?'Glides':'Swivel')+' • contact';
   return m
 });
 function contact(P,w,d,theta=0,sharp=1){
   if(location.search.includes('model'))return;
   const [x,h,z]=P,L=local(x,z,theta),y=h+.0021;
   const p=f.part(shoeShadow[sharp]);
   Q(shoeShadow[sharp],L(-w,y,-d),L(-w,y,d),L(w,y,d),L(w,y,-d),0xffffff);
   p.t.splice(p.t.length-8,8,0,0,1,0,1,1,0,1)
 }
 // Self-skinned mesh, bonded seams and polished feet. The rolled seat
 // edges and panel joins follow the upholstery instead of a beveled box.
 const nylon=relief('Tensioned mesh backs',128,.085,(u,v,i,j)=>{
    const x=(u*23)%1,y=(v*22)%1,s=si(PI*x)*si(PI*y),g=grain(i,j,14)-.5;
    const W=183+g*14-117*ease(sat((s-.502)*2.947))+si(PI*2*x)*21+si(PI*2*y)*14;
    return [W,W+1,W+3,.643+.152*g+.173*s,.286*(1-s)+g*.038]
 });
 const edgeSeam=material('Bound leather seams',{roughness:.417});
 const spindle=material('Polished swivel base',{roughness:.267,metalness:.664});
 interiorLight(spindle,'steel');
 function padding(mat,col,project,{n=18,c=.382,light=false,welt=false,key=0,back=false}={}){
   const rings=light?
     [[0,.823],[.068,.936],[.246,.996],[.704,1],[.928,.941],[1,.798]]:
     [[0,.742],[.039,.886],[.124,.966],[.25,.998],[.686,1],[.851,.979],[.949,.926],[.993,.826],[1,.571]];
   const part=f.part(mat),ns=rings.length,pt=(j,t,r)=>{
     const x=co(tau*j/n),z=-si(tau*j/n);
     const u=Math.sign(x)*Math.pow(Math.abs(x),c),v=Math.sign(z)*Math.pow(Math.abs(z),c);
     const softFold=light?0:.0024*(grain(j,key,53)-.5);
     return project(u*r,t,v*r,softFold)
   };
   const rows=rings.map(([t,r])=>Array.from({length:n},(_,j)=>pt(j,t,r)));
   const normal=new T.Vector3(),up=new T.Vector3(),temp=new T.Vector3();
   for(let i=0;i<ns;i++){
     const row=rows[i],first=part.p.length/3;
     for(let j=0;j<n;j++){
       const k=row[j],prev=row[(j+n-1)%n],next=row[(j+1)%n];
       normal.fromArray(next).sub(temp.fromArray(prev));
       if(i===0)up.fromArray(rows[1][j]).sub(temp.fromArray(project(0,0,0,0)));
       else if(i===ns-1)up.fromArray(project(0,1,0,0)).sub(temp.fromArray(rows[i-1][j]));
       else up.fromArray(rows[i+1][j]).sub(temp.fromArray(rows[i-1][j]));
       normal.cross(up).normalize();
       const t=rings[i][0],lum=(.831+.174*t)*(1+(grain(j,key,94)-.5)*.022);
       const px=co(tau*j/n),pz=-si(tau*j/n),r=rings[i][1];
       const u=Math.sign(px)*Math.pow(Math.abs(px),c)*r,v=Math.sign(pz)*Math.pow(Math.abs(pz),c)*r;
       const U=u*.371+v*.066,V=back?k[1]+v*.105:v*.308+k[1]*.131;
       f.pt(part,...k,normal.x,normal.y,normal.z,col,U,V,lum);
       if(i){
         const a=first+j,b=first+(j+1)%n;
         part.i.push(a-n,b-n,b,a-n,b,a)
       }
     }
   }
   for(let i of [0,ns-1]){
     const k=project(0,i===0?0:1,0,0),id=part.p.length/3,base=id-(i===0?ns:1)*n-(i?1:0);
     const U=0,V=back?k[1]:k[1]*.131;
     f.pt(part,...k,0,i===0?-1:1,0,col,U,V,i===0?.72:.99);
     for(let j=0;j<n;j++){
       const a=base+j,b=base+(j+1)%n;
       if(i===0)part.i.push(id,b,a);else part.i.push(id,a,b)
     }
   }
   if(welt){
     const pts=rows[5].slice();pts.push(pts[0]);
     conduit(edgeSeam,rgba(col,.702),pts,.00253,5,false)
   }
 }
 // Low single-piece lounge shells in the clusters opposite the donor
 // display. The rolled lip floats above a distinct inset seat cushion.
 function shellSeat(L,h,tint,key){
   const b=f.part(upholstered),n=36;
   const section=t=>{
     const s=Math.max(0,co(t)),slope=.123*s*s;
     const high=.582+.327*s*s+.046*Math.pow(Math.abs(t)/2.315,7);
     const profile=[[.293,.347],[.281,.429],[.292,.436+(high-.436)*.39],
          [.324,high-.057],[.337,high-.025],[.353,high-.006],[.376,high],
          [.394,high-.006],[.412,high-.029],[.418,high-.058],
          [.407,.439+(high-.436)*.381],[.383,.32],[.359,.286],[.319,.293]];
     return profile.map(([r,y])=>L(r*si(t),h+y,-r*co(t)-slope*(y-.39)*1.409))
   };
   const rows=Array.from({length:n+1},(_,i)=>section((i/n-.5)*4.63));
   const count=rows[0].length;
   const dx=new T.Vector3(),dy=new T.Vector3(),tmp=new T.Vector3();
   for(let i=0;i<=n;i++){
     const row=rows[i],start=b.p.length/3;
     for(let j=0;j<count;j++){
       dx.fromArray(rows[Math.min(n,i+1)][j]).sub(tmp.fromArray(rows[Math.max(0,i-1)][j]));
       dy.fromArray(row[(j+1)%count]).sub(tmp.fromArray(row[(j+count-1)%count]));
       dx.cross(dy).normalize();
       f.pt(b,...row[j],dx.x,dx.y,dx.z,tint,1.71*i/n,row[j][1]+j*.015,.869+.096*si(j*.291));
       if(i){
         const a=start+j,k=start+(j+1)%count;
         b.i.push(a-count,a,k,a-count,k,k-count)
       }
     }
   }
   for(const id of [0,n]){
     const row=rows[id],dir=id===0?-1:1,next=rows[id-dir];
     const center=row.reduce((s,p)=>s.map((v,k)=>v+p[k]/count),[0,0,0]);
     const norm=dx.fromArray(row[8]).sub(tmp.fromArray(next[8])).normalize();
     const k=f.pt(b,...center,norm.x,norm.y,norm.z,tint,.5,.5);
     for(let j=0;j<count;j++){
       const a=k+1+j,c=k+1+(j+1)%count;
       f.pt(b,...row[j],norm.x,norm.y,norm.z,tint,.5+.1*co(j*tau/count),.5+.17*si(j*tau/count));
       if(dir===1)b.i.push(k,c,a);else b.i.push(k,a,c)
     }
   }
   conduit(edgeSeam,rgba(tint,.833),rows.map(r=>r[7]),.00261,5,false);
 }
 function loungeSeat(L,x,h,z,tint,yaw,occupied,key){
   const tall=z< -35,fabric=upholstered;
   const vip=tall&&tint===0xb02e2c,shell=!tall&&x> -47.16;
   // A loose cushion fits into a separate upholstered cradle.
   const tint0=rgba(shell&&x< -46?0xdeddd4:tint,.923+.139*grain(key,42)),tint1=rgba(tint0,.941);
   const cap=rgba(tint0,1.067);
   const reach=.412,arm=.329;
   padding(fabric,tint1,(u,t,v)=>L(.397*u*(.926+.074*t),h+.235+.141*t,.345*v-.013),
        {n:16,key,c:shell?.872:.392});
   padding(fabric,cap,(u,t,v,q)=>{
     const R=u*u+v*v,compress=occupied?.014:.004;
     const y=h+.355+.136*t-.013*u*u*t-compress*t*Math.max(0,1-R)-.006*v*v;
     return L((.293+.014*v)*u+q,y,.313*v+.072)
   },{welt:true,key,n:22,c:shell?.766:.382});
   if(shell)shellSeat(L,h,tint0,key);
   else{
   const shoulder=vip?1.284:tall?1.013:.932;
   const lean=vip?.216:tall?.184:.128;
   const back=(u,t,v,q)=>{
     const width=.371+(vip?-.157:-.009)*t;
     const y=h+.306+(shoulder-.306)*t-.025*u*u*t;
     const curve=.061*u*u*(1-.38*t);
     const ribs=vip?.012*si(7*PI*t):0;
     return L(u*width,y,-.259-lean*t+curve+(.092+q+ribs)*v)
   };
   padding(fabric,tint0,back,{n:24,c:.339,key,back:true});
   // Front edge stitching is recessed slightly into the foam.
   for(const sign of [-1,1]){
     const points=[];
     for(let i=0;i<=7;i++)points.push(back(sign*.763,.158+i*.111,.961,0));
     conduit(edgeSeam,rgba(tint0,.731),points,.00213,5,false);
     // Leather-clad arms rise to meet the angled back pad.
     const side=(u,t,v,q)=>{
       const armY=.624+.016*v*v-.039*v+(vip?.029:0);
       const w=.057+.012*(1-v)*.5;
       return L(sign*(.332+.019*t)+w*u+q,h+.265+(armY-.265)*t,.345*v-.008-.021*t*(1-v))
     };
     padding(fabric,tint0,side,{n:16,c:.31,key,back:true});
     const path=[];
     for(let j=0;j<=8;j++)path.push(side(sign*.744,.993,j*.19-.768,.00041));
     conduit(edgeSeam,tint1,path,.0023,4,false);
     if(vip&&sign===1){
       // Small writing tablet on the high-backed reading chair.
       rod(spindle,0x8c8985,L(.331,h+.433,.109),L(.343,h+.671,.122),.011,.011,7);
       B(walnut,0x594139,...L(.281,h+.686,.193),.296,.027,.345,yaw,.012);
     }
   }
   if(vip){
     for(const t of [.376,.625,.833]){
       const pts=[];
       for(let j=0;j<=12;j++)pts.push(back((j-6)*.143,t,1.029,.0012));
       conduit(edgeSeam,rgba(tint,.54),pts,.004,6,false)
     }
     turned(spindle,0x787267,x,h,z,[[.004,.268],[.012,.287],[.021,.282],[.032,.223],[.038,.049]],24);
     round(matt,0x333332,x,h+.036,z,.045,.216,10);
     return
   }
   }
   // Brushed tapered cruciform pedestal and dark glides.
   round(spindle,0x9f9c96,x,h+.061,z,.037,.178,12);
   round(matt,0x3b3c3c,x,h+.192,z,.064,.063,12,.082);
   const turn=grain(key,64)*.561-.21;
   for(let j=0;j<4;j++){
     const t=turn+PI*(j+.5)*.5;
     const p=(d,h0,w)=>L(co(t)*d-si(t)*w,h+h0,si(t)*d+co(t)*w);
     const cuts=[[.009,.113,.034,.047],[.123,.098,.027,.042],[.353,.032,.017,.024],[.388,.03,.015,.024]];
     const profile=cuts.map(([d,y,w,H])=>[p(d,y-H*.5,-w),p(d,y-H*.5,w),p(d,y+H*.5,w),p(d,y+H*.5,-w)]);
     for(let i=0;i<3;i++)for(let k=0;k<4;k++){
       const a=profile[i],b=profile[i+1],n=(k+1)%4;
       Q(spindle,a[k],b[k],b[n],a[n],0xb6b5ac)
     }
     Q(spindle,...profile[3].slice().reverse(),0xbebbb1);
     const [u,_,v]=p(.368,0,0);
     round(matt,0x303032,u,h+.002,v,.016,.016,7);
     contact([u,h,v],.109,.109)
   }
 }
 function deskSeat(L,x,h,z,tint,yaw,key,occupied){
   const shade=rgba(tint,.916+.211*grain(key,92));
   const steel=0xabaeac,smoke=grain(key,57)>.8?0x494846:0x303234;
   padding(soft,shade,(u,t,v)=>{
     const curl=.018*u*u-(occupied?.012:0)*t*Math.max(0,1-u*u-v*v);
     return L(u*.235,h+.405+t*.061+curl*(.29+.71*t),v*.215+.002)
   },{n:12,light:true,key});
   // Curved graphite mesh with extruded upper/lower rails.
   const P=(u,t,d=0)=>L(u*(.171+.047*t),h+.538+.258*t+.007*u*u,
                         -.201-.064*t+.049*u*u+d);
   const face=f.part(nylon),count=8;
   for(const side of [-1,1])for(let i=0;i<=1;i++)for(let j=0;j<=count;j++){
     const u=j*2/count-1,v=i;
     const q=L(-side*.497*u,.229*side,side),rx=q[0]-L(0,0,0)[0],rz=q[2]-L(0,0,0)[2];
     const l=1/Math.hypot(rx,q[1],rz);
     const k=f.pt(face,...P(u,v,.004*side),rx*l,q[1]*l,rz*l,0x606362,u*2.552,v*3.04);
     if(i&&j){
       const n=count+1;
       if(side>0)face.i.push(k-n-1,k-n,k,k-n-1,k,k-1);
       else face.i.push(k-n-1,k,k-n,k-n-1,k-1,k)
     }
   }
   for(const t of [0,1]){
     const r=t?.014:.015;
     const curve=Array.from({length:7},(_,i)=>P(i/3-1,t));
     conduit(matt,smoke,curve,r,5,false);
   }
   for(let sg of [-1,1]){
     const rail=L(sg*.221,h+.563,-.156);
     rod(matt,smoke,P(sg,0),P(sg,1),.013,.014,6,false);
     rod(chrome,steel,L(sg*.221,h+.404,-.156),rail,.011,.011,6,false);
     rod(chrome,steel,rail,P(sg,.117),.012,.011,6,false);
     rod(chrome,steel,rail,L(sg*.235,h+.642,-.103),.013,.011,6,false);
     B(matt,smoke,...L(sg*.235,h+.651,-.028),.055,.026,.229,yaw);
     for(let sign of [-1,1]){
       const d=.231*sg,H=sign*.206;
       rod(chrome,steel,L(d,h+.058,H),L(.19*sg,h+.409,sign*.16),.011,.014,6,false);
       const T0=L(d,h+.056,H);
       contact(L(d,h,H),.095,.086,yaw);
       round(matt,0x252527,T0[0],h+.022,T0[2],.014,.049,5,.016);
       const phi=grain(key+sg,9+sign)*PI,dx=.013*co(phi),dz=.013*si(phi);
       rod(matt,0x1b1d1d,L(d-dx,h+.022,H-dz),L(d+dx,h+.022,H+dz),.021,.021,7)
     }
   }
 }
 function chair(x,h,z,a,tint,style=0,occupant=null,activity='read'){
   const desk=style===0,occupied=occupant!==null;
   const key=(x*637+z*973+h*114)|0;
   // Jitter only unoccupied shells, always about the registered centre.
   const angle=a+(occupied?0:(grain(key,11)-.5)*(desk?.132:.394));
   const L=local(x,z,angle);
   contact([x,h,z],desk?.467:.736,desk?.422:.681,angle,0);
   if(desk)deskSeat(L,x,h,z,tint,angle,key,occupied);
   else loungeSeat(L,x,h,z,tint,angle,occupied,key);
   wall(x,z,desk?.47:.743,desk?.442:.741,a,h,h+.89);
   if(occupied){
     const [u,,v]=L(0,0,.032);
     place(occupant,u,h,v,a,activity,desk?.463:.491)
   }
 }
 const riftOak=relief('Oiled side tables',512,.931,(u,v,i,j)=>{
   const a=u+.009*si(tau*v*2)+.021*marbling(u,v,8,5,44);
   const stripe=si(tau*(a*38+.132*si(tau*a*181)+.42*marbling(a,v,131,6,68)));
   const annual=sat((stripe+.976)*.51),r=marbling(a,v,212,27,79),noise=grain(i,j,5)-.5;
   const cells=marbling(a,v,58,12,6)-.5;
   const x=(u-.493)*.931,z=(v-.594)*.931;
   const ring=ease(sat(1.-Math.abs(Math.hypot(x,z)-.046)/.00189))*.41;
   const grain0=14*(annual-.5)+24*(r-.5)+22*cells+13*noise-36*ring;
   return [183+grain0,143+grain0,109+.921*grain0,.362+.119*(r-.5)+noise*.075+ring*.274,
          .021*annual+.036*(r-.5)+noise*.019]
 });
 interiorLight(riftOak,'work');
 function sideTable(x,h,z,r=.32){
   contact([x,h,z],r*1.43,r*1.43,0,0);
   turned(brass,0x91744f,x,h,z,[[.004,.601*r],[.009,.641*r],[.018,.664*r],
     [.026,.666*r],[.031,.644*r],[.037,.381*r],[.042,.046],[.057,.034]],35);
   round(brass,0x97774c,x,h+.039,z,.033,.447,14);
   round(brass,0x97774c,x,h+.463,z,.036,.03,14,.106);
   turned(oak,0x9c7654,x,h,z,[[.489,r-.01],[.493,r-.005],[.497,r-.001],
       [.526,r],[.53,r-.002],[.532,r-.004]],47);
   const p=f.part(riftOak),key=Math.round(x*97+z*351);
   const yaw=grain(key,77)*tau,tint=grain(key,63)>.51?0xf2efe8:0xfdfbfb;
   const q=f.pt(p,x,h+.532,z,0,1,0,tint,.529,.482);
   for(let j=0;j<47;j++){
     const t=-j*tau/47,R=r-.004;
     f.pt(p,x+R*co(t),h+.532,z+R*si(t),0,1,0,tint,.529+R*co(t+yaw)/.931,.482+R*si(t+yaw)/.931);
     p.i.push(q,q+1+j,q+1+(j+1)%47)
   }
   if(grain(key,55)<.246)deskArt.flask(x+.09,h+.532,z-.071,0x624e3b,Math.abs(key)%7);
   wall(x,z,r*1.8,r*1.8,0,h,h+.61)
 }
 function workstation(x,y,z,a,kind){
   // Keep the existing seat and table random sequence independent of desktop detail.
   const pick=use([0x495663,0xa0a4a5,0x343538,0x878985]);
   if(kind){
     let style=0;
     for(let i=0;i<8;i++)style=(style+next())%1;
     deskArt.station(x,y,z,a,kind,pick,style,0)
   }else{
     const w=range(.134,.182),color=use([0x934f38,0x2e6559,0x24354f,0xedd19d]);
     deskArt.station(x,y,z,a,0,pick,color,w)
   }
 }
 const screenSpine=material('Acid etched dividers',{roughness:.495,transparent:true,opacity:.721,depthWrite:false});
 function footwell(L,h,w,a,pc,key){
   const stain=grain(key,31)>.58?0xbcb7a9:0xaaa79d;
   // Fitted ABS edges and under-table wire trough.
   for(const s of [-1,1])B(matt,stain,...L(0,h+.738,s*.604),w-.042,.013,.005,a);
   for(const end of [-1,1]){
     B(matt,stain,...L(end*(w*.5-.001),h+.738,0),.006,.012,1.188,a);
     const u=end*(w*.5-.161);
     for(const v of [-1,1])contact(L(u,h,v*.48),.146,.135,a);
     for(const s of [-1,1])B(matt,0x585751,...L(u,h+.054,s*.527),.06,.037,.017,a)
   }
   if(!pc&&grain(key,69)<.324)return;
   B(matt,pc?0x4f5051:0x83817d,...L(0,h+.607,0),w-.377,.096,.153,a);
   B(chrome,0xa2a2a1,...L(0,h+.552,0),w-.39,.015,.162,a);
   const sign=grain(key,73)<.5?1:-1,end=sign*(w*.5-.161);
   const line=(u,y,v)=>L(end-sign*u,h+y,v);
   const P=curve(line(.412,.581,.055),line(.217,.489,.177),line(.269,.421,.066),line(.082,.375,.057),6);
   curve(P[P.length-1],line(.017,.295,.065),line(.079,.178,.021),line(.056,.029,.067),6,P);
   conduit(matt,0x313437,P,.0073,6,false);
   B(matt,0x56575a,...line(.057,.027,.071),.092,.05,.089,a);
   if(!pc)return;
   B(screenSpine,0xcfd1c9,...L(0,h+.973,0),w-.156,.31,.007,a);
   B(chrome,0xa7a699,...L(0,h+1.128,0),w-.148,.013,.011,a);
   for(const s of [-1,1]){
     const u=s*(w*.5-.14);
     B(chrome,0x8c8e89,...L(u,h+.789,0),.089,.021,.063,a);
     B(chrome,0xa4a4a3,...L(u,h+.836,0),.031,.079,.029,a)
   }
 }
 function satchel(L,h,d,side,a,key){
   const [x,_,z]=L(d,h,side*.359),angle=a+(side>0?0:PI)+.392*(grain(key,38)-.5);
   const P=local(x,z,angle),c=[0x26303b,0x38312c,0x5f4033,0x345661,0x743e35,0x735d44][(grain(key,82)*6)|0];
   const body=(u,t,v,q)=>P(.139*u*(1-.097*t)+q,h+.006+.369*t-.018*t*u*u,v*.077-.028*t);
   const front=(u,t,v)=>P(.121*u,h+.041+.177*t,v*.027+.071-.011*t);
   padding(cloth,c,body,{n:14,key,back:true});
   padding(cloth,rgba(c,1.164),front,{n:12,key,light:true,back:true});
   contact(P(0,h,0),.387,.268,angle,0);
   for(const side of [-1,1]){
     const s=side*.082;
     const strap=curve(P(s,h+.071,-.074),P(s*1.027,h+.141,-.166),P(s*.827,h+.37,-.163),P(s*.58,h+.344,-.078),8);
     conduit(cloth,0x24252a,strap,.011,6,false)
   }
   const loop=curve(P(-.046,h+.345,-.031),P(-.07,h+.424,-.024),P(.056,h+.419,-.035),P(.049,h+.346,-.031),7);
   conduit(cloth,0x242428,loop,.007,5,false);
   const zip=curve(P(-.112,h+.158,.074),P(-.12,h+.246,.078),P(.102,h+.238,.067),P(.118,h+.159,.079),10);
   conduit(matt,0x212427,zip,.00296,4,false);
   rod(chrome,0xb3aca0,zip[3],P(-.061,h+.194,.095),.003,.005,6)
 }
 function table(x,h,z,a,count=2,pc=false,actors=[]){
   const L=local(x,z,a),W=count*.925;
   footwell(L,h,W,a,pc,Math.floor(88*x+95*z+83*h));
   B(resin,0xeae7e0,...L(0,h+.756,0),W,.046,1.21,a,.009);
   B(chrome,0x9fa19c,...L(0,h+.698,0),W-.107,.075,.127,a);
   for(let s of [-1,1]){
     const x0=s*(W*.5-.161);
     B(chrome,0x9b9b99,...L(x0,h+.39,0),.071,.681,.126,a,.007);
     B(chrome,0x8c8d86,...L(x0,h+.054,0),.066,.053,1.065,a,.018);
     for(let v of [-1,1])B(matt,0x474744,...L(x0,h+.025,.48*v),.074,.049,.067,a);
   }
   wall(x,z,W,1.21,a,h,h+.79);
   for(let i=1;i<count;i++)deskArt.power(L,h+.779,.925*(i-count*.5),a);
   if(!pc&&(h>3||Math.abs(x)>64||z>10))deskArt.readingLamp(L,h+.779,a,0,W);
   for(let s of [-1,1])for(let i=0;i<count;i++){
     let j=i+((s>0)?count:0),d=.925*(.5+i-count*.5),ang=a+(s===1?PI:0);
     const [u,,v]=L(d,h,s*range(.829,.858)),actor=actors[j]??null;
     if(actor!==null&&((j+actors.length*3)%4!==3)){
       const sg=d===0?1:d>0?-1:1;
       satchel(L,h,d+.273*sg,s,a,Math.floor(x*331+z*276+143*j))
     }
     const study=!pc&&actor!==null&&[0,2,5,6,11].includes(actor);
     chair(u,h,v,ang+range(-.18,.18)*(actor===null?1:.32),use([0xb13933,0x913131,0x948981,0x431e20]),0,actor,actor!=null?(study?'study':'type'):'read');
     if(pc||actor!=null||next()<.234){
       const [x1,,z1]=L(d,h,s*(pc?.223:.397));workstation(x1,h+.779,z1,ang+PI,pc?2:study?3:actor!=null?1:0);
       if(next()<.58)deskArt.flask(...L(d+.283,h+.779,s*.315),use([0x6a8589,0xa54b43,0xeee6d6]),j+Math.floor(Math.abs(x)))
     }
   }
 }
 // Needle sprays rise in loose whorls then bend under their own weight.
 // The lower fronds, branch collar and slipped planter are visible from
 // both sides of the curved flight, so these are real folded leaf meshes.
 function islandPine(x,y,z,h,r){
   const h0=r*1.107;
   const pot=0x92877b,pale=0xb6a691;
   turned(resin,pot,x,y,z,[[.006,.658*r],[.018,.841*r],[.049,.879*r],[.063,.796*r],
      [.074,.763*r],[h0-.081,.915*r],[h0-.075,.96*r],[h0-.047,.986*r],
      [h0-.009,.977*r],[h0,.951*r],[h0-.003,.872*r],[h0-.073,.861*r]],30);
   round(matt,0x392f24,x,y+h0-.063,z,r*.882,.019,25);
   round(resin,pale,x,y+h0-.061,z,r*.985,.013,28,.988*r);
   const top=y+h*1.346,base=y+h0-.053,start=[x,base,z],tip=[x+.031,top,z-.017];
   rod(oak,0x674e38,start,tip,.029,.005,8,false);
   for(let i=0;i<35;i++){
     const a=grain(i,91)*tau,R=r*Math.sqrt(grain(i,29))*.785;
     const X=x+co(a)*R,Z=z+si(a)*R;
     rod(oak,grain(i,52)>.6?0x67513b:0x4b3925,[X,base+.011,Z],[X+.039*co(a),base+.014,Z+.031*si(a)],.012,.009,4,false)
   }
   const leaf=f.part(leaves);
   for(let layer=0;layer<13;layer++)for(let spoke=0;spoke<6;spoke++){
     const k=layer*6+spoke,t=layer/12,ang=tau*spoke/6+layer*1.339+grain(k,16)*.34;
     const X=co(ang),Z=si(ang),startY=base+(top-base)*(.209+.738*t)+.061*(grain(k,73)-.5);
     const length=(.177+.912*Math.pow(1-t,.823))*(.768+.288*grain(k,55));
     const drop=(.667-.965*t)*length;
     const bend=(grain(k,67)-.5)*.151;
     const strand=(u,d=0)=>[x+.03*t+length*u*X-(d+bend*u*u)*Z,startY+length*.103*si(PI*u)-drop*u*u,
               z-.012*t+length*u*Z+(d+bend*u*u)*X];
     const branch=Array.from({length:8},(_,i)=>strand(i/7));
     conduit(oak,0x48542a,branch,[.0081,.0073,.006,.005,.004,.003,.002,.0014],5,false);
     const pairs=Math.floor(7+13*length);
     for(let n=0;n<pairs;n++)for(let side of [-1,1]){
       const u=(n+grain(k,n,79)*.35)/pairs,V=u*.883+.107;
       const id=2*k*24+2*n+side,scale=(.067+length*.194)*(.709+.419*grain(id,77))*(1-.88*u*u);
       const d=side*scale*(.764+.163*grain(k,n,50));
       const fall=scale*(.329+.536*grain(id,21)-.246*t);
       const tone=[0x40572a,0x314923,0x527136,0x435f2a,0x4c692f,0x375023][Math.floor(grain(id,47)*6)];
       const path=Array.from({length:5},(_,j)=>{
         const q=j*.25,p=strand(V+q*scale*.42/length,d*q);
         p[1]+=scale*.115*si(PI*q)-fall*q*q;return p
       });
       for(let j=0;j<5;j++){
         const q=j/4,p=path[j],width=(.009+.014*length)*(.017+.983*Math.pow(si(PI*(.061+q*.939)),.61));
         const slope=1.68*q*fall/scale-.15*co(PI*q);
         const n0=-side*Z*slope,n2=side*X*slope;
         for(let i of [-1,0,1]){
           const u=n0+.39*i*X,v=n2+.39*i*Z,l=1/Math.hypot(u,1,v);
           const w=i*width;
           const idx=f.pt(leaf,p[0]+w*X,p[1]-.44*Math.abs(w),p[2]+w*Z,u*l,l,v*l,
                 tone,q*scale,w,.746+.346*q+.162*t-.113*Math.abs(i));
           if(j&&i>-1){
             if(side>0)leaf.i.push(idx-4,idx-1,idx,idx-4,idx,idx-3);
             else leaf.i.push(idx-4,idx,idx-1,idx-4,idx-3,idx)
           }
         }
       }
     }
   }
   for(let j=0;j<8*(1+19*4);j++)next()
 }
 function plant(x,y,z,h=2.19,r=.375){
   if(x===-53.418&&h===2.494){
     islandPine(x,y,z,h,r);
     wall(x,z,r*1.9,r*1.9,0,y,y+h);return
   }
   // Two chair backs intersected tall pots in the previous interior.
   // Keep the original occupied footprint but tuck the planter above the
   // back at that station. Nothing projects into the walking corridor.
   const x0=x,y0=y,h1=h,r0=r;
   const wallPlanter=x===-48.061&&(z===19.312||z===33.037);
   if(wallPlanter){
     x=-48.409;y+=1.173;r=.198;h=Math.max(.779,h-.813);
     B(chrome,0x6a6559,-48.596,y+.043,z,.048,.336,.263);
     B(brass,0x90734d,-48.481,y-.011,z,.298,.029,.287,0,.008)
   }
   const wallHeight=r*1.41;
   turned(resin,0x786052,x,y,z,[[0,.72*r],[.014,.764*r],[wallHeight*.93,.964*r],[wallHeight,r],[wallHeight,r*.862]],22);
   round(matt,0x332b1f,x,y+wallHeight-.062,z,r*.921,.052,22);
   for(let j=0;j<8;j++){
     let a=j*tau/8,C=co(a),S=si(a),len=range(.6,1)*h;
     const u=x+C*(wallPlanter?.098:.243),v=z+S*(wallPlanter?.186:.243),Y=y+len;
     rod(oak,0x674f36,[x+C*.146,y+wallHeight-.045,z+S*.146],[u,Y,v],.015,.006,6,false);
     for(let k=0;k<19;k++){
       let s=k/19,t=k*2.4199541,dx=co(t),dz=si(t);
       const start=[u,Y-s*(len-wallHeight)*.74,v];
       let l=range(.189,.489),w=l*range(.079,.218),dy=range(-.46,.33);
       const tint=use([0x293a1e,0x748344,0x416134,0x4c712e,0x627644,0x314a2e]);
       if(wallPlanter){l*=.477;w*=.623}
       let part=f.part(leaves);
       for(let k=0;k<=4;k++){
         let phi=k*.25;
         for(let i=-1;i<=1;i++){
           let b=i*(.028+.94*si(PI*phi))*w;
           const X=start[0]+dx*l*phi+b*dz,Z=start[2]+dz*l*phi-b*dx;
           let Y=start[1]+l*(dy*phi+.189*si(PI*phi))+.211*Math.abs(b);
           const slope=dy+.189*PI*co(PI*phi),ax=-dx*slope-.211*dz*i,az=-dz*slope+.211*dx*i;
           const inv=1/Math.hypot(ax,1,az);
           const d=f.pt(part,X,Y,Z,ax*inv,inv,az*inv,tint,phi*l,b,.721+.28*phi);
           if(k&&i>-1)part.i.push(d-4,d-1,d,d-4,d,d-3);
         }
       }
     }
   }
   wall(x0,z,r0*1.9,r0*1.9,0,y0,y0+h1)
 }
 const deskArt=melvilleDeskDetails({T,root,f,PI,co,si,local,texture,material,B,Q,rod,round,turned,conduit,curve,matt,resin,white,paper,cloth,chrome,brass});
 function finish(){printAtlas();deskArt.finish();return f.flush()}
 return {T,D,root,f,PI,tau,co,si,walls,lights,views,range,next,use,rgba,B,Q,rod,wall,local,label,roomLight,place,round,turned,chair,sideTable,workstation,table,plant,finish,material,texture,finishWork,deskArt,...mats};
}

// Printed matter, reading props and computer hardware for both reading rooms.
// The exhibition graphics, study material and screen mockups are original set dressing.
function melvilleDeskDetails(A){
 const {T,root,f,PI,co,si,local,texture,material,B,Q,rod,round,turned,conduit,curve,matt,resin,white,paper,cloth,chrome,brass}=A;
 const ink='#222c37',red='#a02c3e',chalk='#f7f3e9',teal='#007769',sand='#efcb7c',sea='#25536d';
 const palettes=[
    ['#e6d8bb','#994235','#182f3e','#cf9957'],
    ['#172a40','#dad7ce','#df6f42','#748fa6'],
    ['#304c44','#eddcb9','#d9926e','#78a8a0'],
    ['#e4e2db','#272933','#b32b34','#85869b'],
    ['#eae5cf','#374963','#aa4839','#82b2ac'],
    ['#93473c','#faeaca','#212a31','#c58a56'],
    ['#274056','#e4f0ec','#e5c179','#6fa1b0'],
    ['#e4d9ca','#5e333a','#264566','#b66746']
 ];
 // This generator has its own seed so changing the artwork cannot move a chair.
 let rng=613967,serial=0;
 const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 function pen(g){
   const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   const text=(txt,x,y,sz,c=ink,w=1000,weight=400,font='"Segoe UI",Arial,sans-serif')=>{
     g.fillStyle=c;g.font=weight+' '+sz+'px '+font;g.textAlign='left';g.textBaseline='alphabetic';g.fillText(txt,x,y,w)
   };
   const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()};
   const path=(pts,c,w=1,closed=false)=>{
     g.beginPath();for(let i=0;i<pts.length;i++)g[i?'lineTo':'moveTo'](...pts[i]);
     if(closed){g.closePath();g.fillStyle=c;g.fill()}
     else{g.lineWidth=w;g.strokeStyle=c;g.stroke()}
   };
   const chart=(x,y,w,h,variant,dark=false)=>{
     const fg=dark?'#91a3bf':'#8e9ba8',grid=dark?'#3e4a5b':'#e1e4e7';
     for(let j=0;j<=4;j++){
       rect(x,y+h*j/4,w,1.5,grid);text(String(4-j),x-17,y+h*j/4+5,12,fg)
     }
     for(let i=0;i<6;i++){
       const q=x+(w-15)*i/5;
       text(['Jan','Mar','May','Jul','Sep','Nov'][i],q,y+h+19,12,fg);
       rect(q,y,1,h,grid)
     }
     for(let i=0;i<2;i++){
       let pts=[];
       for(let k=0;k<=122;k++){
         const t=k/122;
         const z=.5+.149*si(t*8+variant+i*.57)+.092*co(t*23+i*.52)+.073*(random()-.5)+(i-.5)*.24;
         pts.push([x+w*t,y+h*z])
       }
       path(pts,(dark?['#80cfb9','#e8bd76']:[teal,red])[i],Math.max(w/165,1.8))
     }
   };
   const lines=(x,y,w,h,count,c)=>{
     for(let i=0;i<count;i++){
       const max=x+w*(i%5===4?.63:.985);let a=x;
       while(a+4<max){
         let ww=Math.min(max-a,w*(.028+.119*random()));
         rect(a,y+h*i,ww,h*.37,c);a+=ww+h*.32
       }
     }
   };
   return {rect,text,path,circle,chart,lines}
 }
 function atlas(title,cols,rows,draw,n=2048){
   const w=n/cols,h=n/rows;
   return texture(n,g=>{
     // Navigation tests provide a minimal 2D stub. Geometry is identical there.
     if(!g.save||!g.beginPath)return;
     const p=pen(g);
     for(let i=0;i<cols*rows;i++){
       g.save();g.translate(w*(i%cols),h*Math.floor(i/cols));
       g.beginPath();g.rect(0,0,w,h);g.clip();draw(i,g,p);g.restore()
     }
   },title)
 }
 function display(i,g,{rect,text,path,circle,chart,lines}){
   const dark=i===2||i===7;
   rect(0,0,1024,512,dark?'#172432':'#e4e7eb');
   rect(0,0,1024,25,dark?'#243144':'#2a313b');
   const title=['Research   /   Sources','Field notebook   /   Working draft','Notebook   /   Shoreline','Data   /   Observations','Field notebook   /   Methods','Course reader   /   Visual studies','Presentation   /   Landscape','Research   /   Visual analysis'][i];
   for(let j=0;j<3;j++)circle(19+j*14,13,4.35,['#d37066','#e6b35d','#74b293'][j]);
   text(title,76,18,14,'#d3d9e2',525,500);text('STUDY   /   '+String(i+1).padStart(2,'0'),903,18,12,'#d3d9e2');
   if(i===0){
     rect(0,25,1024,487,'#f9f9f7');rect(0,25,1024,73,'#852836');
     text('University Libraries',29,70,29,'white',318,600,'Georgia,serif');
     text('Discover     •     Databases     •     Journal finder     •     Research help',493,68,15,'#fdf0e4',487);
     rect(0,98,1024,71,'#e6ded1');rect(121,111,754,43,'#fff');
     text('Long Island Sound    /    coastal systems',136,138,19,ink,550);rect(762,111,115,43,red);text('Search',789,138,18,'white');
     text('Refine results',36,212,19,ink,184,600);
     for(let k=0;k<5;k++){
       rect(38,237+38*k,13,13,'#ced5d9');text(['Peer reviewed','Full text','Books','Articles','Maps'][k],62,249+38*k,16,sea)
     }
     ['Salt marshes of the North Shore','Mapping the Sound','Water, sediment and time','A coastal field notebook'].forEach((s,j)=>{
       const y=190+j*81;rect(264,y,42,59,[sea,red,teal,ink][j]);rect(269,y+10,29,2,chalk);
       text(s,326,y+15,21,sea,603,600);lines(326,y+27,478,10,2,'#889196');text('Available online',326,y+60,14,teal);
       rect(254,y+69,720,1.6,'#dededc')
     })
   }else if(i===2||i===7){
     rect(0,24,193,488,'#213145');text('WORKSPACE',21,57,16,'#c5cfdb',159,600);
     ['Field notes','Samples','Shoreline','Methods','Reports','Figures'].forEach((s,k)=>{if(k===2)rect(0,134,193,29,'#385574');text(s,34,84+34*k,16,'#c0d2e7')});
     text('Seasonal transects',233,84,33,'#ecf3ef',710,500);
     text('Surface profile    /    mean and uncertainty',235,115,18,'#99b8d2');
     if(i===2){
       const code=['t = np.linspace(0, 1, 120)','surface = np.interp(t, samples.x, samples.z)','limit = np.percentile(surface, 95)','plot(t, surface, color="sea")'];
       code.forEach((s,k)=>{text(String(k+1),235,161+k*21,15,'#668396');text(s,271,161+k*21,16,k===3?'#eed493':'#87d4c2',670,400,'Consolas,monospace')})
     }
     chart(267,i===2?257:162,658,i===2?161:242,i,true);
     rect(235,465,17,3,'#80cfb9');text('East shore',264,474,16,'#adbecb');rect(389,465,17,3,'#e8bd76');text('West shore',418,474,16,'#adbecb')
   }else if(i===3){
     rect(0,25,1024,70,'#e9edec');rect(0,25,1024,31,'#2a6757');text('File       Edit      Format       Insert       Data       View       Analysis',19,45,14,'#fff');
     text('Mean       12.0      /      Dataset 03',31,80,14,ink);
     rect(0,95,1024,417,'#fff');
     for(let j=0;j<16;j++)rect(0,95+j*27,1024,1,'#c3cbd0');
     for(let k=0;k<10;k++){
       rect(20+106*k,95,1,420,'#c3cbd0');text(String.fromCharCode(65+k),68+106*k,115,14,ink);
       for(let j=0;j<13;j++){
         if(j===0)rect(21+106*k,123,105,25,'#d6e9dd');
         text(j===0?['Site','Length','Depth','Mean','Slope','Range','Area','Delta','Total','Notes'][k]:k?(random()*67.92).toFixed(2):'SB–'+String(j).padStart(2,'0'),28+106*k,141+27*j,14,ink,93)
       }
     }
     rect(489,170,494,296,'#d8dbde');rect(489,167,491,295,'#fff');
     text('Transect summary',529,201,19,ink,410,600);chart(542,224,403,192,5)
   }else{
     rect(0,25,1024,44,'#fff');text('Document    •    Layout    •    Review    •    Export',24,53,15,ink);
     rect(0,69,174,443,'#d0d7dd');
     for(let k=0;k<4;k++){
       rect(28,88+k*117,116,101,k===0?'#ab4151':'#aebbc8');rect(31,91+k*117,110,95,'white');
       rect(39,101+k*117,59,4,ink);lines(40,113+k*117,92,6,10,'#9dabae')
     }
     rect(215,91,783,474,'#aeb7bd');rect(212,88,781,474,'#fff');
     if(i===6){
       rect(212,88,781,461,'#244b53');circle(820,233,92,sand);
       for(let k=0;k<5;k++){
         const p=[[212,532]];
         for(let x=212;x<1006;x+=7)p.push([x,316+42*k+35*si(.012*x+k)+19*co(.024*x+1.26*k)]);
         p.push([1000,532]);path(p,['#5b8d8e','#497677','#bd8056','#b6553a','#263844'][k],1,true)
       }
       text('The living edge',265,186,56,chalk,440,600,'Georgia,serif');text('Observing a changing shoreline',266,223,22,'#fff')
     }else{
       text(['','The geometry of a coastline','','','Light beneath the canopy','Reading the landscape'][i],255,154,37,ink,680,600,'Georgia,serif');
       text('FIELD OBSERVATIONS   /   NOTES AND DIAGRAMS',257,187,14,red,491,600);rect(255,204,692,2,'#cbd0d3');
       lines(256,228,295,14,20,'#737a80');
       if(i===5){
         rect(581,224,354,168,'#a8baa9');circle(835,289,40,'#f7dda8');
         for(let k=0;k<14;k++)path([[581,312+6*k],[651,267+5*k],[752,342+4*k],[848,296+5*k],[935,331+4*k]],sea,2)
       }else chart(613,246,294,121,i);
       text('Fig. 1    •    Seasonal profile',583,413,13,red);lines(582,435,358,13,5,'#777e84')
     }
   }
 }
 const monitors=atlas('Student displays',2,4,display);
 const lcd=material('LCD workstations',{map:monitors,emissiveMap:monitors,emissive:0xdfefff,emissiveIntensity:.441,roughness:.286});
 function printed(m,P,R,S,U,cell,cols,rows,pad=.003,color=0xffffff){
   Q(m,P,R,S,U,color);
   const b=f.part(m),u=(cell%cols)/cols,v=1-Math.floor(cell/cols)/rows;
   b.t.splice(b.t.length-8,8,u+pad,v-1/rows+pad,u+1/cols-pad,v-1/rows+pad,u+1/cols-pad,v-pad,u+pad,v-pad)
 }

 function sheet(i,g,{rect,text,path,circle,chart,lines}){
   const [bg,fg,accent,minor]=palettes[i%8],bottom=684;
   if(i>=8){
     rect(0,0,512,bottom,'#f9f6eb');rect(38,40,436,1.4,'#858478');
     text(i<10?'The shore and its setting':'Measuring the canopy',40,30,13,ink,360,400,'Georgia,serif');text('0'+(i+8),439,30,12,red);
     if(i%2===0){
       text(i===8?'Surface currents':'A forest profile',42,96,41,ink,405,500,'Georgia,serif');
       text(i===8?'4.1     /     Variations across an estuary':'6.2     /     Seasonal change',44,126,17,red);
       lines(43,156,427,13,11,'#6a645b');chart(78,330,373,146,i);text('Figure     /     Annual comparison',44,521,14,sea);
       lines(43,544,427,13,8,'#6a645b')
     }else{
       lines(42,76,208,12,26,'#6a645b');lines(264,76,206,12,48,'#6a645b');
       rect(42,410,200,159,'#94b1ab');
       for(let j=0;j<12;j++){
         const points=[];for(let k=0;k<=36;k++)points.push([48+k*5.2,469+6.2*j+22*co(k*.193+j*.11)+14*si(k*.217+j*.04)]);
         path(points,sea,1.5)
       }
       text('Field profile  /  02',44,593,14,sea);lines(44,612,204,12,4,'#6a645b')
     }
     return
   }
   rect(0,0,512,bottom,bg);
   const title=['On the Sound','Under one sky','In the stacks','Built forms','Passing time','Late October','Tidal field','By the bay'][i];
   const sub=['Long Island   /   Shorelines','Celestial charts','A library in motion','Campus architecture','Oral histories','Student work   /   Color','Student work   /   Line','Student work   /   Space'][i];
   const imprint=i<5?'UNIVERSITY ARCHIVES':'STUDENT EXHIBITION';
   text(imprint,35,53,15,fg,325,700);rect(35,71,439,2,fg);
   text('0'+(i+1),428,54,23,fg,44,500);text(title,32,148,58,fg,453,500,'Georgia,serif');
   text(sub,36,181,19,fg,442,500);rect(35,608,439,2,fg);
   text('STONY BROOK    /    UNIVERSITY LIBRARIES',36,646,15,fg,444,600);
   g.save();g.beginPath();g.rect(35,217,439,365);g.clip();
   if(i===0||i===7){
     rect(34,216,444,370,minor);circle(334,334,74,bg);
     for(let j=0;j<7;j++){
       const pts=[[24,592]];
       for(let x=26;x<492;x+=6)pts.push([x,363+j*34+44*si(x*.013+j*.76)+18*co(x*.023+j*.19)]);
       pts.push([493,593]);path(pts,[fg,accent,bg,minor,fg,accent,fg][j],1,true)
     }
   }else if(i===1){
     const X=257,Y=412;
     for(let j=0;j<210;j++)circle(38+431*random(),220+358*random(),.55+1.7*random(),fg);
     for(let r=44;r<207;r+=29){
       g.beginPath();g.arc(X,Y,r,0,PI*2);g.strokeStyle=minor;g.lineWidth=.9;g.stroke()
     }
     for(let j=0;j<8;j++){const a=j*PI/8;path([[X-220*co(a),Y-220*si(a)],[X+220*co(a),Y+220*si(a)]],minor,.68)}
     circle(X,Y,46,accent);circle(X-17,Y-11,42,bg);
     path([[82,462],[140,358],[231,313],[311,360],[382,331],[438,380]],fg,2.6);
     for(let [x,y] of [[82,462],[140,358],[231,313],[311,360],[382,331],[438,380]])circle(x,y,5,fg)
   }else if(i===2){
     for(let j=0;j<3;j++){
       let k=40;
       while(k<435){
         const w=8+19*random(),h=56+48*random(),c=[fg,minor,accent][(random()*3)|0],y=333+j*118;
         rect(k,y-h,w,h,c);rect(k+2,y-h+12,w-4,2,bg);rect(k+2,y-14,w-4,6,bg);k+=w+4
       }
       rect(35,335+j*118,438,3,fg)
     }
   }else if(i===3){
     circle(386,302,77,accent);rect(35,356,437,222,fg);
     for(let j=0;j<11;j++){
       let x=39+j*42;
       path([[x,359],[x+20,343],[x+41,359],[x+41,568],[x+33,562],[x+33,379],[x+22,374],[x+11,379],[x+11,562],[x,569]],bg,1,true);
       for(let k=0;k<5;k++)rect(x+12,401+k*36,20,1.6,minor)
     }
     rect(83,274,215,59,fg);rect(83,340,216,14,minor);
     for(let j=0;j<8;j++)rect(90+j*26,284,16,39,bg)
   }else if(i===4){
     for(let j=0;j<115;j++){
       let h=18+141*Math.abs(si(.135*j)*co(.045*j))*(.24+.76*random());
       rect(35+j*3.9,397-h,2.83,h*2,[accent,fg,minor][Math.floor(j/39)])
     }
     rect(35,396,438,1,fg)
   }else if(i===5){
     circle(240,386,159,minor);
     for(let j=0;j<13;j++){
       const x=30+j*36;
       path([[246,581],[x,304+64*co(j*.9)]],fg,2.5);
       for(let k=0;k<5;k++){
         const u=x+random()*35-15,v=280+111*co(j*.85)+44*random();
         path([[u-24,v],[u-6,v-17],[u+33,v-8],[u-4,v+12]],k%2?fg:accent,1,true)
       }
     }
   }else{
     for(let j=0;j<37;j++){
       const pts=[];
       for(let x=20;x<495;x+=3)pts.push([x,238+9*j+32*si(x*.026+j*.33)+38*co(x*.012+j*.04)]);
       path(pts,j%5===0?accent:j%3===1?minor:fg,j%5===0?3.3:1.53)
     }
   }
   g.restore()
 }
 const prints=atlas('Archives, student exhibition and open books',4,3,sheet);
 const stock=material('matte press sheets',{map:prints,roughness:.865});
 function exhibit(x,y,z,a,w,h,i,framed=true){
   const L=local(x,z,a);
   if(framed){
     B(matt,0x453c33,...L(0,y,.024),w+.194,h+.2,.052,a,.008);
     B(paper,0xebe4d3,...L(0,y,.055),w+.165,h+.173,.014,a);
   }
   const d=framed?.065:0;
   printed(stock,L(-w*.5,y-h*.5,d),L(w*.5,y-h*.5,d),L(w*.5,y+h*.5,d),L(-w*.5,y+h*.5,d),i,4,3);
   if(framed){
     B(paper,0xf0ebdf,...L(w*.5-.021,y-h*.5-.191,.013),.239,.098,.021,a);
     for(let k=0;k<3;k++)B(matt,0x504a3e,...L(w*.5-.033-(k===2?.024:0),y-h*.5-.173-.017*k,.024),k===2?.131:.179,k===0?.010:.004,.002,a)
   }
 }

 const rows=[
   ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','Del','Home','End'],
   ['~','1','2','3','4','5','6','7','8','9','0','-','=','Back','PgUp'],
   ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','|','PgDn'],
   ['Caps','A','S','D','F','G','H','J','K','L',';',"'","Enter"],
   ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift','↑'],
   ['Ctrl','Fn','Alt',' ','Alt','Ctrl','←','↓','→']
 ];
 const shelfColors=['#444947','#5c4038','#926e4c','#727b68','#475762','#76605e','#be9e6a','#3a3741','#542d31','#233452','#474e59','#8b483e'];
 const titles=['GEOGRAPHY','ECOLOGY','ISLANDS','JOURNAL','MODERN ART','REVIEW','LANDSCAPE','VOLUME','LETTERS','THE SOUND','RESEARCH','ANNUAL'];
 function legends(g){
   if(!g.save||!g.beginPath)return;
   const {rect,text}=pen(g);rect(0,0,1536,768,'#303237');
   for(let j=0;j<rows.length;j++)rows[j].forEach((s,i)=>{
     g.save();g.translate(i*96,j*128);rect(0,0,96,128,(i+j)%4===1?'#343639':'#303236');
     g.font='500 '+(s.length===1?43:26)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f2f0e5';
     g.fillText(s,48,63,74);
     if(s==='J'||s==='F')rect(33,102,29,4,'#8e928e');g.restore()
   });
   for(let k=0;k<32;k++){
     const c=shelfColors[k%shelfColors.length],foil=k%3===0?'#edcd8d':'#e3d6b0';
     g.save();g.translate(96*(k%16),768+384*Math.floor(k/16));
     rect(0,0,96,384,c);
     rect(5,0,3,384,'rgba(255,235,191,.17)');rect(87,0,5,384,'rgba(0,0,0,.2)');
     if(k%4!==2)for(let n of [21,27,258])rect(9,n,77,2,foil);
     g.save();g.translate(40,47);g.rotate(PI*.5);
     text(titles[(k*5+1)%titles.length],0,0,22,foil,192,600,'Georgia,serif');g.restore();
     text(String(1+(k*7)%28).padStart(2,'0'),31,284,19,foil,48,600,'Georgia,serif');
     if(k%9!==5){
       rect(6,296,84,67,'#dfdbc3');rect(7,343,82,6,k%2?'#9a3b36':'#577168');
       text(['NA','HH','PN','QE','PF','DS'][k%6]+' '+(180+k*23),13,318,16,ink,69,500,'Consolas,monospace');
       text('.'+String.fromCharCode(65+k%26)+(322+k),13,337,16,ink,69,500,'Consolas,monospace')
     }
     g.restore()
   }
 }
 const lettering=texture(1536,legends,'Shelf marks and key legends');
 const register=material('cloth spine and foil',{map:lettering,roughness:.708});
 function spine(L,u,y,z,w,h,i){
   const x1=u-w*.5,x2=u+w*.5;
   printed(register,L(x1,y,z),L(x2,y,z),L(x2,y+h,z),L(x1,y+h,z),32+(i%32),16,4,.0013)
 }
 const keyMat=material('ABS keycaps',{map:lettering,roughness:.545});
 const instances=[];
 function keyset(){
   if(!instances.length)return;
   const arr={p:[],n:[],c:[],i:[],t:[]};
   const unit=(s,j)=>j===0?1:s===' '?6.15:s==='Shift'?2.33:s==='Enter'?2.1:s==='Caps'?1.81:s==='Tab'?1.45:s==='Back'?1.76:s.length>1?1.23:1;
   rows.forEach((keys,j)=>{
     const pitch=.348/keys.reduce((q,k)=>q+unit(k,j),0),dz=.0186,d=.00828;
     let edge=-.174;
     keys.forEach((s,i)=>{
       const w=pitch*unit(s,j)/2-.0013,x=edge+w+.0013,z=dz*(j-2.5);edge+=2*(w+.0013);
       const q=.00139,vertices=[[-w+q,d],[w-q,d],[w,d-q],[w,-d+q],[w-q,-d],[-w+q,-d],[-w,-d+q],[-w,d-q]];
       const center=f.pt(arr,x,.005,z,0,1,0,0xffffff,(i+.5)/16,1-(j+.5)/12);
       for(let l=0;l<=1;l++)for(let v=0;v<8;v++){
         const [dx,dz]=vertices[v],u=dx/w,t=dz/d;
         let nx=Math.sign(dx)*(Math.abs(dx)===w?1:.416),nz=Math.sign(dz)*(Math.abs(dz)===d?1:.416),ny=l?.25:1.61;
         const b=Math.hypot(nx,ny,nz);
         f.pt(arr,x+dx+l*u*.00062,l?0:.005,z+dz+l*t*.00062,nx/b,ny/b,nz/b,l?0x747579:0xe2e4e1,(i+.5+.455*u)/16,1-(j+.5+.455*t)/12)
       }
       for(let v=0;v<8;v++){
         const p=center+1+v,r=center+1+(v+1)%8;
         arr.i.push(center,p,r,p,p+8,r+8,p,r+8,r)
       }
     })
   });
   const geo=new T.BufferGeometry();
   for(let [name,field,k] of [['position','p',3],['normal','n',3],['color','c',3],['uv','t',2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr[field],k));
   geo.setIndex(arr.i);
   const obj=new T.InstancedMesh(geo,keyMat,instances.length);
   obj.name='Melville • sculpted keycaps';obj.userData.skipContact=true;obj.castShadow=false;obj.receiveShadow=true;
   instances.forEach((m,i)=>obj.setMatrixAt(i,m));obj.computeBoundingSphere();root.add(obj)
 }
 function mouse(L,y,a){
   const [x,,z]=L(.258,0,.182),small=local(x,z,a+.083);
   const low=0x292c31;
   B(matt,low,...small(0,y+.009,0),.062,.017,.101,a+.083,.0085);
   B(resin,0x4a5055,...small(0,y+.018,.008),.059,.025,.083,a+.083,.012);
   for(let s of [-1,1])B(matt,0x45494e,...small(.015*s,y+.019,-.022),.028,.018,.054,a+.083,.007);
   B(matt,low,...small(0,y+.027,-.028),.006,.008,.019,a+.083,.003)
 }
 function cord(L,points,r=.00225){
   conduit(matt,0x282a2c,points.map(p=>L(...p)),r,5,false)
 }
 function flask(x,y,z,c,i){
   const metal=i%3===1,cap=i%4===0?0xddd6c8:0x272c31;
   if(metal){
     turned(chrome,c,x,y,z,[[0,.031],[.005,.035],[.155,.035],[.164,.032],[.178,.021],[.196,.021]],12);
     round(chrome,0xa09b92,x,y+.185,z,.023,.008,12);round(matt,cap,x,y+.193,z,.024,.022,12)
   }else{
     const h=i%2?.157:.134;
     round(paper,0xe5dbc8,x,y,z,.033,h,16,.045);
     round(cloth,c,x,y+.049,z,.039,.063,16,.044);
     round(matt,cap,x,y+h-.005,z,.048,.011,18);
     round(matt,cap,x,y+h+.006,z,.045,.008,18,.042);
     round(resin,0xaba69e,x,y+h+.014,z,.034,.001,14);B(matt,0x161719,x,y+h+.015,z+.034,.017,.002,.005)
   }
 }

 function power(L,y,d,a){
   B(matt,0x585852,...L(d,y+.002,0),.306,.008,.085,a,.003);
   B(resin,0x303332,...L(d,y+.005,0),.292,.005,.071,a);
   for(let s of [-1,1]){
     for(let k=0;k<2;k++){
       const p=s*(.088+k*.037);
       B(matt,0x707572,...L(d+p,y+.009,0),.032,.006,.044,a);
       for(let t of [-1,1])B(matt,0x242827,...L(d+p+.006*t,y+.0124,-.006),.003,.001,.012,a);
       B(matt,0x242827,...L(d+p,y+.0124,.009),.005,.001,.006,a)
     }
     B(chrome,0x999792,...L(d+s*.056,y+.009,0),.019,.006,.041,a);
     for(let side of [-1,1])B(matt,0x1b2529,...L(d+s*.056,y+.0124,side*.009),.014,.001,.005,a)
   }
 }
 function document(L,y,a,turn){
   const col=[0x964037,0x284553,0x49695e,0xa77833][turn%4],w=.158,d=.218;
   B(cloth,col,...L(0,y+.001,0),2*w+.016,.002,d+.009,a);
   B(cloth,0x46353a,...L(0,y+.006,0),.011,.009,d+.007,a);
   for(let s of [-1,1]){
     const page=8+((turn>>1)%2)*2+(s>0?1:0);
     B(paper,0xe6dfd1,...L(s*.082,y+.005,0),w,.006,d,a);
     for(let k=0;k<4;k++)B(paper,k%2===0?0xd0c4a9:0xeae4d1,...L(s*.082,y+.0029+.00137*k,.1095),w-.002,.0008,.0008,a);
     const arc=t=>.0086+.0049*Math.exp(-Math.pow((t-.17)*3.8,2))-.0017*Math.exp(-t*14);
     for(let k=0;k<8;k++){
       const t0=k/8,t1=(k+1)/8,beg=s===1?t0:t1,end=s===1?t1:t0;
       const left=L(s*(.003+beg*w),y+arc(beg),d*.5),right=L(s*(.003+end*w),y+arc(end),d*.5);
       Q(stock,left,right,L(s*(.003+end*w),y+arc(end),-d*.5),L(s*(.003+beg*w),y+arc(beg),-d*.5),0xffffff);
       const u0=(page%4)*.25+.003,t=1-(page/4|0)/3-.003,part=f.part(stock);
       const u=u0+(s>0?k:7-k)/8*.244,v=u+.244/8;
       part.t.splice(part.t.length-8,8,u,t-.327,v,t-.327,v,t,u,t)
     }
   }
   B(paper,0xd29261,...L(-.165,y+.0067,-.064),.036,.0015,.016,a);
   B(paper,0xb1b868,...L(.165,y+.0067,.072),.033,.0015,.019,a);
   const P=t=>L(.219-.041*t,y+.0062,-.071+.132*t);
   rod(matt,0x19374d,P(0),P(1),.0056,.0054,8);
   rod(chrome,0x989384,P(.01),P(-.115),.0056,.001,8);
   rod(chrome,0xb0aaa0,P(.73),P(.78),.0058,.0058,8);
   rod(chrome,0xb0aaa0,P(1),P(1.048),.0044,.0044,8)
 }
 function station(x,y,z,a,kind,pick,shade,jitter){
   const L=local(x,z,a),turn=serial++;
   if(kind===3){document(L,y,a,turn);return}
   if(kind===0){
     const w=jitter,d=w*1.38,angle=a+.089*si(turn*8.3),P=local(x,z,angle);
     B(cloth,shade,...P(0,y+.002,0),w+.006,.004,d+.006,angle);
     B(paper,0xe8dfcc,...P(.002,y+.017,0),w,.027,d,angle);
     B(cloth,shade,...P(0,y+.032,0),w+.006,.004,d+.006,angle);
     B(cloth,shade,...P(-w/2,y+.016,0),.007,.033,d+.005,angle);
     printed(stock,P(-w*.498,y+.0346,d*.5),P(w*.498,y+.0346,d*.5),P(w*.498,y+.0346,-d*.5),P(-w*.498,y+.0346,-d*.5),turn%8,4,3);
     return
   }
   const pc=kind===2;
   const W=pc?.528:.356,H=pc?.301:.226,base=pc?.15:.013,depth=pc?.019:.009;
   let tilt=pc?.069:.191,Y=y+base+H*.5,Z=pc?-.075:-.115-H*.5*si(tilt);
   const P=(X,h,d)=>L(X,Y+co(tilt)*h+si(tilt)*d,Z-si(tilt)*h+co(tilt)*d);
   if(pc){
     B(chrome,pick,...L(0,y+.006,-.058),.279,.011,.183,a,.005);
     B(chrome,0x898b85,...L(0,y+.146,-.122),.066,.27,.036,a,.007);
     B(matt,0x37393a,...L(0,y+.255,-.112),.114,.107,.044,a,.004);
     round(matt,0x383837,...L(.066,y+.0009,-.197),.018,.002,12);
     B(matt,0x212427,...L(.01,y+.0083,.193),.365,.0164,.123,a,.005);
     mouse(L,y,a);
     const lead=curve(L(.259,y+.009,.142),L(.257,y+.004,.016),L(.355,y+.003,.039),L(.306,y+.003,-.064),6);
     curve(lead[6],L(.28,y+.003,-.121),L(.131,y+.003,-.178),L(.067,y+.003,-.195),6,lead);
     conduit(matt,0x303235,lead,.00196,5,false);
     cord(L,[[.04,y+.012,.134],[.063,y+.005,.097],[.116,y+.003,.083],[.156,y+.0025,.068],[.176,y+.0025,.041],[.179,y+.0025,-.071],[.172,y+.0025,-.121],[.153,y+.0025,-.153],[.113,y+.0025,-.175],[.072,y+.0035,-.194]]);
     cord(L,[[.028,y+.21,-.128],[.042,y+.109,-.148],[.043,y+.031,-.154],[.047,y+.012,-.16],[.059,y+.005,-.178],[.063,y+.0035,-.195]])
   }else{
     B(chrome,pick,...L(0,y+.008,0),.357,.015,.25,a,.006);
     B(matt,0x292a2c,...L(0,y+.016,-.014),.315,.0025,.126,a);
     B(matt,0x63676b,...L(0,y+.0155,.085),.121,.001,.062,a);
     B(resin,0x999b9e,...L(0,y+.0163,.085),.117,.001,.058,a);
     for(let s of [-1,1]){
       rod(chrome,0x6d6d70,L(s*.088,y+.016,-.116),L(s*.148,y+.016,-.116),.006,.006,9);
       for(let k=0;k<7;k++)B(matt,0x3a3c3e,...L(.165*s,y+.0159,-.066+.013*k),.003,.001,.009,a)
     }
   }
   const p=L(pc?.01:0,y+(pc?.01655:.01729),pc?.193:-.014);
   const tr=new T.Matrix4().makeRotationY(-a).scale(new T.Vector3(pc?1:.879,pc?.96:.735,pc?1:.978));
   tr.setPosition(...p);instances.push(tr);
   const half=W*.5,dh=H*.5,dd=depth*.5,frame=pc?0x282d30:pick;
   Q(matt,P(-half,-dh,dd),P(half,-dh,dd),P(half,dh,dd),P(-half,dh,dd),pc?frame:0x212326);
   Q(matt,P(half,-dh,-dd),P(-half,-dh,-dd),P(-half,dh,-dd),P(half,dh,-dd),frame);
   Q(chrome,P(-half,dh,dd),P(half,dh,dd),P(half,dh,-dd),P(-half,dh,-dd),frame);
   Q(matt,P(-half,-dh,-dd),P(half,-dh,-dd),P(half,-dh,dd),P(-half,-dh,dd),frame);
   for(let s of [-1,1])Q(matt,P(s*half,-dh,s*dd),P(s*half,-dh,-s*dd),P(s*half,dh,-s*dd),P(s*half,dh,s*dd),frame);
   const u=half-(pc?.008:.007),v=dh-(pc?.011:.009),d=dd+.00091;
   // Desktops and personal computers share the same printed study references.
   const id=kind===1?(turn*3+2)%8:(turn*5+1)%8;
   printed(lcd,P(-u,-v,d),P(u,-v,d),P(u,v,d),P(-u,v,d),id,2,4,.0019);
   const webcam=P(0,dh-.0045,dd+.001);
   rod(resin,0x394354,webcam,P(0,dh-.0045,dd+.0019),.00194,.00194,9,true);
   if(pc)Q(resin,P(u-.018,-dh+.003,d),P(u-.008,-dh+.003,d),P(u-.008,-dh+.005,d),P(u-.018,-dh+.005,d),0x9cceae)
 }
// A low reading bar gives each shared table a warm line of task light.
 const opal=material('opal lamps / task',{emissive:0xffdfb1,emissiveIntensity:3.3,roughness:.375});
 const beam=texture(128,g=>{
   if(!g.createRadialGradient)return;
   const v=g.createRadialGradient(64,64,0,64,64,64);
   v.addColorStop(0,'rgba(253,201,131,.45)');v.addColorStop(.42,'rgba(248,183,112,.24)');v.addColorStop(1,'rgba(238,170,104,0)');
   g.fillStyle=v;g.fillRect(0,0,128,128)
 },'Task pool');
 const warm=material('Light pools / reading lamps',{map:beam,emissiveMap:beam,emissive:0xffbd7d,emissiveIntensity:1,transparent:true,depthWrite:false,opacity:.657,roughness:.72});
 function readingLamp(L,y,a,x,w){
   const length=Math.min(w-.41,1.169),side=.5*length-.067;
   for(const s of [-1,1]){
     const t=x+side*s;
     round(chrome,0x827a68,...L(t,y,0),.044,.013,12);
     round(brass,0xa28354,...L(t,y+.012,0),.012,.408,10);
     round(chrome,0x756c5b,...L(t,y+.398,0),.023,.044,10)
   }
   B(matt,0x46504f,...L(x,y+.458,0),length,.064,.102,a,.019);
   B(brass,0xa38558,...L(x,y+.441,0),length+.006,.011,.108,a,.004);
   for(let k=-1;k<=1;k+=2)B(opal,0xf8f6e7,...L(x,y+.422,k*.024),length-.076,.019,.042,a,.006);
   for(let s of [-1,1]){
     const h=y+.0017,z=s*.203;
     printed(warm,L(x-.79,h,z+.345),L(x+.79,h,z+.345),L(x+.79,h,z-.345),L(x-.79,h,z-.345),0,1,1)
   }
 }
 function baseboard(x,z,a,w,h){
    const L=local(x,z,a);
    B(matt,0x605e59,...L(0,h+.064,.018),w,.128,.031,a,.008);
    B(chrome,0x898984,...L(0,h+.131,.026),w,.009,.017,a);
    if(w<4)return;
    const n=Math.ceil(w/6);
    for(let k=0;k<n;k++){
      const t=w*((k+.5)/n-.5);
      B(resin,0xcac8c0,...L(t,h+.337,.012),.132,.121,.016,a,.005);
      for(let s of [-1,1]){
        const u=t+s*.029;
        B(white,0xe7e4dd,...L(u,h+.337,.022),.041,.082,.008,a);
        for(let v of [-1,1]){
           for(let j of [-1,1])B(matt,0x423e39,...L(u+.006*j,h+.342+.019*v,.0268),.004,.008,.001,a);
           B(matt,0x423e39,...L(u,h+.328+.019*v,.0268),.005,.005,.001,a)
        }
      }
    }
 }
 function wallTrack(x,z,a,y,n,gap){
   const L=local(x,z,a),span=gap*(n-1)+.708;
   B(matt,0x434242,...L(0,y-.054,.785),span,.047,.049,a,.008);
   for(let i=0;i<n;i++){
     const u=gap*(i-(n-1)/2);
     B(matt,0x372e29,...L(u,y-.123,.785),.034,.118,.036,a,.008);
     rod(matt,0x474747,L(u,y-.115,.816),L(u,y-.276,.723),.061,.061,14,true);
     rod(opal,0xfff1da,L(u,y-.275,.724),L(u,y-.28,.721),.052,.052,14,true)
   }
 }
 return {station,flask,exhibit,spine,power,readingLamp,baseboard,wallTrack,finish:keyset};
}

function melvilleReading(A,C){
 const {T,D,root,f,PI,tau,co,si,walls,lights,range,next,use,rgba,B,Q:drawQuad,rod,wall,local,label,roomLight,place,round,turned,chair,sideTable,workstation,table,plant,material,white,matt,oxide,carpet,oak,walnut,chrome,brass,upholstered,soft,resin,glass,paper,cloth,terrazzo,bulb,skylight,chromeBlue,screen,brick,tile}=A;
 const {floor,ceiling,restrict,guard,panel,lamp,pod,base:H,mezz:M}=C;
 const Q=(m,clr,a,b,c,d,...rest)=>drawQuad(m,a,b,c,d,clr,...rest);
 const nx=-53.418,nz=-35.266,ri=2.28,ro=4.06,rs=(ri+ro)*.5,nt=28;
 const mx=-82.135,mz=-44.74;
 const up=M-H,crr=-88.22,ash=0xdfdbce;
 const navy=0x3f454e,cream=0xd9d6cd,red=0xb2322c,concrete=0xd5d0be,clay=0x624730;
 const bookLinen=material('bindery',{roughness:.636});
 const libraryPalette=[0x385058,0x57332f,0x97783c,0x65766b,0x6c6358,0xc9b081,0x383e34,0x7a3231,0x202c44,0x393e52,0x543e30,0x987857];
 let spineSerial=0;
 function shelf(x,h,z,a,width,rows,e=1){
   const p=local(x,z,a),depth=.316;
   B(walnut,0x745537,...p(0,h+.155+rows*.151,-.151),width,.31+rows*.302,.026,a);
   for(let i=0;i<e+1;i++)B(oak,0xad906b,...p(width*(i/e-.5),h+.126+rows*.151,0),.046,.25+rows*.302,.327,a);
   for(let i=0;i<rows+1;i++){
      let Y=h+.184+.302*i;
      B(oak,0xc8a279,...p(0,Y,0),width,.029,depth,a);
      if(i===rows)continue;
      for(let k=0;k<e;k++){
        let q=-width*.5+k*width/e+.042,end=q+(width/e-.111)*range(.782,1);
        let main=use(libraryPalette);
        while(q+.045<end){
          let w=range(.022,.063),d=range(.155,.22),g=range(.178,.271),c=next()<.281?main:use(libraryPalette);
          B(bookLinen,c,...p(q+w/2,Y+.015+g*.5,.014),w-.002,g,d,a);
          B(paper,0xe1d6bc,...p(q+w/2,Y+.0151+g,.01),w-.009,.002,d-.017,a);
          const code=Math.floor(32*next()),deck=next();
          A.deskArt.spine(p,q+w*.5,Y+.015,d*.5+.0151,w-.0026,g,(code+spineSerial++)%32);
          q+=w
        }
      }
   }
   wall(x,z,width,.332,a,h,h+.26+rows*.302)
 }
 function column(x,z){
   B(white,0xe6e3db,x,4.516,z,.522,8.25,.534,0,.016,1,.78);
   B(matt,0x393836,x,.594,z,.537,.224,.548);
   B(matt,0x544e44,x,M+.056,z,.54,.112,.55);
   B(matt,0xaaa69c,x,8.248,z,.563,.054,.571);
   if((Math.round(-x)+Math.round(-z))%3===1){
     // Small room notices, paper inside a clear snap frame.
     const L=local(x,z,0);
     B(chrome,0x9e9991,...L(0,H+1.512,.269),.241,.319,.017,0,.006);
     B(paper,0xeae8df,...L(0,H+1.512,.279),.224,.299,.003);
     B(oxide,0x9a3540,...L(0,H+1.617,.281),.201,.034,.002);
     for(let j=0;j<7;j++){
       const w=.083+grain(j,Math.floor(x),17)*.105;
       B(matt,j===1?0x426d6b:0x84807b,...L(-.094+w*.5,H+1.573-j*.022,.281),w,j===1?.013:.005,.002)
     }
   }
   wall(x,z,.542,.553,0,.41,8.78)
 }
 function doorRays(x,z,y,angle,n){
    const L=local(x,z,angle);
    for(let i=0;i<n;i++){
      const d=(i-(n-1)*.5)*1.408;
      B(matt,0x232b2a,...L(d,y+.067,0),.267,.134,.732,angle,.021);
      B(glass,0xb3c2b4,...L(d,y+.802,0),.118,1.51,.682,angle,.018);
      B(chrome,0xa2a096,...L(d,y+1.482,0),.138,.111,.694,angle,.024);
      B(skylight,0xb3cf95,...L(d,y+1.496,.346),.074,.034,.018,angle);
      wall(...[L(d,0,0)[0],L(d,0,0)[2]],.17,.719,angle,y,y+1.526)
    }
 }
 // Ground level continues into the North Reading Room. The open void and
 // curved stair are registered to the north bay on the public floor plan.
 floor(terrazzo,0xd7cfbe,-91.68,-54.79,-37.18,-25.393,H,1.249);
 floor(carpet,navy,mx,mz,-49.18,nz,H+.006,1.138);
 const {grain,sat,marbling}=A.finishWork;
 // A charcoal field in alternating carpet-tile pile directions, edged in
 // warm grey. Keep the height submitted to both occupancy and AO exactly.
 for(let i=0;i<6*23;i++)next();
 const pad=(a,b,w,d,y,tint,turn=0)=>{
   const uv=[a/1.227,b/1.227],points=[[a,y,b],[a,y,b+d],[a+w,y,b+d],[a+w,y,b]];
   if(turn)points.push(points.shift());
   Q(carpet,tint,...points,1.227,uv)
 };
 for(let row=0;row<16;row++)for(let j=0;j<54;j++){
   const w=(-49.18-mx)/54,d=(nz-mz)/16,y=H+.012;
   const a=mx+w*j,b=mz+d*row;
   const border=row===0||row===15||j===0||j===53;
   const inlay=row===1||row===14||j===1||j===52;
   const r=(j+row)&1;
   const c=border?0x3d3f45:inlay?0x88837c:r?0x4b4f5b:0x454651;
   const noise=.922+.157*grain(j,row,41);
   const wear=.973+.059*marbling(j/54,row/16,12,4,29);
   pad(a,b,w,d,y,rgba(c,noise*wear),r)
 }
 restrict(-91.987,-54.89,-91.603,-25.396,H,8.713);
 restrict(-37.376,-54.79,-36.972,-25.301,H,8.81);
 restrict(-91.71,-25.771,-48.531,-25.389,H,8.83);
 restrict(-40.107,-25.689,-37.131,-25.354,H,8.818);
 // A real aperture, shared with relief/wings.js. Daylight crosses the
 // deep north reveal. It should remain possible to see trees from the chairs.
 {
   let post=-91.771;
   const ivory=0xdedcd4,sill=0xd8d5c6;
   const strip=(a,b,lo,hi)=>B(white,ivory,(a+b)/2,(lo+hi)/2,-54.914,b-a,hi-lo,.608);
   for(let j=0;j<7;j++){
     const X=-88.03+7.618*j,left=X-3.158,right=X+3.158;
     strip(post,left,H,8.716);
     strip(left,right,H,1.175);strip(left,right,3.489,5.557);strip(left,right,7.871,8.716);
     for(let y of [1.175,5.557]){
       for(let s of [-1,1]){
         B(white,ivory,X+3.164*s,y+1.157,-55.064,.094,2.326,.974);
         B(white,sill,X,y+1.157+1.157*s,-54.974,6.422,.075,1.316,0,.006);
       }
       // Blind heads, nylon controls, convector enclosures and air slots.
       B(matt,0xd4d0c6,X,y+2.278,-54.76,6.337,.128,.205);
       B(matt,0x928d86,X,y-.329,-54.525,6.059,.522,.266);
       for(let i=0;i<7;i++)B(white,0xbcbab4,X,y-.493+i*.048,-54.393,6.037,.024,.044);
       for(let i of [-1,0,1]){
         const x=X+i*2.092;
         const high=[.321,.041,.114,.059,.681,.121,.053,.203,.251][(4*j+3*i+6+(y<3?3:1))%9];
         B(white,0xc8c3b5,x,y+2.245-high*.5,-55.093,2.072,high,.025);
         B(chrome,0x969792,x,y+2.233-high,-55.089,2.081,.033,.041)
       }
     }
     post=right
   }
   strip(post,-37.02,H,8.716)
 }
 wall(-64.485,-54.662,54.12,.467,0,H,9);
 panel(-47.824,-25.61,0,1.501,H,3.055);
 panel(-40.764,-25.61,0,1.51,H,3.055);
 doorRays(-44.282,-26.274,H,0,4);
 const northBoundary=-49.08;
 // Upper level with an open rectangular well. Book collections are readable
 // as bindery, title foils and off-white labels, with no fictitious titles.
 for(let [x1,z1,x2,z2] of [[-91.68,-54.79,-37.19,mz],[-91.68,mz,mx,nz],[northBoundary,mz,-37.19,nz],[-91.68,nz,-37.19,-25.382]]){
   floor(carpet,0x968f81,x1,z1,x2,z2,M,1.159);
   ceiling(x1,z1,x2,z2,M-.449,4.521);
 }
 ceiling(-91.691,-54.763,-37.184,-25.392,8.271,5.09);
 function parapet(u,z,a,d){
   guard(u,z,a,d,1.017);
   B(white,0xdbd9d1,u,M-.275,z,d,.527,.183,a);
   B(matt,0x535660,u,M+.374,z,d,.014,.134,a)
 }
 parapet((mx+northBoundary)*.5,mz,0,northBoundary-mx);
 parapet(mx,(nz+mz)/2,PI/2,nz-mz);
 parapet(northBoundary,(nz+mz)/2,PI/2,nz-mz);
 parapet((mx+nx-ro)*.5,nz,0,nx-ro-mx);
 parapet((nx-ri+northBoundary)*.5,nz,0,northBoundary-nx+ri);
 // Half-bowl sconces, shield band and shaded lower shell. The softly
 // glowing face sits on a slim ledge proud of the plaster upstand.
 for(let i=0;i<5;i++)for(let v of [mz,nz]){
   const x=mx+.62+i*5.83,side=v===mz?1:-1;
   if(x>nx-ro-.388&&v===nz)continue;
   const angle=side>0?0:PI,L=local(x,v+side*.062,angle),Y=M+.389;
   const shell=(mat,col,profile)=>{
     const p=f.part(mat),n=14;
     for(let j=0;j<profile.length;j++){
       const [r,h]=profile[j],A=profile[Math.max(0,j-1)],C=profile[Math.min(j+1,profile.length-1)];
       const dx=C[1]-A[1],dy=A[0]-C[0],q=1/Math.hypot(dx,dy);
       for(let k=0;k<=n;k++){
         const t=PI*k/n,ct=co(t),st=si(t);
         const id=f.pt(p,...L(r*ct,Y+h,r*st),side*ct*dx*q,dy*q,side*st*dx*q,col,k/n,h);
         if(j&&k)p.i.push(id-n-2,id-1,id,id-n-2,id,id-n-1)
       }
     }
   };
   B(brass,0xa68a5c,...L(0,Y-.055,.001),.295,.092,.023,angle,.008);
   shell(bulb,0xfff1d3,[[.012,-.163],[.071,-.144],[.113,-.111],[.137,-.071],[.148,-.031],[.154,-.005]]);
   shell(brass,0xbba075,[[.152,-.019],[.159,-.009],[.159,.001],[.154,.006]]);
   shell(brass,0x8c795c,[[.012,-.171],[.051,-.161],[.071,-.145],[.072,-.139]]);
 }
 // A quiet grey inscription on the west parapet. No photograph is sampled.
 {
   const title=A.texture(1024,(ctx,n)=>{
     ctx.fillStyle='#ffffff';ctx.font='500 35px "Segoe UI",sans-serif';
     ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.fillText('STONY BROOK FOUNDATION KNOWLEDGE COMMONS',n*.5,n*.5,1004)
   },'Knowledge Commons lettering');
   const ink=material('Anodised letterforms',{map:title,alphaTest:.429,roughness:.439,metalness:.13});
   const L=local(mx+.0584,(nz+mz)*.5,-PI*.5),y=M+.684,w=3.541;
   Q(ink,0x817d72,L(-w,y-.151,0),L(w,y-.151,0),L(w,y+.151,0),L(-w,y+.151,0));
   f.part(ink).t.splice(0,8,0,.479,1,.479,1,.521,0,.521)
 }
 for(let z of [-51.268,-44.871,-35.19,-29.364]){
   for(let j=0;j<7;j++){
     let x=-87.19+7.62*j;
     if(z===-35.19&&x>nx-ro-1.0&&x<nx+ro+.614)continue;
     column(x,z)
   }
 }
 melvilleNorthStair(A,{nx,nz,ri,ro,nt,H,up});
 plant(nx,H,nz-.572,2.494,.476);plant(nx-.93,H,nz-.521,1.43,.29);
 B(resin,0xf0ede6,-42.521,1.334,-30.333,6.771,.931,1.139,0,.107,1,.75);
 B(oak,0xdca875,-42.521,1.41,-30.333,6.864,.601,1.211,0,.044);
 B(oxide,red,-42.521,.731,-30.333,6.617,.5,1.104,0,.023);
 B(resin,0xf3f3e9,-42.521,1.829,-30.333,6.871,.068,1.28,0,.025);
 // Red floor inset, warm oak edge, grey modesty panel and transaction
 // shelf from the public entrance view of the reading room help desk.
 Q(carpet,0xb4373b,[-46.076,H+.0016,-31.025],[-46.076,H+.0016,-28.039],
     [-38.974,H+.0016,-28.039],[-38.974,H+.0016,-31.025],1.142);
 B(matt,0x393834,-42.521,H+.087,-29.763,6.697,.173,.041);
 B(resin,0xaca8a4,-42.521,1.013,-29.741,6.75,.781,.067,0,.009);
 B(oak,0xce9147,-42.521,1.617,-29.751,6.829,.379,.086,0,.009);
 B(walnut,0x5e412d,-42.521,1.762,-29.677,6.811,.029,.021);
 for(let j=0;j<7;j++)B(matt,0x817d76,-45.53+1.002*j,1.064,-29.705,.007,.655,.004);
 for(let sign of [-1,1]){
   B(oak,0xc78c49,-42.521+sign*3.336,1.123,-30.338,.166,1.261,1.201,0,.011);
   B(matt,0x4e4539,-42.521+sign*3.336,.521,-30.337,.159,.082,1.212)
 }
 for(let j=0;j<4;j++){
   const x=-45.59+2.04*j;
   B(oak,0xb78557,x,1.166,-30.946,.513,1.116,.026);
   for(let k=0;k<3;k++){
     const y=.772+k*.352;
     B(matt,0x6c5b46,x,y-.175,-30.962,.499,.011,.007);
     B(chrome,0xb2a288,x,y+.085,-30.978,.169,.017,.041)
   }
 }
 for(let j=0;j<2;j++){
   const x=-43.519+j*2.199;
   B(chrome,0x8e918f,x,1.887,-29.899,.252,.019,.149,0,.005);
   B(paper,0xf1efe7,x,2.046,-29.872,.221,.308,.016);
   A.deskArt.exhibit(x,2.046,-29.862,0,.207,.292,5-j,false)
 }
 wall(-42.521,-30.333,6.873,1.28,0,H,1.871);
 for(let u of [-44.63,-42.443,-40.36])workstation(u,1.867,-30.288,PI,2);
 label('ASK US',-42.521,1.391,-29.699,1.227,.311,0,'#923530');
 label('NORTH READING ROOM',-39.408,3.179,-25.804,3.298,.452,PI);
 for(let i=0;i<5;i++){
   const x=-77.866+i*4.932;
   table(x,H+.012,-42.221,0,2,false,i===1?[3,null,8]:i===3?[5,null,null,10]:[]);
   if(i%2===0){
     chair(x,H+.012,-38.492,.378,0xb02e2c,1,i===0?2:null);
     chair(x-.806,H+.012,-37.158,PI-.795,0x453e40,1);
     sideTable(x+.219,H+.012,-37.451,.483)
   }else{
     table(x,H+.012,-38.146,0,2,false,i===1?[0]:[])
   }
 }
 for(let z of [-48.173,-31.534])for(let i=0;i<4;i++){
   let x=-84.515+i*7.628;
   if(z===-31.534&&i===0)continue;
   table(x,H,z,0,3,true,i===1?[7,null,null,null,9]:[]);
   table(x,M,z,0,3,false,i===3?[6,1]:[]);
 }
 for(let i=0;i<4;i++){
   let x=-40.396-i*5.85;
   if(i<2)table(x,H,-39.237,PI/2,2,false,i===1?[1,8]:[]);
   table(x,M,-48.539,0,2,false,i===1?[3]:[])
 }
 for(let i=0;i<5;i++){
   let x=-85.829+i*7.606;
   shelf(x,M,-52.78,0,4.967,4,5)
 }
 panel(-84.551,-39.916,PI/2,8.861,H,3.962);
 panel(-87.937,-35.522,0,6.792,H,3.962);
 label('LEARNING LAB',-84.487,3.386,-40.463,2.731,.523,-PI/2);
 for(let j=0;j<2;j++)table(-88.1,H,-38.385-3.5*j,0,3,true);
 pod(-82.191,-26.533,PI);pod(-90.43,-28.09,-PI/2);
 place(12,-43.341,H,-31.54,-.081,'talk',null);
 plant(-48.576,H,-27.153,1.786,.382);
 for(let [u,v] of [[-61.421,-38.982],[-75.193,-40.51],[-51.935,-39.936],[-87.432,-44.586]]){
   roomLight('north void',u,7.865,v,152,15.14,0xfff7e8)
 }
 for(let X of [-46.03,-71.301])for(let Z of [-30.18,-48.93]){
   roomLight('reading task',X,4.108,Z,67,11.641,0xfff5de)
 }
 // Central Reading Room. Seating clusters, the service bar, computer commons,
 // a seminar alcove and a browsable periodicals shelf at the west end.
 // Tonal broadloom zones and a lighter tiled seminar apron share the
 // same walk elevation. Rotation changes the pile at each quarter turn.
 {
   const x1=crr,x2=-48.607,z1=1.241,z2=22.31,cols=65,rows=35;
   const w=(x2-x1)/cols,d=(z2-z1)/rows;
   B(matt,0x837d75,(x1+x2)*.5,H-.143,(z1+z2)*.5,x2-x1,.269,z2-z1,0,0,1,.72);
   for(let row=0;row<rows;row++)for(let j=0;j<cols;j++){
     const x=x1+j*w,z=z1+row*d;
     const seminar=x> -82.79&&x< -71.51&&z>14.781;
     const edge=j===1||j===63||row===1||row===33;
     const tone=seminar?0x777679:edge?0x84817a:z>13?0x97928a:0xa59f95;
     const turn=(j+row)&1;
     const noise=.932+(turn?.018:.076)+.098*(grain(j,row,62)-.5);
     pad(x,z,w,d,H,rgba(tone,noise),turn)
   }
 }
 ceiling(crr,1.202,-48.741,22.308,3.825,4.217);
 restrict(crr-.28,1.062,-48.69,1.392,H,4.042);
 restrict(crr-.26,22.164,-48.69,22.491,H,4.042);
 restrict(crr-.25,1.18,crr+.033,22.33,H,4.042);
 for(let [a,b] of [[1.288,3.165],[7.707,22.349]])restrict(-49.288,a,-48.762,b,H,4.051,white,0xe3ddd0);
 B(white,ash,-49.223,3.545,5.454,.403,.879,4.642);
 for(let i=0;i<4;i++){
   const z=3.376+1.382*i;
   B(chrome,0x81898d,-49.671,1.145,z,.631,1.308,.116,0,.046);
   B(matt,0x343635,-49.671,1.734,z,.632,.182,.123,0,.033);
   wall(-49.671,z,.637,.121,0,H,1.827)
 }
 label('LIBRARY COMMONS',-49.438,3.448,5.428,3.452,.536,PI/2);
 for(let x of [-54.051,-61.692,-69.312,-76.917,-84.529]){
   for(let z of [9.221,16.837]){
     B(white,0xe9e4db,x,2.162,z,.592,3.41,.592,0,.019,1,.769);
     B(matt,0x3a3a37,x,.596,z,.609,.227,.609);
     wall(x,z,.606,.609,0,H,4.02)
   }
 }
 for(let i=0;i<3;i++){
   const u=-66.25+i*5.96;
   table(u,H,5.665,0,3,true,i===1?[3,9,null,null,4]:[]);
   table(u,H,12.427,0,3,false,i===2?[10,null,6]:[]);
   table(u,H,18.976,0,3,false,i===0?[11,null,null,1,2]:[]);
 }
 for(let x of [-83.739,-78.536,-73.765]){
   table(x,H,7.898,0,2,false,x===-73.765?[6]:[]);
   if(x!==-83.739)table(x,H,12.362,0,2,false,x===-78.536?[5]:[])
 }
 for(let j=0;j<3;j++){
   const z=11.961+j*3.538;
   shelf(crr+.331,H,z,-PI/2,3.376,5,4)
 }
 // Original prints follow the Archives wall and the North student exhibition area.
 for(let i=0;i<5;i++){
   const x=-73.307-i*2.54;
   for(let j=0;j<7;j++)next();
   A.deskArt.exhibit(x,2.265,1.394,0,.879,1.15,i)
 }
 for(let i=0;i<3;i++){
   A.deskArt.exhibit(-61.88+i*1.86,2.207,1.396,0,.885,1.152,i+1);
   A.deskArt.exhibit(-63.51+i*1.98,2.189,-25.773,PI,.935,1.218,5+i);
   A.deskArt.exhibit(-77.018+i*1.607,M+1.77,-25.773,PI,.792,1.034,7-i)
 }
 for(let i=0;i<4;i++)A.deskArt.exhibit(-68.016+i*2.126,2.181,22.161,PI,.938,1.212,(i+1)%5);
 A.deskArt.wallTrack(-60.02,1.392,0,3.806,3,1.86);
 A.deskArt.wallTrack(-78.387,1.392,0,3.806,5,2.54);
 A.deskArt.wallTrack(-64.827,22.164,PI,3.806,4,2.126);
 A.deskArt.wallTrack(-61.53,-25.773,PI,4.412,3,1.98);
 for(let [x,z,a,w] of [[-68.52,1.392,0,39.2],[-68.52,22.163,PI,39.2],[-88.186,11.693,-PI/2,20.63],[-49.29,14.913,PI/2,14.34],[-49.29,2.271,PI/2,1.70]]){
   A.deskArt.baseboard(x,z,a,w,H)
 }
 for(let y of [H,M])for(let [x,z,a,w] of [[-70.056,-25.772,PI,42.891],[-91.602,-40.276,-PI/2,28.96],[-37.377,-40.276,PI/2,28.96]]){
   A.deskArt.baseboard(x,z,a,w,y)
 }
 // Original campus reading plates. The contour drawing and typography
 // are generated in the room; no photographed display is used as a decal.
 const content=A.texture(1024,(ctx,n)=>{
   ctx.fillStyle='#8e2438';ctx.fillRect(0,0,n,n);
   if(!ctx.beginPath)return;
   for(let i=0;i<17;i++){
     ctx.beginPath();
     for(let j=0;j<=80;j++){
       const t=j/80,x=655+17*i+103*si(t*7+i*.17)+31*si(t*16+i*.21);
       if(j===0)ctx.moveTo(x,190+t*635);else ctx.lineTo(x,190+t*635)
     }
     ctx.strokeStyle=i%5?'rgba(246,177,126,.65)':'#ffe2aa';
     ctx.lineWidth=i%5?1.48:2.29;ctx.stroke()
   }
   ctx.fillStyle='#fff8ec';ctx.textAlign='left';ctx.textBaseline='middle';
   ctx.font='600 25px "Segoe UI",sans-serif';ctx.fillText('STONY BROOK    /    LIBRARIES',58,312,487);
   ctx.fillRect(62,361,49,4);
   ctx.font='600 86px Georgia,serif';ctx.fillText('Long Island',58,465,512);
   ctx.fillText('shorelines',58,555,451);
   ctx.font='400 26px "Segoe UI",sans-serif';ctx.fillText('FROM THE ARCHIVES',63,663,514);
   ctx.fillStyle='#e4bc92';ctx.fillRect(63,716,132,3)
 },'Shoreline reading screens');
 const display=material('Exhibition monitors',{map:content,emissiveMap:content,emissive:0xfff6ea,
     emissiveIntensity:.484,roughness:.251});
 function bulletin(x,z,y,a,w){
   const L=local(x,z,a),s=w*.5,h=s*.5625;
   B(matt,0x22262a,...L(0,y,.068),w+.062,h*2+.069,.062,a,.01);
   B(matt,0x42454a,...L(0,y,.029),w*.383,h*.539,.054,a);
   Q(display,0xf0ede6,L(-s,y-h,.101),L(s,y-h,.101),L(s,y+h,.101),L(-s,y+h,.101));
   f.part(display).t.splice(-8,8,0,.21875,1,.21875,1,.78125,0,.78125);
   B(chrome,0x858b8d,...L(0,y-h-.015,.101),.059,.005,.002,a);
   B(skylight,0xb8cf99,...L(s-.026,y-h-.016,.101),.005,.003,.002,a)
 }
 bulletin(-88.186,6.32,2.598,-PI/2,1.997);
 bulletin(-37.377,-46.822,2.696,PI/2,1.792);
 for(let j=0;j<3;j++){
   A.deskArt.exhibit(-37.382,2.211,-39.917+j*1.616,PI/2,.735,1.012,(3+j)%8)
 }
 for(let j=0;j<2;j++)A.deskArt.exhibit(-88.178,2.275,9.071+j*1.291,-PI/2,.792,1.085,4+j);
 // Analogue clock in the commons, painted minute indices on porcelain.
 {
   const x=-88.186,z=3.772,y=2.823,L=local(x,z,-PI/2),P=(u,v,d)=>L(u,y+v,d);
   rod(matt,0x353739,P(0,0,0),P(0,0,.083),.222,.221,41);
   rod(white,0xecebdd,P(0,0,.081),P(0,0,.088),.201,.201,42);
   for(let j=0;j<60;j++){
     const t=j*tau/60,l=j%5?.18:.163;
     rod(matt,0x3c4043,P(si(t)*l,co(t)*l,.09),P(si(t)*.191,co(t)*.191,.09),j%5?.0017:.003,.0022,4,false)
   }
   for(const [t,l,r] of [[1.69,.116,.005],[1.781,.173,.0035],[4.135,.192,.002]]){
      rod(matt,r<.003?0x9a343a:0x272829,P(-si(t)*.023,-co(t)*.023,.094),P(si(t)*l,co(t)*l,.094),r,r*.614,6)
   }
   rod(brass,0xc5ac78,P(0,0,.09),P(0,0,.106),.011,.009,10)
 }
 panel(-71.636,17.747,PI/2,5.857,H,3.783);
 panel(-77.221,14.806,0,11.294,H,3.783);
 label('SEMINAR ROOM',-71.526,3.106,17.714,2.376,.446,-PI/2);
 for(let j=0;j<3;j++)table(-74.316-3.683*j,H,18.375,PI/2,3,false,j===1?[1,7]:[]);
 for(let j=0;j<4;j++){
   const z=10.39+j*2.527;
   chair(-51.141,H,z,.88,j%2===1?0x635a51:0xb02928,1,j===1?5:null);
   sideTable(-51.541,H,z+.728,.32);
 }
 plant(-50.15,H,20.63,1.897,.388);
 plant(-50.606,H,2.322,1.57,.392);
 for(let u of [-55.566,-64.469,-78.914])for(let z of [6.48,16.701])roomLight('commons task',u,3.637,z,48,11.1,0xf8f1df);
 // The photograph of the upper-level void shows a deep square waffle
 // ceiling inside the field of recessed luminous panels. Its 0.92 m
 // openings read even at the far end of the room.
 {
   const w=32.004,d=9.426,a=(mx+northBoundary)/2,z=(mz+nz)/2;
   B(white,0xc2c1b9,a,8.288,z,w+.028,.067,d+.052);
   for(let j=0;j<=35;j++){
     const x=a+w*(j/35-.5);
     B(white,0xd7d7cc,x,8.119,z,.116,.302,d,0,.008);
     B(white,0xeae9e3,x,7.963,z,.123,.019,d+.006)
   }
   for(let j=0;j<=10;j++){
     const v=z+d*(j/10-.5);
     B(white,0xd9d8cd,a,8.123,v,w,.293,.115,0,.007);
     B(white,0xebe9e1,a,7.971,v,w+.004,.023,.125)
   }
   for(let i=0;i<7;i++)for(let j=0;j<2;j++){
     const x=a+w*((i+.5)/7-.5),v=z+d*(j?.249:-.249);
     B(matt,0xa8a79d,x,8.184,v,.731,.122,.728);
     B(skylight,0xf5f4e9,x,8.116,v,.662,.044,.672);
     for(let k of [-.149,.149])B(white,0xd2d1c9,x+k,8.083,v,.019,.033,.677);
   }
 }
 // More reading stations and individual laptop places. Appended so the
 // existing occupied positions retain their table and prop coordinates.
 for(let i=0;i<5;i++){
   const u=-84.67+7.61*i;
   table(u,H,-52.366,0,i%2?2:3,false);
   if(i!==0){
     const p=u-3.55;
     table(p,H,-48.34,0,2,false);
     table(p,M,-48.21,0,2,false)
   }
 }
 for(let u of [-40.61,-46.35,-52.48]){
    table(u,H,-47.691,0,2,u> -48);
    table(u,H,-52.29,0,2,false)
 }
 // L-shaped strip of upper-level study desks between the columns.
 for(let u of [-43.717,-51.173]){
   table(u,M,-52.146,0,2,false);
   if(u> -50)table(u,M,-42.881,PI/2,3,true)
 }
 for(let p of [[-90.62,-52.72,H],[-38.36,-49.81,H],[-90.51,-51.1,M],[-38.488,-52.008,M],[-84.03,-27.23,M]]){
   const [x,z,y]=p;plant(x,y,z,1.871,.305)
 }
 // Small exhibition of original abstract prints along the upper corridor.
 for(let i=0;i<8;i++){
    const u=-80.625+i*2.33;
    B(matt,0x302e2a,u,6.536,-25.805,1.106,1.376,.076,0,.011);
    B(paper,0xe8e3d5,u,6.537,-25.851,1.066,1.318,.021);
    for(let j=0;j<4;j++)B(paper,[0x6e6a51,0x8b433c,0x4f676a,0xb19563,0x365055,0x6c6169][(i*2+j+((i*7+j)%5))%6],
      u+.194*(j-1.5),6.53-.17*Math.sin(i+4*j),-25.865,.199,.571+.114*((i*3+j)%4),.007);
    B(resin,0xe1d6c3,u-.782,5.991,-25.792,.224,.135,.029)
 }
 // Radius-based stair query uses the very same arc and tread count as the mesh.
 const at=(u,v,y)=>{
    if(u>crr&&u<=-48.608&&v>=1.216&&v<22.263)return H;
    if(u<-37.203&&u>-91.704&&v>-54.76&&v<=-25.381){
      let x=u-nx,z=nz-v,r=Math.hypot(x,z),a=Math.atan2(z,x);
      if(z>=0&&r>=ri-.028&&r<=ro+.028){
        return H+up*Math.min(nt,1+Math.floor(nt*a/PI))/nt
      }
      if(y>H+2.18&&!(u>mx&&u<northBoundary&&v>mz&&v<nz))return M;
      return H
    }
    return null
 };
 const views=[
   {name:'北阅览室 · 弧形梯',en:'North Reading Room',eye:[-48.471,H+1.659,-32.03],aim:[nx,2.69,-37.377],fov:55},
   {name:'北阅览室 · 服务台',en:'Library Commons',eye:[-45.986,H+1.67,-27.139],aim:[-43.16,2.113,-30.913],fov:45},
   {name:'北阅览室 · 自习桌',en:'Study tables',eye:[-64.496,H+1.574,-40.411],aim:[-68.288,1.754,-42.324],fov:45},
   {name:'北阅览室 · 回廊',en:'Above the reading room',eye:[-48.556,M+1.647,-37.011],aim:[-58.518,4.134,-39.891],fov:47},
   {name:'中央阅览室',en:'Central Reading Room',eye:[-52.216,H+1.681,7.718],aim:[-67.69,1.84,6.645],fov:52},
   {name:'二层书架',en:'Mezzanine · Books',eye:[-66.517,M+1.677,-52.066],aim:[-81.764,M+1.188,-52.13],fov:58}];
 return {at,views,northStair:{nx,nz,ri,ro,rs,nt}};
}

// North Reading Room. The imported walking radii and every 156 mm riser
// stay registered to the public route. Appearance comes from analytic sweeps
// independent of the collision boxes, including normals at every point.
function melvilleNorthStair(A,{nx,nz,ri,ro,nt,H,up}){
 const {T,f,PI,tau,si,co,material,rod,Q,wall,white,matt,chrome,rgba,finishWork}=A;
 const {grain,sat,ease,marbling,relief,conduit,curve}=finishWork;
 const rise=up/PI,step=PI/nt,N=nt*8;
 const at=(a,r,h)=>[nx+r*co(a),h,nz-r*si(a)];
 // Small regularly spaced raised discs, a lightly abraded top and dull,
 // darker creases. One repeat spans 432 mm (16 by 16 studs).
 const rubber=relief('Crimson embossed treads',512,.432,(u,v,i,j)=>{
   const x=u*16,y=v*16,cx=x%1-.5,cy=y%1-.5,d=Math.sqrt(cx*cx+cy*cy);
   const t=ease(sat((.453-d)*13)),g=grain(i,j,508)-.5;
   const dust=marbling(u,v,7,5,41)-.5,chafe=marbling(u,v,57,112,42)-.5;
   const scuff=Math.max(0,marbling(u,v+.061*si(tau*u),101,8,43)-.79)*4;
   const W=g*8+chafe*5+dust*10+t*7-3+scuff*13;
   return [172+W,39+W*.89,34+W*.83,.454-.103*t+g*.138+dust*.139+scuff*.155,
       (.973+grain(x,y,79)*.081)*t+g*.038+chafe*.016]
 });
 const risers=material('Oxide red risers',{roughness:.398});
 const grip=material('Ribbed stair nosing',{roughness:.352,metalness:.092});
 const enamel=relief('Bent steel apron',512,1.42,(u,v,i,j)=>{
   const x=u*4,groove=Math.min(x%1,1-x%1);
   const seam=ease(sat((.009-groove)*152)),grit=grain(i,j,54)-.5;
   const patina=marbling(u,v,23,6,126)-.5,spot=marbling(u,v,211,173,60);
   const dirt=Math.max(0,.5-Math.abs(v-.692))*marbling(u,v,63,9,82);
   const W=grit*3+patina*5+(grain(x,27)-.5)*5-seam*36-dirt*13-Math.max(0,.125-spot)*82;
   return [235+W,232+W,226+W,.394+.088*patina+.06*grit+.26*seam,
        .256*patina+.058*grit-.91*seam]
 });
 // Tangential quarter-sawn grain, ray flecks and sparse butt joints on
 // laminated amber oak. V follows the perimeter, U follows the helix.
 const rail=relief('Waxed quarter-sawn oak',512,[2.127,.448],(u,v,i,j)=>{
   const g=grain(i,j,93)-.5,h=marbling(u,v,6,11,27);
   const q=v+.019*h+.004*si(tau*(u*3+v*4))+.003*marbling(u,v,7,24,44);
   const rings=si(tau*q*32+.24*si(tau*q*128))*.5+.5;
   const long=marbling(u,q,16,151,41),fleck=marbling(u,q,67,249,52);
   const line=ease(sat((rings-.78)*5)),split=sat((.0027-Math.abs(u-.562))*533);
   const ray=Math.max(0,.239-fleck)*5;
   const w=23*(h-.5)+23*(long-.5)+8*g-12*line-14*ray-55*split;
   return [199+.89*w,133+w,51+w*.79,.232+g*.036+.08*line+.085*split+.075*(h-.5),
       -.019*line+.013*g-.021*ray-.294*split]
 },{metalness:.037});
 const brushed=material('Brushed tubular rail',{roughness:.204,metalness:.807});
 finishWork.interiorLight(rubber,'tread');finishWork.interiorLight(rail,'rail');
 finishWork.interiorLight(brushed,'steel');
 // Profile order is counterclockwise in the radius-height plane.
 // Vertex normals account for pitch AND distance to the centre, so
 // the underside and top shoulders stay smooth on both stringers.
 function profile(w,lo,hi,rad,n=3){
   const p=[];
   for(let k=0;k<4;k++){
     const x=(k===1||k===2?1:-1)*(w*.5-rad),y=k<2?lo+rad:hi-rad;
     for(let j=0;j<=n;j++){
       const t=PI*.5*(k-2+j/n);
       p.push([x+rad*co(t),y+rad*si(t),co(t),si(t)])
     }
   }
   p.push(p[0]);return p
 }
 function sweep(mat,col,radius,P,uvMode=0){
   const b=f.part(mat),n=P.length,tail=uvMode===2||mat===brushed?.078:0;
   for(let i=0;i<=N+(tail?1:0);i++){
     const t=PI*Math.min(i,N)/N,c=co(t),s=si(t),y=H+rise*t,over=i>N?tail:0;
     let v=0;
     for(let j=0;j<n;j++){
       const [dr,h,A,B]=P[j],r=radius+dr,C=-B*(i>N?0:rise)/r;
       const l=1/Math.sqrt(1+C*C);
       if(j)v+=Math.hypot(dr-P[j-1][0],h-P[j-1][1]);
       let uv=uvMode===1?[(radius*t+.837)/1.42,(h+y)/1.42]:
         uvMode===2?[(Math.hypot(radius,rise)*t+.45+over)/2.127,v/.448]:[t*radius,v];
       const k=f.pt(b,nx+r*c,y+h,nz-r*s+over,(A*c-C*s)*l,B*l,(-A*s-C*c)*l,col,...uv);
       if(i&&j)b.i.push(k-n-1,k-1,k,k-n-1,k,k-n)
     }
   }
   for(const end of [0,1]){
     const t=end*PI,y=H+rise*t,base=b.p.length/3;
     for(let j=0;j<n-1;j++){
       const [dr,h]=P[j],r=radius+dr;
       f.pt(b,nx+r*co(t),h+y,nz+tail*end,0,0,1,col,.135+dr*.43,.43+h*1.88,.914);
       if(j>1){if(end)b.i.push(base,base+j,base+j-1);else b.i.push(base,base+j-1,base+j)}
     }
   }
 }
 for(const r of [ri,ro]){
   const side=r===ri?1:-1,R=r+side*.132;
   sweep(enamel,0xffffff,r,profile(.124,-.226,.998,.005,2),1);
   sweep(matt,0x34302c,r,profile(.125,-.228,-.192,.002,1));
   sweep(brushed,0xa49b88,r,profile(.137,.991,1.006,.003,2));
   sweep(rail,0xffffff,r,profile(.156,1.002,1.072,.015,4),2);
   // Stainless inner grip with closed, returned ends. End bends follow the
   // tangent and terminate inside the steel, leaving no open tube caps.
   const offset=.92;
   const bend=end=>{
     const dir=end?-1:1,angle=end?PI:0,height=H+rise*angle+offset;
     const q=(along,radial,progress=along)=>at(angle+dir*along/R,r+side*radial,height+dir*progress*rise/R);
     return curve(q(.017,.048,.061),q(.017,.104,.061),q(.05,.132,.05),q(.124,.132),12)
   };
   const track=bend(false);
   for(let j=1;j<N;j++){
     const a=.124/R+(PI-.248/R)*j/N;
     track.push(at(a,R,H+rise*a+offset))
   }
   track.push(...bend(true).reverse());
   conduit(brushed,0xc8c7c1,track,.0197,16,false);
   for(let k=0;k<7;k++){
     const t=(.087+.826*k/6)*PI,y=H+t*rise+offset;
     const p=(u,v)=>at(t,r+side*u,y+v);
     rod(brushed,0xa2a097,p(.060,-.077),p(.068,-.077),.039,.038,13);
     conduit(brushed,0xb9b7ad,curve(p(.067,-.077),p(.126,-.077),p(.132,-.069),p(.132,-.014),6),.009,8,false);
     for(const h of [-.099,-.055])rod(chrome,0xdadbd6,p(.068,h),p(.071,h),.0044,.004,6);
     rod(brushed,0xb6b4a9,p(.132,-.028),p(.132,-.012),.016,.018,8)
   }
 }
 function soffit(){
   const b=f.part(white);
   for(let i=0;i<=N;i++)for(let j=0;j<=3;j++){
     const a=PI*i/N,r=ri+(ro-ri)*j/3,k=rise/r,l=1/Math.hypot(k,1);
     const q=f.pt(b,...at(a,r,H+rise*a-.209),-k*si(a)*l,-l,-k*co(a)*l,0xd6d3cb,a*r,r);
     if(i&&j)b.i.push(q-5,q-1,q,q-5,q,q-4)
   }
 }
 soffit();
 for(let i=0;i<nt;i++){
   const a=PI*i/nt,b=PI*(i+1)/nt,y=H+up*(i+1)/nt,old=y-up/nt;
   const A=ri+.059,Z=ro-.059,mid=(a+b)*.5;
   const toe=.0111,part=f.part(rubber),shade=.953+.077*grain(i,45);
   const radii=[A,A+.022,A+.139,A+.326,(A+Z)/2,Z-.297,Z-.153,Z-.02,Z];
   for(let j=0;j<=7;j++)for(let k=0;k<radii.length;k++){
     const r=radii[k],t=a+toe/r+(b-a-toe/r)*j/7,[u,_,v]=at(t,r,y);
     const z=(k===0||k===8?.62:k===1||k===7?.891:k===4?1.039:1)*(j===7?.797:1);
     const q=f.pt(part,u,y,v,0,1,0,0xfffcfa,(u+.137)/.432,-v/.432,z*shade);
     const n=radii.length;if(j&&k)part.i.push(q-n-1,q-n,q,q-n-1,q,q-1)
   }
   Q(risers,at(a,A,old-.004),at(a,Z,old-.004),at(a,Z,y-toe),at(a,A,y-toe),0xa72522,
      .577,[.212,.08],[.683,.683,1,1]);
   const nose=f.part(risers);
   for(let j=0;j<=5;j++)for(let k=0;k<2;k++){
     const t=j*PI/10,r=k?Z:A,w=(1-co(t))*toe;
     const q=f.pt(nose,...at(a+w/r,r,y-toe+si(t)*toe),si(a)*co(t),si(t),co(a)*co(t),
       0xc2342d,r,t);
     if(j&&k)nose.i.push(q-3,q-2,q,q-3,q,q-1)
   }
   const strip=(m,c,p,q,h)=>Q(m,at(a+p/A,A,y+h),at(a+p/Z,Z,y+h),at(a+q/Z,Z,y+h),at(a+q/A,A,y+h),c);
   strip(grip,0x292629,.0106,.0517,.0011);
   for(let j=0;j<5;j++)strip(grip,j%2?0x393538:0x343133,.014+j*.0075,.0174+j*.0075,.0018);
   strip(brushed,0xaba399,.0517,.0546,.0012);
   for(const r of [ri,ro]){
     const [u,_,v]=at(mid,r,0);
     wall(u,v,.142,2*r*si((b-a)/2)+.014,-mid,old-.263,y+1.106)
   }
 }
}

function addMelville(T,parent,D){
 const root=new T.Group();root.name='Melville • Galleria and reading rooms';
 root.position.set(93,0,-46);root.rotation.y=-.157;parent.add(root);
 const studio=melvilleStudio(T,D,root);
 const {f,PI,tau,co,si,walls,lights,views,range,next,use,rgba,B,Q,rod,wall,local,label,roomLight,place,round,turned,chair,sideTable,workstation,table,plant,finish,material,white,matt,oxide,carpet,oak,walnut,chrome,brass,upholstered,soft,resin,glass,paper,cloth,terrazzo,bulb,skylight,chromeBlue,screen,brick,tile}=studio;
 const base=.48,mezz=4.862,span=mezz-base,stairX=-42.518,run=12.55;
 const hue=0xe2e1dd,red=0x932e2b,dove=0xc9c9c2,silver=0x92918b,black=0x282624;

 function restrict(x1,z1,x2,z2,lo=base,hi=4.72,front=white,tint=hue){
   B(front,tint,(x1+x2)/2,(lo+hi)/2,(z1+z2)/2,x2-x1,hi-lo,z2-z1,0,0,front===brick?1.725:1,.71);
   wall((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,0,lo,hi)
 }
 function floor(m,clr,x1,z1,x2,z2,H=base,pitch=1.76){
   Q(m,[x1,H,z1],[x1,H,z2],[x2,H,z2],[x2,H,z1],clr,pitch,[z1/pitch,x1/pitch]);
   B(matt,0x837d75,(x1+x2)*.5,H-.143,(z1+z2)*.5,x2-x1,.269,z2-z1,0,0,1,.72)
 }
 const {grain,sat,ease,marbling,relief,interiorLight,conduit,curve}=studio.finishWork;
 const ceilingFinish=relief('Porous acoustic ceiling',512,1.22,(u,v,i,j)=>{
   const x=u*2%1,y=v*2%1,d=Math.min(x,1-x,y,1-y);
   const seam=ease(sat((.0044-d)*361)),g=grain(i,j,77)-.5;
   const pore=Math.max(0,g-.391)*9.4,dust=marbling(u,v,39,39,141)-.5;
   const value=245+g*18+dust*7-38*pore-59*seam;
   return [value,value-.54,value-2.2,.813+g*.12,.143*dust-.414*pore-.861*seam]
 });
 interiorLight(ceilingFinish,'acoustic');
 const prism=studio.texture(512,(ctx,n)=>{
   const im=ctx.createImageData(n,n),pixels=im.data;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=(i+.5)/n*5,y=(j+.5)/n*5,u=x%1,v=y%1,k=(j*n+i)*4;
     const d=Math.min(u,v,1-u,1-v);
     const s=ease(sat((.083-d)*13.2));
     const td=.92+.09*grain(x,y,33)+.027*si(u*PI)*si(v*PI);
     const a=.038*(grain(i,j,74)-.5),vignette=1-.207*s;
     const value=247*(td+a)*vignette;
     pixels[k]=value;pixels[k+1]=value*.996;pixels[k+2]=value*.971;
     pixels[k+3]=255
   }
   ctx.putImageData(im,0,0)
 },'Recessed light gradient');
 const lightscreen=material('diffuser • prismatic grid',{
    map:prism,emissiveMap:prism,roughness:.37,emissive:0xfffaed,emissiveIntensity:1.503});
 const edging=material('Anodised lighting frames',{metalness:.268,roughness:.355});
 function ceiling(x1,z1,x2,z2,Y,spacing=4.57){
   B(ceilingFinish,0xe6e5e2,(x1+x2)/2,Y+.143,(z1+z2)/2,x2-x1,.286,z2-z1,0,0,1.22);
   const n=Math.floor((x2-x1)/spacing),m=Math.floor((z2-z1)/spacing);
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     let w=(x2-x1)/n,d=(z2-z1)/m,X=x1+(i+.5)*w,Z=z1+(j+.5)*d;
     if(Y>8&&X>-82&&X<-50&&Z>-45.51&&Z<-34.58)continue;
     let a=Math.min(3.698,w*.847),b=Math.min(3.614,d*.818);
     if(Y>8&&X>-82&&X<-50&&Z>-49&&Z<-31){
       if(Z< -44){const edge=Z-b*.5;b=-44.963-edge;Z=edge+b*.5}
       if(Z> -35.3){const edge=Z+b*.5;b=edge+35.036;Z=edge-b*.5}
     }
     if(a<.095||b<.095)continue;
     const y=Y-.032;
     B(edging,0x60615e,X,Y-.012,Z,a+.065,.024,b+.065);
     B(white,0xd9d6ca,X,Y-.022,Z,a+.052,.019,b+.049);
     const p=[X-a*.5,y,Z-b*.5],q=[X+a*.5,y,Z+b*.5];
     Q(lightscreen,p,[q[0],y,p[2]],q,[p[0],y,q[2]],(i+3*j)%5===0?0xe8ecee:0xf1eee7);
     const uv=f.part(lightscreen).t;
     uv.splice(uv.length-8,8,.001,.001,.999,.001,.999,.999,.001,.999);
     for(let k=0;k<=5;k++){
       const U=X+a*(k/5-.5),V=Z+b*(k/5-.5);
       const trim=k===0||k===5,col=trim?0xe1dfd8:0x484948;
       B(edging,col,U,Y-.041,Z,trim?.029:.023,.029,b+.027);
       B(edging,col,X,Y-.042,V,a+.027,.029,trim?.029:.024);
     }
     if((j+i)%3===2){
       const U=X-w*.5+.192;
       B(matt,0x353534,U,Y-.007,Z,.376,.014,.415);
       for(let k=0;k<4;k++)for(let s of [-1,1]){
         const r=.181-.039*k,h=Y-.018-k*.003;
         B(white,0xd2d1cd,U+s*r,h,Z,.024,.02,r*2+.024);
         B(white,0xcfcfca,U,h,Z+s*r,r*2-.023,.02,.024)
       }
       B(white,0xc8c7c1,U,Y-.027,Z,.079,.014,.077)
     }else if((i+3*j)%5===1){
       const U=X-w*.5+.182;
       round(matt,0xa3a3a2,U,Y-.023,Z,.067,.019,12,.088);
       round(white,0xf0f0eb,U,Y-.05,Z,.054,.031,12,.073);
       round(white,0xddddd6,U,Y-.064,Z,.036,.019,12,.056)
     }
   }
 }
 function guard(u,v,a,d,h,y=mezz,w=.112){
   const L=local(u,v,a);
   B(white,0xe6e4df,u,y+h*.5,v,d,h,w,a,.008,1,.77);
   if(v===-35.266&&a===0){
     const sign=u> -53.418?1:-1;
     B(oak,0xc38b49,u+sign*.046,y+1.037,v,d-.07,.07,.156,a,.014);
     B(brass,0x756048,u-sign*(d*.5-.08),y+1.038,v,.004,.067,.15,a)
   }else B(oak,0xb48750,u,y+h+.033,v,d+.032,.073,w+.038,a,.014);
   wall(u,v,d,w,a,y,y+h+.06)
 }
 const globe=material('Blown glass globe',{
    transparent:true,opacity:.445,depthWrite:false,metalness:.089,roughness:.153,
    emissive:0xffebb4,emissiveIntensity:.298
 });
 interiorLight(globe,'globe');
 const lampBronze=material('Oil rubbed bronze',{metalness:.537,roughness:.314});
 const lampCenters=[];
 function lamp(u,z,side,H=3.11){
   const x=u+.332*side,cc=0x86653b;
   const P=(d,y)=>[u+side*d,H+y,z];
   B(lampBronze,0x705134,...P(.017,-.464),.054,.291,.109,0,.009);
   B(lampBronze,0x9d7950,...P(.039,-.468),.022,.241,.087,0,.008);
   const arm=curve(P(.041,-.408),P(.32,-.414),P(.332,-.386),P(.332,-.303),10);
   arm.push(P(.332,-.232));
   conduit(lampBronze,cc,arm,.0321,10,false);
   for(const h of [-.559,-.369])rod(brass,0xbd9861,P(.049,h),P(.055,h),.0067,.0064,7);
   turned(lampBronze,0x9a7541,x,H,z,[[-.267,.033],[-.239,.036],[-.212,.039],
        [-.183,.052],[-.175,.078],[-.159,.078],[-.15,.066],[-.144,.065]],17);
   round(lampBronze,0xc1a26d,x,H-.18,z,.081,.008,21,.082);
   round(matt,0x554536,x,H-.15,z,.051,.053,16,.035);
   round(chrome,0xaaa497,x,H-.11,z,.024,.029,13);
   turned(bulb,0xfff2d5,x,H,z,[[-.084,.022],[-.044,.035],[-.018,.053],[.018,.054],[.046,.043],[.069,.022],[.074,.001]],15);
   const profile=Array.from({length:17},(_,i)=>{
     const t=(i/16-.5)*PI;
     return [.166*si(t),Math.max(.001,.166*co(t))]
   });
   turned(globe,0xd4e1df,x,H,z,profile,24);
   lampCenters.push([x,H,z,side])
 }
 function panel(x0,z0,a,w,y0=base,y1=3.36,obstruct=true){
   const H=y1-y0,L=local(x0,z0,a),half=w*.5;
   const n=Math.max(1,Math.ceil(w/1.263));
   for(let i=0;i<=n;i++){
     let t=w*i/n-half;
     B(matt,black,...L(t,(y0+y1)/2,0),.059,H,.079,a);
     if(i){
       let x=t-w/(2*n);
       B(glass,0x889caa,...L(x,(y0+y1)/2,0),w/n-.042,H-.134,.019,a);
       for(let y of [y0+.107,y0+1.015,y1-.081])B(matt,black,...L(x,y,0),w/n,.061,.078,a);
       B(matt,0xa39c86,...L(x,y0+.42,0),w/n-.052,.571,.024,a);
       B(resin,0xe9e5d7,...L(x,y0+1.469,0),w/n-.07,.073,.033,a)
     }
   }
   if(obstruct)wall(x0,z0,w,.098,a,y0,y1)
 }
 // Main gallery, on the long axis of the raised translucent roof.
 floor(tile,0xcac3b6,-48.82,-25.4,-39.04,35.24);
 for(let [a,e] of [[-25.48,2.46],[6.692,35.25]]){
   restrict(-39.16,a,-38.76,e,base,4.584,brick,0xa1a09b);
   B(oak,0x5d4c39,-39.17,.588,(a+e)*.5,.062,.206,e-a)
 }
 for(let [a,e] of [[-25.48,3.13],[7.75,35.25]]){
   restrict(-49.144,a,-48.63,e,base,12.814,brick,0xbcc5c9);
   B(brick,0x988974,-48.604,.596,(a+e)*.5,.059,.241,e-a,0,0,1.752);
 }
 B(brick,0xbcc5c9,-48.89,7.957,5.44,.52,9.696,4.62,0,0,1.724);
 B(brick,0x907a63,-43.927,7.777,-25.226,9.827,9.465,.309,0,0,1.712);
 B(brick,0xa19587,-43.927,7.991,35.226,9.814,8.699,.326,0,0,1.712);
 B(white,0xe3e0d4,-43.91,4.068,-25.004,9.873,1.52,.247);
 B(white,0xebead9,-43.91,8.46,-24.981,9.864,1.024,.227);
 B(white,0xede7d2,-43.91,4.136,35.027,9.873,1.383,.258);
 for(let u of [-46.085,-44.212,-42.336]){
   B(walnut,0x4e3c2c,u,6.134,-24.978,1.243,1.784,.183,0,.016);
   B(paper,0xe5dab2,u,6.134,-24.864,1.082,1.589,.073);
   B(matt,0x694d3e,u,6.138,-24.804,.853,1.361,.031);
   B(brass,0xd9be80,u,5.292,-24.776,.792,.197,.036);
   studio.deskArt.exhibit(u,6.138,-24.786,0,.834,1.333,Math.round((u+46.085)/1.873)+1,false)
 }
 label('NORTH READING ROOM',-44.287,3.826,-24.866,3.492,.418);
 label('CENTRAL READING ROOM',-48.587,3.342,5.432,4.31,.47,-PI/2,'#343f41');
 for(let i=0;i<13;i++){
   const z=-22.48+4.57*i;
   if(z<35){
     for(let H of [5.648,10.56]){
       B(matt,0x686051,-48.609,H,z,.051,2.996,.209);
       B(matt,0x342e29,-48.574,H,z,.032,2.858,.103);
       B(brass,0xc2ac81,-48.549,H-1.471,z,.098,.082,.233)
     }
     if(Math.abs(z-5.3)>2.54)lamp(-48.621,z,1);
     if(Math.abs(z-4.32)>2.53&&(z<11.9||z>23))lamp(-39.171,z,-1,3.154)
   }
 }
 // A group of original landscape studies between the tall ventilation reveals.
 // Relief, printed image, black shadow gap, metal perimeter and paper label
 // are separate surfaces. No institutional art is copied into the model.
 function studies(){
   const cv=document.createElement('canvas'),w=512,h=512;
   cv.width=4*w;cv.height=h;
   const ctx=cv.getContext('2d'),img=ctx.createImageData(cv.width,h);
   let state=67;
   const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   const tint=[[0x48594e,0x9ba894,0xd2c599,0x98abb2,0xc8b799,0x96866c,0xefdfcf],
    [0x21505e,0x756e5a,0x5c6b6e,0x9fb3ad,0xcacdbd,0xc3996c,0xf4ecdd],
    [0x513326,0x4e6673,0xb76944,0xc68760,0x9b9d71,0xc8bca0,0xe2c9b5],
    [0x292e42,0x455869,0x5c7685,0x9ab1b0,0xf4d09a,0xb8b1a4,0xe1ceb7]];
   for(let k=0;k<4;k++){
     const bands=Array.from({length:5},(_,i)=>[.142+i*.122+rnd()*.116,.058*rnd()+.02,2+rnd()*5.2,rnd()*tau]);
     const woods=Array.from({length:44},()=>[rnd(),.131+rnd()*.641,.0009+rnd()*.0087]);
     for(let i=0;i<w;i++){
       const u=i/w;
       const x=u+.0036*si(u*54),jitter=rnd()*.02;
       let silhouette=.991,shade=0;
       for(let [x0,y,r] of woods){
         if(Math.abs(u-x0)<r*(2.87+rnd()))silhouette=Math.min(silhouette,y+Math.abs(u-x0)*2.1+jitter);
         if(Math.abs(u-x0)<r*.47)shade+=33
       }
       for(let j=0;j<h;j++){
         const v=j/h;
         const y=v+.021*si(x*13+v*6.2)+.011*si(x*28+v*36)+.007*si(x*128.+v*8)+.013*(rnd()-.5);
         let m=6;
         for(let [b,a,t,p] of bands)if(y>b+a*si(x*t+p))m--;
         if(y>silhouette&&y<.681+.058*si(7*u))m=shade>0?0:Math.max(0,m-2);
         if(y>.74&&k%2){
           m=[0,1,3,2,3][(Math.abs(si(v*188+si(x*12)*.68))*4.874)|0];
         }
         const color=tint[k][m],d=(rnd()+rnd()-1)*31+(rnd()-.5)*1.7-jitter*467-shade*(y>silhouette&&y<.66?1:.2);
         let o=((j*4+k)*w+i)*4;
         for(let t=0;t<3;t++)img.data[o+t]=((color>>((2-t)*8))&255)+d;
         img.data[o+3]=255
       }
     }
   }
   ctx.putImageData(img,0,0);
   const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
   texture.name='Long Island • four seasons';
   const canvas=material('archival canvas',{map:texture,roughness:.724});
   for(let k=0;k<4;k++){
     let z=[-20.195,-11.055,11.795,25.505][k],y=5.189,d=[3.265,2.925,3.024,2.824][k],h=2.641;
     B(matt,0x342e2a,-48.532,y,z,.136,h+.089,d+.093);
     B(walnut,0x726552,-48.455,y,z,.036,h+.032,d+.029);
     B(paper,0xfcf5e3,-48.432,y,z,.018,h-.039,d-.034);
     let p=(u,v)=>[-48.419,y+v*(h-.142)*.5,z-u*(d-.142)*.5];
     Q(canvas,p(-1,-1),p(1,-1),p(1,1),p(-1,1),0xffffff);
     f.part(canvas).t.splice(-8,8,(k+.004)/4,.003,(k+.996)/4,.003,(k+.996)/4,.997,(k+.004)/4,.997);
     B(paper,0xf1eede,-48.594,3.191,z-d*.46,.032,.248,.314);
     for(let j=0;j<5;j++)B(matt,0x675643,-48.576,3.259-.021*j,z-d*.46+.017*j,.006,j?.009:.017,.256-.032*j);
     B(chrome,0x514635,-48.286,6.748,z,.076,.083,1.692);
     for(let s of [-1,1]){
       rod(brass,0xa28350,[-48.56,6.696,z+s*.63],[-48.29,6.756,z+s*.63],.023,.023,8);
     }
     B(bulb,0xffe7b3,-48.286,6.703,z,.05,.016,1.574)
   }
 }
 studies();
 // Concealed return slots, vents and downlights below the gallery fascia.
 for(let i=0;i<19;i++){
   const z=-23.754+i*3.126;
   if(z>21.65&&z<25.)continue;
   B(matt,0x827a71,-40.374,3.895,z,.331,.023,.79);
   for(let j=-6;j<=6;j++)B(matt,0x272a2c,-40.374,3.882,z+j*.052,.292,.006,.027);
   if(i%2){
     round(chrome,0xa6957a,-40.632,3.893,z+.693,.114,.031,16);
     round(bulb,0xfff8cd,-40.632,3.872,z+.693,.081,.027,16)
   }
 }
 // The glazed book wall below the donor display, with separate metal lines.
 // Abstract etching cut into the glass. These use no donor names,
 // signatures, portraits or imported wall photographs.
 const donateZ=-4.14;
 const weave=studio.texture(512,(ctx,n)=>{
   for(let i=0;i<16;i++){
     const offset=i*32;
     ctx.fillStyle='#d6bb7a';
     for(let j=0;j<24;j++){
       const p=6+j*21,length=6+Math.round(grain(j,41,i)*8);
       ctx.fillRect(p,offset+8,3,length+2);
       if(grain(i,36,j)>.23)ctx.fillRect(p+10,offset+9,3,12);
       if(grain(j,94,i)>.27)ctx.fillRect(p+2,offset+9,10,2);
       if(grain(j,78,i)>.39)ctx.fillRect(p+1,offset+7+length,10,2)
     }
   }
 },'Brass etching');
 const engraving=material('Tempered glass lettering',{map:weave,alphaTest:.264,metalness:.261,roughness:.278});
 B(oak,0xb38255,-48.537,3.4,donateZ,.096,4.982,6.79,0,.006);
 for(let i=0;i<12;i++){
   const q=donateZ+(i-5.5)*.558;
   B(brass,0x695033,-48.485,3.38,q,.012,4.83,.004);
   for(let j=0;j<14;j++){
     const w=range(.226,.403),h=1.49+j*.162;
     const L=local(-48.402,q,-PI*.5);
     Q(engraving,L(-w*.5,h-.024,0),L(w*.5,h-.024,0),L(w*.5,h+.024,0),L(-w*.5,h+.024,0),0xfff5de);
     const b=((13*i+7*j)%16)/16;
     f.part(engraving).t.splice(-8,8,0,b,.995,b,.995,b+.0625,0,b+.0625)
   }
 }
 for(const y of [1.23,2.535,3.751,4.742,5.623]){
   B(walnut,0x774c2d,-48.477,y,donateZ,.027,.015,6.786)
 }
 B(glass,0xb5baa5,-48.421,2.99,donateZ,.024,3.111,6.763);
 for(let i=0;i<=6;i++){
   const q=donateZ+(i-3)*1.098;
   for(const y of [1.52,2.54,4.463]){
     rod(chrome,0xd1cdc1,[-48.49,y,q],[-48.386,y,q],.022,.019,8);
     rod(brass,0x9c875c,[-48.386,y,q],[-48.382,y,q],.009,.009,6)
   }
   B(chrome,0xb1ac9e,-48.417,2.99,q,.019,3.084,.004)
 }
 label('STONY BROOK UNIVERSITY',-48.424,5.14,donateZ,3.253,.484,-PI/2,'#b6875b','#392e2b','#b6875b');
 // The steel purlins track the inclined diffuser. The edge and ridge
 // connections meet its physical supports, not the floor of the well above it.
 {
   const rise=x=>14.374+.3696068*(x+44),x0=-47.952,x1=-39.153,z0=-25.34,z1=35.19;
   const I=(l,r,z,y,h,d,col)=>{
     const P=(x,f,g)=>[x,rise(x)+y+f*h*.5,z+g*d*.5];
     const a=P(l,-1,-1),b=P(l,-1,1),c=P(r,-1,1),m=P(r,-1,-1),
           e=P(l,1,-1),f=P(l,1,1),k=P(r,1,1),n=P(r,1,-1);
     Q(chrome,a,m,c,b,col);Q(chrome,e,f,k,n,col);
     Q(chrome,b,c,k,f,col);Q(chrome,a,e,n,m,col);
     Q(chrome,a,b,f,e,col);Q(chrome,m,n,k,c,col)
   };
   for(let i=0;i<=40;i++){
     let z=z0+(z1-z0)*i/40;
     const strut=i%4===0;
     I(x0-.48,x1,z,strut?-.191:-.139,strut?.284:.174,strut?.109:.078,0xa5aaab);
     I(x0-.48,x1,z,strut?-.339:-.233,.026,strut?.214:.118,0xcbcecb);
     if(strut){
       rod(chrome,0x898481,[-40.986,14.064,z],[-42.306,rise(-42.306)-.342,z],.043,.043,8);
       B(chrome,0x59544f,-48.326,12.478,z,.762,.381,.183)
     }
   }
   for(let j=0;j<=7;j++){
     const x=x0+(x1-x0)*j/7;
     B(chrome,0x83837f,x,rise(x)-.111,4.925,.061,.151,60.6);
   }
   B(chrome,0x5d5752,-48.302,12.593,4.925,.771,.253,60.632);
   B(brick,0xd2bfa7,-40.021,15.259,4.925,1.802,.683,60.62,0,0,1.698);
 }
 // Elevated east passage with exposed concrete lip.
 B(brick,0xc2c3bf,-39.12,10.456,4.95,.488,11.453,60.41,0,0,1.684);
 B(white,0xe7ddcd,-40.874,11.493,4.911,.251,7.403,60.19);
 B(brick,0xc4c8c6,-41.021,11.491,4.914,.105,7.382,60.21,0,0,1.672);
 for(let i=0;i<22;i++){
   let z=-23.596+2.68*i;
   B(matt,0x675c51,-41.088,10.472,z,.037,3.438,.184);
   B(brass,0xcaa675,-41.127,8.779,z,.103,.034,.193)
 }
 B(white,0xe9dfcf,-40.061,7.737,4.913,2.103,.763,60.31);


 ceiling(-41.067,-25.12,-39.316,35.02,7.324);
 // Free-standing gallery stair, intermediate landing and timber handrail.
 const phases=[],tread=.312,nstairs=26,drop=span/nstairs;
 let d=run,h=base;
 for(let i=0;i<nstairs;i++){
   let w=tread;
   if(i===12)w=1.287;
   h+=drop;phases.push([d,d+w,h]);d+=w
 }
 const end=d,stairWidth=2.578;
 // Smooth continuous cheek walls and a warm, unbroken hardwood cap.
 function section(m,tint,x,w,a,e,low,high,bottom){
   const l=x-w*.5,r=x+w*.5;
   let P=[l,low,a],R=[l,high,e],U=[r,low,a],V=[r,high,e];
   let q=[l,low-bottom,a],o=[l,high-bottom,e],u=[r,low-bottom,a],v=[r,high-bottom,e];
   Q(m,P,R,V,U,tint);Q(m,q,u,v,o,tint);
   Q(m,P,U,u,q,tint);Q(m,R,o,v,V,tint);
   Q(m,P,q,o,R,tint);Q(m,U,V,v,u,tint);
 }
 const t1=phases[12][0],t2=phases[12][1],mid=phases[12][2];
 for(let [z,Z,h,H] of [[run,t1,base,mid],[t1,t2,mid,mid],[t2,end,mid,mezz]]){
   section(white,0xe4ded0,stairX,stairWidth+.016,z,Z,h-.078,H-.078,.254);
   for(let i of [-1,1]){
     let x=stairX+i*(stairWidth*.5+.038);
     section(white,0xddcfb8,x,.152,z,Z,h+.974,H+.974,1.433);
     section(oak,0xb58754,x,.197,z,Z,h+1.048,H+1.048,.092);
     rod(oak,0x91663e,[x-.083*i,h+1.056,z],[x-.083*i,H+1.056,Z],.023,.023,8)
   }
 }
 for(let j=0;j<phases.length;j++){
   const [a,e,y]=phases[j];
   B(tile,0xb5a793,stairX,y-.129,(a+e)*.5,stairWidth,.258,e-a+.007,0,.008,1.824,.69);
   B(brass,0x9a8261,stairX,y-.001,a+.019,stairWidth,.01,.03,0,.002);
   for(let side of [-1,1]){
     const x=stairX+side*(stairWidth*.5+.038);
     if(j%6===1){
       B(brass,0xb18a54,x-side*.082,y+.384,a+.1,.037,.198,.11);
       B(bulb,0xf1d3a1,x-side*.103,y+.385,a+.1,.009,.102,.054)
     }
   }
 }
 const left=stairX-stairWidth/2-.038,right=stairX+stairWidth/2+.038;
 wall(left,(run+end)/2,.181,end-run,0,.52,6.01);wall(right,(run+end)*.5,.183,end-run,0,.52,6.);
 wall(stairX,end+.073,stairWidth,.104,0,.5,4.64);
 B(oak,0x925f3f,stairX,2.474,end+.074,stairWidth+.168,3.982,.145);
 floor(walnut,0xdec2a5,left,end,-39.202,end+3.56,mezz);
 guard(left,end+1.82,PI/2,3.64,1.05);
 guard((left-40.837)/2,end+3.56,0,-40.837-left,1.05);
 for(let [a,e] of [[-24.94,end],[end+3.561,35.097]]){
   B(white,0xf1ebdd,-40.072,4.319,(a+e)/2,2.134,.818,e-a);
   floor(walnut,0xe0be94,-40.827,a,-39.335,e,mezz);
   guard(-40.813,(a+e)/2,PI/2,e-a,1.012)
 }
 B(white,0xe4dbca,-41.52,4.326,end+1.782,4.275,.791,3.561);
 for(let z of [-17.474,-9.825,-1.256,6.857,14.274,29.193]){
   // A sequence of recessed classroom portals behind the continuous balcony.
   B(oak,0x6c4d33,-39.381,6.034,z,.133,2.358,1.342);
   B(walnut,0xa08266,-39.457,6.029,z,.061,2.265,1.237);
   B(matt,0x383c36,-39.49,6.355,z-.148,.022,.629,.532);
   B(brass,0xb49770,-39.541,5.902,z+.479,.114,.138,.044);
   B(chrome,0xe7dac2,-39.397,6.449,z+.817,.129,.264,.237);
 }
 wall(-39.21,4.964,.426,60.233,0,mezz,7.1);

 guard(-40.12,-24.87,0,1.596,.994);guard(-40.12,34.96,0,1.578,1.01);
 for(let z of [-20.,-13.34,-6.81,.15,7.,26.2,31.92]){
   B(bulb,0xfff8ee,-40.152,7.302,z,.39,.042,.44);
 }
 // Vestibules are designed to meet both new exterior doors. Intrusion
 // through a closed storefront is excluded from the walking mesh.
 floor(terrazzo,0xb6aca0,-39.08,1.326,-25.458,7.86);
 ceiling(-39.16,1.327,-25.59,7.862,3.47);
 restrict(-39.19,1.18,-25.63,1.481,.47,3.62,brick,0x918170);
 restrict(-39.19,7.72,-25.63,8.011,.47,3.62,brick,0x9f8f7e);
 for(let s of [-1,1]){
   wall(-25.482,4.60+s*2.596,.59,2.888,0,.44,3.41);
   const c=4.6+s*2.21;
   panel(-27.57,c,PI/2,1.862,.48,3.476);
   B(matt,0x363533,-27.57,3.051,4.6,.19,.794,6.26);
   let z=4.6+s*2.64;
   B(resin,0xefece0,-35.08,1.465,z,4.723,.104,.858,0,.036);
   for(let k of [-1,1])B(walnut,0x8c6a47,-35.08+k*2.16,.961,z,.099,1.018,.779,0,.008);
   wall(-35.08,z,4.76,.842,0,.48,1.519);
   for(let k=0;k<4;k++){
     const x=-36.78+k*1.118,Z=z-.613*s;
     B(resin,0xe9e9dd,x,1.171,Z,.452,.093,.416,0,.046);
     B(resin,0xe6e5da,x,1.326,Z-.187*s,.446,.295,.074,0,.041);
     for(let f of [-1,1])for(let b of [-1,1])rod(oak,0x986f4d,[x+.192*f,.492,Z+.174*b],[x+.149*f,1.167,Z+.131*b],.023,.022,7);
     wall(x,Z,.424,.424,0,.47,1.51)
   }
 }
 B(carpet,0x4e4c49,-26.767,.487,4.6,2.049,.012,3.476,0,0,1.063);
 label('MELVILLE LIBRARY',-27.454,3.108,4.595,3.037,.471,-PI/2,'#862833');
 label('STUDY COMMONS',-27.688,3.108,4.595,2.976,.415,PI/2,'#2d3940');
 floor(tile,0xd1bdab,-48.819,35.192,-39.03,47.27);
 floor(terrazzo,0xc8bdae,-46.931,47.27,-39.327,60.61);
 ceiling(-48.865,35.243,-39.071,47.283,3.915);
 ceiling(-46.989,47.24,-39.298,60.587,3.581);
 restrict(-49.29,35.162,-48.611,47.464,.48,4.09,brick,0xc6ad95);
 restrict(-39.217,35.153,-38.773,41.99,.48,4.073,brick,0xc1a78f);
 restrict(-39.217,46.274,-38.773,47.451,.48,4.073,brick,0xc1a78f);
 restrict(-39.217,41.99,-38.773,46.274,3.543,4.073,brick,0xc1a78f);
 restrict(-48.646,47.044,-46.669,47.482,.48,4.073,brick,0xc1a78f);
 for(let [x,X] of [[-46.96,-46.67],[-39.621,-39.29]])restrict(x,47.234,X,60.563,.48,3.688,brick,0xc8bda3);
 panel(-45.652,58.164,0,2.103,.48,3.567);
 panel(-40.747,58.164,0,2.244,.48,3.567);
 for(let side of [-1,1]){
   wall(-43.23+side*2.653,60.496,2.39,.377,0,.43,3.659);
   wall(-43.23+side*2.088,61.277,1.244,1.725,0,.43,3.659)
 }
 B(matt,black,-43.17,3.225,58.163,7.055,.715,.127);
 label('FRANK MELVILLE JR. MEMORIAL LIBRARY',-43.175,3.215,58.247,5.616,.471);
 B(carpet,0x4a4240,-43.21,.488,59.32,3.991,.016,2.567);
 // 2025 Galleria seating, service desk and the small, glazed focus pod.
 for(let k=0;k<7;k++){
    const z=7.872+3.776*k;
    const c=k%3===1?0xdacdb6:0x3b5473;
    chair(-47.847,base,z,-1.43,c,1,k===2?4:k===6?9:null);
    sideTable(-47.78,base,z+1.053);
    chair(-47.833,base,z+2.164,-1.785,k%2?0x3a5176:0xc5b9a4,1,k===0?3:null,'phone')
 }
 for(let z of [-22.79,-14.58,-9.14,1.262,19.312,33.037]){
   plant(-48.061,base,z,range(1.63,2.37),.427)
 }
 for(let z of [-21.036,-16.732,-12.321,-6.624,-2.423,9.314,28.68,32.244]){
   const x=z<0&&z>-14?-46.819:-40.541;
   for(let side of [-1,1]){
     chair(x,base,z+side*.983,side>0?PI+.30:-.26,z<0?0x9fbac2:0xd3cbb7,1,z===-6.624&&side>0?7:null)
   }
   sideTable(x,base,z,.425)
 }
 for(let k=0;k<3;k++){
   const z=-4.714+1.78*k;
   B(walnut,0x7e5133,-39.648,1.146,z,.916,1.34,1.728,0,.016);
   B(glass,0x85a0a9,-39.657,2.213,z,.939,.874,1.687);
   B(oak,0x9e714b,-39.653,2.682,z,.988,.091,1.736,0,.024);
   // Selection of self-published plates in the existing glazed cases.
   // Furnish the interior depth, including book blocks and acrylic stands.
   const L=local(-39.657,z,PI*.5);
   B(oak,0x8d6442,...L(0,2.203,-.431),1.682,.833,.061,PI*.5);
   B(resin,0xd3cbb9,...L(0,1.825,.011),1.681,.024,.901,PI*.5);
   B(chrome,0x928b7e,...L(0,2.578,.04),1.584,.024,.129,PI*.5);
   B(skylight,0xffedad,...L(0,2.569,.04),1.53,.017,.099,PI*.5);
   for(const s of [-1,1]){
     B(oak,0x705333,...L(.834*s,2.218,.466),.038,.884,.025,PI*.5);
     B(oak,0x7a5535,...L(.421*s,1.144,.468),.821,1.192,.024,PI*.5);
     B(brass,0x664830,...L(.051*s,1.539,.49),.017,.206,.041,PI*.5);
     B(chrome,0xbab5a9,...L(.768*s,2.212,.478),.027,.077,.014,PI*.5)
   }
   const hues=[0x4e504e,0xa77943,0x5c302b,0x42585a,0x413830];
   for(let j=0;j<4;j++){
     const shift=(j-1.5)*.389,high=.281+.181*grain(k,j,49),width=.233+.051*grain(k,j,55);
     const id=(k*4+j)%8;
     const y=1.843+high*.5,v=j%2?.147:-.114;
     const [u,_,V]=L(shift,y,v+.031);
     B(paper,0xe3d9bf,...L(shift,y,v),width-.008,high-.01,.048,PI*.5);
     B(cloth,hues[(k+j)%5],...L(shift,y,v+.025),width,high,.006,PI*.5);
     B(cloth,hues[(k+j)%5],...L(shift-width*.5,y,v),.011,high,.057,PI*.5);
     studio.deskArt.exhibit(u,y,V,PI*.5,width-.011,high-.014,id,false);
     B(matt,0x827566,...L(shift,1.843,v),.219,.017,.179,PI*.5);
     B(paper,0xf2eddf,...L(shift,1.853,.373),.224,.048,.015,PI*.5);
     for(let row=0;row<3;row++){
       const W=.121+.063*grain(row,j,96);
       B(matt,0x665e53,...L(shift-.095+W*.5,1.865-.011*row,.381),W,.003,.002,PI*.5)
     }
   }
   wall(-39.68,z,1,1.732,0,.48,2.724)
 }
 place(6,-45.487,base,3.761,-.399,'phone',null);
 place(11,-44.18,base,-17.553,.658,'talk',null);
 place(8,-44.667,base,-16.68,PI+.416,'talk',null);
 place(2,-40.079,mezz,1.532,PI*.5,'phone',null);
 place(10,-41.283,base,43.7,-.52,'talk',null);
 function pod(x,z,a){
   const L=local(x,z,a);
   B(matt,0x3c4541,...L(0,base+.083,0),1.122,.166,1.121,a,.06);
   B(matt,0x49514e,...L(0,base+2.242,0),1.122,.196,1.121,a,.048);
   for(let sg of [-1,1]){
     B(soft,0x4b5652,...L(.516*sg,base+1.147,0),.092,2.13,1.12,a,.034);
     B(glass,0x719b9e,...L(0,base+1.14,.496*sg),.962,2.085,.016,a);
     B(matt,0x303533,...L(sg*.426,base+1.142,.519),.036,2.097,.045,a)
   }
   B(oak,0xb69a76,...L(-.28,base+1.018,.029),.32,.059,.73,a,.018);
   B(skylight,0xe5e2d0,...L(0,base+2.112,.06),.689,.049,.346,a,.018);
   B(chrome,0x3e4142,...L(.37,base+1.124,.573),.027,.338,.046,a,.008);
   B(soft,0x535047,...L(.216,base+.66,.01),.416,.082,.367,a,.035);
   round(chrome,0xb8b7b5,...L(.216,base+.121,.01),.037,.512);
   wall(x,z,1.127,1.126,a,base,base+2.33)
 }
 pod(-39.943,40.795,PI/2);
 const annex=melvilleReading(studio,{floor,ceiling,restrict,guard,panel,lamp,pod,base,mezz});
 for(let [x,y,z,p,r] of [[-44.033,9.316,-14.543,163,18],[-44.28,9.241,4.216,179,19],[-43.74,9.582,24.241,202,19],[-32.83,3.251,4.443,51,8.72],[-43.657,3.17,52.418,47,9.67]]){
   roomLight('gallery sky bounce',x,y,z,p,r,0xffedd3)
 }
 for(const [x,y,z,s] of lampCenters){
   if(location.search.includes('model')||s===1){
     roomLight('sconce bounce',x+s*.072,y+.007,z,location.search.includes('model')?4.172:1.327,3.54,0xffdb9d)
   }
 }
 views.push({name:'图书馆天光长廊',en:'Melville Library · Galleria',eye:[-42.775,mezz+1.678,end+.575],aim:[-44.781,3.2,-3.74],fov:67},
   {name:'图书馆东门',en:'Library · East doors',eye:[-24.53,2.134,4.625],aim:[-43.771,2.04,4.615],fov:61},
   {name:'中庭灯下',en:'Galleria lounge',eye:[-46.625,2.106,30.737],aim:[-46.021,2.409,12.729],fov:58},...annex.views);
 const floorAt=(x,z,y)=>{
   if(x>=-39.161&&x<=-23.38&&z>1.328&&z<7.885)return base;
   if(z>=47.11&&z<62.646&&x>-46.923&&x<-39.275)return z<59.53?base:.443;
   if(x>-48.932&&x<=-39.06&&z>=-25.427&&z<47.29){
     if(z>=run&&z<end&&x>left&&x<right){
       return phases.find(([a,e,h])=>z>=a&&z<e)?.[2]??base;
     }
     if(z>=end&&z<=end+3.612&&x>left-.065&&x<-39.128&&y>2.64)return mezz;
     if(x>-40.895&&x<-39.283&&z>-25.015&&z<35.142&&y>2.64)return mezz;
     return base
   }
   return annex.at(x,z,y)
 };
 finish();
 const room=D.rooms.add({id:'library',origin:[93,-46,.157],root,views,walls,lights,floor:floorAt,drawDistance:101});
 room.gallery={end,run,mezz,phases,stairX};room.reading=annex;
 // Dynamic lights are selected by distance and height. The Blender export
 // receives the entire light list rather than one camera-dependent subset.
 const source=new T.Vector3();
 room.onFrame=(cam,night)=>{
   if(location.search.includes('model')||!room.lightActive)return;
   source.copy(cam.position);root.worldToLocal(source);
   const sorted=lights.map(l=>[l,l.position.distanceToSquared(source)]).sort((a,b)=>a[1]-b[1]);
   for(let i=0;i<sorted.length;i++){
     const [l,d2]=sorted[i];l.visible=i<6;
     if(l.visible)l.intensity=l.userData.candela*(1+.16*night)
   }
 };
 if(typeof melvilleGlazing==='function')melvilleGlazing(T,parent,D,room);
 D.library=room;if(!D.localEdition)linkS1450(T,D,room);return room;
}


// BEGIN MELVILLE RADIANCE • built by interiors/radiance/build.cjs
// Camera-relative returns from the built site. Existing geometry,
// the calibrated exterior pane captures and the portable GLB stay unchanged.
// The nine compact HDR maps are rendered from resident geometry in one
// offline authoring pass. Runtime adds no render targets, captures or requests.

const hall=addMelville(T,scene,D);
hall.root.rotation.y=0;hall.root.position.set(35.465,-.48,-47.56);
hall.root.updateMatrixWorld(true);
linkS1450(T,D,hall,center);
return hall;
}
