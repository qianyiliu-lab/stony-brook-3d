const offline=location.search.includes('render'),canvas3=document.getElementById('view');
const renderer=new T.WebGLRenderer({canvas:canvas3,antialias:offline||location.search.includes('plain'),preserveDrawingBuffer:offline,powerPreference:'high-performance'});
renderer.setDrawingBufferSize(Math.max(innerWidth,1),Math.max(innerHeight,1),offline?1:Math.min(devicePixelRatio,1.45));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
const sun=new T.DirectionalLight(0xffd9ae,3.8),hemi=new T.HemisphereLight(0xc0dcff,0xd1aea0,1.72);
let soft=new T.DirectionalLight(0xffc9b1,.4);soft.position.set(33,22,-72);
scene.add(sun,sun.target,hemi,soft);
sun.castShadow=true;sun.shadow.mapSize.setScalar(offline?4096:3072);
sun.shadow.bias=-.00012;sun.shadow.normalBias=.09;sun.shadow.camera.near=1;sun.shadow.camera.far=3900;scene.fog=new T.FogExp2(0xe5dacc,.000475);
let skyU={sun:{value:V(0,1,0)},top:{value:C(0x5987b9)},low:{value:C(0xffefe3)},warm:{value:.6},night:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(3950,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 v;uniform vec3 top,low,sun;uniform float warm,night;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,q=0.;for(int i=0;i<6;i++){q+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+.31;a*=.5;}return q;}
void main(){
vec3 d=normalize(v);float y=max(d.y,0.);float t=clamp(pow(y*1.75,.63),0.,1.);vec3 col=mix(low,top,t);
float a=max(dot(d,sun),0.);vec2 p=d.xz/(.09+y)*vec2(1.9,3.5);
float n=fbm(p+fbm(p*1.3));float clouds=smoothstep(.48,.73,n)*smoothstep(0.,.16,y);
col=mix(col,mix(vec3(.87,.84,.82),vec3(1.,.62,.32),warm*a)*(.98-night*.88),clouds*.69);
col+=vec3(1.,.49,.17)*warm*(.58*pow(a,6.)+2.6*pow(a,170.))+vec3(1.,.82,.49)*(.86-night*.85)*(pow(a,1000.)*14.+65.*smoothstep(.99987,.99998,a));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));
sky.name='Sky';sky.renderOrder=3;scene.add(sky);
let opticsSuite,people,branches,air,updateOptics,lm,lightState=1,night=0;
function light(p=1){
 displayView?.invalidate();
 lightState=p;let w=Math.min(p,1),n=night=clamp(p-1,0,1);
 let tint=(a,b,c)=>C(a).lerp(C(b),w).lerp(C(c),n);
 skyU.top.value.copy(tint(0x5386bf,0x5881a2,0x142444));skyU.low.value.copy(tint(0xd8e8ef,0xf5ddc7,0x836477));skyU.warm.value=(.12+w*.85)*(1-n);skyU.night.value=n;
 scene.fog.color.copy(tint(0xb6d4eb,0xe0d2c3,0x596984));
 sun.color.copy(tint(0xfff2dd,0xffca8e,0xff8954));sun.intensity=(3.25+w*.94)*(1-n*.988);
 hemi.color.copy(tint(0xe0eeff,0xcddfff,0x779ce8));hemi.groundColor.copy(tint(0xdec9ae,0xeac4a9,0x584853));
 // Retain a little more open-sky fill for faces and the grass after
 // sunset. Direct sun, lamp emission and the colour of the sky stay independent.
 hemi.intensity=(1.86-.055*w)*(1-.48*n)*(1+.25*clamp((n-.15)/.57,0,1));soft.intensity=.29*(1-n);
 renderer.toneMappingExposure=1.025+n*.145;
 for(let m of glows)m.emissiveIntensity=.032+w*.096+n*(m.name.includes("Washi")?.72:1.69);
 opticsSuite?.update(n);opal.emissiveIntensity=.16+n*2.6;
 skyU.sun.value.set(-.77,1.25-.92*w-.26*n,.61).normalize();renderer.shadowMap.needsUpdate=true
}
const sunRight=V(),sunUp=V();
let cache="";
function shadows(x,z,width){
 let key=[x,z,width,lightState].join();if(cache==key)return;cache=key;
 let cam=sun.shadow.camera;
 Object.assign(cam,{left:-width,right:width,top:width,bottom:-width});
 cam.near=Math.max(5,1720-width-95);cam.far=1720+width+120;cam.updateProjectionMatrix();sun.shadow.bias=-.000052;sun.shadow.normalBias=Math.min(.41,.011+width*.000302);
 // Align shadow-map texels in light space. A moving viewer can cross a
 // culling cell without making stationary roof edges and leaves shimmer.
 const dir=skyU.sun.value,step=2*width/sun.shadow.mapSize.x;
 sunRight.set(dir.z,0,-dir.x).normalize();sunUp.crossVectors(dir,sunRight).normalize();
 const focus=sun.target.position.set(x,0,z);
 for(const axis of [sunRight,sunUp]){
   const v=focus.dot(axis);
   focus.addScaledVector(axis,Math.round(v/step)*step-v)
 }
 sun.position.copy(focus).addScaledVector(dir,1720);
 renderer.shadowMap.needsUpdate=true
}
function pose(from,target,fov=45,wide=0){
 camera.position.set(...from);camera.lookAt(...target);camera.fov=fov;camera.near=clamp((from[1]-31)*.029,.19,3.63);camera.updateProjectionMatrix();
 let span=wide||clamp(hypot(from[0]-target[0],from[1]-target[1],from[2]-target[2])*1.3,85,1100);
 shadows(Math.round(target[0]/25)*25,Math.round(target[2]/25)*25,Math.ceil(span/50)*50)
}
let displayView=null,verge=null,wardrobe=null,geese=null,herd=null;
const contactPlanes=[];
// These are transparent floor decals spanning a room. A decal on another
// level must not intersect the eye plane when crossing the theatre stairs.
function registerContacts(){
 const pos=new T.Vector3();
 for(const room of D.rooms?.entries||[]){
    room.root.traverse(o=>{
      if(!o.name.endsWith(' ambient contact')||!o.material?.transparent)return;
      contactPlanes.push([o,o.getWorldPosition(pos).y,o.material.opacity])
    })
 }
}
function draw(t,plate=null,jitter=0){
 if(window.phoneHD)return phoneHD.draw(t);
 D.shuttle?.update(camera,night);
 D.rooms?.frame(camera,night,!land.visible);
 for(const [decal,y,opacity] of contactPlanes){
   const f=clamp((camera.position.y-y-.21)/.38,0,1);
   decal.visible=f>0;decal.material.opacity=opacity*f*f*(3-2*f)
 }
 D.meadow?.(camera,t,land.visible);
 // Birds and their tracking cameras share absolute time. The seated
 // preview hands off only the sky and the visible lawn animation.
 const lawnTime=D.lawnTime?.(t)??t;
 campusClouds.tick(skyU,lawnTime);
 sky.position.copy(camera.position);lm.update(t,night);people?.update(lawnTime,night);air?.update(t,night);branches?.update(lawnTime);
 geese?.(camera,t,night);herd?.(camera,t,night);
 updateOptics?.(t);D.pond.material.map.offset.y=t*.017;
 if(wardrobe?.(camera,lawnTime))displayView?.invalidate();
 D.venueFloor?.(camera,t);verge?.(camera,t,night);
 if(camera.position.y<42)renderer.shadowMap.needsUpdate=true;
 if(displayView)displayView.draw(scene,camera,night,plate,jitter);
 else renderer.render(scene,camera)
}
// Drop disposable GL objects in their original (lost) context. Calling
// dispose on old targets after a restore deletes handles in the new context.
canvas3.addEventListener('webglcontextlost',()=>{
 if(displayView){displayView.dispose();displayView=null}
 opticsSuite?.lost?.();
 wardrobe?.lost?.()
});
async function restoreDisplay(){
 if(window.phoneHD)return phoneHD.restore();
 renderer.setRenderTarget(null);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 if(!location.search.includes('plain')&&!location.search.includes('model'))
   displayView=makeDisplay(T,renderer,matchMedia('(pointer:coarse)').matches);
 await opticsSuite?.restore?.();
 await displayView?.warm(scene,camera);
 renderer.shadowMap.needsUpdate=true
}
async function prelight(scene,camera,target,mark){
 if(location.search.includes('model')||location.search.includes('serial')||!renderer.compileAsync)return;
 const prev=renderer.getRenderTarget();
 try{
    globalThis.timing?.(mark+'-start');
    renderer.setRenderTarget(target,0);
    await renderer.compileAsync(scene,camera);
    globalThis.timing?.(mark+'-ready');
 }finally{renderer.setRenderTarget(prev)}
}
// Bound the angular footprint of a reflected pixel as the ripples steepen.
// The five taps use the same live planar image, with no extra scene render.
// A fixed centre weight retains the outline of the bird and the wake.
function filterPond(D){
 const mat=D.roth?.surface.material;
 if(!mat)return;
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'-pond-aa2';
 mat.onBeforeCompile=function(s,r){
   previous.call(this,s,r);
   s.fragmentShader=s.fragmentShader
     .replace('1.6,5.4,length(fwidth(p))*k','1.51,5.15,length(fwidth(p))*k')
     .replace('vec3 reflected=texture2D(pondView,clamp(projected,vec2(.002),vec2(.998))).rgb;',`
     vec2 extent=vec2(textureSize(pondView,0));
     vec2 px=dFdx(projected)*extent,py=dFdy(projected)*extent;
     float rx=length(px),ry=length(py);
     float blur=smoothstep(1.07,5.2,max(rx,ry));
     vec2 uv=clamp(projected,vec2(.002),vec2(.998));
     vec2 du=px/extent*min(1.,25./max(.01,rx)),dv=py/extent*min(1.,35./max(.01,ry));
     vec2 tapA=.365*du+.125*dv,tapB=.125*du-.365*dv;
     vec3 central=texture2D(pondView,uv).rgb;
     vec3 mean=.25*(texture2D(pondView,uv+tapA).rgb+texture2D(pondView,uv-tapA).rgb+
                    texture2D(pondView,uv+tapB).rgb+texture2D(pondView,uv-tapB).rgb);
     vec3 reflected=mix(central,mean,.82*blur);
   `)
 }
 if(!offline)pondTouches(D,mat)
}
// Three short-lived dispersive wave packets anchored to actual points on the
// lake. The displaced surface and its analytic normal use the same phase.
function pondTouches(D,mat){
 const touches=[new T.Vector4(),new T.Vector4(),new T.Vector4()];
 const cursor=new T.Vector2(),ray=new T.Raycaster(),hit=new T.Vector3();
 const pond=new T.Plane(new T.Vector3(0,1,0),-D.siteSurvey.pond);
 const outline=D.water[2],last=new T.Vector3();
 let total=0,born=-99;
 function contains(x,z){
   let ok=false;
   for(let i=0,j=outline.length-1;i<outline.length;j=i++){
     const [u,v]=outline[i],[a,b]=outline[j];
     if((z<v)!==(z<b)&&x<u+(a-u)*(z-v)/(b-v))ok=!ok
   }
   return ok
 }
 const point=(x,y)=>{
   camera.updateMatrixWorld();
   ray.setFromCamera(cursor.set(x,y),camera);
   if(!ray.ray.intersectPlane(pond,hit)||hit.distanceTo(camera.position)>45||
      !contains(hit.x,hit.z))return false;
   for(let i=1;i<12;i++){
     const x=camera.position.x+(hit.x-camera.position.x)*i/12;
     const z=camera.position.z+(hit.z-camera.position.z)*i/12;
     if(!contains(x,z)&&D.outdoorY(x,z)>camera.position.y+(hit.y-camera.position.y)*i/12+.035)return false
   }
   born=performance.now()*.001;
   last.copy(hit);
   touches[total++%3].set(hit.x,hit.z,born,1);
   return true
 };
 D.roth.tap={
   point,nearest(){
     for(const y of [-.219,-.133,-.084,-.036,.055,.192,.289,-.41,-.56,.389])
       for(const x of [0,-.22,.27,-.47,.46,-.64,.7])if(point(x,y))return true;
     return false
   },
   get total(){return total},get last(){return last},get born(){return born}
 };
 const patch=mat.onBeforeCompile;
 mat.onBeforeCompile=function(shader,renderer){
   patch.call(this,shader,renderer);shader.uniforms.splashPoints={value:touches};
   const wave=`
    uniform vec4 splashPoints[3];
    vec3 impact(vec2 p,float time,float width){
      vec3 result=vec3(0.);
      for(int sampleId=0;sampleId<3;sampleId++){
        vec4 trigger=splashPoints[sampleId];
        float age=time-trigger.z;
        if(trigger.w==0.||age<0.||age>4.5)continue;
        vec2 delta=p-trigger.xy;
        if(dot(delta,delta)>12.25)continue;
        float r=sqrt(dot(delta,delta)+.00046);
        float envelope=smoothstep(.0,.067,age)*(1.-smoothstep(2.55,4.48,age));
        float power=envelope/(1.+.63*age+.24*r);
        for(int n=0;n<2;n++){
          float k=n==0?10.74:21.87,omega=sqrt(9.81*k);
          float a=n==0?.022:.0094;
          float q=r-.5*age*omega/k;
          float sigma=(n==0?.204:.137)+age*.064;
          float angle=k*r-omega*age;
          float amp=a*power*exp(-q*q/(sigma*sigma))*(1.-smoothstep(2.3,7.2,k*width));
          result.y+=sin(angle)*amp;
          result.xz+=delta/r*amp*(cos(angle)*k-sin(angle)*2.*q/(sigma*sigma));
        }
      }
      return result;
    }
   `;
   shader.vertexShader=wave+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\ntransformed.y+=impact(position.xz,waveTime,0.).y;');
   shader.fragmentShader=wave+shader.fragmentShader.replace('gradient/=1.+1.298*length(gradient);',
     'gradient+=impact(wp,waveTime,length(fwidth(wp))).xz;\n gradient/=1.+1.298*length(gradient);')
 };
}

