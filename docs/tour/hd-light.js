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
 lightState=p;let w=Math.min(p,1),n=night=clamp(p-1,0,1);
 let tint=(a,b,c)=>C(a).lerp(C(b),w).lerp(C(c),n);
 skyU.top.value.copy(tint(0x5386bf,0x5881a2,0x142444));skyU.low.value.copy(tint(0xd8e8ef,0xf5ddc7,0x836477));skyU.warm.value=(.12+w*.85)*(1-n);skyU.night.value=n;
 scene.fog.color.copy(tint(0xb6d4eb,0xe0d2c3,0x596984));
 sun.color.copy(tint(0xfff2dd,0xffca8e,0xff8954));sun.intensity=(3.25+w*.94)*(1-n*.988);
 hemi.color.copy(tint(0xe0eeff,0xcddfff,0x779ce8));hemi.groundColor.copy(tint(0xdec9ae,0xeac4a9,0x584853));
 hemi.intensity=(1.86-.055*w)*(1-.48*n);soft.intensity=.29*(1-n);
 renderer.toneMappingExposure=1.025+n*.145;
 for(let m of glows)m.emissiveIntensity=.032+w*.096+n*(m.name.includes("Washi")?.72:1.69);
 opticsSuite?.update(n);opal.emissiveIntensity=.16+n*2.6;
 skyU.sun.value.set(-.77,1.25-.92*w-.26*n,.61).normalize();renderer.shadowMap.needsUpdate=true
}
let cache="";
function shadows(x,z,width){
 let key=[x,z,width,lightState].join();if(cache==key)return;cache=key;
 let cam=sun.shadow.camera;
 Object.assign(cam,{left:-width,right:width,top:width,bottom:-width});
 cam.near=Math.max(5,1720-width-95);cam.far=1720+width+120;cam.updateProjectionMatrix();sun.shadow.bias=-.000052;sun.shadow.normalBias=Math.min(.41,.011+width*.000302);
 sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).addScaledVector(skyU.sun.value,1720);
 renderer.shadowMap.needsUpdate=true
}
function pose(from,target,fov=45,wide=0){
 camera.position.set(...from);camera.lookAt(...target);camera.fov=fov;camera.near=clamp((from[1]-31)*.029,.19,3.63);camera.updateProjectionMatrix();
 let span=wide||clamp(hypot(from[0]-target[0],from[1]-target[1],from[2]-target[2])*1.3,85,1100);
 shadows(Math.round(target[0]/25)*25,Math.round(target[2]/25)*25,Math.ceil(span/50)*50)
}
let displayView=null,verge=null;
function draw(t){
 D.rooms?.frame(camera,night,!land.visible);D.meadow?.(camera,t,land.visible);
 sky.position.copy(camera.position);lm.update(t,night);people?.update(t,night);air?.update(t,night);branches?.update(t);updateOptics?.(t);D.pond.material.map.offset.y=t*.017;
 D.venueFloor?.(camera,t);verge?.(camera,t,night);
 if(camera.position.y<42)renderer.shadowMap.needsUpdate=true;
 if(displayView)displayView.draw(scene,camera,night);
 else renderer.render(scene,camera)
}
async function restoreDisplay(){
 renderer.setRenderTarget(null);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 if(displayView){
   displayView.dispose();
   displayView=makeDisplay(T,renderer,matchMedia('(pointer:coarse)').matches)
 }
 await opticsSuite?.restore?.();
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
async function init(){
 const progress=async(n,s)=>{
    globalThis.timing?.(n);
    const el=document.getElementById('status');if(!el||offline)return;
    el.textContent=campusLanguage.t(s);el.dataset.step=s;document.querySelector('#splash progress').value=n;
    await new Promise(ok=>requestAnimationFrame(ok))
 };
 await progress(1,'铺设地形与道路');
 let [tex,plan]=await Promise.all([D.atlas,D.survey].map(v=>new T.TextureLoader().loadAsync(v)));tex.colorSpace=plan.colorSpace=T.SRGBColorSpace;tex.anisotropy=plan.anisotropy=8;
 terrain(tex,plan);construct();features();streets();canopy();roofDetails();flush();
 await progress(2,"搭建地标、剧院与阅览室");
 D.meadow=addMeadow(T,land,D);
 lm=addLandmarks(T,civic,D);D.shrubs=addCampusShrubs(T,civic,D);addStadium(T,civic,D);
 addStallerPass(T,detail,D);
 glows.push(addFacades(T,detail,D).glass);
 if(typeof addSAC==='function')addSAC(T,detail,D);
 if(typeof addTheatre==="function")addTheatre(T,detail,D);
 if(typeof addMelville==="function")addMelville(T,detail,D);
 await progress(3,"载入乔木与湖岸植被");
 pondMargins(T,land,D);
 branches=addCanopies(flora);await branches?.ready;
 await progress(4,"绑定人物与水鸟动作");
 if(typeof addPeople==='function')people=addPeople(T,street,D);
 await people?.ready;
 enrichPeople(T,D,scene,people);
 if(typeof addAtmosphere==="function")air=addAtmosphere(T,flora,D);updateOptics=await optics();build.visible=false;light(.83);
 await window.finishData;
 await progress(5,"加载石材、砖墙与玻璃");
 if(typeof upgradeSurfaces==='function')await upgradeSurfaces(T,land,civic,D);
 verge=enrichLandscape(T,D,scene);
 await progress(6,"计算天光与立面反射");
 if(!location.search.includes('plain')&&!location.search.includes('model'))displayView=makeDisplay(T,renderer,matchMedia('(pointer:coarse)').matches);
 D.rooms?.reserve(scene);
 opticsSuite=await initDaylight();globalThis.timing?.('materials');await D.galleryReflections?.();refineGlazing(T,scene);await progress(7,"绘制第一帧");light(.83);pose([322,181,283],[28,1,-40]);draw(0);
 console.log('Scene',renderer.info.render.calls,renderer.info.render.triangles);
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
    const intersects=T.Frustum.prototype.intersectsObject;
    T.Frustum.prototype.intersectsObject=function(o){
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
