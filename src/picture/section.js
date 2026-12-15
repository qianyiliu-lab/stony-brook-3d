// Section u=23 m through the stepped lawn. The gold trace uses the
// pre-LiDAR slabs, blue-white points are 1120 classified ground returns
// in a six metre swath, ivory describes the fitted centre line.
function profileGeometry(model,scale){
 const plane=new T.Group(),root=new T.Group();
 root.add(plane);
 const S=model.section,read=model.returns;
 // Render in an east-up-south local frame to retain sub-centimetre points.
 function shape(pos,vals=null){
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(vals)g.setAttribute('info',new T.Float32BufferAttribute(vals,3));
    return g
 }
 const U={progress:{value:0},gain:{value:0},radius:{value:scale}};
 let line=[],index=[],field=[],rows=[],N=48;
 for(let y=0;y<=N;y++){
    const u=23.-y*25./N;
    for(let j=0;j<S.length;j++){
       const [v,current,earlier]=S[j];
       const [x,z]=D.fromLawn(u,v);
       let ht=y?D.groundAt(x,z):current;
       const i=line.length/3;
       line.push(u-23.,ht,v);
       field.push(earlier,j/(S.length-1),1.-y/N);
       if(y&&j)index.push(i-S.length-1,i-1,i,i-S.length-1,i,i-S.length);
       if(y%3===0&&j){
         rows.push(...line.slice(-6))
       }
    }
 }
 const group=shape(line,field);group.setIndex(index);
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,toneMapped:false,
      vertexShader:`
         attribute vec3 info;
         varying vec3 pt,colorRef;
         varying float amount;
         uniform float progress;
         void main(){
            colorRef=info;pt=position;
            float a=smoothstep(info.y-.16,info.y+.16,progress);
            amount=a;
            pt.y=mix(info.x,position.y,a);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
         }`,
      fragmentShader:`
         varying vec3 pt,colorRef;varying float amount;
         uniform float gain;
         void main(){
           vec2 grid=pt.xz*.5;
           vec2 a=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.0001));
           vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
           float light=.312+.662*abs(dot(n,normalize(vec3(.226,.731,.424))));
           vec3 b=mix(vec3(.186,.078,.032),vec3(.014,.084,.121),amount)*light;
           float edge=1.-smoothstep(.0,1.33,min(a.x,a.y));
           b+=edge*mix(vec3(.19,.09,.041),vec3(.016,.108,.13),amount);
           b*=smoothstep(-.02,.976,colorRef.z)+.083;
           gl_FragColor=vec4(b*gain,1.);
         }`});
 plane.add(new T.Mesh(group,material));
 let ribbon=[],tags=[],tick=[],floor=[];
 for(let j=0;j<S.length;j++){
    let [v,current,earlier]=S[j];
    for(let i=0;i<2;i++){
      let a=j/(S.length-1);
      ribbon.push(.015,current,v);
      tags.push(earlier,a,i===0?-1:1);
      if(j){
          let [w,b,c]=S[j-1];
          if(i===0)floor.push(0,b,w,0,current,v,0,-7.173,v,0,b,w,0,-7.173,v,0,-7.173,w);
      }
    }
 }
 for(let i=-46;i<=25;i++){
     tick.push(.042,-7.173,i,.042,i%5===0?-6.67:-7.016,i);
     if(i%5===0)tick.push(-16.,-7.173,i,.042,-7.173,i)
 }
 for(let i=-7;i<=2;i++)tick.push(-.011,i,-46.1,-.011,i,25);
 const arr=[];for(let i=2;i<ribbon.length/3;i+=2)arr.push(i-2,i-1,i,i-1,i,i+1);
 const path=shape(ribbon,tags);path.setIndex(arr);
 function trace(prev=false){
    return new T.Mesh(path,new T.ShaderMaterial({toneMapped:false,depthTest:!prev,depthWrite:false,transparent:true,side:T.DoubleSide,uniforms:{...U,prior:{value:prev?1.:0.}},
       vertexShader:`
        attribute vec3 info;
        uniform float progress,prior;
        varying vec3 state;
        void main(){
           vec3 p=position;
           float f=smoothstep(info.y-.16,info.y+.16,progress);
           p.y=mix(info.x,p.y,f*(1.-prior))+info.z*(prior>.5?.019:.065);
           state=vec3(f,info.y,info.z);
           gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,fragmentShader:`
        uniform float prior,progress,gain;
        varying vec3 state;
        void main(){
           float front=exp(-34.*abs(state.y-progress));
           float scale=(1.-smoothstep(.53,1.,abs(state.z)))*gain;
           vec3 old=vec3(1.27,.397,.119);
           vec3 c=mix(old,vec3(1.27,1.139,.907),state.x)+vec3(1.604,1.11,.63)*front;
           if(prior>.5){
               c=old;
               scale*=step(.48,fract(state.y*104.))*.464;
           }
           gl_FragColor=vec4(c,scale);
        }`}));
 }
 let fresh=trace(),old=trace(true);fresh.renderOrder=16;old.renderOrder=9;
 plane.add(old,fresh);
 const ticks=new T.LineSegments(shape(tick),new T.LineBasicMaterial({color:0x537584,transparent:true,opacity:.26,toneMapped:false}));
 ticks.renderOrder=1;plane.add(ticks);
 const outline=[];
 for(const i of [0,1,2,3]){
    const [v,h]=S[i===0||i===3?0:S.length-1];
    if(i%2===0)outline.push(0,-7.173,v,0,h,v);
 }
 outline.push(0,-7.173,25,0,-7.173,-46.1);
 plane.add(new T.LineSegments(shape(outline),new T.LineBasicMaterial({color:0xcba574,toneMapped:false})));
 const hits=[],energy=[];
 let K=0;
 for(const [v,h,i] of read){
    hits.push(.05,h,v);
    energy.push(i/1900.,K++,(25.-v)/71.1);
 }
 const dots=new T.Points(shape(hits,energy),new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,transparent:true,
     vertexShader:`
        attribute vec3 info;
        varying float brightness;
        uniform float radius,progress;
        void main(){
            float q=1.-smoothstep(.06,.24,-progress+info.z);
            brightness=clamp((.432+.49*info.x)*(.286+q*.756),.0,1.15);
            gl_PointSize=clamp(radius*(3.924+info.x*.7),1.3,11.);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
     fragmentShader:`
        varying float brightness;
        uniform float gain;
        void main(){
           float alpha=1.-smoothstep(.26,.5,length(gl_PointCoord-.5));
           gl_FragColor=vec4(vec3(.117,.71,1.32)*brightness,alpha*.873*gain);
        }`}));
 dots.renderOrder=18;plane.add(dots);
 return {root,set:q=>{
   U.progress.value=q.profile;U.gain.value=q.gainProfile;
   ticks.material.opacity=.307*q.gainProfile
 }}
}
