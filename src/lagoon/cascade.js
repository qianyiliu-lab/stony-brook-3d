function cascadeWorks(T,D,kit){
 const {g,lamp,stone,stoneWet,drain,addSheet,spray,range,clock,dark}=kit;
 const b=new Fabric(T,g),B=b.block.bind(b),s=D.siteSurvey,grade=D.brookGrade,tau=2*Math.PI;
 const rail=b.surface('Cascade walk • brushed steel',{roughness:.26,metalness:.72});
 const border=b.surface('Terracotta • paver soldier course',{roughness:.84});
 const darkBed=b.surface('Cascade walk • cobbled stream bed',{roughness:.735});
 const wet=b.surface('Spill • drawn nappe',{metalness:.098,roughness:.092,side:T.DoubleSide});
 const points=[],sheet=[],bc=[0x915643,0x965949,0x814536,0x874d3c,0x754234,0x9a6151,0x895849],palette=[0xcac4bb,0xe3ded0,0xbebab1,0xd8d1c6,0xc2b8ac,0xbdb4a9,0xcdc6bd];
 const choose=a=>a[Math.min(a.length-1,range(0,a.length)|0)],ang=D.brookAngle;
 // The walks and the cascades share the same centreline and set of risers
 // but the basins are intentionally level between weirs.
 const straight=new Set(s.brookStairs.map(([i])=>i));
 function makeSetts(){
   const n=1024,cv=document.createElement('canvas');cv.width=cv.height=n;
   const h=cv.getContext('2d');h.fillStyle='#817a70';h.fillRect(0,0,n,n);h.scale(n/6.22,n/6.22);
   const width=6.22/26,rad=width/1.5,dy=6.22/22;
   for(let i=-1;i<28;i++)for(let j=-1;j<24;j++){
     h.beginPath();let y=dy*(j+(i%2)*.5);
     for(let k=0;k<6;k++){
       const t=k*tau/6;h.lineTo(i*width+rad*.974*Math.cos(t),y+dy*.561*Math.sin(t));
     }
     h.closePath();let q=range(174,197)|0;h.fillStyle='rgb('+q+','+(q-2)+','+(q-4)+')';h.fill();
     h.strokeStyle='rgba(232,230,225,.58)';h.lineWidth=.0045;h.stroke()
   }
   const tex=new T.CanvasTexture(cv);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
 }
 const paving=b.surface('Walk • hex-set granite',{map:makeSetts(),roughness:.78});
 function path(U,W,v1,v2,delta=0){
   const y=grade(U)+delta,h=grade(W)+delta;
   // Back the two outside edges with a skirt down to the lower terrain.
   const sub=(s,h,z)=>[s,h-.55,z];
   const up=(s,h,z)=>[s,h,z];
   if(v1< -5) b.quad(stone,up(U,y,v1),up(W,h,v1),sub(W,h,v1),sub(U,y,v1),0x9b9286,1);
   if(v2>5) b.quad(stone,up(W,h,v2),up(U,y,v2),sub(U,y,v2),sub(W,h,v2),0x9b9286,1);
   b.quad(paving,[U,y,v1],[U,y,v2],[W,h,v2],[W,h,v1],0xffffff,6.22,[v1/6.22,U/6.22],[.85,.85,.994,.994]);
 }
 function brickrow(u,z0,z1){
   const n=Math.round((z1-z0)/.124);
   for(let i=0;i<n;i++){
     let z=z0+(z1-z0)*(i+.5)/n;
     B(border,choose(bc),u,grade(u)-.011,z,.224,.04,(z1-z0)/n-.004);
   }
 }
 let joins=[17.77,19.21,25.21,31.04,36.4,42.9,47.17,54.97,63.05,70.93,78.23,83.9,88.3,94.4,100.43,106.57,112.22,118.13,122.98];
 const bounds=[...new Set([...s.brook.map(q=>q[0]), ...joins,30.99,90.48])].sort((a,b)=>a-b);
 for(let j=0;j<bounds.length-1;j++){
    const U=bounds[j],W=bounds[j+1],u=(U+W)*.5;
    if(s.brookStairs.some(([k])=>u>s.brook[k][0]&&u<s.brook[k+1][0]))continue;
    if((U<30.99||U>=90.48))path(U,W,-5.34,5.34,.001);
    else{path(U,W,-5.34,-1.44,.001);path(U,W,1.44,5.34,.001)}
    const n=Math.ceil((W-U)/.6);
    for(let i=0;i<n;i++){
      const a=U+(W-U)*i/n,e=a+(W-U)/n;
      for(let v of [-5.15,5.15]){
        const p0=[a,grade(a)+.008,v-.137],p1=[a,grade(a)+.008,v+.137];
        const p2=[e-.004,grade(e)+.008,v+.137],p3=[e-.004,grade(e)+.008,v-.137];
        b.quad(border,p0,p1,p2,p3,choose(bc),1);
      }
    }
 }
 for(let u of joins.slice(1,-1)){
   if(u>31&&u<89){brickrow(u,1.51,5.01);brickrow(u,-5.01,-1.51)}
   else brickrow(u,-5.01,5.01);
 }
 for(let side of [-1,1])for(let u of [31.17,47,63,77.5]){
   const v=side>0?5.18:-4.9;
   lamp(g,u,v,side*Math.PI/2,true,grade(u)+.008);
 }
 const hand=(p,q,r=.023)=>b.rod(rail,0xa1a2a0,p,q,r,r,11);
 for(let [k,n] of s.brookStairs){
   const [u,h]=s.brook[k],[e,y]=s.brook[k+1],w=(e-u)/n,rise=(h-y)/n;
   for(let side of [-1,1]){
     let near=k===14?1.92:1.654;
     // The upper landing is a plane. The first riser belongs beneath its
     // leading edge. Without this solid face, low lenses see under the walk.
     B(stone,0xc6bfae,u-.085,h-.279,side*(near+5.34)*.5,.174,.558,5.34-near,0,.003,1,.743);
     B(stone,0xe7ddc9,u-.027,h-.012,side*(near+5.34)*.5,.064,.024,5.34-near,0,.004);
     for(let j=0;j<n;j++){
       let a=u+w*(j+.5),Y=h-(j+1)*rise;
       B(stone,0xe1dbd1,a,Y-(rise+.326)*.5,side*(near+5.34)*.5,w+.015,rise+.332,5.34-near,0,.008,1,.73);
       B(stone,0xf2eee5,a+w*.5-.019,Y-.007,side*(near+5.34)*.5,.051,.019,5.338-near,0,.003);
     }
     // Tubular handrails with closed returns at ends.
     let q=side*5.07,top=h+.923,low=y+.924;
     const A=[u-.38,top,q],C=[u,top,q],E=[e,low,q],Z=[e+.35,low,q];
     hand(A,C);hand(C,E);hand(E,Z);
     for(let pt of [A,Z]){
       hand(pt,[pt[0],pt[1]-.905,q]);
       b.rod(rail,0x787677,[pt[0],pt[1]-.922,q],[pt[0],pt[1]-.887,q],.068,.068,10);
     }
     if(n>4)hand([u+w*4-.1,h-rise*4,q],[u+w*4-.1,h-rise*4+.949,q]);
     for(let j=0;j<n;j++){
       const a=u+w*(j+.5),Y=h-(j+1)*rise;
       const cap=Y+.247;
       B(stone,0xaea498,a,cap-.442,side*1.333,w-.005,.825,.748,0,.008,1,.64);
       B(stone,0xdfd8c7,a,cap-.043,side*1.33,w-.006,.086,.783,0,.009);
     }
   }
 }
 const pools=[
   [31.106,48.464,-.52,.94],[48.464,56.491,-.953,.933],
   [56.491,64.45,-1.419,.96],[64.45,72.181,-1.871,.94],
   [72.181,85.18,-2.339,.94],[85.18,88.224,-2.857,1.43],[88.224,90.44,-3.467,1.49]
 ];
 // Water emerges from the granite headwall, with a low bubbler at the forebay.
 B(stone,0xc9c4b9,31.48,-.41,0,.88,.8,3.5,0,.028,1,.73);
 B(stone,0xe4ddd2,31.45,-.026,0,.96,.092,3.59,0,.018);
 B(drain,0x2c2623,31.925,-.272,0,.042,.167,1.36,0,.004);
 B(stoneWet,0x766859,32.08,-.341,0,.436,.075,1.46,0,.014);
 // Forebay cheeks extend beyond the stair stringer so no exposed side remains.
 for(let side of [-1,1]){
   B(stone,0xc0b9aa,86.163,-3.08,side*1.675,3.396,1.023,.58,0,.012,1,.63);
   B(stone,0xe2dccc,86.149,-2.547,side*1.664,3.418,.113,.59,0,.007);
   B(stone,0xb7ada2,88.019,-3.015,side*1.66,.541,1.018,.606,0,.008);
   B(stone,0xd1c8ba,89.272,-3.204,side*1.628,2.304,.11,.467,0,.011);
   B(stone,0xd8ccba,85.446,-2.67,side*1.261,2.016,.598,.381,0,.012);
 }
 B(stone,0xb5b3a7,90.37,-3.505,0,.285,.52,3.66,0,.013);
 B(stone,0xe0d8cb,90.38,-3.226,0,.33,.09,3.681,0,.009);
 for(let i=0;i<4;i++)points.push({x:32.924+range(-.12,.11),y:-.505,z:(i-1.5)*.152,dx:.105,dz:.087,height:range(.166,.292),width:.046,rate:411,kind:2,scatter:.364});
 // Model a freely falling nappe. Surface coordinates advance with time of
 // flight, so that the streak acceleration matches the droplets below.
 function falls(u,w,high,low){
   let dt=Math.sqrt((high-low)*2/9.81),span=dt*.926;
   const tex=b.surface('Spill • aerated sheet',{transparent:true,opacity:.972,roughness:.067,metalness:.027,side:T.DoubleSide});
   const batch=b.part(tex),nz=102,ns=18;
   for(let i=0;i<=ns;i++)for(let j=0;j<=nz;j++){
      const z=(j/nz*2-1)*w,t=i/ns,X=u+span*t;
      const wrink=.0019*Math.cos(z*34.76-t*4)+.0027*Math.sin(z*75.255+t*8.21)+.0017*Math.cos(z*56.813+t*10.2);
      const y=high-(high-low)*t*t+wrink;
      let ny=.926, nx=t*9.81*dt,d=1./Math.hypot(nx,ny);
      let k=b.pt(batch,X+wrink*.74,y,z,nx*d,ny*d,.026*Math.sin(55*z),0x96a4a4,z,t,range(.69,1.05));
      if(i&&j)batch.i.push(k-nz-2,k-nz-1,k,k-nz-2,k,k-1);
   }
   if(!location.search.includes('model'))tex.onBeforeCompile=sh=>{
      sh.uniforms.chuteClock=clock;
      sh.uniforms.chuteTime={value:dt};
      sh.uniforms.chuteDark=dark;
      sh.vertexShader='varying vec2 flowST; uniform float chuteClock,chuteTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 flowST=uv;
 // The phase and velocity of the sheet follow flight time. The crest
 // overhangs the upstream basin so ripples cannot open a bright seam.
 float parcel=uv.y*chuteTime-chuteClock;
 float s=uv.x+.0048*sin(47.3*uv.x+3.17*uv.y);
 float q=.012*sin(s*19.332+parcel*8.6334)+.0071*sin(s*51.113+parcel*20.55)
       +.0043*cos(s*38.43-parcel*39.671)+.0027*sin(s*122.64+parcel*46.97);
 transformed.x+=uv.y*q-.028*exp(-uv.y*18.);
 transformed.z+=.081*q-transformed.z*.0071*uv.y*uv.y;
 transformed.y+=q*(.112-.098*uv.y)+.0053*exp(-uv.y*7.);
 `);
      sh.fragmentShader=`varying vec2 flowST; uniform float chuteClock,chuteTime,chuteDark;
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
 `+sh.fragmentShader.replace('#include <opaque_fragment>',`
 float u=flowST.x;float v=flowST.y;
 float t=v*chuteTime-chuteClock;
 // Foreshortening, motion blur and the finite pixel aperture attenuate
 // small ripples. The faster current at the foot stretches air pockets.
 float curl=fb(vec2(u*11.094,t*5.92));
 float w=u+.052*(curl-.5)+.0093*(fb(vec2(u*37.137,t*11.54))-.5);
 float knot=fb(vec2(28.*u,27.*t));
 w+=.0034*knot;
 float aa=abs(dFdx(u))+abs(dFdy(u));
 float line=fb(vec2(w*22.618,t*2.053));
 float sheen=fb(vec2(w*57.266,t*15.843));
 float streak=fb(vec2(w*153.637,t*29.617+1.168*curl));
 float grit=mix(.5,fb(vec2(w*326.471,t*71.743+curl*2.4)),1.-smoothstep(.002,.007,aa));
 float body=.432*line+.417*sheen+.218*streak+.105*grit;
 float air=smoothstep(.627,1.116,body+.179*v+.073*(knot-.5));
 float highlights=pow(clamp(.627*streak+.683*grit,0.,1.),5.)*smoothstep(.226,.747,body);
 float flume=.027+.356*air*air+highlights*.529+pow(max(0.,grit-.28),3.)*.74;
 float shade=smoothstep(.078,.684,body)*(.482+.494*v);
 float scatter=.012+body*.081+flume*shade*.903;
 diffuseColor.a*=clamp(.647+.092*v+.438*air+.198*grit-.152*line,.428,.981);
 outgoingLight=outgoingLight*(.098+.177*sheen+.189*streak)
   +mix(vec3(.81,.903,1.),vec3(.167,.202,.236),chuteDark)*scatter;
 #include <opaque_fragment>`);
   };
   for(let i=0;i<54;i++){
     points.push({x:u+span+.035,y:low+.002,z:range(-w,w),dx:range(-.038,.156),dz:range(-.09,.092),height:range(.019,.119),width:.0153,kind:3,rate:35,scatter:.144});
   }
 }
 falls(32.275,.65,-.295,-.521);
 for(let j=0;j<pools.length;j++){
   const [a,e,Y,width]=pools[j],U=(a+e)*.5;
   let pass=b.surface('Brook • level '+(j+1),{roughness:.116,metalness:.065});
   const g0=b.part(pass),column=24,rows=Math.ceil((e-a)*9);
   for(let i=0;i<=rows;i++)for(let k=0;k<=column;k++){
     const t=i/rows,u=a+(e-a)*t,z=(2*k/column-1)*width;
     const shade=.85+.078*Math.cos(u*3+z*6.444)+.062*Math.sin(u*13.11+z*7.39);
     const r=Math.max(0,Math.min(1,(width-Math.abs(z))/.17));
     let p=b.pt(g0,u,Y+.0024*Math.cos(18*u+13*z),z,0,1,0,u<47?0x70644b:0x625d4b,u,z,shade*(.57+.43*r));
     if(k&&i)g0.i.push(p-column-2,p-column-1,p,p-column-2,p,p-1);
   }
   B(darkBed,0x544c39,U,Y-.152,0,e-a,.123,width*2);
   const [x,z]=D.fromBrook(U,0);
   // Local u=0 is the terminal strip of this level's own upstream fall.
   const high=j>0?pools[j-1][2]:-.295,lo=j>0?Y-.018:-.521;
   const edge=j>0?a:32.275,hit=edge+.926*Math.sqrt(2*(high-lo)/9.81);
   sheet.push([pass,x,Y,z,(e-a)*.5,U-hit]);
   if(j<pools.length-1){
      const dy=Y-pools[j+1][2];
      B(stoneWet,0x494334,e-.18,Y-.119-.5*dy,0,.376,dy+.192,width*2+.057,0,.009);
      B(stoneWet,0x817766,e-.146,Y-.049,0,.318,.078,width*2+.085,0,.014);
      falls(e,width-.003,Y,pools[j+1][2]-.018);
   }
 }
 let walls=[[30.955,47.79], [49.02,55.64],[57.02,63.72],[65.09,71.48],[72.83,84.44],[87.78,90.48]];
 for(let j=0;j<walls.length;j++){
   const [a,e]=walls[j],n=Math.ceil((e-a)/.79),w=(e-a)/n;
   for(let side of [-1,1]){
     const z=j===5?side*1.682:side*1.317;
     for(let k=0;k<n;k++){
       const u=a+(k+.5)*w,h=grade(u)+.179,dd=j===5?.391:.765;
       B(stone,0xb7b0a0,u,h-.453,z,w-.001,.795,dd,0,.006,1,.66);
       B(stone,choose(palette),u,h-.048,z,w-.008,.096,dd+.033,0,.009);
       if(j<5)for(let f=0;f<4;f++){
         B(stone,choose(palette),u,h-.009,z+(f-1.5)*.135,w-.013,.036,.129,0,.006);
       }
     }
   }
 }
 for(let m of b.flush()){
   const row=sheet.find(q=>q[0]===m.material);
   if(row)addSheet(m,3,row[1],row[2],row[3],row[4],ang,row[5]);
 }
 // Foam travels in a shallow return eddy before the film disperses.
 // These strips are independent of the mirror texture and remain coherent
 // when the viewer moves from one hydraulic level to the next.
 if(!location.search.includes('model')){
    const P=[],U=[],I=[],S=23,W=183;
    for(let j=0;j<pools.length;j++){
       const [a,e,Y,r]=pools[j];
       const hi=j?pools[j-1][2]:-.295,lo=j?Y-.018:-.521;
       const hit=(j?a:32.275)+.926*Math.sqrt(2*(hi-lo)/9.81);
       const width=Math.min(j?pools[j-1][3]:.64,r);
       for(let k=0;k<=S;k++)for(let i=0;i<=W;i++){
          const v=(i*2/W-1)*width,d=-.118+.76*k/S;
          const q=P.length/3;
          P.push(hit+d,Y+.002,v);
          U.push(d,v,j*19.134,width);
          if(i&&k)I.push(q-W-2,q-W-1,q,q-W-2,q,q-1);
       }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
    geo.setAttribute('hydraulic',new T.Float32BufferAttribute(U,4));
    geo.setIndex(I);geo.computeBoundingSphere();
    const base=`uniform float timer,night;
    varying vec4 st;
    float foamNoise(vec2 z){
       vec3 p=fract(vec3(z.xyx)*vec3(.1719,.14427,.17123));
       p+=dot(p,p.zyx+26.38);
       return fract((p.x+p.y)*p.z);
    }
    float cell(float x,float y){
       vec2 a=floor(vec2(x,y)),b=fract(vec2(x,y));
       b=b*b*(3.-2.*b);
       return mix(mix(foamNoise(a),foamNoise(a+vec2(1.,0.)),b.x),
          mix(foamNoise(a+vec2(0.,1.)),foamNoise(a+vec2(1.)),b.x),b.y);
    }`;
    const m=new T.ShaderMaterial({
       uniforms:{timer:clock,night:dark},transparent:true,depthWrite:false,side:T.DoubleSide,
       vertexShader:base+`
       attribute vec4 hydraulic;
       void main(){
          st=hydraulic;
          float d=st.x,v=st.y,q=st.y+st.z;
          float pulse=.512*cell(q*13.943,d*12.6-5.517*timer)+.488*cell(q*23.612,d*24.732-7.731*timer);
          vec3 p=position;
          float ripple=sin(44.11*d-18.17*timer+v*24.487)+sin(q*43.25-timer*12.+d*13.7);
          float head=exp(-pow(abs(d-.081+.019*sin(q*33.6))/.111,2.));
          p.y+=head*(.029+.042*pulse+.0057*ripple)+.0048*ripple+.0061;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
       fragmentShader:base+`
       void main(){
          float d=st.x,v=st.y,q=v+st.z;
          float s=d-.371*timer;
          float a=cell(q*13.755,s*9.521);
          float b=cell(q*34.225+a*1.18,21.51*s+a);
          float c=cell(q*92.27+2.239*b,s*79.31+1.679*a);
          float f=cell(q*186.94+a*1.091,s*184.631+2.43*c);
          float inner=smoothstep(-.106,-.019,d);
          float outer=1.-smoothstep(.057,.613,d);
          float body=1.-smoothstep(.074,.393,d+.113*(a-.476));
          float side=1.-smoothstep(st.w-.11,st.w+.018,abs(v));
          float breakup=.358*a+.363*b+.441*c+.321*f;
          float air=smoothstep(.712,1.598,breakup+.651*body);
          float coverage=inner*outer*side*(air+.103*body)*(.78+.167*c);
          if(coverage<.018)discard;
          float l=.034+.165*a+.512*c+.255*f+.171*body+1.216*pow(f,11.);
          gl_FragColor=vec4(mix(vec3(.882,.929,.994),vec3(.065,.089,.132),night)*l,clamp(coverage,0.,.967));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
       }`
    });
    const white=new T.Mesh(geo,m);white.name='Brook • impact aeration';
    white.renderOrder=13;g.add(white);
 }
 spray(g,points,false,83638);
}
