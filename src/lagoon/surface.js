// Staggered-time 2D wave equation, in metres. Sources are the current hull,
// intermittent feet and dipping bill; the precomputed edge band absorbs waves.
function makeWakeField(T,flock){
 const size=448,span=28,west=-89,south=325,m=size/span,dt=1/24;
 const lambda=(.677*m*dt)**2;
 const one=new Float32Array(size*size),two=new Float32Array(size*size),loss=new Float32Array(size*size);
 let current=one,older=two,last=-10000;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const k=Math.min(i,j,size-1-i,size-1-j);
   loss[j*size+i]=.968-.413*Math.max(0,1-k/21)**2
 }
 const texture=new T.DataTexture(one,size,size,T.RedFormat,T.FloatType);
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 const heel=new Float32Array(20*20);
 for(let z=0;z<20;z++)for(let x=0;x<20;x++){
   const q=((x-10)**2+(z-10)**2)*.73;
   heel[z*20+x]=Math.exp(-q)-.354*Math.exp(-q*.358);
 }
 function add(x,z,r,strength){
   const u=m*(x-west)-.5,v=m*(z-south)-.5;
   const inv=1/(m*r),k=4.2/inv;
   const i0=Math.max(1,Math.floor(u-k)),i1=Math.min(size-2,Math.ceil(u+k));
   const j0=Math.max(1,Math.floor(v-k)),j1=Math.min(size-2,Math.ceil(v+k));
   for(let j=j0;j<=j1;j++){
     let y=(j-v)*inv+10,dy=y%1,h=Math.floor(y)*20;
     for(let i=i0;i<=i1;i++){
       const X=(i-u)*inv+10,dx=X%1,l=Math.floor(X)+h;
       let p=heel[l]+dx*(heel[l+1]-heel[l]),q=heel[l+20]+dx*(heel[l+21]-heel[l+20]);
       current[j*size+i]+=strength*(p+dy*(q-p))
     }
   }
 }
 function step(t){
   let a=current,b=older;
   for(let j=1;j<size-1;j++)for(let k=j*size+1;k<(j+1)*size-1;k++){
     let h=a[k],lap=a[k-1]+a[k+1]+a[k-size]+a[k+size]-4*h;
     b[k]=h*.9992+loss[k]*(h-b[k]+lambda*lap);
   }
   older=a;current=b;
   for(let i=0;i<7;i++){
     const e=flock.entries[i],p=e.poseAt(t);
     const x=p.x,z=p.z,dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),big=e.big;
     const w=big?.174:.108,d=big?.373:.202;
     let amp=.00048+.00054*Math.min(p.speed,1);
     add(x+d*.71*dx,z+d*.71*dz,w,-amp);
     add(x-.47*d*dx,z-.47*d*dz,.82*w,amp*.62);
     const flap=Math.sin(t*(4.5+i*.31)+i*4.3);
     for(let wing=-1;wing<=1;wing+=2){
       let cx=x+dz*wing*w,cz=z-dx*wing*w;
       add(cx,cz,.76*w,amp*.32);
       add(cx-.89*d*dx,cz-.89*d*dz,.071,amp*(.6+.68*wing*flap));
     }
     if(p.drink>.62)add(x+1.64*d*dx,z+1.64*d*dz,.087,.00175*p.drink*Math.sin(18.35*t));
   }
 }
 function tick(t){
   const end=Math.floor(t*24+.00005);
   if(end<last||end-last>36){
     one.fill(0);two.fill(0);last=end-54;
   }
   if(last===end)return;
   while(last<end)step(++last*dt);
   texture.image.data=current;texture.needsUpdate=true;
 }
 return {tick,texture,get data(){return current},size,span,west,south,dt};
}