// The fountain is often in the frustum but hidden by the plaza or the
// hillside. Reuse its last reflection only at an identical viewpoint after
// two completed GPU queries saw no water. Keep testing the actual water,
// never wait on the GPU, and invalidate on motion, resize, or context loss.
function poolVisibility(rows){
 const gl=renderer.getContext();
 if(offline||!gl.createQuery||!gl.ANY_SAMPLES_PASSED_CONSERVATIVE)return null;
 const kind=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
 const world=new T.Matrix4(),proj=new T.Matrix4();
 let saved=false,last=0,sun,alt,w,h,misses=0,tests=0,skips=0;
 const active=new Set(),inflight=new Map();
 const clear=()=>{
   saved=false;misses=0;active.clear();
   for(const test of inflight.values())gl.deleteQuery(test);
   inflight.clear()
 };
 const interrupted=()=>{inflight.clear();active.clear();saved=false;misses=0};
 canvas3.addEventListener('webglcontextlost',interrupted);
 canvas3.addEventListener('webglcontextrestored',interrupted);
 for(const {obj} of rows){
   const before=obj.onBeforeRender,after=obj.onAfterRender;
   let current=false;
   obj.onBeforeRender=function(r,s,c){
     before.apply(this,arguments);
     if(c!==camera||!active.has(this)||inflight.has(this))return;
     const q=gl.createQuery();if(!q)return;
     gl.beginQuery(kind,q);current=true;inflight.set(this,q);tests++
   };
   obj.onAfterRender=function(r,s,c){
     if(current&&c===camera){if(!gl.isContextLost())gl.endQuery(kind);current=false}
     after.apply(this,arguments)
   }
 }
 D.reflectionChecks={get tests(){return tests},get skips(){return skips}};
 function reuse(cam,level,visible){
   const now=performance.now();
   if(!saved||alt!==level||sun!==lightState||now-last>550||w!==canvas3.width||h!==canvas3.height||
      !world.equals(cam.matrixWorld)||!proj.equals(cam.projectionMatrix)||
      visible.length!==active.size||visible.some(r=>!active.has(r.obj))){
     clear();w=canvas3.width;h=canvas3.height;sun=lightState;alt=level;
     world.copy(cam.matrixWorld);proj.copy(cam.projectionMatrix);
     for(const row of visible)active.add(row.obj);
     saved=true;last=now;return false
   }
   if(inflight.size!==active.size){misses=0;return false}
   for(const q of inflight.values())if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return false;
   let seen=false;
   for(const q of inflight.values()){
     if(gl.getQueryParameter(q,gl.QUERY_RESULT))seen=true;
     gl.deleteQuery(q)
   }
   inflight.clear();misses=seen?0:misses+1;
   if(misses<2)return false;
   skips++;return true
 }
 return {reuse,clear}
}
// Skip the second campus render only when no reflected water can contribute
// to the visible image. Expand every box beyond the displaced wave crests.
function restrictMirrors(T,D){
 const mirror=D.mirror,rows=D.waterworks?.waters;if(!mirror||!rows)return;
 const capture=mirror.capture,test=poolVisibility(rows);
 const clip=new T.Frustum(),matrix=new T.Matrix4(),box=new T.Box3();
 const intersects=obj=>{
   if(!obj?.geometry)return true;
   for(let p=obj;p;p=p.parent)if(!p.visible)return false;
   const g=obj.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   obj.updateWorldMatrix(true,false);
   box.copy(g.boundingBox).applyMatrix4(obj.matrixWorld).expandByScalar(.34);
   return clip.intersectsBox(box)
 };
 mirror.capture=(cam,level,hidden)=>{
   cam.updateMatrixWorld();
   clip.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   if(hidden.length){
     if(!intersects(D.roth?.surface))return false;
     test?.clear()
   }else{
     // The fountain shader mixes sheets up to 1/.54 m from the active level.
     const visible=rows.filter(row=>Math.abs(level-row.y)<1.9&&intersects(row.obj));
     if(!visible.length){test?.clear();return false}
     if(test?.reuse(cam,level,visible))return true
   }
   D.mirrorDrawing=true;
   let success;
   try{success=capture(cam,level,hidden)}finally{D.mirrorDrawing=false}
   if(!success)test?.clear();
   return success
 }
}

