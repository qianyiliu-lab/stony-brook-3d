function worksOfWater(T,D){
 const model=location.search.includes('model'),PI=Math.PI,tau=PI*2,c=Math.cos,s=Math.sin;
 let seed=9709,mirror=null;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),range=(a,b)=>a+(b-a)*rnd();
 const clock={value:0},dark={value:0},waters=[],sprays=[];
 const F=new Fabric(T,null),stone=F.surface('Weir • split granite',{roughness:.83});
 const stoneWet=F.surface('Weir • running granite',{roughness:.103,metalness:.06,side:T.DoubleSide});
 const wetSkin=F.surface('Fountain • rain on granite',{roughness:.155,metalness:.054});
 const drain=F.surface('Fountain • chased bronze',{roughness:.33,metalness:.661});
 const spray=(g,nozzles,main,sd)=>{const o=fountainSpray(T,g,nozzles,main,clock,dark,sd);if(o)sprays.push(o)};
 // Surface grain in millimetres. Perturb the individual mineral inclusions
 // across octaves on a torus, keeping both tiling and integrated UVs intact.
 const n=512,p=new Float32Array(n*n),g=new Float32Array(n*n),raster=new Uint8Array(n*n*4),nor=new Uint8Array(n*n*4);
 for(let j=0;j<n*n;j++)p[j]=rnd();
 function sum(x,z,k){
   let i=(x>>k)&511,l=(z>>k)&511;
   return p[i+(l<<9)];
 }
 for(let j=0;j<n*n;j++){
   let x=j%n,y=j>>>9,i=4*j,t=p[j],k=sum(x,y,1),spot=sum(x,y,2),r=spot*.37+k*.46+t*.17;
   let h=1.-(r<.228?.54:r>.79?.007:.094+Math.abs(t)*.116);
   const quartz=(spot>.663?.027:0.)-(t<.07?.116:0.);
   h=Math.min(.994,Math.max(.19,h+quartz));
   raster[i]=h*255;raster[i+1]=(h-.039*k)*255;raster[i+2]=(h-.041*t)*255;raster[i+3]=255;
   g[j]=.36*t+.52*k+.12*spot-(r<.18?.44:0.);
 }
 for(let j=0;j<n*n;j++){
   let x=j%n,y=j>>>9,i=4*j;
   const a=g[j]-g[y*n+(x+1)%n],b=g[j]-g[((y+1)%n)*n+x];
   const l=127/Math.hypot(a,b,1);nor[i]=128+a*l;nor[i+1]=128+b*l;nor[i+2]=128+l;nor[i+3]=255
 }
 function grain(data,col){
   const v=document.createElement('canvas');v.width=v.height=n;
   const ctx=v.getContext('2d'),im=ctx.createImageData(n,n);im.data.set(data);ctx.putImageData(im,0,0);
   const tex=new T.CanvasTexture(v);tex.wrapS=tex.wrapT=T.RepeatWrapping;
   tex.name='Grain • '+(col?'quartz':'rake');tex.anisotropy=8;
   if(col)tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 const grains=grain(raster,true),normals=grain(nor,false);
 for(let m of [stone,stoneWet,wetSkin]){m.map=grains;m.normalMap=normals;m.normalScale.setScalar(m===stone?.90:.52)}
 function addSheet(obj,kind,x,y,z,extent=1,heading=0,source=0){
   if(!obj.geometry.boundingSphere)obj.geometry.computeBoundingSphere();
   waters.push({obj,kind,x,y,z,extent,heading,source,blend:{value:0}});
   obj.castShadow=false;obj.receiveShadow=true;
 }
 function install(ref){
   if(model)return;mirror=ref;const V=new T.Vector3();
   for(let obj of D.wangPools||[]){
     obj.updateWorldMatrix(true,false);obj.geometry.computeBoundingSphere();V.copy(obj.geometry.boundingSphere.center).applyMatrix4(obj.matrixWorld);
     addSheet(obj,2,V.x,V.y,V.z,obj.geometry.boundingSphere.radius);
   }
   for(const row of waters){
     const {obj,kind,x,y,z,extent,heading,source,blend}=row;
     ref.sheets.add(obj);
     // Distinct uniforms per level, single cached program. They share the
     // reflected camera only if their free surfaces have matching elevation.
     const m=obj.material=obj.material.clone(),kindArg=new T.Vector4(kind,y,heading,source);
     m.customProgramCacheKey=()=>'Water • ripple film 6';
     m.onBeforeCompile=sh=>{
       Object.assign(sh.uniforms,{jetT:clock,jetDark:dark,jetView:{value:ref.tex},jetVP:{value:ref.matrix},jetKind:{value:kindArg},jetBlend:blend,jetCenter:{value:new T.Vector2(x,z)}});
       sh.vertexShader='varying vec3 poolXYZ; uniform vec4 jetKind; uniform float jetT; uniform vec2 jetCenter;\n'+sh.vertexShader.replace('#include <project_vertex>',`
 if(jetKind.x>2.5&&jetKind.x<3.5){
    vec2 dir=vec2(cos(jetKind.z),sin(jetKind.z));
    vec2 planar=(modelMatrix*vec4(transformed,1.)).xz-jetCenter;
    float d=dot(planar,dir)+jetKind.w;
    float v=dot(planar,dir.yx*vec2(-1.,1.));
    float m=max(0.,1.-abs(d-.044)*4.);
    float q=sin(19.58*d+31.7*v-17.15*jetT)+.75*cos(37.2*d-22.6*v-22.91*jetT);
    transformed.y+=m*(.026+.0094*q)+.00173*cos(d*14.88+v*9.63-13.625*jetT);
 }
 poolXYZ=(modelMatrix*vec4(transformed,1.)).xyz;
 #include <project_vertex>`);
       sh.fragmentShader=`
 varying vec3 poolXYZ;
 uniform float jetT,jetDark,jetBlend;
 uniform vec2 jetCenter;
 uniform mat4 jetVP;
 uniform sampler2D jetView;
 uniform vec4 jetKind;
 float hashFlows(vec2 p){
    vec3 x=fract(vec3(p.x,p.y,p.x)*vec3(.19893,.176989,.237887));
    x+=dot(x,x.yzx+19.181);
    return fract((x.x+x.y)*x.z);
 }
 float fb(vec2 p){
   vec2 q=floor(p),r=fract(p);r=r*r*(3.-2.*r);
   return mix(mix(hashFlows(q),hashFlows(q+vec2(1,0)),r.x),
              mix(hashFlows(q+vec2(0,1)),hashFlows(q+vec2(1,1)),r.x),r.y);
 }

 vec2 ripples(vec2 q,float t){
   vec2 f=vec2(0.);
   f+=vec2(.62,.78)*cos(q.x*9.721+q.y*12.072-t*4.1);
   f+=vec2(-.337,.73)*sin(-q.x*13.42+q.y*29.42-t*6.12);
   f+=vec2(.524,.308)*cos(q.x*41.329+q.y*23.14-t*8.31+f.x*.67);
   f+=vec2(-.38,.116)*cos(-q.x*76.147+q.y*23.02-t*9.89+f.y*1.27);
   return f;
 }
 `+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 float grade=jetKind.x;
 float phase=jetT;
 vec2 grid=poolXYZ.xz-jetCenter;
 vec2 dw=vec2(cos(jetKind.z),sin(jetKind.z));
 float depth=length(grid);
 vec2 rr=grid/max(.0001,depth);
 float u=dot(grid,dw)+jetKind.w, v=dot(grid,dw.yx*vec2(-1.,1.));
 float power=grade<.5?.026:grade<1.5?.027:grade<2.5?.0071:grade<3.5?.019:.053;
 vec2 wave=ripples(grid*.96,phase);
 vec2 a=wave;
 float foam=0.;float whiteLum=1.;float foot=0.;
 if(grade<1.5){
    wave+=.84*rr*cos(depth*21.-phase*9.+.74*a.x)+.29*rr*cos(depth*33.-phase*11.2);
    wave*=.48+exp(-depth*.81);
    foam=pow(max(0.,.54+.25*wave.y+.17*wave.x),3.)*exp(-depth*1.47);
 }else if(grade>2.5){
    float d=u-.014*sin(34.1*v)-.0093*sin(86.1*v)-.0059*cos(164.59*v);
    float wash=exp(-max(0.,d)*3.32)*smoothstep(-.098,.021,d);
    float head=exp(-pow(abs(d-.049)/.089,2.));
    wave+=dw*cos(25.336*d-phase*15.767+.493*a.y)*(.31+wash*1.173);
    wave+=dw.yx*vec2(-1.,1.)*.31*sin(d*38.-phase*17.3+v*17.);
    wave+=.614*wash*ripples(vec2(d,v)*2.78,phase*2.6);
    if(abs(d)<.98){
       vec2 p=vec2(v,d-.431*phase);
       float eddy=fb(p*5.91+vec2(0.,.38*phase));
       p+=.138*vec2(eddy-.5,fb(p*6.207+.51)-.5);
       float group=fb(17.07*p);
       float fizz=fb(102.47*p);
       float sub=fb(239.31*p);
       float bubble=.61*group+.531*fizz+.32*eddy+.247*sub;
       float lace=smoothstep(1.232,1.847,bubble+wash*.826);
       float mottled=fb(vec2(p.x*26.677,p.y*9.));
       foam=smoothstep(-.127,-.008,d)*clamp(.329*wash+.863*lace+.137*head-.121*fizz,0.,1.);
       whiteLum=.116+.169*sub+.142*fizz+.586*pow(.767*fizz+.511*mottled,2.4);
       foot=clamp(.492*wash+.48*head,0.,1.);
       wave+=vec2(group-.5,fizz-.5)*(head*2.42+wash);
    }
    if(grade>3.5){wave+=.43*ripples(vec2(u-poolXYZ.y*3.,v),phase*2.);foam=foam*.36+.078*a.x*a.x;}
 }
 float attenuation=1.-smoothstep(18.,91.,length(vViewPosition));
 wave*=power*attenuation;
 if(grade>2.5)wave*=.916+1.545*foot;
 vec3 turbulence=(viewMatrix*vec4(wave.x,0.,wave.y,0.)).xyz;
 normal=normalize(normal+turbulence);
 `).replace('#include <opaque_fragment>',`
 float slope=1.-max(0.,dot(normal,normalize(vViewPosition)));
 float fres=.026+.974*pow(slope,4.7);
 vec4 px=jetVP*vec4(poolXYZ,1.);
 vec2 pos=.5+.5*px.xy/max(.001,px.w)+wave*.165;
 vec3 ref=texture2D(jetView,clamp(pos,.001,.999)).rgb;
 vec2 edge=min(pos,1.-pos);
 float valid=smoothstep(0.,.04,min(edge.x,edge.y))*step(.0,px.w);
 float caustic=pow(max(0.,1.-abs(a.x+a.y*.636)*1.31),7.);
 float variegation=.74+.31*sin(grid.x*4.12+grid.y*3.91+.64*wave.x)+.16*a.x;
 vec3 sparkle=vec3(.165,.139,.09)*caustic*variegation*attenuation;
 if(grade<.5){
    outgoingLight+=sparkle*.41;
    fres*=.54*(1.-.718*smoothstep(2.1,4.12,depth));
 }else{
    outgoingLight=outgoingLight*(.886+.093*variegation)+sparkle;
    fres=clamp(.124+fres*1.07,0.,.963);
    if(grade>2.5)fres*=.835;
 }
 if(grade>2.5)fres*=1.-.84*foot;
 outgoingLight=mix(outgoingLight,ref*vec3(.94,.977,1.),jetBlend*valid*fres);
 outgoingLight=mix(outgoingLight,vec3(.98,1.067,1.159)*whiteLum*(1.-.85*jetDark),clamp(foam,0.,.918));
 #include <opaque_fragment>`);
     };
     m.needsUpdate=true;
   }
 }
 function bowl(root,main){
   const basin=new Fabric(T,root),y0=main?.214:.214;
   let nozzles=[];
   function graniteBed(){
     // The 2024 LiDAR profile rises 0.52 m from hub to rim.
     const count=26,inner=.696,outer=4.521,rows=(outer-inner)/count;
     const elev=r=>.211+.02576*r*r;
     const b=basin.part(wetSkin);
     const stoneColors=[0x988972,0x948774,0xa38b76,0x826f59,0x817762,0x795f51,0x968779,0x9f876b];
     const wetScale=new T.Color();
     for(let j=0;j<count;j++){
       const center=inner+rows*(j+.5),n=Math.round(tau*center/.209);
       const a0=rnd()*.32;
       for(let i=0;i<n;i++){
         const a=a0+i*tau/n,half=.5*tau/n-range(.0033,.0071)/center;
         const dz=range(-.0054,.0068),angle=range(-.0082,.0082);
         const tint=new T.Color(stoneColors[Math.floor(rnd()*8)]);
         const dry=Math.min(1,Math.max(0,(center-2.24+.201*c(a*7)+.06*s(a*26))/1.91));
         tint.lerp(wetScale.setHex(0xe4d3b9),.736*dry).multiplyScalar(range(.809,1.351));
         const spread=.5+.30*s(8.054*a+12.*center)+.2*c(14.65*a-4.52*center);
         tint.multiplyScalar(.845+.269*spread);
         const ds=.5*rows-range(.0027,.0059);
         const index=b.p.length/3;
         for(let h=0;h<3;h++){
           const d=h===2?.014:h===1?.002:0;
           for(let [r,t] of [[1,1], [1,-1],[-1,-1],[-1,1]]){
             const A=a+t*(half-d/center);
             const R=center+r*(ds-d);
             const co=c(A),si=s(A),Y=elev(R)+dz+angle*t+(h===2?0:h===1?-.009:-.061);
             const k=h===2?-.226*center/4.52:r*(h===1?.437:.706);
             const nx=k*co-(h===2?0:t*(h===1?.437:.706))*si,nz=k*si+(h===2?0:t*(h===1?.437:.706))*co;
             basin.pt(b,R*co,Y,R*si,nx,Math.sqrt(Math.max(0.,1.-nx*nx-nz*nz)),nz,tint,R*co/.794,R*si/.794,h===0?.26:h===1?.69:1.);
           }
           if(h)for(let w=0;w<4;w++){
             const u=index+h*4+w,v=index+h*4+(w+1)%4;
             b.i.push(u-4,v-4,v,u-4,v,u);
           }
         }
         let q=index+8;b.i.push(q,q+1,q+2,q,q+2,q+3);
       }
     }
     // Recessed grout. The slotted radial grate has an open conical crown.
     for(let i=0;i<26;i++){
       const r=.691+i*rows,rr=r+rows+.0002;
       basin.rod(stoneWet,0x39332a,[0,elev(r)-.021,0],[0,elev(rr)-.021,0],r,rr,112,false);
     }
     basin.rod(drain,0x151312,[0,.115,0],[0,.21,0],.736,.711,110);
     for(let i=0;i<80;i++){
       const a=i*tau/80;
       const P=(r,y)=>[c(a)*r,y,s(a)*r];
       for(let [R,Y,U,Z] of [[.72,.222,.46,.318],[.46,.318,.239,.375]]){
         basin.rod(drain,i%4?0x574b3d:0x887360,P(R,Y),P(U,Z),.014,.013,6,false);
       }
     }
     for(let [r,y] of [[.717,.225],[.476,.318],[.235,.378]])for(let j=0;j<78;j++){
       const P=k=>[c(k*tau/78)*r,y,s(k*tau/78)*r];
       basin.rod(drain,0x716458,P(j),P(j+1),.016,.016,6,false);
     }
   }
   if(main){
     graniteBed();
     for(let i=0;i<4;i++){
       const a=PI*.5*i+.151,l=2.69,x=c(a),z=s(a),h=.211+.02576*l*l;
       basin.rod(drain,0x2b2521,[l*x,h-.054,l*z],[l*x,h+.014,l*z],.111,.12,23);
       basin.rod(drain,0xa88754,[l*x,h+.003,l*z],[(l-.017)*x,h+.071,(l-.017)*z],.049,.040,18);
       basin.rod(drain,0x5d4c31,[(l-.017)*x,h+.066,(l-.017)*z],[(l-.017)*x,h+.078,(l-.017)*z],.045,.044,24);
       for(let nozzle=-2;nozzle<=2;nozzle++){
          const lateral=nozzle*.0146;
          const u=x*(l-.017)-z*lateral,v=z*(l-.017)+x*lateral;
          basin.rod(drain,0xc29966,[u,h+.072,v],[u,h+.082,v],.0069,.0066,10);
          nozzles.push({x:u,y:h+.081,z:v,dx:-x*1.92-z*lateral*1.295,dz:-z*1.92+x*lateral*1.295,dy:-.25,
            height:1.966+.135*Math.cos(i*2.06)-.034*Math.abs(nozzle),width:.0076,kind:1,rate:596,scatter:.112});
       }
     }
     for(let i=0;i<8;i++){
       const a=i*tau/8;
       nozzles.push({x:c(a)*.084,y:.381,z:s(a)*.084,dx:.58*c(a),dz:.58*s(a),dy:-.157,height:range(2.97,3.57),width:.043,kind:0,rate:2170,scatter:1.22});
     }
     nozzles.push({x:0,y:.399,z:0,dx:.21,dz:.02,dy:-.183,height:3.82,width:.073,kind:0,rate:2997,scatter:1.82});
   }else{
     const water=basin.surface('Wang • plaza fountain pool',{roughness:.092,metalness:.117});
     const obj=new T.Mesh(new T.CircleGeometry(4.881,123),water);obj.name=water.name;obj.rotation.x=-PI*.5;
     water.vertexColors=false;water.color.setHex(0x536457);obj.position.y=.226;root.add(obj);
     addSheet(obj,1,root.position.x,root.position.y+.226,root.position.z,4.8);
     for(let j=0;j<12;j++){
       const a=tau*j/12;
       nozzles.push({x:c(a)*.438,y:.212,z:s(a)*.438,dx:c(a)*1.07,dz:s(a)*1.07,dy:0,height:range(1.53,2.08),width:.036,kind:0,rate:1130,scatter:.73});
     }
     nozzles.push({x:0,y:.197,z:0,dx:.16,dz:.106,height:3.426,width:.062,kind:0,rate:3121,scatter:.945});
   }
   for(let j=0;j<152;j++){
     const a=rnd()*tau,r=range(.47,main?1.601:1.954),h=main?.225+.026*r*r:.226;
     nozzles.push({x:r*c(a),y:h,z:r*s(a),dx:range(-.2,.23),dz:range(-.2,.2),dy:0,height:range(.028,.181),width:.038,kind:3,rate:29,scatter:.23});
   }
   for(let obj of basin.flush())if(obj.material===wetSkin)addSheet(obj,0,root.position.x,root.position.y+.294,root.position.z,4.5);
   spray(root,nozzles,main,main?92323:6721);
 }
 function brook(g,lamp){
   cascadeWorks(T,D,{g,lamp,stone,stoneWet,drain,addSheet,spray,range,clock,dark});
 }
 function update(t,n){
   clock.value=t;dark.value=n;if(D.wangJetClock)D.wangJetClock.value=t;if(!mirror)return;
   const pt=camera.position;let active=null,min=Infinity;
   const interior=D.rooms?.at(pt.x,pt.z,pt.y-1.66);
   if(interior&&interior.id!=='wang') {for(let row of waters)row.blend.value=0;return}
   for(let row of waters){
     row.blend.value=0;
     const dist=Math.hypot(pt.x-row.x,pt.z-row.z,(pt.y-row.y)*1.22);
     const score=Math.max(0.,dist-row.extent)+.21*dist;
     if(score<min&&pt.y>row.y+.027&&row.obj.visible&&row.obj.parent.visible){active=row;min=score}
   }
   if(!active||min>99)return;
   let success=mirror.capture(camera,active.y,[]);
   if(success)for(let row of waters)row.blend.value=Math.min(1,(99-min)*.037)*Math.max(0.,1.-Math.abs(active.y-row.y)*.54);
 }
 return {install,update,bowl,brook,stone,stoneWet,waters,sprays};
}