// Reflection across a horizontal plane. Work in homogeneous coordinates and
// clip the reflected world to the correct side of the physical water surface.
function makeWaterMirror(T,scene,renderer){
 const matrix=new T.Matrix4(),reflected=new T.PerspectiveCamera(),eye=new T.Vector3(),target=new T.Vector3();
 const plane=new T.Plane(),clip=new T.Vector4(),v=new T.Vector4(),upp=new T.Vector3(0,1,0);
 const tex=new T.WebGLRenderTarget(1280,720,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false});
 tex.texture.name='Mirror • live incidence';tex.texture.minFilter=T.LinearFilter;
 const sheets=new Set();
 function capture(cam,h,hide){
   cam.updateMatrixWorld();eye.copy(cam.position);
   if(eye.y<=h+.008)return false;
   cam.getWorldDirection(target);target.add(eye);
   reflected.copy(cam);reflected.zoom=cam.zoom*.73;reflected.updateProjectionMatrix();reflected.position.y=h*2-eye.y;target.y=h*2-target.y;
   reflected.up.set(0,1,0).applyQuaternion(cam.quaternion);reflected.up.y*=-1;
   reflected.lookAt(target);reflected.updateMatrixWorld();
   plane.set(upp,-h+.019).applyMatrix4(reflected.matrixWorldInverse);
   const n=plane.normal;clip.set(n.x,n.y,n.z,plane.constant);
   const proj=reflected.projectionMatrix,ar=proj.elements;
   v.set(Math.sign(n.x),Math.sign(n.y),1,1).applyMatrix4(reflected.projectionMatrixInverse);
   clip.multiplyScalar(2/clip.dot(v));ar[2]=clip.x;ar[6]=clip.y;ar[10]=clip.z+1.-.00002;ar[14]=clip.w;
   reflected.projectionMatrixInverse.copy(proj).invert();
   matrix.multiplyMatrices(proj,reflected.matrixWorldInverse);
   const last=renderer.getRenderTarget(),shadows=renderer.shadowMap.needsUpdate;
   hide=[...new Set([...hide,...sheets])];
   const states=hide.map(o=>o.visible);for(let o of hide)o.visible=false;
   sky.position.copy(reflected.position);renderer.shadowMap.needsUpdate=false;
   const shape=cam.aspect,dims=renderer.getDrawingBufferSize(new T.Vector2());
   const w=Math.min(offline?1740:1160,Math.floor(dims.x*.85)),hh=Math.min(1552,Math.round(w/shape));
   if(w!==tex.width||hh!==tex.height)tex.setSize(w,hh);
   try{
     renderer.setRenderTarget(tex);renderer.clear();renderer.render(scene,reflected);
   }finally{
     renderer.setRenderTarget(last);renderer.shadowMap.needsUpdate=shadows;
     sky.position.copy(eye);hide.forEach((o,i)=>o.visible=states[i]);
   }
   return true
 }
 return {matrix,tex:tex.texture,capture,sheets};
}