// The posts and light fittings cover nearly 2.4 km. Compact their immutable
// transforms per pass. The reflection, sun and viewer use independent buffers
// and retain the exact instance order, colours, geometry and material.
function fittingLists(T,scene,D){
 const lists=new WeakMap(),rows=[],shadow=sun.shadow.getFrustum();
 scene.traverse(o=>{
   if(!o.isInstancedMesh||!o.frustumCulled||!o.visible||o.count<100||
      !/^(?:(?:Architectural metal|Luminaires|Stone and concrete|Gallery • (?:dark aluminium|shadowed reveals|anodized silver)) × |Melville • sculpted keycaps|Staller • (?:house seats|hinged pads) • )/.test(o.name)||
      o.children.length||o.instanceMatrix.version||o.instanceMatrix.usage!==T.StaticDrawUsage||
      (o.instanceColor&&o.instanceColor.itemSize!==3)||Array.isArray(o.material)||o.material.transparent||
      o.material.displacementMap||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
      Object.values(o.geometry.attributes).some(a=>a.isInstancedBufferAttribute))return;
   rows.push(o)
 });
 const mat=new T.Matrix4(),sphere=new T.Sphere();
 let groups=0,instances=0;
 for(const o of rows){
   const count=o.count,centres=new Float32Array(4*count);
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
   if(!o.boundingSphere)o.computeBoundingSphere();
   const bounds=o.geometry.boundingSphere;
   for(let i=0,j=0;i<count;i++,j+=4){
      o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);
      sphere.copy(bounds).applyMatrix4(mat);
      sphere.center.toArray(centres,j);centres[j+3]=sphere.radius+.08
   }
   const matrices=o.instanceMatrix.array,colours=o.instanceColor?.array;
   const batch=new T.Group();batch.name=o.name;instances+=count;
   for(let pass=0;pass<(o.castShadow?3:2);pass++){
     const copy=o.clone(false);
     copy.castShadow=pass===2;
     copy.instanceMatrix.setUsage(T.DynamicDrawUsage);copy.instanceColor?.setUsage(T.DynamicDrawUsage);
     const visible=new Int32Array(count).fill(-1),last=new T.Frustum();
     let known=false;
     const output=copy.instanceMatrix.array,rgb=copy.instanceColor?.array;
     function cull(frustum){
       if((frustum===shadow?2:D.mirrorDrawing?1:0)!==pass)return false;
       const p=frustum.planes;
       if(known&&p.every((v,i)=>v.equals(last.planes[i])))return copy.count>0;
       last.copy(frustum);known=true;
       let size=0,lo=count,hi=0;
       outer:for(let i=0,j=0;i<count;i++,j+=4){
         const x=centres[j],y=centres[j+1],z=centres[j+2],r=centres[j+3];
         for(let k=0;k<6;k++){
           const plane=p[k],n=plane.normal;
           if(n.x*x+n.y*y+n.z*z+plane.constant < -r)continue outer
         }
         if(visible[size]!==i){
           visible[size]=i;lo=Math.min(lo,size);hi=size+1;
           for(let k=0;k<16;k++)output[16*size+k]=matrices[16*i+k];
           if(rgb)for(let k=0;k<3;k++)rgb[3*size+k]=colours[3*i+k]
         }
         size++
       }
       copy.count=size;
       if(hi>lo){
         for(const attr of [copy.instanceMatrix,copy.instanceColor]){
           if(!attr)continue;
           attr.clearUpdateRanges();
           attr.addUpdateRange(lo*attr.itemSize,(hi-lo)*attr.itemSize);
           attr.needsUpdate=true
         }
       }
       return size>0
     }
     lists.set(copy,cull);batch.add(copy);groups++
   }
   o.parent.add(batch);o.removeFromParent();o.dispose()
 }
 D.fittingTiles={groups,instances};
 return lists
}

