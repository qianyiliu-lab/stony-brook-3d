// Secondary oblique render for terrazzo and coated wood. Domain and refresh
// are tied to the current room, so the rest of the campus pays no draw cost.
if(!location.search.includes('model')){
 let mirror,prev=null,turn=-1;
 const layers=[{mat:quarry,y:floor0+.001,blur:1.117,base:.097},{mat:deckwood,y:stageFloor,blur:2.039,base:.061}];
 const exclude=meshes.filter(m=>layers.some(k=>k.mat===m.material));
 for(let layer of layers){
   const m=layer.mat,before=m.onBeforeCompile,key=m.customProgramCacheKey();
   let u=layer.uniforms={polishTex:{value:null},polishMat:{value:new T.Matrix4()},polishLive:{value:0},polishEnergy:{value:layer.base},polishRadius:{value:layer.blur}};
   m.onBeforeCompile=function(shader,r){
     before.call(m,shader,r);
     Object.assign(shader.uniforms,u);
     shader.vertexShader='varying vec3 polishPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       polishPoint=(modelMatrix*vec4(transformed,1.)).xyz;
     `);
     shader.fragmentShader='uniform mat4 polishMat; uniform sampler2D polishTex; uniform float polishLive, polishEnergy, polishRadius; varying vec3 polishPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       if(polishLive>.001){
          vec4 pr=polishMat*vec4(polishPoint,1.);
          vec2 q=pr.xy/max(.0001,pr.w)*.5+.5;
          vec3 nearNormal=inverseTransformDirection(normal,viewMatrix);
          float facing=max(0.,dot(normalize(cameraPosition-polishPoint),nearNormal));
          float dist=max(.1,length(cameraPosition-polishPoint));
          vec2 shift=vec2(nearNormal.x,.78*nearNormal.z)*vec2(.04,.069);
          float valid=(1.-smoothstep(.455,.498,max(abs(q.x-.5),abs(q.y-.5))))*smoothstep(.65,.99,nearNormal.y);
          float lod=polishRadius+.77*roughnessFactor+.63*log2(1.+.12*dist);
          vec3 image=texture2DLodEXT(polishTex,q+shift,lod).rgb;
          float fresnel=polishEnergy+.78*pow(1.-facing,4.);
          outgoingLight=mix(outgoingLight,image*vec3(.857,.84,.804),valid*polishLive*fresnel*(1.-.65*roughnessFactor));
       }
       #include <opaque_fragment>
     `.replaceAll('texture2DLodEXT','textureLod'));
   };
   m.customProgramCacheKey=()=>key+'|polished floor';
   m.needsUpdate=true;
 }
 D.venueFloor=(camera,t)=>{
    for(let layer of layers)layer.uniforms.polishLive.value=0;
    if(!root.visible)return;
    let [u,v]=D.rooms.registry.get('theatre').local(camera.position.x,camera.position.z);
    const deck=v< -79.44&&v>-110,foyer=v>=-64.829&&v<-51.3;
    if(!deck&&!foyer||abs(u-Um)>14.06||camera.position.y>4.81||camera.position.y<floor0+.102)return;
    const layer=layers[deck?1:0],d=layer.uniforms;
    if(!mirror){
       mirror=makeWaterMirror(T,scene,renderer);
       mirror.tex.minFilter=T.LinearMipmapLinearFilter;mirror.tex.generateMipmaps=true;
       mirror.tex.name='Staller • floor return'
    }
    const now=offline?t:performance.now()*.001;
    const w=camera.position.x,z=camera.position.z;
    const key=[w.toFixed(4),camera.position.y.toFixed(4),z.toFixed(4),camera.quaternion.toArray().map(s=>s.toFixed(4)).join(),camera.fov,camera.aspect,night].join();
    if(prev!==key||offline||now-turn>.143){
       const enabled=mirror.capture(camera,layer.y,exclude);
       if(!enabled)return;
       prev=key;turn=now
    }
    d.polishTex.value=mirror.tex;d.polishMat.value=mirror.matrix;d.polishLive.value=1;
 }
}