function buildRoth(T,parent,D,flock,mirror){
 const field=makeWakeField(T,flock),outline=D.water[2],elevation=D.siteSurvey.pond;
 const vs=[],id=[],uv=[],colors=[];
 const cuts=location.search.includes('model')||matchMedia('(pointer:coarse)').matches;
 // Preserve the measured outline. Allocate more vertices in the two bends
 // where the birds congregate and leave farther reaches at background density.
 const rows=cuts?446:996,cols=cuts?117:239;
 for(let i=0;i<=rows;i++){
   const z=cuts?310.83+(416.45-310.83)*i/rows:
       i<84?310.83+12.17*i/84:
       i<584?323.+32.*(i-84)/500:
       i<720?355.+33.*(i-584)/136:
       i<948?388.+18.*(i-720)/228:406.+10.45*(i-948)/48;
   let X=Infinity,W=-Infinity;
   for(let j=1;j<outline.length;j++){
     const [x0,z0]=outline[j-1],[x1,z1]=outline[j];
     if((z0>z)===(z1>z))continue;
     const x=x0+(x1-x0)*(z-z0)/(z1-z0);
     X=Math.min(X,x);W=Math.max(W,x);
   }
   X-=.11;W+=.11;
   for(let j=0;j<=cols;j++){
     const x=X+(W-X)*j/cols;
     const near=Math.min(x-X,W-x,416.5-z,z-310.8);
     const deep=Math.min(1,Math.max(0,near*.71));
     const root=.051*Math.sin(x*.98+z*.51)+.045*Math.cos(z*1.981-x*.62);
     const damp=.5+.5*Math.cos(z*1.78+x*.64);
     const y=elevation+(Math.sin(x*2.28+z*1.12)*.0071+Math.cos(x*3.21-z*2.97)*.0049)*deep;
     vs.push(x,y,z);uv.push(x/9,z/9);
     colors.push((.091+root*.082)*(.77+.23*deep),(.111+root*.087)*(.78+.22*deep),(.056+root*.032)*(.7+.30*deep));
     const k=vs.length/3-1;
     if(i&&j)id.push(k-cols-2,k-1,k-cols-1,k-1,k,k-cols-1)
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(id);geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.218,metalness:.034,side:T.DoubleSide});
 mat.name='Roth • olive water';
 const surface=new T.Mesh(geo,mat);surface.receiveShadow=true;surface.castShadow=false;surface.name='Roth • rippled meniscus';parent.add(surface);mirror.sheets.add(surface);
 const sources=flock.entries.map(e=>new T.Vector4());
 const metrics=flock.entries.map(e=>new T.Vector3(e.size*(e.big?1.422:1.),0.,0.));
 const uniforms={
  waveField:{value:field.texture},solar:{value:skyU.sun.value},waveTime:{value:0},
  livePond:{value:0},lagoonDark:{value:0},birdAt:{value:sources},hullAt:{value:metrics},pondView:{value:mirror.tex},pondMat:{value:mirror.matrix}
 };
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec3 loft;uniform float waveTime; uniform sampler2D waveField; uniform vec4 birdAt['+sources.length+'];uniform vec3 hullAt['+sources.length+'];\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 coords=(position.xz-vec2(-89.,325.))/28.;
      float margin=max(abs(coords.x-.5),abs(coords.y-.5));
      float wake=(1.-smoothstep(.446,.49,margin))*texture2D(waveField,clamp(coords,0.,1.)).r;
      transformed.y+=.0049*sin(position.x*1.73+position.z*.97-waveTime*3.59)+.00321*cos(position.z*2.11-position.x*.81-waveTime*3.873)+1.31*wake;
      // Lift the mesh at each displaced shoulder. This is followed by a
      // finer normal field for waves below the vertex spacing.
      for(int i=0;i<${sources.length};i++){
        vec2 delta=position.xz-birdAt[i].xy;
        float d=dot(delta,delta);
        if(d>.65)continue;
        float size=hullAt[i].x, speed=length(birdAt[i].zw)+.0001;
        vec2 dir=birdAt[i].zw/speed;
        float aft=-dot(delta,dir)/size;
        float lat=dot(delta,vec2(dir.y,-dir.x))/size;
        float radius=length(vec2(1.753*lat,aft+.018));
        float q=(radius-.246)*14.27;
        float thrust=.0041+.00852*min(1.,speed*1.77);
        float crest=exp(-q*q)*(1.-smoothstep(-.131,.168,aft));
        transformed.y+=size*thrust*crest;
      }
      loft=transformed;
   `);
   s.fragmentShader=`
    uniform float waveTime,livePond,lagoonDark;uniform vec3 solar;
    uniform sampler2D waveField,pondView;uniform mat4 pondMat;
    uniform vec4 birdAt[${sources.length}];uniform vec3 hullAt[${sources.length}];varying vec3 loft;
    vec2 wavelet(vec2 d,vec2 p,float offset,float slope,float time){
      float k=length(d),fade=1.-smoothstep(1.6,5.4,length(fwidth(p))*k);
      return d/k*(slope*fade*cos(dot(p,d)-time*sqrt(k*9.81)*.823+offset));
    }
    float dep(vec2 uv){return texture2D(waveField,uv).r;}
   `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
    vec2 wp=loft.xz,luv=(wp-vec2(-89.,325.))/28.;
    float clockW=waveTime;
    vec2 gradient=wavelet(vec2(1.73,.97),wp,.32,.014,clockW)+wavelet(vec2(-.81,2.11),wp,.25,.01,clockW)
      +wavelet(vec2(3.72,1.49),wp,1.51,.016,clockW)+wavelet(vec2(3.21,-2.97),wp,.9,.018,clockW)
      +wavelet(vec2(8.64,2.58),wp,3.53,.012,clockW)+wavelet(vec2(12.76,5.97),wp,3.13,.015,clockW)
      +wavelet(vec2(16.55,-8.16),wp,1.52,.011,clockW)+wavelet(vec2(-6.65,24.18),wp,5.52,.012,clockW)
      +wavelet(vec2(32.86,19.75),wp,2.83,.011,clockW)+wavelet(vec2(-9.37,54.04),wp,1.8,.009,clockW)
      +wavelet(vec2(96.11,67.6),wp,4.4,.0062,clockW);
    const vec2 off=vec2(.0022321429,0.);
    if(all(lessThan(abs(luv-.5),vec2(.497)))){
       vec2 flow=vec2(dep(luv+off)-dep(luv-off),dep(luv+off.yx)-dep(luv-off.yx))*8.;
       gradient+=flow*1.84;
    }
    float birdShadow=0.,bubble=0.,agitation=0.;
    for(int i=0;i<${sources.length};i++){
       vec4 bird=birdAt[i];
       vec2 delta=wp-bird.xy;
       float d=dot(delta,delta);
       if(d>12.)continue;
       float speed=length(bird.zw)+.0001;
       vec2 dir=bird.zw/speed;
       float aft=-dot(delta,dir);
       float side=dot(delta,vec2(dir.y,-dir.x));
       float r=length(vec2(aft*.61,side));
       vec2 ortho=vec2(dir.y,-dir.x);
       float size=hullAt[i].x,stroke=hullAt[i].y,dip=hullAt[i].z;
       float a=aft/size,l=side/size,lat=abs(l);
       float pressure=length(vec2(1.753*l,a+.018));
       float radial=length(vec2(1.53*l,a-.027));
       float shade=exp(-radial*radial*29.);
       birdShadow+=shade;
       float bow=1.-smoothstep(-.131,.168,a);
       vec2 ridge=(ortho*(l*3.073)-dir*(a+.018))/max(.002,pressure);
       float edge=pressure-.246;
       float thrust=min(1.,speed*1.77);
       float forward=exp(-406.*edge*edge);
       float irreg=cos(117.7*edge+16.13*l-9.7*clockW+.6*stroke);
       gradient+=ridge*((.058+.08*thrust)*forward*bow*(-40.5*edge+.644*irreg));
       float bowR=pressure-.316+.007*sin(82.*l+clockW*7.);
       gradient+=ridge*(.046+.04*thrust)*cos(bowR*71.+.51*irreg)*exp(-121.*bowR*bowR)*bow;
       // A Kelvin envelope and asynchronous leg impulses. Avoid a rigid V
       // by allowing the shorter wave packets to run along its edge.
       float bank=lat-.337*a-.12;
       float heel=stroke*sign(l)*.7;
       float trail=exp(-abs(a)*.91)*smoothstep(-.179,.104,a)*(.14+.86*thrust);
       float phase=48.11*bank+2.45*a-1.626*clockW+float(i)+heel;
       float fs=sin(phase)*.185+.047*cos(phase*2.21-3.48*clockW);
       vec2 tangent=dir*.337+sign(l)*ortho;
       float ribbon=exp(-bank*bank*41./(.47+max(a,.0)));
       gradient+=tangent*fs*ribbon*trail;
       float wash=exp(-22.*lat*lat-1.4*abs(a))*smoothstep(.08,.28,a);
       gradient+=dir*(.093*cos(a*52.+4.67*clockW+2.71*l)+.05*sin(106.*a+12.1*clockW+heel))*wash;
       gradient+=delta/max(.01,r)*.043*cos((r-.12*size)*89.-waveTime*7.)*exp(-r*4.3);
       float hullChop=exp(-abs(radial-.184)*8.);
       agitation+=.57*hullChop+.45*ribbon*trail+.79*forward*bow+.44*wash;
       bubble+=exp(-abs(bank)*51.+.65*(irreg-1.))*trail*.57+.17*forward*bow;
       if(dip>.12){
         vec2 probe=delta/size-dir*(.272-.022*dip);
         float spread=length(probe);
         gradient+=probe/max(.001,spread)*.174*dip*cos(82.*spread-17.8*clockW)*exp(-spread*5.);
       }
    }
    // Wind ripples soften at grazing angles. Short waves survive close
    // ups only where their wavelength is resolved by the fragment grid.
    vec2 breeze=wp+.036*cos(wp.yx*vec2(2.31,3.52)+vec2(1.61,-1.36)*clockW);
    float wind=.79+.17*sin(wp.x*1.201+wp.y*2.61-clockW*1.144)+.084*cos(dot(wp,vec2(6.65,-1.49))-clockW);
    gradient=gradient*wind*1.045+wind*(
       wavelet(vec2(128.23,-26.96),breeze,1.91,.012,clockW)+
       wavelet(vec2(214.34,116.26),breeze,3.263,.009,clockW)+
       wavelet(vec2(70.61,245.2),breeze,4.623,.0077,clockW)+
       wavelet(vec2(-310.29,145.22),breeze,1.651,.0061,clockW));
    agitation=min(agitation,1.24);
    gradient+=agitation*(wavelet(vec2(298.61,-33.31),breeze,2.46,.044,clockW)+
        wavelet(vec2(-122.37,184.5),breeze,2.82,.033,clockW)+
        wavelet(vec2(87.4,151.83),breeze,1.84,.062,clockW)+
        wavelet(vec2(38.62,-91.24),breeze,4.72,.056,clockW));
    gradient/=1.+1.298*length(gradient);
    vec3 seaNormal=normalize(vec3(-gradient.x,1.,-gradient.y));
    normal=normalize(mat3(viewMatrix)*seaNormal);
   `).replace('#include <opaque_fragment>',`
     vec3 sight=normalize(cameraPosition-loft),bounceRay=reflect(-sight,seaNormal);
     float glancing=clamp(dot(sight,seaNormal),0.,1.);
     float reflectance=.021+.979*pow(1.-glancing,5.);
     float closeFade=clamp(length(vViewPosition)*.11,.44,1.);
     vec4 projection=pondMat*vec4(loft+vec3(gradient.x,.0,gradient.y)*.34*closeFade,1.);
     vec2 projected=projection.xy/max(projection.w,.001)*.5+.5;
     vec2 sh=(mat3(viewMatrix)*vec3(gradient.x,0.,gradient.y)).xy;
     projected+=vec2(sh.x*.291,sh.y*.247+.694*dot(gradient,sight.xz))*max(closeFade,.653+.28*agitation);
     float valid=(1.-smoothstep(.437,.497,max(abs(projected.x-.5),abs(projected.y-.5))))*livePond;
     vec3 reflected=texture2D(pondView,clamp(projected,vec2(.002),vec2(.998))).rgb;
     vec3 fallback=mix(vec3(.062,.098,.108),vec3(.44,.59,.73),max(.0,bounceRay.y))*(1.-.86*lagoonDark);
     reflected=mix(fallback,reflected,valid);
     float pin=pow(clamp(dot(bounceRay,solar),0.,1.),1050.);
     // The soft fill lights the woods and brick but is not a second sun.
     // Keep the sky reflection and sub-surface scatter separate. Otherwise
     // the BRDF adds a continuous second highlight down the entire pond.
     vec3 waterDiffuse=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
     vec3 scatter=waterDiffuse*vec3(.41,.655,.606)*(.67+.33*glancing);
     outgoingLight=mix(scatter,reflected*vec3(.914,.951,.983),.081+.902*reflectance);
     outgoingLight+=vec3(1.,.83,.61)*pin*2.977*(1.-lagoonDark);
     outgoingLight*=max(.463,1.-birdShadow*.594);
     outgoingLight+=min(.07,bubble*.066)*(1.-lagoonDark);
     #include <opaque_fragment>
   `);
 };
 function update(t){
   const eye=camera.position;
   const d=Math.hypot(eye.x+69,Math.max(0,Math.abs(eye.z-364)-48),eye.y-elevation);
   surface.visible=D.pond.visible;
   uniforms.waveTime.value=t;uniforms.lagoonDark.value=night;
   if(!surface.visible||d>151){
     uniforms.livePond.value=0;return false;
   }
   if(d<67)field.tick(t);
   for(let i=0;i<sources.length;i++){
     const a=flock.entries[i].info;
     sources[i].set(a.x,a.z,a.dx,a.dz);
     metrics[i].y=a.morph[3]-.5;metrics[i].z=a.drink;
   }
   let seen=mirror.capture(camera,elevation,[surface,D.pond]);
   uniforms.livePond.value=seen?Math.max(0,Math.min(1,(151-d)*.021)):0;
   return seen
 }
 return {surface,field,uniforms,update}
}
