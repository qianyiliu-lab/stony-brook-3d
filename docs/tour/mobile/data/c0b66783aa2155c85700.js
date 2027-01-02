// Generated from the public walk archive by production/mobile/build.cjs.
'use strict';
const D=window.phoneHD.data;
// Surveyed core and Roth Pond. All metres, X east, Z south, Y up.
function installRelief(T,D){
  const layers=[[-D.R,-D.R,D.R,D.R,D.step,-1,D.ground]];
  for(const [west,north,east,south,pitch,parent,txt] of D.relief||[]){
    const vals=txt;
    layers.push([west,north,east,south,pitch,parent,vals]);
  }
  for(const view of layers){
    const [w,n,e,s,d,k,h]=view;
    view.cols=Math.round((e-w)/d)+1;view.rows=Math.round((s-n)/d)+1;
    if(h.length!==view.cols*view.rows)throw new Error('Relief grid dimensions');
  }
  D.groundAt=function(x,z) {
    for(let l=layers.length-1;l>=0;--l){
      const a=layers[l], [x0,z0,x1,z1,d,k,h]=a;
      if(l>0&&(x<x0||x>x1||z<z0||z>z1))continue;
      const px=Math.min(a.cols-1.000001,Math.max(0,(x-x0)/d));
      const pz=Math.min(a.rows-1.000001,Math.max(0,(z-z0)/d));
      const m=Math.floor(pz)*a.cols+Math.floor(px),u=px%1,v=pz%1;
      // Exact planar barycentric interpolation with the same diagonal as the mesh.
      if(u+v<=1)return h[m]+u*(h[m+1]-h[m])+v*(h[m+a.cols]-h[m]);
      return h[m+a.cols+1]+(1-u)*(h[m+a.cols]-h[m+a.cols+1])+(1-v)*(h[m+1]-h[m+a.cols+1]);
    }
  };
  D.layers=layers;
  const s=D.siteSurvey,ct=Math.cos(.157),st=Math.sin(.157);
  const angle=Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]),ctb=Math.cos(angle),stb=Math.sin(angle);
  D.toLawn=(x,z)=>[(x-93)*ct+(z+46)*st,(z+46)*ct-(x-93)*st];
  D.fromLawn=(u,v)=>[93+u*ct-v*st,-46+u*st+v*ct];
  D.brookAngle=angle;
  D.fromBrook=(u,v)=>[s.a[0]+u*ctb-v*stb,s.a[1]+u*stb+v*ctb];
  D.toBrook=(x,z)=>[(x-s.a[0])*ctb+(z-s.a[1])*stb,(z-s.a[1])*ctb-(x-s.a[0])*stb];
  D.brookGrade=function(u){
    const b=s.brook;
    if(u<=b[0][0])return b[0][1];
    for(let i=1;i<b.length;i++){
      if(u<=b[i][0])return b[i-1][1]+(b[i][1]-b[i-1][1])*(u-b[i-1][0])/(b[i][0]-b[i-1][0]);
    }
    return b[b.length-1][1]
  };
  D.brookWalk=u=>{
    for(const [i,n] of s.brookStairs){
      const [a,top]=s.brook[i],[b,down]=s.brook[i+1];
      if(u>=a&&u<b)return top+(down-top)*(1+Math.floor((u-a)*n/(b-a)))/n;
    }
    return D.brookGrade(u);
  };
  D.stallerSeat=function(i,u){
    const [v,top,down,lo,hi]=s.steps[i];
    const [x,z]=D.fromLawn(Math.max(lo+.35,Math.min(hi-.35,u)),v+.075);
    return {x,z,h:top+.036,floor:down+.006,yaw:Math.PI-.157}
  };
  // Compress the 17 cm construction cut into the hidden part beneath the
  // flights. All 3D panels, seated props and pedestrian soles share this grade.
  // Paired flush runnels on the sloping bank, approximated from two views.
  // The same spline controls the edging, grass cutouts and litter placement.
  const knots=[[.15,1.61,0],[-4.97,1.73,.055],[-11.24,2.45,.197],[-17.29,4.49,.441],
    [-22.6,7.14,.59],[-25.36,9.282,.632],[-26.763,10.63,.063]];
  const sample=(i,t)=>{
    const [v,x,d]=knots[i],[w,y,e]=knots[i+1],r=v-w,h=t*t;
    return x+(y-x)*h*(3-2*t)+r*t*((t-1)**2*d+(t-1)*t*e)
  };
  const step=.025;
  const sx=[],scale=[];
  for(let i=0,n=0;i<=1077;i++){
     let v=.15-i*step;while(n<knots.length-2&&v<knots[n+1][0])n++;
     const t=(knots[n][0]-v)/(knots[n][0]-knots[n+1][0]);
     let u=sample(n,t);sx.push(u);
     if(i)scale.push(Math.hypot(1,(u-sx[i-1])/step));
  }
  D.libraryRill=v=>{
      let c=Math.min(sx.length-1.001,Math.max(0,(.15-v)/step)),i=c|0;
      return [sx[i]+(c-i)*(sx[i+1]-sx[i]),scale[i]]
  };
  D.courtHeight=(u,v,known=false)=>{
    if(!known&&!s.pours?.some(([l,r,t,b])=>l<=u&&u<=r&&t<=v&&v<=b))return;
    const base=D.groundAt(...D.fromLawn(u,v))+.0235;
    for(let i=1;i<s.flights.length;i++){
      let [,a,lo,hi,d,,top,end]=s.flights[i];
      if(u<lo-.008||u>hi+.008)continue;
      const nearTop=v>=a-.0001, delta=nearTop?v-a:a+d-v;
      if(delta<-.0001||delta>.697)continue;
      let t=Math.max(0,delta/.697);t=t*t*(3-2*t);
      return Math.max(base-.008,(nearTop?top:end)*(1.-t)+base*t)
    }
    return base
  };
  D.forecourtY=(u,v)=>{
    if((u>=-23.991&&u<-12.26&&v>-.846&&v<9.89)||(u>=-24.018&&u<=-20.332&&v>=-20.84&&v<32.446))return .431;
  };
  D.outdoorY=function(x,z){
    if(x>53&&x<158&&z<-4&&z>-109){
      const [u,v]=D.toLawn(x,z);
      for(const [axis,start,lo,hi,len,n,top,end] of s.flights){
        const a=axis==='u'?u:v,b=axis==='u'?v:u,t=(a-start)/len;
        if(b>=lo&&b<=hi&&t>=-.015&&t<1.002){
          return top+(end-top)*Math.min(n,Math.max(0,Math.floor(t*n)+1))/n+.006;
        }
      }
      for(const [e,top,low,lo,hi] of s.steps)if(u>=lo&&u<hi&&v>=e-.17&&v<=e+.67)return top+.036;
      const walk=D.forecourtY(u,v)??D.courtHeight(u,v);if(walk!==undefined)return walk;
    }
    if(x>96&&x<237&&z>-50&&z<65){
      for(const [a,b,y,d] of [s.a,s.b])if(Math.hypot(x-a,z-b)<d)return y;
      const [u,v]=D.toBrook(x,z);
      if(u>17.8&&u<121.6&&Math.abs(v)<5.32)return D.brookWalk(u)+.004;
    }
    return D.gardenFloor?.(x,z)??D.quadY?.(x,z)??D.groundAt(x,z);
  };
  D.floorY=(x,z,y)=>D.rooms?.at(x,z,y)?.floor??D.outdoorY(x,z);
}
installRelief(THREE,D);
'use strict';
const T=THREE,V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c),pi=Math.PI,tau=pi*2,{cos,sin,atan2,hypot}=Math,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
let seed=936281;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.min(a.length-1,Math.floor(rnd()*a.length))];
function inside(x,z,p){
 let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[u,v]=p[j];if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c
}
const R=D.R,L=2*R/D.step+1;
function g(x,z){
 if(D.groundAt)return D.groundAt(x,z);
 let a=clamp((x+R)/D.step,0,L-1.01),b=clamp((z+R)/D.step,0,L-1.01),k=Math.floor(b)*L+Math.floor(a),f=a%1,j=b%1,H=D.ground;
 return mix(mix(H[k],H[k+1],f),mix(H[k+L],H[k+L+1],f),j)
}
D.g=g;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,.3,5500);
function group(n,parent=scene){const obj=new T.Group;obj.name=n;parent.add(obj);return obj}
const land=group("01   Long Island  /  Ground"),blocks=group("02   Footprints  /  Massing"),detail=group("03   Facades  /  Structure"),civic=group("04   Academic Mall  /  Landscape"),flora=group("05   Autumn  /  Canopy"),street=group("06   Campus  /  Street"),build=group("Drafting");
const mats=[],glows=[];
function mat(name,color,opts={}){let m=new T.MeshStandardMaterial({color,roughness:.84,...opts});m.name=name;mats.push(m);return m}
function canvas(w,h,fn,repeat=true){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;let c=cv.getContext('2d');fn(c,w,h);
 let m=new T.CanvasTexture(cv);m.anisotropy=8;m.colorSpace=T.SRGBColorSpace;if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping;return m
}
function mesh(parent,name,geo,mt,shadows=true){
 let o=new T.Mesh(geo,mt);o.name=name;o.castShadow=shadows;o.receiveShadow=true;parent.add(o);return o
}
class Surface{
 constructor(){this.v=[];this.uv=[];this.c=[];this.f=[]}
 quad(a,b,c,d,u=1,v=1,col=0xffffff,u0=0,v0=0){
  let n=this.v.length/3;this.v.push(...a,...b,...c,...d);this.uv.push(u0,v0,u+u0,v0,u+u0,v+v0,u0,v+v0);let m=C(col);for(let i=0;i<4;i++)this.c.push(m.r,m.g,m.b);
  this.f.push(n,n+1,n+2,n+2,n+3,n)
 }
 geom(){let h=new T.BufferGeometry();for(let [key,a,n]of [['position',this.v,3],['uv',this.uv,2],['color',this.c,3]])h.setAttribute(key,new T.Float32BufferAttribute(a,n));h.setIndex(this.f);h.computeVertexNormals();return h}
}
const opal={};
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
  D.interiorPeople??=[];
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
// The camera faces dry, reachable ground. The regular landmark views remain independent.
function trail(views,toView,goWalk){
 const $=id=>document.getElementById(id);
 const {choose,t}=campusLanguage,name=i=>views[i][campusLanguage.en?1:0];
 const checkpoints=[
  {id:1,from:[142,23],x:123.6,z:36.24,rise:.55,hint:'走近喷泉，看看水弧与落叶。'},
  {id:2,from:[37.309,29.319],x:40.703,z:7.879,rise:1.36,hint:'从南广场步入图书馆长廊。'},
  {id:3,from:[133.525,-32.609],x:137.726,z:-59.151,rise:-2.51,hint:'沿草坪阶梯走向艺术中心。'},
  {id:4,from:[267.2,-39],x:271,z:-61,rise:3.5,hint:'走近红色门廊，抬头看八角塔。'},
  {id:7,from:[-113,345.4],x:-91,z:342.5,rise:-1.8,hint:'到池边找一找加拿大雁。'}
 ];
 const total=checkpoints.length,radius=8;
 D.stops={checkpoints,radius};
 let done=new Set(),selected,timer;
 try{
  const saved=JSON.parse(localStorage.getItem('sbu-visited')||'[]');
  done=new Set(checkpoints.map(q=>q.id).filter(id=>saved.includes(id)));
 }catch{}
 $('hud').insertAdjacentHTML('beforeend','<section id="journey" aria-label="秋日五站" class="pane" hidden></section><div id="stamp" role="status" hidden></div><div id="guide" hidden></div>');
 const panel=$('journey'),button=$('trail'),tag=$('stamp'),guide=$('guide');
 button.setAttribute('aria-controls','journey');
 panel.innerHTML='<header><button class="close" aria-label="关闭打卡面板">×</button><div class="eyebrow">A WALK IN AUTUMN</div><h3>秋日五站</h3><p>选一站，向前走进目标 '+radius+' 米内即可盖章。</p></header><div class="stops">'+checkpoints.map(({id,hint})=>'<button data-stop="'+id+'"><b></b><span>'+views[id][0]+'<small>'+hint+'</small></span></button>').join('')+'</div><button id="postcard">保存当前视角的明信片 ↗</button>';
 function progress(){
  button.textContent=choose('Trail ','打卡 ')+done.size+'/'+total;
  for(const el of panel.querySelectorAll('[data-stop]')){
   const ok=done.has(+el.dataset.stop);
   el.querySelector('b').textContent=ok?'✓':'○';
   el.classList.toggle('visited',ok);
   el.setAttribute('aria-label',name(el.dataset.stop)+choose(ok?', visited':', unvisited',ok?' 已打卡':' 未打卡'));
  }
 }
 function notify(text){
  tag.textContent=text;tag.hidden=false;clearTimeout(timer);
  timer=setTimeout(()=>tag.hidden=true,3400);
 }
 progress();
 button.onclick=()=>{
  panel.hidden=!panel.hidden;
  $('helpbox').hidden=$('picker').hidden=true;
  tag.hidden=true;
 };
 panel.querySelector('.close').onclick=()=>panel.hidden=true;
 panel.querySelectorAll('[data-stop]').forEach((el,i)=>el.onclick=()=>{
  const q=checkpoints[i];toView(q.id);goWalk(q);selected=q;tag.hidden=true;
 });
 $('list').addEventListener('click',()=>panel.hidden=true);
 $('help').addEventListener('click',()=>panel.hidden=true);
 $('postcard').onclick=()=>{
  const cv=document.createElement('canvas'),ct=cv.getContext('2d');
  const ratio=renderer.getPixelRatio(),size=renderer.getSize(new T.Vector2());
  // Render at print-friendly resolution even if the phone renderer uses a lower DPR.
  const scale=Math.min(2560/Math.max(size.x,size.y),Math.max(ratio,1440/Math.max(size.x,size.y)));
  try{
   if(scale!==ratio)renderer.setPixelRatio(scale);
   draw(performance.now()/1000);cv.width=canvas3.width;cv.height=canvas3.height;
   ct.drawImage(canvas3,0,0);
  }finally{if(scale!==ratio)renderer.setPixelRatio(ratio)}
  const w=cv.width,h=cv.height,u=Math.min(w/900,h/540),pad=36*u,tall=w<h;
  const top=h-(tall?300:188)*u,gr=ct.createLinearGradient(0,top,0,h);
  gr.addColorStop(0,'rgba(10,20,29,0)');gr.addColorStop(1,'#081522fa');
  ct.fillStyle=gr;ct.fillRect(0,top,w,h-top);
  function line(txt,font,y,color='white'){
   ct.fillStyle=color;ct.font=font;ct.fillText(txt,pad,h-y*u,w-2*pad);
  }
  const title=choose(done.size===total?'Autumn trail complete':done.size+' of '+total,done.size===total?'秋日五站 · 全部完成':'秋日五站 · '+done.size+' / '+total);
  const source='Independent 3D study    ·    © OpenStreetMap contributors';
  const data='openstreetmap.org/copyright    ·    NYS ITS / USGS 2024';
  if(tall){
   line('Stony Brook','italic '+70*u+'px Georgia',158);
   line(title,'italic '+36*u+'px Georgia',104,'#ffdab2');
   line(source,23*u+'px Arial',58);line(data,23*u+'px Arial',26);
  }else{
   line('Stony Brook   /   '+title,'italic '+36*u+'px Georgia',61);
   line(source+'    ·    '+data,14*u+'px Arial',25);
  }
  cv.toBlob(blob=>{
   if(!blob){notify(t('明信片生成失败，请重试'));return}
   const link=document.createElement('a');link.href=URL.createObjectURL(blob);
   link.download='Courts-of-Light.jpg';document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  },'image/jpeg',.96);
 };
 let previous='';
 function check(walk,idx){
  if(!walk||selected?.id!==idx)selected=null;
  const pos=camera.position;
  guide.hidden=!selected||done.has(idx);
  if(!guide.hidden){
   const dx=selected.x-pos.x,dz=selected.z-pos.z;
   const direction=camera.getWorldDirection(V());
   const angle=atan2(direction.x*dz-direction.z*dx,direction.x*dx+direction.z*dz);
   const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/pi)+8)%8];
   const s=arrow+'  '+name(idx)+'  ·  '+choose('','距打卡区 ')+Math.max(0,Math.ceil(hypot(dx,dz)-radius))+choose(' m to go',' 米');
   if(s!==previous)guide.textContent=previous=s;
  }
  if(!walk||done.size===total)return;
  for(const {id,x,z} of checkpoints)if(!done.has(id)&&hypot(pos.x-x,pos.z-z)<radius){
   done.add(id);try{localStorage.setItem('sbu-visited',JSON.stringify([...done]))}catch{}
   progress();if(selected?.id===id)guide.hidden=true;
   notify(done.size===total?t('五站集齐 · 在打卡面板保存纪念明信片'):choose('Reached ','已抵达 ')+name(id)+'  ·  '+done.size+' / '+total);
  }
 };

 const paint=campusLanguage.staticLabels($('hud'),'#journey,#journey h3,#journey p,#journey small,#postcard,#journey button.close');
 check.language=()=>{
  paint();progress();previous='';tag.hidden=true;
  for(const el of panel.querySelectorAll('[data-stop]'))el.querySelector('span').firstChild.data=name(el.dataset.stop);
 };
 return check
}