// Normalized attributes retain > 15 bits per channel. Positions, texture
// coordinates, skeletons, procedural motion and all maps stay untouched.
function compactSurfaces(T,scene){
 const cache=new WeakMap(),seen=new Set();
 let saved=0;
 function convert(a,normal){
    if(!a||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.normalized||
       a.itemSize!==3||a.count<1536||a.usage!==T.StaticDrawUsage||!(a.array instanceof Float32Array))return a;
    if(cache.has(a))return cache.get(a);
    const s=a.array,min=normal?-1:0;
    for(let i=0;i<s.length;i++)if(!(s[i]>=min&&s[i]<=1)){cache.set(a,a);return a}
    const raw=normal?new Int16Array(s.length):new Uint16Array(s.length);
    const scale=normal?32767:65535;
    for(let i=0;i<s.length;i++)raw[i]=Math.round(scale*s[i]);
    const b=new T.BufferAttribute(raw,3,true);b.name=a.name;
    cache.set(a,b);saved+=s.byteLength-raw.byteLength;return b
 }
 scene.traverse(o=>{
    const g=o.geometry;
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.morphTargetInfluences||!g?.index||
       seen.has(g)||Array.isArray(o.material)||o.material.isShaderMaterial||g.attributes.skinIndex||
       /lawn|live |water|flock|duck|spray|piano|plumage|people|student|actor|cast |ground shadow|wind|\bjet\b/i.test(o.name))return;
    seen.add(g);
    for(const key of ['normal','color']){
       const a=g.attributes[key],b=convert(a,key==='normal');
       if(a!==b)g.setAttribute(key,b)
    }
 });
 return saved
}

