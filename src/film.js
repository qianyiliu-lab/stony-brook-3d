// Courts of Light • 24 bars, 96 BPM • render scene layers from the reconstruction
const finalFrame=document.createElement('canvas'),ctx=finalFrame.getContext('2d',{alpha:false});
let W,H,portrait,cloud,fx,camfx,post,rt;
let clay=new T.MeshStandardMaterial({color:0xded6c5,roughness:.83,side:T.DoubleSide});
let baseMat=blocks.children.map(o=>o.material);
let lastPhase=-1,blackBg=C(0x081b27),normalFog=scene.fog;
const lerp3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),sat=x=>clamp(x,0,1),smooth=x=>sat(x)**2*(3-2*sat(x));
function filmInit(vertical=false,scale=1,uhd=false){
 const factor=uhd?2:1;
 W=finalFrame.width=vertical?1080:1920*factor;H=finalFrame.height=vertical?1920:1080*factor;portrait=vertical;
 let w=Math.round(W*scale),h=Math.round(H*scale);
 renderer.setSize(w,h,false);camera.aspect=W/H;camera.updateProjectionMatrix();
 let loc=new Float32Array(window.pts.buffer),geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(loc,3));let color=new Float32Array(loc.length);
 for(let i=0;i<loc.length;i+=3){let h=loc[i+1],v=sat((h+7)/29);color[i]=.115+.25*v+.61*v**2;color[i+1]=.37+.5*v;color[i+2]=.51+v*.36-v**4*.54}
 geom.setAttribute('color',new T.BufferAttribute(color,3));cloud=new T.Points(geom,new T.PointsMaterial({vertexColors:true,size:1.66*scale*factor,sizeAttenuation:false,toneMapped:false,fog:false}));scene.add(cloud);
 rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)});
 fx=new T.Scene();camfx=new T.OrthographicCamera(-1,1,1,-1,0,1);
 post=new T.ShaderMaterial({uniforms:{rgb:{value:rt.texture},zBuf:{value:rt.depthTexture},pix:{value:new T.Vector2(1/w,1/h)},nf:{value:new T.Vector2(.19,5500)},time:{value:0},focus:{value:new T.Vector2(0,0)},enable:{value:1},dusk:{value:0}},vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 uniform sampler2D rgb,zBuf; uniform vec2 pix,nf,focus;uniform float time,enable,dusk;
 varying vec2 tc;
 float depth(vec2 p){return nf.x*nf.y/(nf.y-texture2D(zBuf,p).r*(nf.y-nf.x));}
 float occ(float d,float a,float r){float v=d-a;return smoothstep(.02*r,.28*r,v)*(1.-smoothstep(.28*r,2.2*r,v));}
 void main(){
 vec3 col=texture2D(rgb,tc).rgb;
 if(enable>.5){
 float d=depth(tc);float ao=0.;vec3 sum=vec3(0.);
 float phi=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 for(int i=0;i<12;i++){
 float t=float(i)+.55;
 vec2 dir=vec2(cos(t*2.4+phi),sin(t*2.4+phi));float r=t*clamp(180./max(.01,d),.8,2.4);
 float nearD=depth(tc+dir*r*pix),farD=depth(tc-dir*r*pix);float radius=max(.11,d*r*.0017);
 ao+=occ(d,nearD,radius)*(.35+.65*smoothstep(-.58,.0,(d-farD)/radius));
 vec3 c=texture2D(rgb,tc+pix*dir*t*t*.26).rgb;
 sum+=max(min(c,vec3(4.))-vec3(.87),vec3(0.));
 }
 col*=1.-min(.45,ao*.065);
 col+=sum*(.019+.022*dusk);
 if(focus.y>.1){
 float radius=clamp(abs(d-focus.x)/(d+.001)*focus.y,0.,22.);
 if(radius>1.){
 vec3 blur=vec3(0.); float total=0.;
 for(int j=0;j<38;j++){
 float i=float(j)+.5;
 vec2 p=tc+pix*vec2(cos(i*2.39996),sin(i*2.39996))*sqrt(i/38.)*radius;
 float d2=depth(p); float wt=.02+.98*smoothstep(.4,1.,abs(d2-focus.x)/(d2+.001)*focus.y/max(1.,radius));
 vec3 rgb2=texture2D(rgb,p).rgb;
 blur+=min(vec3(5.),rgb2)*wt;total+=wt;
 }
 col=mix(col,blur/total,.9*smoothstep(1.,3.,radius));
 }}
 col=col*vec3(1.015,.994,.976)+vec3(.005,.009,.014);
 col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),.083);
 
 }
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 float vignette=smoothstep(.21,.76,length(tc-.5));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+time*47.,vec2(.06711,.00583))));
 gl_FragColor.rgb=clamp((gl_FragColor.rgb-.5)*1.042+.492,0.,1.)*(1.-.21*vignette)+.012*(grain-.5);
 }`});
 fx.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
}
function stage(mode,k){
 let map=mode===1,laser=mode===2,raw=mode===3,tech=map||laser;
 cloud.visible=laser;land.visible=!laser;sky.visible=!tech;scene.background=tech?blackBg:null;scene.fog=tech?null:normalFog;
 build.visible=raw;blocks.visible=!tech;
 detail.visible=mode>3;flora.visible=street.visible=mode>=5;civic.visible=mode>=4;
 if(raw){let u=.052+.948*smooth(k*1.47);blocks.scale.y=build.scale.y=u}
 else blocks.scale.y=build.scale.y=1;
 if(laser)cloud.geometry.setDrawRange(0,Math.floor(2000000*(.11+.89*smooth(k*1.9))));
 if(mode!==lastPhase){
  blocks.children.forEach((o,i)=>o.material=raw?clay:baseMat[i]);D.land.material=map?D.surveyMaterial:D.earth;
  D.pond.visible=!map;post.uniforms.enable.value=tech?0:1;renderer.shadowMap.needsUpdate=true;
  lastPhase=mode
 }
 if(raw)renderer.shadowMap.needsUpdate=true;
}