// The scene catalogue stores permanent, readable URL fragments, camera
// position/target, room membership and independent, walkable street points.
function campusDestinations(D){
  const places=[
    ['主校区全景','Campus overview',[214,99,143],[68,1,-18],39,'west-campus','', [138.3,35.1]],
    ['学术广场','Academic Mall',[144.12,3.42,27.03],[117.88,1.59,41.98],43,'academic-mall','',[132.35,34.8]],
    ['梅尔维尔图书馆','Melville Library',[130.416,2.176,-5.618],[65.51,5.96,-39.1],42,'melville','',[76.91,-43.821]],
    ['斯托勒艺术中心','Staller Center',[125.308,1.164,-29.22],[128.234,-1.17,-91.171],39,'staller','',[118.9,-23.81]],
    ['王嘉廉中心','Charles B. Wang Center',[270.89,-1.94,-33.124],[275.062,4.996,-87.625],43,'wang-center','',[271.07,-50.73]],
    ['学生活动中心','Student Activities Center',[-32.83,24.07,-12.753],[-51.106,5.18,56.17],50,'sac','',[-32,23]],
    ['拉瓦勒体育场','LaValle Stadium',[-116,86,-238],[-108,-2,-433],42,'lavalle','',[-112,-410]],
    ['罗斯池塘','Roth Pond',[-82,D.siteSurvey.pond+1.31,343],[-70,D.siteSurvey.pond+.5,338],44,'roth-pond','',[-105,344]],
    ['西区公寓','West Apartments',[-722,130,446],[-932,-2,285],48,'west-apartments','',[-747,335]],
    ['东校区远眺','Health Sciences',[214,189,672],[586,26,543],46,'east-horizon','',[370,441]],
    ['行政楼','Administration',[166.7,4.365,27.84],[219.72,5.819,38.48],45,'administration','',[177.14,34.42]],
    ['草阶上的午后','Staller Steps',[114.25,.507,-51.35],[105.334,.221,-34.38],46,'steps','',[114.25,-51.35]],
    ['图书馆东阶','East approach',[105.68,.747,-36.774],[69.854,1.945,-45.532],41,'east-walk','',[106.26,-36.732]],
    ['喷泉水弧','Academic Fountain',[125.086,1.256,43.442],[117.894,1.537,41.98],48,'fountain','water',[125.2,43.392]],
    ['叠水长廊','The Brook',[161.68,1.108,14.631],[185.881,-.84,-6.163],46,'the-brook','water',[161.68,14.631]],
    ['水面跟拍 · 绿头鸭','Mallard',[1.43,.219,.191],[0,.085,.046],29,'mallard','water',[-105,344],0],
    ['水面跟拍 · 雌鸭','Hen',[-1.321,.308,.34],[0,.074,.038],30,'hen','water',[-105,344],1],
    ['水面跟拍 · 加拿大雁','Canada goose',[2.717,.427,.92],[0,.118,.068],29,'goose','water',[-105,344],4],
    ['群鸟与倒影','Across the pond',[-4.411,1.09,4.429],[-1,.013,-.827],43,'flock','water',[-105,344],0]
  ];
  const zones={library:[2,'梅尔维尔图书馆'],theatre:[3,'斯托勒艺术中心'],wang:[4,'王嘉廉中心'],admin:[10,'行政楼'],sac:[5,'学生活动中心']};
  for(let item of places)item[6]||='out';
  for(let id of Object.keys(zones)){
    const zi=zones[id];
    for(let x of D.rooms.views.filter(o=>o.id===id)){
      const slug=x.en.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
      let eye=x.eye,aim=x.aim,fov=x.fov;
      places.push([x.name,x.en,eye,aim,fov,slug,id,[eye[0],eye[2]]])
    }
  }
  if(new Set(places.map(x=>x[5])).size!==places.length)throw Error('Duplicate place in scene directory');
  const tour=['west-campus','academic-mall','fountain','the-brook','wang-center','zodiac-gallery','skylight-gallery','administration','administration-majungasaurus','melville','melville-library-galleria','north-reading-room','central-reading-room','steps','staller','staller-lobby','main-stage','concert-grand','sac','sac-lobby','sac-dining','lavalle','roth-pond','goose','mallard'];
  const route=tour.map(k=>places.findIndex(o=>o[5]===k)).filter(i=>i>=0);
  const items=places.map(([name,en,eye,aim,fov,id,zone,spawn,swimmer],i)=>({name,en,eye,aim,fov,id,i,zone,spawn,swimmer,indoor:zone in zones}));
  const groups={out:'校园',inside:'室内',water:'水景'};
  return {places,zones,items,route,groups}
}

