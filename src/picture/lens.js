/*
 * A scene-referred film back, shared by horizontal and vertical crews.
 * Each shutter sample has its own camera matrix, time, focus ray, sun
 * direction and geometric shadows. No motion estimation or frame blending.
 */
function photography(data,unit){
 const [w,h]=unit.size,tall=h>w;
 const r=renderer;
 r.setPixelRatio(1);r.setSize(w,h,false);
 camera.aspect=w/h;
 const gl=r.getContext();
 if(!displayView||gl.isContextLost())throw Error('Half float target unavailable');
 let hazy=scene.fog;
 const n=data.dimension;
 const lut=new T.Data3DTexture(new Uint16Array(data.curve.buffer),n,n,n);
 lut.format=T.RGBAFormat;lut.type=T.HalfFloatType;
 lut.minFilter=lut.magFilter=T.LinearFilter;lut.generateMipmaps=false;lut.unpackAlignment=1;lut.needsUpdate=true;
 const screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1),deck=new T.Scene();
 const card=new T.PlaneGeometry(2,2);
 const sample=()=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
 const lightSample=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:!!data.las}),bank=[sample(),sample()];
 const opening=data.las?sample():null;
 let stage=null;
 function op(shader,uniforms){
    return new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms,
      vertexShader:'varying vec2 tc; void main(){ tc=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader:shader});
 }
 const gather=op(`
    varying vec2 tc;
    uniform sampler2D bright,prior,scan;
    uniform float weight,transition;
    void main(){
       vec3 c=texture2D(bright,tc).rgb;
       uvec3 e=floatBitsToUint(c)&uvec3(0x7f800000u);
       c=mix(c,vec3(.05,.075,.102),equal(e,uvec3(0x7f800000u)));
       c=clamp(c,vec3(0.),vec3(51.5));
       if(transition>-.99){
          float s=tc.x+.212*(tc.y-.5)+.037*cos(tc.x*11.+1.76*tc.y);
          float r=transition-s;
          vec3 base=texture2D(scan,tc).rgb;
          c=mix(base,c,smoothstep(-.12,.23,r));
          c+=vec3(1.,.53,.26)*(.281*exp(-31.*abs(r))+.841*exp(-433.*abs(r)));
       }
       if(weight<1.)c=mix(texture2D(prior,tc).rgb,c,weight);
       gl_FragColor=vec4(c,1.);
    }`,{prior:{value:null},scan:{value:opening?.texture||lightSample.texture},transition:{value:-2},bright:{value:lightSample.texture},weight:{value:1}});
 const emulsion=op(`
    precision highp sampler3D;
    uniform sampler2D plate;
    uniform sampler3D curve;
    uniform float maxIndex,exposure,nightfall,vignette,grain,tick,technical;
    uniform vec2 texel;
    varying vec2 tc;
    float noise(vec2 q){
       vec3 p=fract(q.xyx*vec3(.1031,.13787,.0932));
       p+=dot(p,p.zyx+19.19);
       return fract((p.x+p.y)*p.z);
    }
    vec3 displaySpace(vec3 x){
       vec3 s=log2(1.+1024.*clamp(x,vec3(0),vec3(63.999)))/16.;
       return texture(curve,(s*maxIndex+vec3(.5))/(maxIndex+1.)).rgb;
    }
    void main(){
       vec3 c=texture2D(plate,tc).rgb;
       float e=dot(tc-.5,tc-.5);
       vec3 halo=vec3(0.);
       if(technical<.5){
         // A low-intensity lens diffusion around the brightest windows.
         float phi=noise(gl_FragCoord.xy)*6.283185;
         for(int s=0;s<22;s++){
             float a=float(s)+.337;
             vec2 d=vec2(cos(phi),sin(phi))*texel*(a*.67+a*a*.095);
             vec3 f=texture2D(plate,tc+d).rgb;
             float l=dot(f,vec3(.2126,.7152,.0722));
             halo+=max(f-vec3(1.2),vec3(0.))*smoothstep(.7,2.5,l)/max(1.,l*.21);
             phi+=2.399963;
         }
       }
       vec3 lit=(c+halo*vec3(.0025,.0022,.00196)*(.89+.81*nightfall))*exposure;
       lit*=1.-vignette*smoothstep(.021,.539,e);
       vec3 d=displaySpace(lit);
       float b=noise(gl_FragCoord.xy+vec2(51.,141.)*tick);
       float a=noise(gl_FragCoord.yx*.938-vec2(93.,5.)*tick);
       vec3 v=d+(a+b-1.)*grain*(.36+.64*sin(3.14159*clamp(d.g,0.,1.)));
       gl_FragColor=vec4(clamp(v,vec3(0.),vec3(1.)),1.);
    }`,{curve:{value:lut},maxIndex:{value:n-1},plate:{value:null},nightfall:{value:0},exposure:{value:1},vignette:{value:.264},
        texel:{value:new T.Vector2(1/w,1/h)},grain:{value:.011},tick:{value:0},technical:{value:0}});
 const quad=new T.Mesh(card,gather);quad.frustumCulled=false;deck.add(quad);
 function screen(material,dst){
   quad.material=material;r.setRenderTarget(dst);r.render(deck,screenCam);
 }
 function sunDisk(direction,rad,ux,uy){
    const t=V().crossVectors(direction,V(0,1,0)).normalize(),b=V().crossVectors(t,direction);
    const q=direction.clone().addScaledVector(t,ux*rad).addScaledVector(b,uy*rad).normalize();
    sun.position.copy(sun.target.position).addScaledVector(q,1720);
 }
 function focus(q,jx,jy,lx,ly){
    const e=camera.projectionMatrix.elements;
    const fstop=q.stop||8,focusM=q.subject??hypot(...q.eye.map((v,j)=>v-q.at[j]));
    // At the focus plane every aperture position sees the same object.
    const focalLength=e[5]*(tall?.036:.02025)/2;
    const R=q.radius??(focalLength/(fstop*2));
    const dx=R*lx,dy=R*ly;
    camera.translateX(dx);camera.translateY(dy);
    e[8]+=2*jx/w-e[0]*dx/focusM;e[9]+=2*jy/h-e[5]*dy/focusM;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
 }
 function animate(t){
   D.rooms?.frame(camera,night,!land.visible);D.meadow?.(camera,t,land.visible);
   sky.position.copy(camera.position);lm.update(t,night);people?.update(t,night);
   air?.update(t,night);branches?.update(t);updateOptics?.(t);D.pond.material.map.offset.y=t*.017;
   D.venueFloor?.(camera,t)
 }
 function choose(q){
    scene.fog=hazy;light(q.sun);
    if(q.skyDir)skyU.sun.value.set(...q.skyDir).normalize();
    camera.position.set(...q.eye);camera.up.set(0,1,0);camera.lookAt(...q.at);
    if(q.bank)camera.rotateZ(q.bank);
    camera.fov=q.fov;camera.near=q.near||clamp((q.eye[1]-31)*.029,.123,5.23);
    camera.far=5600;camera.updateProjectionMatrix();
    shadows(...q.map);
    if(q.haze)hazy.density=q.haze;else hazy.density=.000615;
    if(q.hazeTint)hazy.color.lerp(C(q.hazeTint),.53);
    if(q.sunScale)sun.intensity*=q.sunScale;
    if(q.bounce)hemi.intensity*=q.bounce;
    displayView.config.strength.value=q.ao??1.14;
 }
 function sequence(n,k){
    if(n===1)return [0,0,0,0,0,0,0];
    // Conjugate pairs centre the footprint, aperture and exposure time.
    const i=Math.floor(k/2),sign=k%2?-1:1;
    if(k===n-1&&n%2)return [0,0,0,0,0,0,0];
    const frac=f=>f-Math.floor(f),p=(2*i+1)/n;
    const z=Math.sqrt(p),phi=i*2.399963+.531,theta=i*1.94161+.697;
    return [sign*(frac(.139+.754877666*i)-.5),sign*(frac(.723+.569840291*i)-.5),
            sign*z*cos(phi),sign*z*sin(phi),sign*Math.sqrt(1.-p)*cos(theta),
            sign*Math.sqrt(1.-p)*sin(theta),sign*p*.5]
 }
 const script=pictureMoves(tall,data);
 function frame(label,id,override=0){
   let meta=script.move(label,id),K=override||meta.samples||6,start=performance.now(),tri=0;
   const shutter=Array.from({length:K},(_,i)=>sequence(K,i)).sort((a,b)=>a[6]-b[6]);
   for(let k=0;k<K;k++){
     const [jx,jy,x,y,u,v,dt]=shutter[k];
     const f=id+dt*((meta.shutter??165)/360),q=script.move(label,f);
     gather.uniforms.transition.value=q.heliograph??-2;
     if(q.heliograph!==undefined){
       const p={...q,scene:'campus',mode:'campus',radius:undefined,stop:3.21,time:8.32+(78+f)/24,map:[84,-21,279],
                sun:1.034,haze:.000987,bounce:.921};
       choose(p);focus(p,jx,jy,x,y);script.activate(p,stage);stage=p.mode;animate(p.time);
       sunDisk(skyU.sun.value,.00468,u,v);
       r.shadowMap.needsUpdate=true;
       displayView.draw(scene,camera,night,opening,(k*.61803389)%1);
     }
     choose(q);focus(q,jx,jy,x,y);
     if(q.scene!=='technical')animate(q.time);
     script.activate(q,stage);stage=q.mode;
     sunDisk(skyU.sun.value,q.solar??.00468,u,v);
     r.shadowMap.needsUpdate=q.scene!=='technical';
     if(q.scene==='technical'){
        r.setRenderTarget(lightSample);r.render(scene,camera);
     }else{
        displayView.draw(scene,camera,night,lightSample,(k*.61803389)%1);
     }
     tri=r.info.render.triangles;
     gather.uniforms.weight.value=1/(k+1);gather.uniforms.prior.value=bank[1-k%2].texture;
     screen(gather,bank[k%2]);
   }
   const d=emulsion.uniforms;
   d.plate.value=bank[(K-1)%2].texture;d.exposure.value=2**(meta.gain??.08);
   d.grain.value=meta.noise??.009;d.vignette.value=meta.vignette??.275;
   d.tick.value=id;d.nightfall.value=night;d.technical.value=meta.scene==='technical'?1:0;
   screen(emulsion,null);
   if(gl.isContextLost())throw Error('WebGL context lost at '+label+' '+id);
   return {label,id,samples:K,drawMs:performance.now()-start,triangles:tri,meta};
 }
 return {frame,init:script.init,inventory:script.inventory};
}
