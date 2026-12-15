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
    if(v> -25.69&&v<.216&&u>1.004&&u<10.7){
       const [x,d]=D.libraryRill(v);
       const dist=abs(u-x)/d;
       if(dist>.129&&dist<.609)return 0
    }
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
  if(location.search.includes('model'))return;
  const turf=StallerTurf(D),group=new T.Group();
  group.name='Staller • living turf';root.add(group);
  const {sin,cos,PI,hypot,max,min,abs}=Math;
  let state=4531;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const mesh=new Fabric(T,null),uniform={value:0};
  const blades=mesh.surface('Meadow • moving fescue',{roughness:.881,side:T.DoubleSide});
  const geometry=new T.BufferGeometry(),p=mesh.part(blades);
  for(let i=0;i<9;i++){
    const ang=i*2.3999+random()*.96,nx=cos(ang),nz=sin(ang),radius=random()*.036;
    const width=.00137+.00146*random(),len=.036+.034*random(),bend=.024*random()+.008;
    const angle=ang+random()*1.7-.861,x=nx*radius,z=nz*radius;
    let id=p.p.length/3;
    const col=[0x858448,0x7b833f,0x6e7a45,0x888c44,0x60743d,0x7b8139,0x717e40,0x647341,0x737146][i];
    for(let j=0;j<=3;j++){
      let q=j/3,f=q*q,b=bend*f,g=angle+q*.453,w=width*(1.-q*.563);
      const nx1=cos(g),nz1=sin(g),ny=.87-q*.16;
      for(let k of j===3?[0]:[-1,1]){
        mesh.pt(p,x+nx*b-nz1*k*w,len*q*(1.-.065*f),z+nz*b+nx1*k*w,
         nx1*.544-k*.094,ny,nz1*.544+k*.093,col,k,q,.34+.829*q)
      }
    }
    for(let idx of [0,1,3,0,3,2,2,3,5,2,5,4,4,5,6])p.i.push(id+idx)
  }
  for(let [key,arr,n] of [['position',p.p,3],['color',p.c,3],['normal',p.n,3],['uv',p.t,2]])geometry.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  geometry.setIndex(p.i);
  blades.customProgramCacheKey=()=> 'sbu-blades-v2';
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
      float clipAway=smoothstep(6.20,9.3,length(originXZ-cameraPosition.xz));
      transformed.y=transformed.y*(1.-clipAway)-clipAway*.011;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=mix(normal*faceDirection,viewMatrix[1].xyz,.26);
      normal=normalize(normal);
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
    group.add(obj);return obj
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
      const row=cells.get(key);row.stamp=stamp;if(row.mesh)row.mesh.visible=true
    }
    for(const [key,row] of cells){
      if(row.stamp<stamp-3){
        if(row.mesh){group.remove(row.mesh);row.mesh.dispose()}
        cells.delete(key)
      }
    }
  }
}
