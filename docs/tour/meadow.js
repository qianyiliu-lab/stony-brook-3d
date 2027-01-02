// East stair, Melville Library. This is a local estimate from the low-return
// strip in the NYS ground points, not a survey of the joint layout. Reuse the
// actual flight and route the paired flush strips to a small landing. Keep
// the change local: no through path across the Staller lawn.
function joinEastStair(T,root,D){
  const flight=D.siteSurvey.flights[0];
  if(flight[0]!=='u')return;
  // Return each tread into the cheek by 3 mm. The original 1.44..4.02
  // span left 50-60 mm gaps beside the walls at 1.22 m and 4.23 m.
  flight[2]=1.377;flight[3]=4.073;
  const [axis,x0,z0,z1,len,,top,toe]=flight;
  const west=x0+len+.009,east=-1.078,north=z0-.006,south=z1+.006;
  const base=D.libraryRill,oldHeight=D.outdoorY;
  const originalEnd=base(.15)[0],shift=originalEnd-.085,run=4.75,rate=3*shift/run;
  D.libraryRill=v=>{
    if(v<=-4.6)return base(v);
    if(v>=.15)return [.085-(v-.15)*rate,Math.hypot(1,rate)];
    const [x]=base(v),t=(v+4.6)/run;
    const slope=(base(v+.009)[0]-base(v-.009)[0])/.018-rate*t*t;
    return [x-shift*t*t*t,Math.hypot(1,slope)]
  };
  const chamfer=.883,corner=east-chamfer-north;
  const limit=v=>Math.min(east,corner+v);
  const onStair=(u,v)=>u>=west&&u<limit(v)&&v>=north&&v<=south;
  const strip=(u,v,margin=0)=>{
    if(v>2.46||v<-25.69||u<-2.45||u>10.7)return false;
    const [c,s]=D.libraryRill(v);
    const offset=Math.abs(u-c)/s;
    return offset>.138-margin&&offset<.570+margin&&(v<north||u>=limit(v)-margin)
  };
  D.clearStair=(u,v)=>(u>=west-.04&&u<limit(v)+.024&&v>=north-.026&&v<=south+.027)||strip(u,v,.036);
  const ground=(u,v)=>D.groundAt(...D.fromLawn(u,v));
  function landing(u,v){
    if(u<x0+.02){
      // The relief samples are cut down under the stair. Bridge the cut
      // with the upper slab instead of making pedestrians follow the dip.
      const t=Math.max(0,Math.min(1,(u+6.10)/.62));
      const y=ground(-6.32,v)+.016;
      return y+(top-y)*t*t*(3-2*t)
    }
    const t=Math.max(0,Math.min(1,(u-west)/.716));
    return Math.max(ground(u,v)+.014,toe+(ground(u,v)+.023-toe)*t*t*(3-2*t))
  }
  D.outdoorY=(x,z)=>{
     if(x>83&&x<98&&z> -53&&z< -39){
       const [u,v]=D.toLawn(x,z);
       if(onStair(u,v)||u>=-6.384&&u<=x0&&v>=north&&v<=south)return landing(u,v);
       if(strip(u,v))return ground(u,v)+.0207
     }
     return oldHeight(x,z)
  };
  const holder=new T.Group();holder.position.set(93,0,-46);holder.rotation.y=-.157;
  holder.name='Staller Steps • east landing';root.add(holder);
  const F=new Fabric(T,holder),concrete=F.surface('Staller • site concrete',{roughness:.82});
  const joint=F.surface('Staller • apron seal',{roughness:.85});
  function edgeFace(a,b){
    const bottom=p=>[p[0],p[1]-.088,p[2]];
    F.quad(concrete,a,b,bottom(b),bottom(a),0x857d72,1,[0,0],[.82,.82,.32,.32])
  }
  function slab(a,b,c,d,hue,angled=false){
    const edge=(x,y)=>[x,x+.008,x+.02,...Array.from({length:8},(_,k)=>x+(y-x)*(k+1)/9),y-.02,y-.008,y];
    const vs=edge(c,d);
    if(angled)vs.push(north+chamfer);
    vs.sort((a,b)=>a-b);
    const rows=vs.map(v=>{
      const end=angled?limit(v):b;
      return edge(a,end).map(u=>{
        const g=Math.min(u-a,end-u,v-c,d-v);
        return [u,landing(u,v)-(g<.003?.0065:g<.013?.0013:0),v]
      })
    });
    const n=rows[0].length-1,m=vs.length-1;
    for(let j=1;j<=m;j++){
      const r=rows[j-1],q=rows[j];
      edgeFace(q[0],r[0]);edgeFace(r[n],q[n]);
      for(let i=1;i<=n;i++){
        const shade=i===1||j===1||i===n||j===m?.55:.945;
        F.quad(concrete,r[i-1],q[i-1],q[i],r[i],hue,1.42,[vs[j-1]/1.42,r[i-1][0]/1.42],[shade,shade,shade,shade]);
        if(j===1)edgeFace(r[i-1],r[i]);
        if(j===m)edgeFace(q[i],q[i-1])
      }
    }
  }
  slab(-6.384,x0+.004,north,south,0xbbb4a7);
  F.block(concrete,0xaca397,x0-.071,top-.110,(north+south)/2,.148,.213,south-north,0,.004);
  const mid=(north+south)/2;
  slab(west,east,north,mid-.003,0xbfb8a6,true);
  slab(west,east,mid+.003,south,0xb4af9e);
  for(let k=0;k<20;k++){
    const a=west+(east-west)*k/20,b=west+(east-west)*(k+1)/20;
    const point=(u,d)=>[u,landing(u,mid)-.0072,mid+d];
    F.quad(joint,point(a,-.004),point(a,.004),point(b,.004),point(b,-.004),0x514844)
  }
  // End both strips on the oblique joint instead of covering their ends
  // with a floating corner. All four edges have a small vertical return.
  for(const side of [-1,1]){
    const [start,scale]=D.libraryRill(.15);
    const edge=t=>start+scale*(side*.354+t*.216);
    const join=t=>(edge(t)+rate*.15-corner)/(1+rate);
    const p=(k,t)=>{
      const v=.15+(join(t)-.003-.15)*k/16;
      const u=edge(t)-(v-.15)*rate;
      return [u,ground(u,v)+.0207-(k===16?.004:0),v]
    };
    for(let k=0;k<16;k++){
      const a=p(k,-1),b=p(k+1,-1),c=p(k+1,1),d=p(k,1);
      F.quad(concrete,a,b,c,d,0xb9b19f,1.354,[k*.129,.522*side],[.80,.82,.86,.87]);
      edgeFace(b,a);edgeFace(d,c);
      if(k===15)edgeFace(c,b)
    }
  }
  F.flush()
}
// 2.5 m cells in the lawn's own horizontal datum. Fixed seeds keep the same
// culms on both visits to a location. Run meadow.cjs to feed Blender GN.
function StallerTurf(D) {
 const size=2.5,{sin,cos,PI,hypot,max,min,abs}=Math,ct=cos(.157),st=sin(.157);
 function mask(u,v){
    if(v< -41.74||v>27.184||u< -9.12||u>40.758)return 0;
    if(u<-5.3&&v>1.22||u< -5.5+.807*(v-4.32)&&v>4.019)return 0;
    if(v>26.92&&u>36.39||u>=36.40&&v>24.855)return 0;
    if(u>=-8.07&&u<=-2.083&&v>=1.114&&v<=4.642)return 0;
    if(u>9.024&&u<13.088&&v< -25.151)return 0;
    if(D.clearStair?.(u,v))return 0
    if(u< -5.2&&v< -26.912||u< -1.36&&v< -34.208)return 0;
    if(v<-25.072&&u>35.927||v< -41.439&&u<9.566)return 0;
    if((abs(u-13.60)<1.117&&abs(v-10.3)<.81))return 0;
    let edge=.73;
    for(const [e,, ,lo,hi] of D.siteSurvey.steps){
       if(u>lo-.11&&u<hi+.38){
          if(v>e-.249&&v<e+.798)return 0;
          edge=min(edge,abs(v-e+.24),abs(v-e-.825))
       }
    }
    if(u<-.821&&v< -24.3&&u<(-6.9+.158*(-v-24.3)))return 0;
    let k=1.01+.159*sin(.277*u+.554*v)*sin(v*.348-.63*u)+.071*sin(.93*u-3.4*v);
    if(edge<.186)k+=.49*(1.-edge/.186);
    return k
 }
 function scatter(a,b,fn,n=1154){
    let s=(Math.imul(a+14,1452139)^Math.imul(b+65,43878901)^129137)>>>0;
    const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
    for(let k=0;k<n;k++){
       let u=(a+rand())*size,v=(b+rand())*size;
       const angle=rand()*2*PI,width=.72+rand()*.51,height=.55+.74*rand(),r=rand(),tone=rand();
       const h=mask(u,v);
       if(!h)continue;
       let x=93+ct*u-st*v,z=-46+st*u+ct*v;
       const y=D.groundAt(x,z);
       if(y>-.48&&v>0||y>.16&&v<0)continue;
       if(k%21===5){
           const du=D.groundAt(x+.098,z),dv=D.groundAt(x,z+.098);
           if(Math.max(abs(du-y),abs(dv-y))>.111)continue
       }
       const wear= Math.exp(-(((u-17.12)/3.029)**2+((v+38.73)/2.4)**2))+
                   .69*Math.exp(-(((u-14.73)/1.7)**2+((v+36.1)/2.11)**2))+
                   .38*Math.exp(-(((u-30.712)/3.7)**2+((v+36.11)/2.97)**2))+
                   .29*Math.exp(-(((u-25.86)/5.47)**2+((v-13.41)/5.3)**2));
       const patch=sin(u*3.171+v*4.932)*sin(v*2.63-u*1.232)+.7*cos(7.616*v+u*2.06);
       const abrasion=min(1,max(0,wear+.112*patch));
       if(r<.767*abrasion*abrasion)continue;
       const mowing=sin(1.839*u+.059*v+.19*cos(v*.37));
       const yellow=sin(u*1.37+.5*v)*sin(.79*v-1.1*u);
       const dry=tone<.041+.026*yellow+.68*abrasion;
       const length=h*(1.-.68*abrasion)*(.938+.065*mowing+.069*patch);
       const heading=angle+.48*sin(angle+.31)*mowing;
       const value=.947+.074*mowing+.055*patch;
       fn(x,y-.0024,z,heading,width,height*length,(dry?1.61:.637+.424*r+.063*yellow)*value,(dry?.89:.767+.39*r)*value,(.816+tone*.241)*value)
    }
 }
 return {mask,scatter,size}
}
function addMeadow(T,root,D){
  joinEastStair(T,root,D);
  if(location.search.includes('model'))return;
  const turf=StallerTurf(D),group=new T.Group();
  group.name='Staller • living turf';root.add(group);
  const {sin,cos,PI,hypot,max,min,abs}=Math;
  let state=4531;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const mesh=new Fabric(T,null),uniform={value:0};
  const blades=mesh.surface('Meadow • moving fescue',{roughness:.881,side:T.DoubleSide});
  const geometry=new T.BufferGeometry(),p=mesh.part(blades);
  const outer=[];
  for(let i=0;i<9;i++){
    const ang=i*2.3999+random()*.96,nx=cos(ang),nz=sin(ang),radius=random()*.043;
    const width=.00158+.00163*random(),len=.031+.033*random(),bend=.026*random()+.01;
    const angle=ang+random()*1.7-.861,x=nx*radius,z=nz*radius;
    let id=p.p.length/3;
    const col=[0x858448,0x7b833f,0x6e7a45,0x888c44,0x60743d,0x7b8139,0x717e40,0x647341,0x737146][i];
    for(let j=0;j<=3;j++){
      let q=j/3,f=q*q,b=bend*f,g=angle+q*.453,w=width*(1.-q*.563);
      const nx1=cos(g),nz1=sin(g),ny=.87-q*.16;
      for(let k of j===3?[0]:[-1,1]){
        mesh.pt(p,x+nx*b-nz1*k*w,len*q*(1.-.065*f),z+nz*b+nx1*k*w,
         nx1*.544-k*.094,ny,nz1*.544+k*.093,col,k,q,.45+.746*q)
      }
    }
    for(let idx of [0,1,3,0,3,2,2,3,5,2,5,4,4,5,6])p.i.push(id+idx)
    for(const index of [0,1,3,0,3,2,2,3,6])outer.push(id+index)
  }
  // Shorter fine blades fill in the clipped understorey from sitting height.
  // At grazing angles each is one face. The far index shares the same buffers.
  for(let i=0;i<9;i++){
    const ang=i*2.3999+random()*.938,nx=cos(ang),nz=sin(ang);
    const r=.024+random()*.021,w=.00122+.00068*random(),bend=.013+random()*.011;
    const x=nx*r,z=nz*r,tip=.019+random()*.02,j=p.p.length/3;
    const col=[0x787a38,0x8a893f,0x757f3e,0x798046,0x69793b][i%5];
    for(const k of [-1,1])mesh.pt(p,x-nz*k*w,.0002,z+nx*k*w,nx*.38,.934,nz*.38,col,k,0,.51);
    mesh.pt(p,x+bend*nx,tip,z+bend*nz,nx*.45,.873,nz*.45,col,0,1,1.13);
    p.i.push(j,j+1,j+2)
  }
  for(let [key,arr,n] of [['position',p.p,3],['color',p.c,3],['normal',p.n,3],['uv',p.t,2]])geometry.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  geometry.setIndex(p.i);
  const fine=new T.BufferGeometry();
  for(const [k,attr] of Object.entries(geometry.attributes))fine.setAttribute(k,attr);
  fine.setIndex(outer);
  blades.customProgramCacheKey=()=> 'sbu-blades-v4';
  blades.onBeforeCompile=s=>{
    s.uniforms.turfClock=uniform;
    s.vertexShader='uniform float turfClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 originXZ=instanceMatrix[3].xz;
      float blade=smoothstep(0.,.057,position.y);
      float wind=sin(dot(originXZ,vec2(1.73,.49))-1.56*turfClock)+.63*sin(dot(originXZ,vec2(-.782,2.26))-.991*turfClock);
      vec2 offset=vec2(.0044,.0019)*wind*blade;
      mat2 plane=mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
      transformed.xz+=offset*plane;
      float variation=sin(originXZ.x*2.73+originXZ.y*1.83)*.48+sin(dot(originXZ,vec2(-7.3,2.2)))*.17;
      float seed=fract(52.982*fract(dot(originXZ,vec2(2.03,1.612))));
      float fadeAt=length(originXZ-cameraPosition.xz)+2.83*(seed-.5)-variation;
      float clipAway=smoothstep(3.7,10.38,fadeAt);
      // The turf thins gradually, without exposing a circle of dark roots.
      transformed.y=transformed.y*(1.-clipAway)-clipAway*.013;
      #ifdef USE_COLOR
        vColor.rgb*=mix(vec3(1.),vec3(1.13,1.041,1.),clipAway);
      #endif
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Bend the normal gradually towards the surrounding turf. This
      // approximates through-light on thin blades at a grazing sun angle.
      vec3 upDir=viewMatrix[1].xyz;
      vec3 front=normal*faceDirection;
      front+=upDir*max(0.,-dot(front,upDir));
      normal=normalize(mix(front,upDir,.53+.22*smoothstep(3.8,8.8,length(vViewPosition))));
    `)
  };
  const cells=new Map(),m=new T.Matrix4(),c=new T.Color();
  let last='',stamp=0;
  function tile(a,b){
    const obj=new T.InstancedMesh(geometry,blades,1154);obj.name='Staller • '+a+' / '+b;
    let count=0;
    turf.scatter(a,b,(x,y,z,angle,w,h,r,g,b)=>{
      m.makeRotationY(angle);const d=m.elements;d[0]*=w;d[2]*=w;d[5]*=h;d[8]*=w;d[10]*=w;
      m.setPosition(x,y,z);obj.setMatrixAt(count,m);obj.setColorAt(count,c.setRGB(r,g,b));count++
    });
    if(count===0){obj.dispose();return null}
    obj.count=count;obj.receiveShadow=true;obj.castShadow=false;
    obj.boundingSphere=new T.Sphere(new T.Vector3(...D.fromLawn((a+.5)*2.5,(b+.5)*2.5).flatMap((val,i)=>i?[val]:[val,0])),5.272);
    obj.boundingSphere.center.y=D.groundAt(obj.boundingSphere.center.x,obj.boundingSphere.center.z);
    obj.boundingSphere.radius=2.85;
    obj.userData.total=count;group.add(obj);return obj
  }
  return function update(camera,t,active=true){
    uniform.value=t;
    const p=camera.position;
    const [u,v]=D.toLawn(p.x,p.z);
    group.visible=active&&u>-21&&u<52&&v>-54&&v<40&&p.y<12&&p.y> -6;
    if(!group.visible){last='';return}
    const a=Math.floor(u/turf.size),b=Math.floor(v/turf.size),cell=a+'#'+b;
    if(last===cell)return;
    last=cell;stamp++;
    for(const [,row]of cells)if(row.mesh)row.mesh.visible=false;
    for(let i=a-4;i<=a+4;i++)for(let j=b-4;j<=b+4;j++){
      if(i< -4||i>16||j< -17||j>10||hypot(i-a,j-b)>5.08)continue;
      const key=i+100*j;
      if(!cells.has(key))cells.set(key,{mesh:tile(i,j)});
      const row=cells.get(key);row.stamp=stamp;if(row.mesh){
        const distance=hypot(i-a,j-b);
        row.mesh.geometry=distance>(window.phoneHD?1.7:2.76)?fine:geometry;
        if(window.phoneHD){
          // Keep individual blades underfoot. The surface shader continues
          // at pixel scale across the distant, barely visible roots.
          row.mesh.count=Math.round(row.mesh.userData.total*(distance<1.6?.77:distance<2.9?.46:.17))
        }
        row.mesh.visible=true
      }
    }
    for(const [key,row] of cells){
      if(row.stamp<stamp-3){
        if(row.mesh){group.remove(row.mesh);row.mesh.dispose()}
        cells.delete(key)
      }
    }
  }
}