// MeshStandardMaterial samples only G from a roughness-only texture.
// Preserve every byte of G, every texel and the same sampler in WebGL 2 R8.
// Shared packed maps and custom data textures keep their original channels.
function packRoughness(T,scene){
 const chunk=T.ShaderChunk?.roughnessmap_fragment;
 if(!chunk?.includes('texelRoughness.g'))return 0;
 const sample=chunk.replace('texelRoughness.g','texelRoughness.r');
 const maps=new Map(),except=new Set(),materials=new Set();
 let saved=0;
 scene.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const parts=Array.isArray(o.material)?o.material:[o.material];
   for(const m of parts){
      if(materials.has(m))continue;
      // These two finish copies lazily borrow the facade maps at their
      // first draw. Bind them now so the sampler and the texture agree.
      if(m.name==='Staller • inside brickwork'||m.name==='Roth • Roof membrane coping')
        o.onBeforeRender(renderer,scene,camera,o.geometry,m,null);
      materials.add(m);
      for(const [key,t]of Object.entries(m)){
        if(!t?.isTexture)continue;
        if(key!=='roughnessMap'){except.add(t);continue}
        if(!m.isMeshStandardMaterial||!t.name.endsWith('-Rough')||!(t.image instanceof HTMLImageElement)||
           t.type!==T.UnsignedByteType||t.colorSpace!==T.NoColorSpace||t.mipmaps.length)continue;
        if(!maps.has(t))maps.set(t,[]);
        maps.get(t).push(m)
      }
   }
 });
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false});
 if(!ctx)return 0;
 for(const [t,owners]of maps){
    if(except.has(t))continue;
    const {width:w,height:h}=t.image;
    if(!w||!h||w*h<262144)continue;
    try{
      canvas.width=w;canvas.height=h;ctx.drawImage(t.image,0,0);
      const rgba=ctx.getImageData(0,0,w,h).data,green=new Uint8Array(w*h);
      for(let i=1,j=0;i<rgba.length;i+=4)green[j++]=rgba[i];
      const map=new T.DataTexture(green,w,h,T.RedFormat,T.UnsignedByteType);
      for(const key of ['name','wrapS','wrapT','minFilter','magFilter','anisotropy','generateMipmaps','flipY','channel','rotation','matrixAutoUpdate'])map[key]=t[key];
      for(const key of ['offset','repeat','center','matrix'])map[key].copy(t[key]);
      map.needsUpdate=true;
      for(const m of owners){
        const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
        m.roughnessMap=map;
        m.customProgramCacheKey=()=>key+'-rough-r8';
        m.onBeforeCompile=function(s,r){
          compile.call(this,s,r);
          // The weathered brick program already inlines this chunk with
          // its own mortar UVs. Keep that coordinate transform intact.
          s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',sample)
            .replaceAll('texelRoughness.g','texelRoughness.r')
        };
        m.needsUpdate=true
      }
      saved+=Math.round(w*h*3*(map.generateMipmaps?4/3:1))
    }catch{/* Keep the complete texture when pixel access is unavailable. */}
 }
 canvas.width=canvas.height=1;
 return saved
}

