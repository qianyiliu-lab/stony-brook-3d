function fountainSpray(T,group,flows,main,clock,dark,seed=13661){
 const tau=2*Math.PI,s=Math.sin,c=Math.cos,model=location.search.includes('model');
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),mix=(lo,hi)=>lo+(hi-lo)*next();
 const jetP=[],jetN=[],jetU=[],jetI=[],jetC=[],base=[],velocity=[],size=[];
 let extraSeed=seed^0x597e21da;
 const more=()=>((extraSeed=Math.imul(extraSeed,1664525)+1013904223>>>0)/4294967296);
 // Each nozzle has a separate time of flight. Shot elevation and end
 // elevation are local to its stonework. Positive y is upward.
 for(const f of flows){
   let {x,y,z,dx,dz,dy=0,height:H,width:w,kind,rate,scatter=1}=f;
   const T0=Math.sqrt(2*H/9.81),length=T0+Math.sqrt(2*Math.max(.001,H-dy)/9.81);
   const stem=kind===0,side=kind===1,bubble=kind===2,fall=kind===3;
   const n=stem?(main?2:2):side?1:bubble?1:0;
   for(let k=0;k<n;k++){
     const o=jetP.length/3,segments=stem?86:78,N=stem?13:10;
     const h=H*(stem?mix(.284,.746):mix(.977,1.018)),r=w*(k===0?1:mix(.37,.84));
     const sp=side?.0014:stem?.243:.18,beta=tau*k/n;
     const rx=c(beta)*sp*next(),rz=s(beta)*sp*next();
     const basis=new T.Vector3(),E=new T.Vector3(),G=new T.Vector3();
     for(let i=0;i<=segments;i++){
       const a=i/segments*(stem?.417:side?.448:.58);
       const b=a*length,jetLift=a*(1.-a)*4.;
       const u=x+dx*a+rx*a+.0056*Math.sin(43*a+k);
       const v=z+dz*a+rz*a+.0034*Math.cos(47*a+k);
       const Y=y+jetLift*h+a*dy;
       basis.set(dx+rx,4*h*(1.-2.*a)+dy,dz+rz).normalize();
       E.set(0,0,1);if(Math.abs(basis.z)>.894)E.set(1,0,0);
       E.cross(basis).normalize();G.crossVectors(basis,E).normalize();
       for(let j=0;j<=N;j++){
         const b=tau*j/N,ct=c(b),st=s(b);
         const thinning=1.-.906*Math.pow(i/segments,2.56);
         const R=r*(.754+.373*next())*thinning*(stem?.83+.69*a:.92+.32*a);
         const X=ct*E.x+st*G.x,Z=ct*E.z+st*G.z,V=ct*E.y+st*G.y;
         const l=mix(.71,1.04);
         const mass=main&&stem&&!model?.931-.363*i/segments:1.;
         jetP.push((u+X*R)*mass,Y+V*R,(v+Z*R)*mass);jetN.push(X,V,Z);
         jetU.push(i/segments,j/N);jetC.push(.74*l,.89*l,.976*l);
         let idx=o+i*(N+1)+j;
         if(i&&j)jetI.push(idx-N-2,idx-N-1,idx,idx-N-2,idx,idx-1);
       }
     }
   }
   // A narrow core disintegrates into sheets and a few windborne spatters.
   // Retrace the launch-time velocity in the shader. No CPU-side point upload.

   for(let j=0;j<rate;j++){
     const a=next()*tau,g=next();
     const radius=w*Math.sqrt(next()),fine=g>.94,wide=g>.79;
     let H2=H*mix(side?.95:stem?.38:.18,side?1.045:1.13);
     if(stem)H2*=1.-.54*Math.pow(next(),2.);
     const vx=Math.sqrt(2*9.81*H2),dt=vx/9.81+Math.sqrt(2*Math.max(.001,H2-dy)/9.81);
     const d=next()**1.95*scatter*(wide?1.28:.74),dir=next()*tau;
     const sx=x+radius*c(a),sz=z+radius*s(a);
     const vxz=(dx+d*c(dir))/dt,vzz=(dz+d*s(dir))/dt;
     const dia=w*(fine?mix(.47,1.49):mix(.052,.213))*(side?2.78:1);
     base.push(sx,y,sz,next());
     velocity.push(vxz,vx,vzz,dt);
     const wet=stem?1:side?2:fall?4:3;
     const rs=Math.min(fine?.076:.0137,Math.max(dia,.00138));
     size.push(rs,fine?mix(.011,.055):mix(.24,.877),next(),wet);
     if(!model&&!fine&&(stem||side||fall)&&more()<(side?.224:stem?.468:.43)){
        // Wider, fine droplets and secondary splashes are sampled separately
        // from the parent stream so their highlights never translate together.
        const A=tau*more(),s=side?.05:fall?.093:.518;
        const age=more(),w=more();
        base.push(sx,y,sz,age);
        const factor=.945+.105*more();
        const q=vx*factor;
        const span=q/9.81+Math.sqrt(2*Math.max(.0001,q*q/19.62-dy)/9.81);
        velocity.push((vxz*dt+s*Math.cos(A)*w)/span,q,(vzz*dt+s*Math.sin(A)*w)/span,span);
        size.push(rs*(.472+more()*.17),.279+.317*more(),more(),wet);
     }
   }
 }
 if(jetP.length){
   const geo=new T.BufferGeometry();
   for(let [n,a,d] of [['position',jetP,3],['normal',jetN,3],['color',jetC,3],['uv',jetU,2]])geo.setAttribute(n,new T.Float32BufferAttribute(a,d));
   geo.setIndex(jetI);geo.computeBoundingSphere();
   const liquid=new T.MeshStandardMaterial({roughness:.109,metalness:.085,vertexColors:true,transparent:true,opacity:model?.71:.92,depthWrite:false,side:T.DoubleSide});
   liquid.name='Fountain • pressurized streams';
   if(!model)liquid.onBeforeCompile=sh=>{
     sh.uniforms.plumeTime=clock;sh.uniforms.sprayNight=dark;
     sh.vertexShader='uniform float plumeTime; varying vec2 streamUV;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 streamUV=uv;
 float a=uv.x*88.34-plumeTime*76.;
 float b=uv.x*28.53-plumeTime*26.41;
 transformed+=normal*(.0012+.0086*uv.x)*(sin(a)+.67*cos(a*1.71)+.79*sin(b+uv.y*6.283));
 float clock=uv.x*.592-plumeTime;
 float d=min(1.,uv.x*7.);
 float offset=(.114+uv.x)*(.0024+.0113*(1.-smoothstep(.3,1.13,length(position.xz))))*d*d;
 transformed.x+=offset*(sin(23.1*clock)+1.31*cos(11.4*clock+position.y));
 transformed.z+=offset*(cos(31.1*clock)+1.51*sin(7.29*clock+position.x*2.7));
 transformed+=normal*(d*.0019)*sin(69.55*clock+cos(uv.y*12.56));
 `);
     sh.fragmentShader='uniform float plumeTime,sprayNight; varying vec2 streamUV;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 float a=streamUV.x*158.8-plumeTime*152.;
 float f=cos(a+.37*sin(a*.37)+cos(6.283*streamUV.y)*2.);
 float rim=1.-abs(dot(normalize(vViewPosition),normal));
 diffuseColor.a*= (.29+.524*rim+.277*f)*(1.-smoothstep(.23,.977,streamUV.x));
 outgoingLight=mix(outgoingLight*(.745+.46*f)+vec3(.48,.58,.63)*(.243+.87*rim*rim),vec3(.97,.67,.39),sprayNight*.65);
 #include <opaque_fragment>`);
   };
   const jet=new T.Mesh(geo,liquid);jet.name=liquid.name;jet.renderOrder=14;
   jet.castShadow=false;jet.receiveShadow=true;group.add(jet);
 }
 if(!base.length)return null;
 if(model)return freezeSpray(T,group,base,velocity,size);
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geo.setIndex([0,1,2,0,2,3]);geo.instanceCount=base.length/4;
 for(const [k,arr] of [['launch',base],['initial',velocity],['shape',size]])geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(arr),4));
 geo.boundingSphere=new T.Sphere(new T.Vector3(main?0:0,1.7,0),5.4);
 if(flows.some(f=>f.x>18))geo.boundingSphere=new T.Sphere(new T.Vector3(60,-1.6,0),32.);
 const v=`
 attribute vec4 launch;
 attribute vec4 initial;
 attribute vec4 shape;
 uniform float plumeTime;
 varying vec4 spec;
 varying vec2 ellipse;
 void main(){
   float age=fract(launch.w+plumeTime/initial.w);
   float t=age*initial.w;
   vec3 p=launch.xyz+initial.xyz*t;
   p.y-=4.905*t*t;
   float gust=.049+.026*sin(2.68*plumeTime+.91*launch.x)+.018*cos(.81*plumeTime+shape.z*3.7);
   p.x+=gust*t*t;
   p.z+=.033*sin(plumeTime*2.17+t*.43)*t*t;
   vec4 eye=modelViewMatrix*vec4(p,1.);
   vec3 speed=mat3(modelViewMatrix)*(initial.xyz+vec3(.12*t,-9.81*t,0.));
   float blur=clamp(length(speed.xy)*.00392,.00059,.0236);
   vec2 tangent=normalize(speed.xy+vec2(.00007));
   vec2 across=vec2(tangent.y,-tangent.x);
   float size=shape.x*(shape.w==1.?.798:shape.w==2.?.93:1.14)*(.484+.461*smoothstep(.05,.46,age))*(.96+.091*sin(47.*t+shape.z));
   float rn=max(size,.000592*abs(eye.z));
   eye.xy+=position.x*across*rn+position.y*tangent*(rn+blur);
   gl_Position=projectionMatrix*eye;
   ellipse=position.xy;
   float fall=shape.w>=3.?1.:smoothstep(.019,.183,age);
   float soften=1.-smoothstep(.91,1.,age);
   float sparkle=sin(37.43*t+shape.z*67.+sin(t*8.13)*3.);
   float coverage=pow(rn/(rn+blur),.262);
   spec=vec4(shape.y*fall*soften*size/rn*coverage*(shape.w==2.?1.43:shape.w==1.?.948:1.11),shape.z,sparkle,shape.w);
 }`;
 const f=`
 varying vec4 spec;
 varying vec2 ellipse;
 uniform float sprayNight;
 void main(){
   float r=dot(ellipse,ellipse);
   if(r>1.)discard;
   float dew=pow(1.-smoothstep(.02,1.,r),1.52);
   float k=spec.z*.5+.5;
   float l=.131+.725*spec.y+.241*k+pow(k,11.)*5.73;
   float rim=smoothstep(.08,.63,r);
   float glint=pow(max(0.,1.-length(ellipse-vec2(.21,.31))),4.)*4.26;
   vec3 rgb=mix(vec3(.79,.872,.986)*l+glint*.81+rim*.193,vec3(.89,.625,.39)*l+glint*.3,sprayNight*.87);
   gl_FragColor=vec4(rgb,dew*spec.x*(.82+.14*rim));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{plumeTime:clock,sprayNight:dark},vertexShader:v,fragmentShader:f});
 const o=new T.Mesh(geo,mat);o.renderOrder=15;o.name='Spray • gravity and wind';
 group.add(o);return o;
}

function freezeSpray(T,group,base,velocity,size){
  // Binary glTF has no portable particle shader. Freeze a stratified
  // sample of this same plume at t=2 s. Local +Y is its flight direction.
  const p=[],normal=[],rgb=[],tri=[],uv=[];
  const long=new T.Vector3(),aside=new T.Vector3(),outward=new T.Vector3();
  for(let i=0;i<base.length;i+=12){
    const life=velocity[i+3],a=(base[i+3]+2/life)%1,t=a*life,vy=velocity[i+1];
    if(a<.043||a>.989||size[i+1]<.095)continue;
    const x=base[i]+velocity[i]*t+(.049+.026*Math.sin(5.36+.91*base[i])+.018*Math.cos(1.62+size[i+2]*3.7))*t*t;
    const y=base[i+1]+vy*t-4.905*t*t;
    const z=base[i+2]+velocity[i+2]*t+.033*Math.sin(4.34+t*.43)*t*t;
    const r=Math.min(.0101,.00146+size[i]*.823)*Math.min(1.15,.46+a*2.84);
    long.set(velocity[i]+.12*t,vy-9.81*t,velocity[i+2]);
    const len=r+.00226*long.length();
    long.normalize();
    aside.set(0,0,1);if(Math.abs(long.z)>.91)aside.set(1,0,0);
    aside.cross(long).normalize();outward.crossVectors(long,aside);
    const ix=p.length/3,shade=.52+.47*size[i+2];
    function v(n,d,lum,u,w){
       p.push(x+n.x*d,y+n.y*d,z+n.z*d);
       normal.push(n.x,n.y,n.z);
       rgb.push(.654*lum,.832*lum,.965*lum);
       uv.push(u,w);
    }
    v(long,len,shade,.5,1);v(long.negate(),len,.746*shade,.5,0);
    v(aside,r,shade,0,.5);v(outward,r,.95,.25,.5);
    v(aside.negate(),r,.837,.5,.5);v(outward.negate(),r,.87*shade,.75,.5);
    for(let j=0;j<4;j++){
       let a=ix+2+j,b=ix+2+(j+1)%4;
       tri.push(ix,a,b,ix+1,b,a);
    }
  }
  const g=new T.BufferGeometry();
  for(const [n,a,d]of [['position',p,3],['normal',normal,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,d));
  g.setIndex(tri);g.computeBoundingSphere();
  const m=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.487,roughness:.137,metalness:.034,emissive:0x4f6d76});
  m.name='Fountain • glTF droplet scattering';
  const obj=new T.Mesh(g,m);obj.name='Fountain • frozen spray';
  obj.userData={seconds:2,drops:p.length/18};obj.renderOrder=15;group.add(obj);
  return obj;
}