function campusWalk(D){
 const tall=1.65;
 function locate(x,z,y,check=true){
    const hit=D.rooms.at(x,z,y);
    if(hit){
       if(check&&hit.room.solid(hit.u,hit.v,hit.floor,.233))return null;
       return hit
    }
    if(check){
       const [s,t]=D.toBrook(x,z);
       if(s>30.18&&s<91.177&&Math.abs(t)<2.035)return null;
       if(Math.hypot(x-117.88,z-41.98)<5.32||Math.hypot(x-223.4,z+34.66)<5.5)return null;
       if(x>79&&x<114&&z< -63&&z> -94&&D.retainedBank?.(...D.toLawn(x,z)))return null;
       for(let [px,pz,r] of D.mallFittings||[])if(Math.hypot(px-x,pz-z)<r+.224)return null;
       if(x>59&&x<98&&z>4&&z<24)for(let [px,pz,_,a] of D.southBenches||[]){
         let dx=x-px,dz=z-pz,c=Math.cos(a),s=Math.sin(a);
         const u=Math.max(0,Math.abs(dx*c+dz*s)-1.25);
         const v=Math.max(0,Math.abs(dz*c-dx*s)-.3255);
         if(u*u+v*v<.049284)return null
       }
       if(D.traffic?.blocked(x,z))return null;
       const quad=D.quadWalk?.(x,z);
       if(quad===false)return null;
       if(quad==null)for(let b of D.b){
         if(Math.abs(x-b.x)<246&&Math.abs(z-b.z)<246&&inside(x,z,b.p)&&!b.holes.some(p=>inside(x,z,p)))return null
       }
       if(D.water.some(p=>inside(x,z,p)))return null
    }
    return {floor:D.outdoorY(x,z),id:null}
 }
 function nearest(x,z,y,requested=null){
    for(let i=0;i<=560;i++){
       const d=i<130?.029*i:.091*(i-130)+3.782,a=i*2.399963;
       let X=x+d*Math.cos(a),Z=z+d*Math.sin(a);
       const o=locate(X,Z,y);
       if(o&&(!requested||requested===o.id)&&Number.isFinite(o.floor))return {...o,x:X,z:Z};
    }
    return null
 }
 function move(q,dx,dz){
    // Small substeps avoid jumping through thin walls and losing the correct
    // level where a single plan position contains several floors.
    const n=Math.ceil(Math.hypot(dx,dz)/.081);
    if(!n)return q;
    let {x,z,floor,id}=q;
    const tryStep=(X,Z)=>{
       const t=locate(X,Z,floor);
       if(!t||Math.abs(t.floor-floor)>((t.id||id) ? .289 : .548))return false;
       x=X;z=Z;floor=t.floor;id=t.id;return true
    };
    for(let j=0;j<n;j++){
       const a=dx/n,b=dz/n;
       if(!tryStep(x+a,z+b)){
         if(Math.abs(a)>Math.abs(b)){if(!tryStep(x+a,z))tryStep(x,z+b)}
         else if(!tryStep(x,z+b))tryStep(x+a,z)
       }
    }
    return {x,z,id,floor}
 }
 return {locate,nearest,move,tall}
}