// Pool the return from the last western row of downlights at the SAC desk.
// It stays in the existing room light budget, including in touch mode.
function lobbyFill(T,D){
 const room=D.rooms?.registry.get('sac');if(!room)return;
 const lamp=new T.PointLight(0xffedcf,12,7.1,2);
 lamp.position.set(-69.83,4.18,23.41);lamp.name='SAC • West desk downlight bounce';
 lamp.visible=false;room.root.add(lamp);room.lights.push(lamp);
 const previous=room.onFrame;
 room.onFrame=function(cam,n){
   previous?.call(this,cam,n);lamp.intensity=12+8*n
 }
}
// Tree geometry is chosen relative to the main camera. Select it from
// the capture lens when rebuilding a missing glass pane or an HDR probe.
function reflectionTrees(cam){
 camera.copy(cam,false);
 cam.getWorldPosition(camera.position);cam.getWorldQuaternion(camera.quaternion);
 camera.fov=Math.abs(cam.fov);camera.updateMatrixWorld(true);
 branches?.update(6.3);renderer.shadowMap.needsUpdate=true
}
function withReflectionCamera(cam,shoot){
 const saved=camera.clone(false);
 try{reflectionTrees(cam);shoot()}
 finally{camera.copy(saved,false)}
}
// Some quantised tips have no normal. Normalizing a zero direction in the
// bark shader can poison an entire mip chain of the window environment.
// Rebuild only the missing directions, once per shared tree prototype.
function mendTreeNormals(T,woods){
 const seen=new Set(),dir=new T.Vector3();let repaired=0;
 woods?.traverse(o=>{
   if(o.userData.woodPart!=='bole'||seen.has(o.geometry))return;
   const g=o.geometry,{position,normal}=g.attributes;seen.add(g);
   let smooth;
   for(let i=0;i<normal.count;i++){
     if(dir.fromBufferAttribute(normal,i).lengthSq()>1e-10)continue;
     if(!smooth){
       // Share the immutable positions and topology. No new GPU buffers.
       const temp=new T.BufferGeometry().setAttribute('position',position);
       temp.setIndex(g.index);temp.computeVertexNormals();
       smooth=temp.attributes.normal
     }
     dir.fromBufferAttribute(smooth,i);
     if(!(dir.lengthSq()>1e-10)){
       // A collapsed or unused tip has no incident triangle with area.
       dir.fromBufferAttribute(position,i);dir.y=0;
       if(!(dir.lengthSq()>1e-10))dir.set(0,1,0);
       dir.normalize()
     }
     normal.setXYZ(i,dir.x,dir.y,dir.z);repaired++
   }
   if(smooth)normal.needsUpdate=true
 });
 return repaired
}
// Lift only the low spreading shoots over the SAC walk. Work in the
// tree's own frame, before projection, for colour, shadows and reflections.
function shapeWalkTree(woods){
 if(!woods)return;
 const seen=new Set();
 woods.traverse(o=>{
   if(!o.name.startsWith('Campus trees • broad / '))return;
   for(const m of [o.material,o.customDepthMaterial]){
     if(!m||seen.has(m))continue;seen.add(m);
     const original=m.onBeforeCompile,key=m.customProgramCacheKey();
     m.customProgramCacheKey=()=>key+'-sac-fork';
     m.onBeforeCompile=function(s,r){
       original.call(this,s,r);
       s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
        #ifdef USE_INSTANCING
          vec2 offsetSAC=instanceMatrix[3].xz-vec2(-30.528,20.77);
          if(dot(offsetSAC,offsetSAC)<.0025){
            float spread=smoothstep(.038,.147,length(transformed.xz));
            float low=smoothstep(.015,.139,transformed.y)*(1.-smoothstep(.212,.474,transformed.y));
            transformed.y+=.077*spread*low;
          }
        #endif
        #include <project_vertex>`)
     }
   }
 })
}
async function init(){
 // Let the splash, keyboard, and graphics reset handlers run during
 // construction, even on devices without the scheduler API.
 let lastSlice=performance.now();
 const breathe=async()=>{
   if(offline||performance.now()-lastSlice<48)return;
   if(globalThis.scheduler?.yield)await scheduler.yield();
   else await new Promise(done=>setTimeout(done,0));
   lastSlice=performance.now()
 };
 const progress=async(n,s)=>{
    globalThis.timing?.(n);
    const el=document.getElementById('status');if(!el||offline)return;
    el.textContent=campusLanguage.t(s);el.dataset.step=s;document.querySelector('#splash progress').value=n;
    await new Promise(ok=>requestAnimationFrame(ok))
 };
 await progress(1,'铺设地形与道路');
 let [tex,plan]=await Promise.all([D.atlas,D.survey].map(v=>new T.TextureLoader().loadAsync(v)));tex.colorSpace=plan.colorSpace=T.SRGBColorSpace;tex.anisotropy=plan.anisotropy=8;
 terrain(tex,plan);await breathe();
 construct();await breathe();features();await breathe();
 await window.shuttleWorld?.prepare(T,D,street,land);
 streets();await breathe();canopy();roofDetails();flush();
 await progress(2,"搭建地标、剧院与阅览室");
 D.meadow=addMeadow(T,land,D);await breathe();
 lm=addLandmarks(T,civic,D);await breathe();
 D.shrubs=addCampusShrubs(T,civic,D);addStadium(T,civic,D);await breathe();
 addStallerPass(T,detail,D);finishStudioRoof(T,detail);
 glows.push(addFacades(T,detail,D).glass);await breathe();
 if(typeof addSAC==='function')addSAC(T,detail,D);
 if(typeof addTheatre==="function")addTheatre(T,detail,D);
 await breathe();
 if(typeof addMelville==="function")addMelville(T,detail,D);
 await progress(3,"载入乔木与湖岸植被");
 pondMargins(T,land,D);
 // Use an open crown on the low-forked SAC tree. Keep its measured
 // position, full height, spread, and the base colour of the seeded tree.
 const crowns=window.SBU_WOODLAND?.season?.anchors;
 if(crowns&&!crowns.some(([x,z])=>Math.hypot(x+30.528,z-20.77)<.05))
   crowns.push([-30.528,20.77,'broad',C(0xab9137).multiplyScalar(1.15125).getHexString(),1]);
 branches=addCanopies(flora);shapeWalkTree(branches?.woods);await branches?.ready;
 D.repairedTreeNormals=mendTreeNormals(T,branches?.woods);
 await progress(4,"绑定人物与水鸟动作");
 if(typeof addPeople==='function')people=addPeople(T,street,D);
 await people?.ready;
 enrichPeople(T,D,scene,people);
 if(!location.search.includes('model'))wardrobe=fitCloseWardrobe(T,people,offline,D);
 if(typeof addAtmosphere==="function")air=addAtmosphere(T,flora,D);updateOptics=await optics();
 if(!location.search.includes('model')){
   if(typeof campusGeese==='function')geese=campusGeese(T,D,scene);
 }
 build.visible=false;light(.83);
 await window.finishData;
 if(!location.search.includes('model')&&typeof campusDeer==='function'){
   // Walking and wildlife consult the same static planting footprints.
   D.walkData=walkObstacles(T,D,branches);
   herd=campusDeer(T,D,scene);
   if(offline)await D.deer.ready
 }
 await progress(5,"加载石材、砖墙与玻璃");
 if(typeof upgradeSurfaces==='function')await upgradeSurfaces(T,land,civic,D);
 verge=enrichLandscape(T,D,scene);
 refineShoreSeating(T,D,scene);
 await progress(6,"计算天光与立面反射");
 if(!location.search.includes('plain')&&!location.search.includes('model'))displayView=makeDisplay(T,renderer,matchMedia('(pointer:coarse)').matches);
 lobbyFill(T,D);D.rooms?.reserve(scene);registerContacts();
 opticsSuite=await initDaylight();globalThis.timing?.('materials');
 await campusLight.panes;
 if(campusLight.stats.hdr&&campusLight.stats.decoded<16)await displayView?.warm(scene,camera);
 try{await D.galleryReflections?.()}finally{campusLight.dispose()}
 if(campusLight.stats.hdr&&campusLight.stats.faces===16){
   D.surfaceBytesSaved=compactSurfaces(T,scene);await breathe();
   D.roughnessBytesSaved=packRoughness(T,scene);await breathe()
 }
 restrictMirrors(T,D);filterPond(D);
 refineGlazing(T,scene);await progress(7,"绘制第一帧");light(.83);
 if(!offline||campusLight.stats.hdr)await displayView?.warm(scene,camera);
 if(D.deer?.matchLawn&&!D.deer.loaded){
   // Allow the visible preview pair to finish decoding, but an unavailable
   // optional animal file should never leave a visitor on the splash.
   await Promise.race([D.deer.ready,new Promise(done=>setTimeout(done,950))])
 }
 if(offline){pose([322,181,283],[28,1,-40]);draw(0)}
 await progress(8,"进入石溪大学");
 if(!offline){
    window.tileCount=partitionStatic(T,D.library.root,false);
    window.exteriorTiles=partitionStatic(T,scene,false,true);
    // A tighter second test for long mesh bounds. Keep the native sphere
    // test for moving canopies, skins, instances and displaced surfaces.
    const tested=new WeakMap();
    scene.updateMatrixWorld(true);
    scene.traverse(o=>{
      const geo=o.geometry;
      if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.frustumCulled||!geo.index||
        geo.index.count<27000||o.morphTargetInfluences||o.material.isShaderMaterial||
        o.material.displacementMap||/water|curled leaves|bird|canopy|feather|flock|wind|cast|people/i.test(o.name))return;
      geo.computeBoundingBox();const box=geo.boundingBox.clone().expandByScalar(2);
      tested.set(o,{box,world:new T.Box3(),matrix:new T.Matrix4().makeScale(0,0,0)})
    });
    const fittings=fittingLists(T,scene,D);
    const intersects=T.Frustum.prototype.intersectsObject;
    T.Frustum.prototype.intersectsObject=function(o){
      const fit=fittings.get(o);if(fit)return intersects.call(this,o)&&fit(this);
      if(!intersects.call(this,o))return false;
      const b=tested.get(o);if(!b)return true;
      if(!b.matrix.equals(o.matrixWorld)){
         b.world.copy(b.box).applyMatrix4(o.matrixWorld);b.matrix.copy(o.matrixWorld)
      }
      return this.intersectsBox(b.world)
    };
    startUI()
 }else window.ready=true
}