function phoneFloor(room){
const {abs,PI,min,max,floor:down}=Math,clip=(n,a=0,b=1)=>clamp(n,a,b);
const ground=(u,v)=>D.g(...room.world(u,v));
if(room.id==='wang'){
 const A=.157,cs=cos(A),sn=sin(A),F=-4.86,L=-9.18,apron=-5.66,G=-7.32;
 const landing=28.38,endStep=30.30;
 const slope=y=>-.04646*(y-endStep)+apron;
 const tieStart=40.5,tieEnd=43.538,edge=4.035;
 const groundLocal=(u,v)=>(D.groundAt||D.g)(277+cs*u-sn*v,-93+sn*u+cs*v);
 function tieHeight(u,v){
  const h=groundLocal(u,v),t=clamp((v-tieStart)/(tieEnd-tieStart),0,1),q=clamp(t*3.48,0,1);
  const early=slope(tieStart)+.003-.033*q;
  const height=h+.029+.011*sin(t*pi)-.013*t*t*t;
  return Math.max(height,mix(early,height,q*q*(3-2*q)))
 }
 const flight=11.956,head=flight+12*.274,topL=L+12*.163,foyerZ=10.673;
 const stairX=11.87,stairStart=4.885,stairEnd=-2.84,drop=F-L;
 const SX=-36.15,SZ=-2.57,start=-pi/2,sweep=5.298,steps=25;
return function floor(u,v,y){
  if(v>17.234){
  if(v<=27.761&&Math.abs(u)<3.616)return F;
   if(v>27.761&&v<=28.38&&Math.abs(u)<9.05)return F;
   if(Math.abs(u)<4.66&&v>=landing&&v<endStep)return F-.8*Math.min(6,1+Math.floor((v-landing)/.32))/6;
   if(v>=endStep&&v<=tieEnd&&Math.abs(u)<4.034)return v<tieStart?slope(v):tieHeight(u,v)
  }
  if(u>=flight&&u<=16.47&&v>=foyerZ-1.191&&v<=foyerZ+1.191)
   return L+.163*Math.min(12,1+Math.floor((u-flight)/.274));
  if(y<F-2.114&&v>=9.257&&v<=12.444&&Math.abs(u)<12.225)return L;
  if(v>9.31&&v<=17.753&&Math.abs(u)<1.712)return F;
  if(u>=10.56&&u<=13.163&&v<=stairStart&&v>=stairEnd)
   return F-drop*Math.min(24,Math.floor(24*(stairStart-v)/(stairStart-stairEnd))+1)/24;
  if(u>=-19.14&&u<=14.41&&v<=9.46&&v>=-9.28&&y<F-2.114)return L;
  if(u>=-19.07&&u<=14.43&&v>=-9.64&&v<=9.583)return F;
  if(u>=-40.732&&u<=-18.793&&v>=-22.96&&v< -9.357)return F;
  const rad=hypot(u-SX,v-SZ);
  if(rad<1.897&&rad>.122){
   const t=(atan2(v-SZ,u-SX)-start+tau)%tau;
   if(t<=sweep){
    const stair=F-drop*Math.min(steps,Math.floor(steps*t/sweep)+1)/steps;
    if(y<L+1.12&&stair>F-1.97)return L;
   return stair
   }
   if(y<F-2.18)return L
  }
  if(u>-36.603&&u< -35.611&&v>=-4.6&&v< -3.397&&!(y<F-2.1))return F;
  if(u>=-38.141&&u<=-19.078&&Math.abs(v)<4.488&&u< -19.091)return L;
  if(u>=-57.307&&u<=-19.024&&v>=-9.62&&v<=9.622)return y<F-2.39?L:F;
  if(u>=-57.307&&u<=-43.51&&v>9.61&&v<=19.997)return y<F-2.39?L:F;
  return null
 }}
if(room.id==='admin'){
const W=-.112,N=-3.414,top=-37.215,end=-39.038,threshold=-4.221,stairs0=2.302,stairs1=9.182,num=21;
return function floor(u,v,y){
   if(u>=33.486&&u<=35.397&&v>-36.187&&v< -21.716){
     if(v>-23.179)return mix(-4.327,ground(34.445,-21.716)+.004,(v+23.179)/1.463);
     return mix(N,-4.327,(v+36.187)/13.008)
   }
   if(u>=33.221&&u<=35.399&&v>=-37.857&&v<=-36.187)return N;
   if(u>=-45.92&&u<-33.471&&v>=-2.516&&v<5.062){
     if(u<-45.048)return mix(ground(u,v)+.034,W-.163,clamp((u+45.92)/.872,0,1));
     if(u<-43.907)return W-.163;
     return W
   }
   if(v>=-2.718&&v<=18.478&&u>=-33.604&&u<=-2.18)return W;
   if(u>=-10.83&&u<=stairs0&&v>=-7.061&&v< -2.097)return W;
   if(u>=-2.581&&u<=stairs0&&v>=-2.106&&v<=-1.823)return W;
   if(u>stairs0&&u<=stairs1&&v>=-6.412&&v<=-1.891)return mix(W,N,Math.min(1,Math.ceil(num*(u-stairs0)/(stairs1-stairs0))/num));
   if(u>=stairs1&&u<=31.476&&v>=-6.419&&v<=-1.882)return N;
   if(u>=20.562&&u<=31.549&&v>=-35.55&&v< -6.411)return N;
   if(u>=19.927&&u<=33.292&&v>=top&&v< -35.35)return N;
   if(u>=20.993&&u<=31.424&&v>=end&&v<top)return mix(N,threshold,Math.min(6,1+Math.floor(6*(v-top)/(end-top)))/6);
   if(u>=20.993&&u<=31.424&&v<end&&v>end-.69)return mix(ground(u,v),threshold,clamp(1-(end-v)/.69,0,1));
   return null
 }}
if(room.id==='sac'){
  const L=-.398,H=.490,hall=6.74,cafe=6.78,spine=3.92,stepRise=(H-L)/6;
  const cx=-1.204,cz=.584,radius=17.85,half=1.37,N=18,delta=2*half/N;
  const edge=radius*cos(.5*delta),portalAngle=half-1.5*delta;
  const flat=(x,z)=>[-30+cos(.159)*x-sin(.159)*z,51+sin(.159)*x+cos(.159)*z];
  const grade=(x,z)=>D.outdoorY(...flat(x,z));
const portals=[];
function doorway(u,v,a,w,depth,y,slot,length){
const ct=cos(a),st=sin(a),at=(du,h,dv)=>[u+ct*du-st*dv,h,v+st*du+ct*dv];
    const walk=(x,z)=>[(x-u)*ct+(z-v)*st,(z-v)*ct-(x-u)*st];
    const out=(du,t)=>{const [x,_,z]=at(du,0,-t);return grade(x,z)+.018};
    const apron=(du,d)=>mix(y,out(du,length),clip(-d/length));
    portals.push({walk,apron,w,depth,length,y});
}
  doorway(-64.9,-8.71,0,6.94,2.05,L,2.28,1.60);
  doorway(-74.62,14.31,-PI/2,7.05,2.33,L,2.28,1.89);
  doorway(-23.37,-4.79,0,8.43,1.43,H,2.28,1.87);
  const frontR=edge+1.36;
  doorway(cx+frontR*sin(portalAngle),cz-frontR*cos(portalAngle),portalAngle,2*radius*sin(delta/2),1.36,H,2.09,1.62);
  const stairX=-56.61,upperX=-54.31,stairLo=.47,stairHi=7.66;
  const lobbyRight=v=>v<17.98?upperX:upperX-(v-17.98)*1.077;
  const loftY=4.074,flightStart=-3.18,flightEnd=3.42,flightLeft=12.04,flightRight=14.18;
return function floor(u,v,y){
    if(u>=flightLeft&&u<=flightRight&&v>=flightStart&&v<=flightEnd){
      return H+(loftY-H)*clip(Math.floor((v-flightStart)*21/(flightEnd-flightStart))+1,1,21)/21;
    }
    if(y>2.36&&u>=-15.84&&u<=16.40&&v>=-3.30&&v<=10.94)return loftY;
    for(const a of portals){
      const [x,d]=a.walk(u,v);
      if(abs(x)<=a.w*.5+.12&&d>=-a.length&&d<=a.depth+.048){
        return d<0?a.apron(x,d):a.y+.057
      }
    }
    if(u>=-72.42&&u<=upperX+.002&&v>=-6.76&&v<=27.58&&u<=lobbyRight(v)+.13){
      if(u>=stairX&&v>=stairLo&&v<=stairHi){
        return L+stepRise*clip(Math.floor((u-stairX)*6/(upperX-stairX))+1,1,6)
      }
      if(u>=-57.65&&v>=stairHi&&v<=17.94){
        if(v>=16.22)return (H+L)*.5;
        if(u>=-55.96)return mix(H,(H+L)/2,clip((v-9.22)/7));
        if(v>=10.30)return mix(L,(H+L)/2,clip((v-10.30)/5.92))
      }
      return L
    }
    if(u>=upperX&&u<=-51.10&&v>=-6.76&&v<=-3.33)return L;
    if(u>=upperX&&u<=-18.38&&v>=-3.45&&v<=9.22)return H;
    if(u>=-18.48&&u<=16.42&&v>=-3.27&&v<=10.94)return H;
    if(v<=-3.10&&hypot(u-cx,v-cz)<=radius+.085)return H;
    return null
  }}
if(room.id==='theatre'){
 const within=(t,a,b)=>t>=a&&t<=b;
 const sat=(t,a=0,b=1)=>min(b,max(a,t));
 const Um=30.58,plaster=-98.12,lip=plaster+3.7084,houseBack=-61.46;
 const floor0=-4.17,stageFloor=-4.17,pit=-5.31,apron=7.9;
 const rowStep=.3048,rowPitch=1.12,front=-92.547,back=pit+rowStep*26;
 const seatWidth=.487,half=13.645,edge=12.441;
 const arc=dx=>.00685*dx*dx,rowCenter=(i,dx)=>front+rowPitch*i-arc(dx),level=i=>pit+rowStep*i;
 function stairs(t,nb,lo,hi){return lo+(hi-lo)*sat(1+down(nb*t),0,nb)/nb}
return function floor(u,v,y){
  const du=u-Um,d=abs(du);
  // Exterior staircase leading to the upper lobby portal.
  if(within(u,13.17,20.82)&&within(v,-52.02,-49.36))return stairs((u-13.24)/7.58,20,floor0,-1);
  if(within(u,20.82,26.12)&&within(v,-52.76,-49.35)||hypot(u-23.791,v+49.45)<2.159)return -1;
  if(within(u,39.37,55.38)&&within(v,-41.15,-27.72)&&y>-.38)return .52;
  if(within(u,43.84,55.35)&&within(v,-27.72,22.57))return .52;
  if(v>-52.75){
    if(within(u,21.43,40.13)&&v< -52.35)return floor0;
    return null
  }
  if(d>half+.53||v< -108.58)return null;
  if(v>houseBack){
   if(v> -54.46&&!(u>21.4&&u<40.14))return null;
   if(v<=-59.24){
    if(d<=2.28)return -1;
    if(d<=9.95)return stairs((d-2.28)/7.67,22,-1,back);
    return back
   }
   if(d<2.28&&v<=-54.72)return stairs((-54.72-v)/4.52,18,floor0,-1);
   if(y!=null&&y> -2.02&&within(u,21.74,25.9))return -1;
   return floor0;
  }
  if(v<lip)return stageFloor;
  if(v<lip+1.43&&within(d,6.66,7.96)){
    return stageFloor-(stageFloor-pit)*sat((1+down((v-lip)/.238))/6)
  }
  const r=(v+arc(du)-front)/rowPitch+.5;
  return level(sat(d<edge?down(r):down(r*2)*.5,0,26))
 }}
if(room.id==='library'){
const {X,Y,Z}=D.door,inRoom=D.door.inRoom=(x,z)=>x>=-3.79&&x<3.49&&z> -6.18&&z<6.48;
const {run,end,mezz,phases,stairX}=D.gallery,base=.48,H=base,M=mezz,left=stairX-1.327,right=stairX+1.327;
 const nx=-53.418,nz=-35.266,ri=2.28,ro=4.06,rs=(ri+ro)*.5,nt=28;
 const mx=-82.135,mz=-44.74;
 const up=M-H,crr=-88.22,ash=0xdfdbce;
 const northBoundary=-49.08;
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
const annex={at};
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
const previous=floorAt;return (u,v,y)=>inRoom(u-X,v-Z)?Y:previous(u,v,y)}
throw Error(room.id)}
function localHeights(){const C=cos(.159),S=sin(.159),ca=cos(.157),sa=sin(.157),abs=Math.abs;
D.gardenFloor=(x,z)=>{
   if(x< -50||x> -43||z<29||z>36)return;
   const a=(x+30)*C+(z-51)*S+19.54,b=(z-51)*C-(x+30)*S+15.62;
   if(abs(a)<=1.857&&abs(b)<=1.742)
     return .191+.013*a+.018*b+(abs(a)>1.687||abs(b)>1.572?.036:.013)
 };
D.garageBarrier=(x,z,r)=>{
   if(x<286||x>315||z< -3||z>24)return false;
   const u=(x-224)*ca+(z-34.3)*sa,v=(z-34.3)*ca-(x-224)*sa;
   if(v> -38.116+r||v< -44.824-r)return false;
   if(Math.abs(u-68.532)<.538+r||Math.abs(u-72.972)<.538+r)return true;
   const lane=u<68.53?0:u<72.97?1:2;
   return Math.abs(u-[66.222,70.569,75.345][lane])<1.743+r&&Math.abs(v+(lane===1?43.105:40.07))<.049+r
  };}
