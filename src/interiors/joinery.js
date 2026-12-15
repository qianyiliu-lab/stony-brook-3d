function melvilleStudio(T,D,root){
 const f=new Fabric(T,root),PI=Math.PI,tau=2*PI,co=Math.cos,si=Math.sin,walls=[],lights=[],views=[];
 const B=f.block.bind(f),Q=f.quad.bind(f);
 // Flat, separately shaded caps keep small brass fittings from looking
 // inflated. The original side vertices belong only to the smooth rim.
 function rod(m,col,P,S,r,rb=r,N=10,caps=true){
   const part=f.part(m),base=part.p.length/3;
   f.rod(m,col,P,S,r,rb,N,false);
   if(!caps||base===part.p.length/3)return;
   const dx=S[0]-P[0],dy=S[1]-P[1],dz=S[2]-P[2],inv=1/Math.hypot(dx,dy,dz);
   for(let k=0;k<2;k++){
     const d=k?inv:-inv,cap=part.p.length/3;
     for(let j=0;j<N;j++){
       const q=(base+k*(N+1)+j)*3;
       f.pt(part,part.p[q],part.p[q+1],part.p[q+2],dx*d,dy*d,dz*d,col,
          .5+.49*co(tau*j/N),.5+.49*si(tau*j/N));
       if(j>1){
         if(k)part.i.push(cap,cap+j-1,cap+j);
         else part.i.push(cap,cap+j,cap+j-1)
       }
     }
   }
 }
 let seed=377418;
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*next(),use=l=>l[(next()*l.length)|0];
 const rgba=(c,x=1)=>new T.Color(c).multiplyScalar(x);
 const material=(n,p={})=>f.surface('Melville • '+n,p);
 function texture(size,draw,name,col=true){
   const cv=document.createElement('canvas');cv.width=cv.height=size;
   draw(cv.getContext('2d'),size);
   const m=new T.CanvasTexture(cv);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;
   if(col)m.colorSpace=T.SRGBColorSpace;
   m.name='Galleria • '+name;return m;
 }
 // Procedural finishes share the same millimetre relief and mottling in
 // the online view and GLB export. Stable spatial seeds do not advance the
 // furniture generator, preserving every occupied chair and route.
 function grain(i,j=0,id=0){
   let t=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(id|0,1274126177);
   t=Math.imul(t^(t>>>13),1274126177);
   return ((t^(t>>>16))>>>0)/4294967296;
 }
 const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
 function marbling(u,v,n,m,id=0){
   let x=(1+u-Math.floor(u))%1*n,y=(1+v-Math.floor(v))%1*m;
   const ix=x|0,iy=y|0,i=(ix+1)%n,j=(iy+1)%m,s=ease(x-ix),t=ease(y-iy);
   return (grain(ix,iy,id)*(1-s)+grain(i,iy,id)*s)*(1-t)+(grain(ix,j,id)*(1-s)+grain(i,j,id)*s)*t
 }
 function relief(name,n,metres,pixel,opts={}){
   const rgb=new Uint8ClampedArray(n*n*4),rgh=new Uint8ClampedArray(n*n*4);
   const nor=new Uint8ClampedArray(n*n*4),height=new Float32Array(n*n);
   const [u,v]=Array.isArray(metres)?metres:[metres,metres];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const d=pixel((i+.5)/n,(j+.5)/n,i,j),l=j*n+i,k=l*4;
     rgb[k]=d[0];rgb[k+1]=d[1];rgb[k+2]=d[2];height[l]=d[4];
     rgh[k]=rgh[k+1]=rgh[k+2]=d[3]*255;
     rgb[k+3]=rgh[k+3]=nor[k+3]=255;
   }
   // Derivatives of relief heights in millimetres. Canvas V is upside down.
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const ix=j*n+i,k=ix*4;
     const dx=(height[j*n+(i+n-1)%n]-height[j*n+(i+1)%n])*n/(2000*u);
     const dy=(height[(ix+n)%(n*n)]-height[(ix+n*n-n)%(n*n)])*n/(2000*v);
     const len=126.9/Math.sqrt(dx*dx+dy*dy+1);
     nor[k]=127.5+dx*len;nor[k+1]=127.5+dy*len;nor[k+2]=127.5+len
   }
   function layer(p,nm,color=false){return texture(n,ctx=>{
     const im=ctx.createImageData(n,n);im.data.set(p);ctx.putImageData(im,0,0)
   },name+' • '+nm,color)}
   return material(name,{map:layer(rgb,'albedo',true),roughnessMap:layer(rgh,'roughness'),
     roughness:1,normalMap:layer(nor,'relief'),...opts})
 }
 // A single indexed sweep with transported cross sections keeps polished
 // aluminium, welt piping and electrical leads continuous through bends.
 function conduit(mat,color,points,radius,N=8,cap=true,scale=1){
   const part=f.part(mat),n=points.length;
   let previous=null,binormal=new T.Vector3(),total=0;
   const step=new T.Vector3(),cross=new T.Vector3(),tangent=new T.Vector3();
   const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3();
   for(let i=0;i<n;i++){
     const p=points[i],r=typeof radius==='number'?radius:radius[i];
     a.fromArray(points[Math.max(0,i-1)]);b.fromArray(points[Math.min(n-1,i+1)]);
     tangent.subVectors(b,a).normalize();
     if(i===0)axis.set(Math.abs(tangent.y)>.95?1:0,Math.abs(tangent.y)>.95?0:1,0);
     else total+=step.fromArray(p).distanceTo(a);
     binormal.crossVectors(tangent,axis).normalize();axis.crossVectors(binormal,tangent).normalize();
     let ring=part.p.length/3;
     for(let j=0;j<=N;j++){
       const phi=tau*j/N;
       cross.copy(axis).multiplyScalar(co(phi)).addScaledVector(binormal,si(phi));
       let k=f.pt(part,p[0]+r*cross.x,p[1]+r*cross.y,p[2]+r*cross.z,
          cross.x,cross.y,cross.z,color,total/scale,tau*r*j/N/scale);
       if(i&&j)part.i.push(previous+j-1,previous+j,k,previous+j-1,k,k-1)
     }
     previous=ring;
     if(cap&&(i===0||i===n-1)){
       const sign=i===0?-1:1;
       const k=f.pt(part,...p,tangent.x*sign,tangent.y*sign,tangent.z*sign,color,.5,.5);
       for(let j=0;j<N;j++){
         let q=(ring+j)*3;
         f.pt(part,part.p[q],part.p[q+1],part.p[q+2],tangent.x*sign,tangent.y*sign,tangent.z*sign,
            color,.5+.49*co(tau*j/N),.5+.49*si(tau*j/N));
         if(sign===1)part.i.push(k,k+1+j,k+1+(j+1)%N);
         else part.i.push(k,k+1+(j+1)%N,k+1+j)
       }
     }
   }
 }
 function curve(a,b,c,d,n,points=[]){
   for(let i=Number(points.length!==0);i<=n;i++){
     const t=i/n,s=1-t;
     points.push(a.map((x,k)=>x*s*s*s+b[k]*3*s*s*t+c[k]*3*t*t*s+d[k]*t*t*t))
   }
   return points
 }
 // The online renderer keeps the number of local light slots fixed, so a
 // distant wall light cannot depend on winning the distance sort. Project the
 // actual gallery globe positions and ceiling planes onto glossy surfaces in
 // local room coordinates. Cycles uses the physical lights and actual bounces.
 function interiorLight(m,style){
   if(location.search.includes('model'))return;
   const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+' • Melville v3 '+style;
   m.onBeforeCompile=function(shader,renderer){
     prior.call(this,shader,renderer);
     shader.vertexShader='varying vec3 melPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nmelPos=position;');
     const snippets={
       acoustic:`
         vec3 porous=totalDiffuse*vec3(.908,.996,1.094);
         float hot=max(0.,max(max(porous.r,porous.g),porous.b)-.616);
         outgoingLight=porous/(1.+.872*hot)+totalSpecular/(1.+1.722*totalSpecular);
       `,
       plaster:`
         if(p.y>4.5&&p.y<5.89&&p.x< -48.97&&p.x> -82.261){
           bool north=p.z< -40.;
           float z=north?-44.74:-35.266;
           float x=-81.515+5.83*clamp(floor((p.x+81.515)/5.83+.5),0.,4.);
           if(abs(p.z-z)<.138&&(north||x< -57.868)){
             vec2 delta=p.xy-vec2(x,5.279);
             float direct=exp(-dot(delta,delta)*6.43);
             float beam=(.074+max(.0,delta.y)*.4);
             float spill=smoothstep(-.071,.103,delta.y)*exp(-delta.x*delta.x/(beam*beam))*
                           exp(-abs(delta.y)*4.66);
             outgoingLight+=diffuseColor.rgb*vec3(1.,.765,.433)*(.414*direct+1.319*spill);
           }
         }
         float wear=.047*(1.-smoothstep(.51,1.391,p.y));
         outgoingLight*=1.-wear;
       `,
       globe:`
         float rim=pow(1.-max(0.,dot(V,normal)),2.47);
         float roof=smoothstep(.41,.443,R.y)*(1.-smoothstep(.692,.782,R.y));
         float strip=(1.-smoothstep(.027,.063,abs(R.x-.218)))*smoothstep(-.81,.58,R.y);
         float bulbs=pow(max(0.,dot(R,normalize(vec3(.21,.68,-.84)))),99.);
         outgoingLight+=vec3(.822,.916,1.)*(rim*.88+roof*.38+strip*.79+bulbs*1.17);
         diffuseColor.a+=.482*rim;
       `,
       brick:`
         bool west=p.x< -47.7;
         float z=-22.48+4.57*clamp(floor((p.z+22.48)/4.57+.5),0.,12.);
         bool clear=west?(abs(z-5.3)>2.54):(abs(z-4.32)>2.53&&(z<11.9||z>23.));
         if(clear && abs(p.y-3.11)<3.1){
           vec3 delta=vec3(west?-48.292:-39.504,west?3.11:3.154,z)-p;
           float r2=dot(delta,delta),r=sqrt(max(.011,r2));
           float projected=max(0.,dot(N,delta/r));
           float falloff=projected*min(1.31,.149/(r2+.027));
           float spec=max(0.,dot(R,delta/r));
           float lobe=pow(spec,1.85/max(.004,micro*micro+.0256/(.005+r2)));
           float glint=(.075+.149*F)*lobe/(.051+.691*r2*micro);
           outgoingLight+=vec3(1.,.815,.504)*(glint+falloff*diffuseColor.rgb);
         }
         // Subtle low-frequency soil close to the mop line.
         float plaster=.029*sin(p.z*.681+.412*p.y)+.022*cos(p.z*2.34-p.y*.437)+.018*sin(p.z*3.379+p.y*2.342);
         float oldLine=1.-smoothstep(.38,1.89,p.y);
         outgoingLight*=1.-(.153+.026*sin(p.z*2.2))*oldLine+plaster;`,
       tile:`
         float dy=max(.062,R.y-.3696068*R.x);
         float dt=(14.374+.3696068*(p.x+44.)-p.y)/dy;
         vec3 roof=p+R*dt;
         float blur=min(7.5,dt*micro*.85);
         float sky=(1.-smoothstep(2.72-blur,3.9+blur,abs(roof.x+44.5)))*
           (1.-smoothstep(28.-blur,30.3+blur,abs(roof.z-4.91)))*smoothstep(.035,.21,dy);
         float glint=0.;
         float t=2.63/max(.041,R.y);
         vec3 reflected=p+R*t;
         for(int i=0;i<2;i++){
           float z=-22.48+4.57*clamp(floor((reflected.z+22.48)/4.57+.5),0.,12.);
           if(i==0?(abs(z-5.3)>2.54):(abs(z-4.32)>2.53&&(z<11.9||z>23.))){
             vec2 q=reflected.xz-vec2(i==0?-48.292:-39.504,z);
             float width=.161+min(2.61,t*micro*.79);
             q.y*=max(.185,R.y);
             glint+=exp(-dot(q,q)/(width*width))*(.167/width)*smoothstep(.027,.139,R.y);
           }
         }
         float wear=clamp(1.-roughnessFactor*1.064,.0,.864);
         outgoingLight=totalDiffuse+totalSpecular/(1.+1.467*totalSpecular);
         outgoingLight+=wear*(F+.043)*2.13*(vec3(.88,.966,1.)*sky+.96*vec3(1.,.821,.611)*glint);
         outgoingLight*=1.-.151*(1.-smoothstep(0.,1.97,min(p.x+48.63,-39.16-p.x)));`,
       chair:`
         float sky=smoothstep(.01,.97,R.y);
         float lift=smoothstep(.029,.328,p.y-.47);
         outgoingLight+=lift*(.225+sky*.62)*F*vec3(.781,.852,.989)*clamp(1.-roughnessFactor,.0,.821);`,
       tread:`
         // The real matte crimson studs catch slim silver highlights.
         // Compress the small dynamic point source to a finite coffer,
         // rather than bleaching the whole tread at a glancing angle.
         vec3 ceiling=p+R*(8.12-p.y)/max(.068,R.y);
         vec2 cell=abs(fract((ceiling.xz-vec2(-49.541,-35.741))/vec2(.915,.942))-.5);
         float beam=1.-smoothstep(.223,.497,max(cell.x,cell.y));
         float reach=smoothstep(.097,.328,R.y);
         float line=exp(-abs(R.y-.214)*47.)*.32;
         float clear=clamp(1.06-roughnessFactor*1.64,.02,.73);
         vec3 luminous=totalSpecular/(1.+totalSpecular*1.96);
         outgoingLight=totalDiffuse*.801+luminous*.487;
         outgoingLight+=vec3(.942,.918,.887)*F*clear*(.088+.248*reach*beam+line);
       `,
       rail:`
         float broad=smoothstep(-.13,.28,R.y);
         float high=smoothstep(.2,.68,R.y);
         vec3 view=p+R*(8.16-p.y)/max(.083,R.y);
         vec2 cell=abs(fract((view.xz-vec2(-49.54,-35.74))/vec2(.915,.942))-.5);
         float mask=1.-smoothstep(.234,.49,max(cell.x,cell.y));
         float white=mix(.21,.86,broad)+.99*high*(.23+mask*.77);
         float seam=exp(-abs(R.y-.169)*38.);
         outgoingLight=totalDiffuse*.938+totalSpecular/(1.+totalSpecular*1.415);
         outgoingLight+=vec3(.98,.975,.951)*(.673*white+seam)*F*clamp(1.-roughnessFactor,.0,.847);`,
       steel:`
         float soft=smoothstep(-.44,.76,R.y),high=smoothstep(.1,.64,R.y);
         float seam=.426*exp(-abs(R.y-.227)*39.);
         float band=.297*exp(-abs(R.y+.337)*22.);
         float floorBand=.073*smoothstep(.76,.946,abs(R.z));
         float glint=.026+.087*soft+high*.064+seam+band+floorBand;
         outgoingLight=.518*totalDiffuse+totalSpecular/(1.+totalSpecular*1.72);
         outgoingLight+=vec3(.925,.975,1.)*glint*(.919+F);`,
       work:`
         float s=smoothstep(.032,.419,R.y);
         vec3 view=p+R*((p.z>0.?3.7:(p.y>4.55?8.12:4.32))-p.y)/max(.072,R.y);
         vec2 cell=abs(fract(view.xz/vec2(4.691,4.662))-.5);
         float panel=1.-smoothstep(.256,.52,max(cell.x,cell.y));
         outgoingLight+=s*vec3(.896,.913,.968)*F*(.192+.413*panel)*clamp(1.-roughnessFactor,0.,.71);`
     };
     shader.fragmentShader='varying vec3 melPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       {
         vec3 p=melPos;
         vec3 V=normalize(vViewPosition);
         vec3 d=inverseTransformDirection(reflect(-V,normal),viewMatrix);
         vec3 n=inverseTransformDirection(normal,viewMatrix);
         const mat2 rot=mat2(.9877,-.15636,.15636,.9877);
         vec3 R=d;R.xz=rot*d.xz;
         vec3 N=n;N.xz=rot*n.xz;
         float F=.038+.657*pow(1.-clamp(dot(normal,V),0.,1.),5.);
         float micro=max(.016,roughnessFactor*roughnessFactor);
         ${snippets[style]}
       }
       #include <opaque_fragment>`);
   };
 }
 const finishWork={grain,sat,ease,marbling,relief,conduit,curve,interiorLight};
 // Running bond on the painted walls, interleaved 2:1 fired pavers on
 // the gallery floor. A 1.76 m tile closes after sixteen transverse units.
 // Hash the actual origin of each stretcher, including repeats crossing UV=0.
 function ceramics(paver){
   // Freeze the layout stream from the earlier 1024 px material builder.
   for(let i=0;i<1048576+32*(paver?8:22);i++)next();
   const unit=paver?110:78.4,half=paver?110:107.8;
   return relief(paver?'brown ceramic pavers':'painted clay brick',1024,paver?1.76:1.725,
   (u,v,i,j)=>{
     let x=u*(paver?16:8),y=v*(paver?16:22);
     if(!paver){
       const n=marbling(u,v,25,35,184)-.5,edge=marbling(u,v,51,84,96)-.5;
       x=(x+8+.014*n+.007*edge)%8;y=(y+22+.048*n+.026*edge)%22;
       if((y|0)&1)x+=.5
     }
     let ix=x|0,iy=y|0,a=x-ix,b=y-iy;
     if(paver){
       const d=(ix-iy+16)%4;
       if(d<2){a=(a+d)*.5;ix=(16+ix-d)%16}
       else{const t=a;a=(b+3-d)*.5;b=t;iy=(iy+d-3+16)%16}
     }else ix%=8;
     const kiln=grain(ix,iy,386)-.5,heat=grain(ix,iy,104)-.5;
     const g=grain(i,j,88)-.5,f=marbling(u,v,271,262,42)-.5,
         bloom=marbling(u,v,43,44,34)-.5,cloud=marbling(u,v,7,11,29)-.5;
     // Physical rounded edge in mm. Blunted outer arris, a shallow slope
     // and uneven glaze prevent each light stretching into a perfect strip.
     const grit=(f*1.122+g*.528+bloom*.529)*(paver?.841:1.525);
     const erode=Math.max(0,-f-.249)*(paver?4:9);
     const X=(.5-Math.abs(a-.5))*2*half-3.2-grit-erode;
     const Y=(.5-Math.abs(b-.5))*unit-3.2-grit-erode;
     const xc=Math.max(0,3.5-X),yc=Math.max(0,3.5-Y);
     const d=xc+yc===0?Math.min(X,Y):3.5-Math.sqrt(xc*xc+yc*yc);
     const m=ease(sat((d+.87)/(paver?2.69:3.45)));
     const contact=ease(sat((d+2.91)/5.95));
     const eased=ease(sat(d/6.33));
     const warp=(a-.5)*kiln*1.27+(b-.5)*heat*.839+bloom*.184;
     if(paver){
       const wear=cloud*.146+f*.091+g*.059+bloom*.065;
       const value=177+35*kiln+14*heat+17*cloud+12*bloom+14*f+19*g;
       const joint=122+17*cloud+14*f+21*g;
       const W=value*m+joint*(1-m)-10*(1-contact);
       return [W+5*m,W-(7+14*heat)*m,W-(15+21*heat-3*kiln)*m,
          .766*(1-m)+m*(.395+wear+.115*kiln-.015*eased),
          (1.94+.37*eased+warp+.075*f)*m+g*.084+(1-m)*grit*.22]
     }
     const skim=marbling(u,v,78,387,151)-.5;
     const pinhole=Math.max(0,Math.max(-f-.352,g-.471))*9;
     const value=234+21*kiln+11*cloud+9*bloom+9*f+14*g+8*skim-28*pinhole+(1-eased)*4;
     const mortar=206+17*cloud+19*bloom+13*f+19*g;
     const W=value*m+mortar*(1-m)-13*(1-contact);
     // The glazed paint follows mortar relief with a soft meniscus.
     return [W,W-1-3*heat,W-4-6*heat,.632*(1-m)+m*(.336+g*.083+f*.093+bloom*.136+kiln*.147),
        (3.14+warp+eased*.417+f*.292+skim*.142-.386*pinhole)*m+g*.118+(1-m)*grit*.207]
   })
 }
 const tile=ceramics(true),brick=ceramics(false);
 const white=relief('satin plaster',512,.88,(u,v,i,j)=>{
   const g=grain(i,j,71)-.5,w=marbling(u,v,53,54,33)-.5,m=marbling(u,v,5,5,71)-.5;
   const brush=marbling(u,v,94,8,2)-.5,W=249+g*3+w*4+m*2+brush*2.2;
   return [W,W,W,.592+.048*g+.067*w+.11*brush,.057*g+.082*w+.032*brush]
 });
 interiorLight(white,'plaster');
 const matt=material('powder coat'),oxide=material('red enamel',{roughness:.50});
 const carpet=material('floor • carpet'),oak=material('joinery • oak'),walnut=material('millwork • veneer');
 const chrome=material('steel fitting',{roughness:.277,metalness:.64}),brass=material('patinated bronze',{roughness:.264,metalness:.58});
 const upholstered=material('lounge • leather'),soft=material('reading • upholstery'),resin=material('work surface',{roughness:.445});
 const glass=material('room partitions',{roughness:.173,metalness:.061,transparent:true,depthWrite:false,opacity:.143,side:T.DoubleSide});
 const paper=material('paper'),cloth=material('jacket cloth'),terrazzo=material('vestibule • terrazzo');
 const bulb=material('opal lamps',{emissive:0xffe4ae,emissiveIntensity:3.85,roughness:.3});
 const skylight=material('diffuser',{emissive:0xfff3dc,emissiveIntensity:1.49,roughness:.41});
 const chromeBlue=material('display panels',{emissive:0xe6f4ff,emissiveIntensity:.37});
 const screen=material('monitor',{emissive:0x99bbdd,emissiveIntensity:.21,roughness:.17});
 const leaves=material('potted foliage',{side:T.DoubleSide,roughness:.67});
 interiorLight(brick,'brick');interiorLight(tile,'tile');interiorLight(upholstered,'chair');
 interiorLight(resin,'work');interiorLight(terrazzo,'work');
 const mats={white,matt,oxide,carpet,oak,walnut,chrome,brass,upholstered,soft,resin,glass,paper,cloth,terrazzo,bulb,skylight,chromeBlue,screen,brick,tile,leaves};
 function wall(x,z,w,d,a=0,lo=-20,hi=45){walls.push([x,z,w,d,a,lo,hi])}
 function label(name,x,y,z,w,h,a=0,bg='#362f29',fg='#fff7e8',accent='#b52839'){
   
   const p=local(x,z,a);
   Q(signMat,p(-w*.5,y-h*.5,0),p(w*.5,y-h*.5,0),p(w*.5,y+h*.5,0),p(-w*.5,y+h*.5,0),0xffffff);
   signs.push({name,bg,fg,accent,w,h})
 }
 const signMat=material('campus wayfinding',{emissive:0xfff4de,emissiveIntensity:.15,roughness:.52}),signs=[];
 function printAtlas(){
   const n=2048,cols=3,rows=16;
   if(signs.length>cols*rows)throw Error('Too many sign labels');
   const p=f.part(signMat);
   signMat.map=signMat.emissiveMap=texture(n,ctx=>{
     ctx.textAlign='center';ctx.textBaseline='middle';
     signs.forEach(({name,bg,fg,accent,w,h},i)=>{
       let x=682*(i%cols),y=128*Math.floor(i/cols);
       ctx.fillStyle=bg;ctx.fillRect(x,y,682,128);ctx.fillStyle=accent;ctx.fillRect(x,117+y,682,10);
       const fs=Math.min(81,1090/Math.max(4,name.length));
       ctx.font='600 '+fs+'px "Segoe UI",sans-serif';ctx.fillStyle=fg;
       ctx.fillText(name,x+341,y+64,635);
       const s1=(x+2)/n,s2=(x+680)/n,t1=1-(y+126)/n,t2=1-(y+2)/n;
       p.t.splice(i*8,8,s1,t1,s2,t1,s2,t2,s1,t2)
     });
   },'typography')
 }
 const local=(u,v,a)=>{let ct=co(a),st=si(a);return (x,y,z)=>[u+x*ct-z*st,y,v+z*ct+x*st]};
 function roomLight(name,x,y,z,intensity,radius,color=0xffedcb){
   const o=new T.PointLight(color,intensity,radius,2);o.name='Melville • '+name;o.position.set(x,y,z);root.add(o);
   o.userData.candela=intensity;lights.push(o);return o;
 }
 function place(avatar,u,floor,v,angle,activity='read',seat=.46){
   const [x,z]=D.fromLawn(u,v);
   D.interiorPeople.push({room:'library',x,z,yaw:-angle-.157,floor,seat:seat==null?null:seat+floor,avatar,activity})
 }
 function round(m,col,x,y,z,r,h,N=16,cap=r){
    rod(m,col,[x,y,z],[x,y+h,z],r,cap,N,true)
 }
 // Analytic lathe with elliptical cross sections. Continuous normals across
 // longitude and a shaped rather than cubical shell for lounge seats.
 function turned(m,col,x,y,z,profile,n=16,d=1){
   const part=f.part(m),stride=n+1;
   for(let i=0;i<profile.length;i++){
     let [h,r]=profile[i],p=profile[Math.max(0,i-1)],q=profile[Math.min(profile.length-1,i+1)];
     const a=q[0]-p[0],b=p[1]-q[1],l=1/Math.max(.000001,Math.hypot(a,b));
     for(let j=0;j<=n;j++){
       const t=-tau*j/n,sx=co(t),sz=si(t);
       const k=f.pt(part,x+sx*r,y+h,z+sz*r*d,a*sx*l,b*l,a*sz*l,col,j/n,h);
       if(i&&j)part.i.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
     }
   }
 }
 // The gallery bake cannot resolve a 19 mm wheel at public-view density.
 // Paint the last few centimetres of occlusion only in the online model.
 // In Cycles the wheels cast their own physical contact shadows.
 const footTex=texture(64,(g,n)=>{
   const image=g.createImageData(n,n),a=image.data;
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=(i+.5)*2/n-1,z=(j+.5)*2/n-1,d=x*x+z*z,k=(j*n+i)*4;
     a[k]=a[k+1]=a[k+2]=255;
     a[k+3]=Math.round(255*sat(.671*Math.exp(-7.7*d)+.329*Math.exp(-31*d)))
   }
   g.putImageData(image,0,0)
 },'Contact at glides');
 const shoeShadow=[.214,.568].map((opacity,i)=>{
   const m=new T.MeshBasicMaterial({map:footTex,transparent:true,depthWrite:false,
      opacity,color:0x14100d,polygonOffset:true,polygonOffsetFactor:-.211,polygonOffsetUnits:-1});
   m.name='Melville • '+(i?'Glides':'Swivel')+' • contact';
   return m
 });
 function contact(P,w,d,theta=0,sharp=1){
   if(location.search.includes('model'))return;
   const [x,h,z]=P,L=local(x,z,theta),y=h+.0021;
   const p=f.part(shoeShadow[sharp]);
   Q(shoeShadow[sharp],L(-w,y,-d),L(-w,y,d),L(w,y,d),L(w,y,-d),0xffffff);
   p.t.splice(p.t.length-8,8,0,0,1,0,1,1,0,1)
 }
 // Self-skinned mesh, bonded seams and polished feet. The rolled seat
 // edges and panel joins follow the upholstery instead of a beveled box.
 const nylon=relief('Tensioned mesh backs',128,.085,(u,v,i,j)=>{
    const x=(u*23)%1,y=(v*22)%1,s=si(PI*x)*si(PI*y),g=grain(i,j,14)-.5;
    const W=183+g*14-117*ease(sat((s-.502)*2.947))+si(PI*2*x)*21+si(PI*2*y)*14;
    return [W,W+1,W+3,.643+.152*g+.173*s,.286*(1-s)+g*.038]
 });
 const edgeSeam=material('Bound leather seams',{roughness:.417});
 const spindle=material('Polished swivel base',{roughness:.267,metalness:.664});
 interiorLight(spindle,'steel');
 function padding(mat,col,project,{n=18,c=.382,light=false,welt=false,key=0,back=false}={}){
   const rings=light?
     [[0,.823],[.068,.936],[.246,.996],[.704,1],[.928,.941],[1,.798]]:
     [[0,.742],[.039,.886],[.124,.966],[.25,.998],[.686,1],[.851,.979],[.949,.926],[.993,.826],[1,.571]];
   const part=f.part(mat),ns=rings.length,pt=(j,t,r)=>{
     const x=co(tau*j/n),z=-si(tau*j/n);
     const u=Math.sign(x)*Math.pow(Math.abs(x),c),v=Math.sign(z)*Math.pow(Math.abs(z),c);
     const softFold=light?0:.0024*(grain(j,key,53)-.5);
     return project(u*r,t,v*r,softFold)
   };
   const rows=rings.map(([t,r])=>Array.from({length:n},(_,j)=>pt(j,t,r)));
   const normal=new T.Vector3(),up=new T.Vector3(),temp=new T.Vector3();
   for(let i=0;i<ns;i++){
     const row=rows[i],first=part.p.length/3;
     for(let j=0;j<n;j++){
       const k=row[j],prev=row[(j+n-1)%n],next=row[(j+1)%n];
       normal.fromArray(next).sub(temp.fromArray(prev));
       if(i===0)up.fromArray(rows[1][j]).sub(temp.fromArray(project(0,0,0,0)));
       else if(i===ns-1)up.fromArray(project(0,1,0,0)).sub(temp.fromArray(rows[i-1][j]));
       else up.fromArray(rows[i+1][j]).sub(temp.fromArray(rows[i-1][j]));
       normal.cross(up).normalize();
       const t=rings[i][0],lum=(.831+.174*t)*(1+(grain(j,key,94)-.5)*.022);
       const px=co(tau*j/n),pz=-si(tau*j/n),r=rings[i][1];
       const u=Math.sign(px)*Math.pow(Math.abs(px),c)*r,v=Math.sign(pz)*Math.pow(Math.abs(pz),c)*r;
       const U=u*.371+v*.066,V=back?k[1]+v*.105:v*.308+k[1]*.131;
       f.pt(part,...k,normal.x,normal.y,normal.z,col,U,V,lum);
       if(i){
         const a=first+j,b=first+(j+1)%n;
         part.i.push(a-n,b-n,b,a-n,b,a)
       }
     }
   }
   for(let i of [0,ns-1]){
     const k=project(0,i===0?0:1,0,0),id=part.p.length/3,base=id-(i===0?ns:1)*n-(i?1:0);
     const U=0,V=back?k[1]:k[1]*.131;
     f.pt(part,...k,0,i===0?-1:1,0,col,U,V,i===0?.72:.99);
     for(let j=0;j<n;j++){
       const a=base+j,b=base+(j+1)%n;
       if(i===0)part.i.push(id,b,a);else part.i.push(id,a,b)
     }
   }
   if(welt){
     const pts=rows[5].slice();pts.push(pts[0]);
     conduit(edgeSeam,rgba(col,.702),pts,.00253,5,false)
   }
 }
 // Low single-piece lounge shells in the clusters opposite the donor
 // display. The rolled lip floats above a distinct inset seat cushion.
 function shellSeat(L,h,tint,key){
   const b=f.part(upholstered),n=36;
   const section=t=>{
     const s=Math.max(0,co(t)),slope=.123*s*s;
     const high=.582+.327*s*s+.046*Math.pow(Math.abs(t)/2.315,7);
     const profile=[[.293,.347],[.281,.429],[.292,.436+(high-.436)*.39],
          [.324,high-.057],[.337,high-.025],[.353,high-.006],[.376,high],
          [.394,high-.006],[.412,high-.029],[.418,high-.058],
          [.407,.439+(high-.436)*.381],[.383,.32],[.359,.286],[.319,.293]];
     return profile.map(([r,y])=>L(r*si(t),h+y,-r*co(t)-slope*(y-.39)*1.409))
   };
   const rows=Array.from({length:n+1},(_,i)=>section((i/n-.5)*4.63));
   const count=rows[0].length;
   const dx=new T.Vector3(),dy=new T.Vector3(),tmp=new T.Vector3();
   for(let i=0;i<=n;i++){
     const row=rows[i],start=b.p.length/3;
     for(let j=0;j<count;j++){
       dx.fromArray(rows[Math.min(n,i+1)][j]).sub(tmp.fromArray(rows[Math.max(0,i-1)][j]));
       dy.fromArray(row[(j+1)%count]).sub(tmp.fromArray(row[(j+count-1)%count]));
       dx.cross(dy).normalize();
       f.pt(b,...row[j],dx.x,dx.y,dx.z,tint,1.71*i/n,row[j][1]+j*.015,.869+.096*si(j*.291));
       if(i){
         const a=start+j,k=start+(j+1)%count;
         b.i.push(a-count,a,k,a-count,k,k-count)
       }
     }
   }
   for(const id of [0,n]){
     const row=rows[id],dir=id===0?-1:1,next=rows[id-dir];
     const center=row.reduce((s,p)=>s.map((v,k)=>v+p[k]/count),[0,0,0]);
     const norm=dx.fromArray(row[8]).sub(tmp.fromArray(next[8])).normalize();
     const k=f.pt(b,...center,norm.x,norm.y,norm.z,tint,.5,.5);
     for(let j=0;j<count;j++){
       const a=k+1+j,c=k+1+(j+1)%count;
       f.pt(b,...row[j],norm.x,norm.y,norm.z,tint,.5+.1*co(j*tau/count),.5+.17*si(j*tau/count));
       if(dir===1)b.i.push(k,c,a);else b.i.push(k,a,c)
     }
   }
   conduit(edgeSeam,rgba(tint,.833),rows.map(r=>r[7]),.00261,5,false);
 }
 function loungeSeat(L,x,h,z,tint,yaw,occupied,key){
   const tall=z< -35,fabric=upholstered;
   const vip=tall&&tint===0xb02e2c,shell=!tall&&x> -47.16;
   // A loose cushion fits into a separate upholstered cradle.
   const tint0=rgba(shell&&x< -46?0xdeddd4:tint,.923+.139*grain(key,42)),tint1=rgba(tint0,.941);
   const cap=rgba(tint0,1.067);
   const reach=.412,arm=.329;
   padding(fabric,tint1,(u,t,v)=>L(.397*u*(.926+.074*t),h+.235+.141*t,.345*v-.013),
        {n:16,key,c:shell?.872:.392});
   padding(fabric,cap,(u,t,v,q)=>{
     const R=u*u+v*v,compress=occupied?.014:.004;
     const y=h+.355+.136*t-.013*u*u*t-compress*t*Math.max(0,1-R)-.006*v*v;
     return L((.293+.014*v)*u+q,y,.313*v+.072)
   },{welt:true,key,n:22,c:shell?.766:.382});
   if(shell)shellSeat(L,h,tint0,key);
   else{
   const shoulder=vip?1.284:tall?1.013:.932;
   const lean=vip?.216:tall?.184:.128;
   const back=(u,t,v,q)=>{
     const width=.371+(vip?-.157:-.009)*t;
     const y=h+.306+(shoulder-.306)*t-.025*u*u*t;
     const curve=.061*u*u*(1-.38*t);
     const ribs=vip?.012*si(7*PI*t):0;
     return L(u*width,y,-.259-lean*t+curve+(.092+q+ribs)*v)
   };
   padding(fabric,tint0,back,{n:24,c:.339,key,back:true});
   // Front edge stitching is recessed slightly into the foam.
   for(const sign of [-1,1]){
     const points=[];
     for(let i=0;i<=7;i++)points.push(back(sign*.763,.158+i*.111,.961,0));
     conduit(edgeSeam,rgba(tint0,.731),points,.00213,5,false);
     // Leather-clad arms rise to meet the angled back pad.
     const side=(u,t,v,q)=>{
       const armY=.624+.016*v*v-.039*v+(vip?.029:0);
       const w=.057+.012*(1-v)*.5;
       return L(sign*(.332+.019*t)+w*u+q,h+.265+(armY-.265)*t,.345*v-.008-.021*t*(1-v))
     };
     padding(fabric,tint0,side,{n:16,c:.31,key,back:true});
     const path=[];
     for(let j=0;j<=8;j++)path.push(side(sign*.744,.993,j*.19-.768,.00041));
     conduit(edgeSeam,tint1,path,.0023,4,false);
     if(vip&&sign===1){
       // Small writing tablet on the high-backed reading chair.
       rod(spindle,0x8c8985,L(.331,h+.433,.109),L(.343,h+.671,.122),.011,.011,7);
       B(walnut,0x594139,...L(.281,h+.686,.193),.296,.027,.345,yaw,.012);
     }
   }
   if(vip){
     for(const t of [.376,.625,.833]){
       const pts=[];
       for(let j=0;j<=12;j++)pts.push(back((j-6)*.143,t,1.029,.0012));
       conduit(edgeSeam,rgba(tint,.54),pts,.004,6,false)
     }
     turned(spindle,0x787267,x,h,z,[[.004,.268],[.012,.287],[.021,.282],[.032,.223],[.038,.049]],24);
     round(matt,0x333332,x,h+.036,z,.045,.216,10);
     return
   }
   }
   // Brushed tapered cruciform pedestal and dark glides.
   round(spindle,0x9f9c96,x,h+.061,z,.037,.178,12);
   round(matt,0x3b3c3c,x,h+.192,z,.064,.063,12,.082);
   const turn=grain(key,64)*.561-.21;
   for(let j=0;j<4;j++){
     const t=turn+PI*(j+.5)*.5;
     const p=(d,h0,w)=>L(co(t)*d-si(t)*w,h+h0,si(t)*d+co(t)*w);
     const cuts=[[.009,.113,.034,.047],[.123,.098,.027,.042],[.353,.032,.017,.024],[.388,.03,.015,.024]];
     const profile=cuts.map(([d,y,w,H])=>[p(d,y-H*.5,-w),p(d,y-H*.5,w),p(d,y+H*.5,w),p(d,y+H*.5,-w)]);
     for(let i=0;i<3;i++)for(let k=0;k<4;k++){
       const a=profile[i],b=profile[i+1],n=(k+1)%4;
       Q(spindle,a[k],b[k],b[n],a[n],0xb6b5ac)
     }
     Q(spindle,...profile[3].slice().reverse(),0xbebbb1);
     const [u,_,v]=p(.368,0,0);
     round(matt,0x303032,u,h+.002,v,.016,.016,7);
     contact([u,h,v],.109,.109)
   }
 }
 function deskSeat(L,x,h,z,tint,yaw,key,occupied){
   const shade=rgba(tint,.916+.211*grain(key,92));
   const steel=0xabaeac,smoke=grain(key,57)>.8?0x494846:0x303234;
   padding(soft,shade,(u,t,v)=>{
     const curl=.018*u*u-(occupied?.012:0)*t*Math.max(0,1-u*u-v*v);
     return L(u*.235,h+.405+t*.061+curl*(.29+.71*t),v*.215+.002)
   },{n:12,light:true,key});
   // Curved graphite mesh with extruded upper/lower rails.
   const P=(u,t,d=0)=>L(u*(.171+.047*t),h+.538+.258*t+.007*u*u,
                         -.201-.064*t+.049*u*u+d);
   const face=f.part(nylon),count=8;
   for(const side of [-1,1])for(let i=0;i<=1;i++)for(let j=0;j<=count;j++){
     const u=j*2/count-1,v=i;
     const q=L(-side*.497*u,.229*side,side),rx=q[0]-L(0,0,0)[0],rz=q[2]-L(0,0,0)[2];
     const l=1/Math.hypot(rx,q[1],rz);
     const k=f.pt(face,...P(u,v,.004*side),rx*l,q[1]*l,rz*l,0x606362,u*2.552,v*3.04);
     if(i&&j){
       const n=count+1;
       if(side>0)face.i.push(k-n-1,k-n,k,k-n-1,k,k-1);
       else face.i.push(k-n-1,k,k-n,k-n-1,k-1,k)
     }
   }
   for(const t of [0,1]){
     const r=t?.014:.015;
     const curve=Array.from({length:7},(_,i)=>P(i/3-1,t));
     conduit(matt,smoke,curve,r,5,false);
   }
   for(let sg of [-1,1]){
     const rail=L(sg*.221,h+.563,-.156);
     rod(matt,smoke,P(sg,0),P(sg,1),.013,.014,6,false);
     rod(chrome,steel,L(sg*.221,h+.404,-.156),rail,.011,.011,6,false);
     rod(chrome,steel,rail,P(sg,.117),.012,.011,6,false);
     rod(chrome,steel,rail,L(sg*.235,h+.642,-.103),.013,.011,6,false);
     B(matt,smoke,...L(sg*.235,h+.651,-.028),.055,.026,.229,yaw);
     for(let sign of [-1,1]){
       const d=.231*sg,H=sign*.206;
       rod(chrome,steel,L(d,h+.058,H),L(.19*sg,h+.409,sign*.16),.011,.014,6,false);
       const T0=L(d,h+.056,H);
       contact(L(d,h,H),.095,.086,yaw);
       round(matt,0x252527,T0[0],h+.022,T0[2],.014,.049,5,.016);
       const phi=grain(key+sg,9+sign)*PI,dx=.013*co(phi),dz=.013*si(phi);
       rod(matt,0x1b1d1d,L(d-dx,h+.022,H-dz),L(d+dx,h+.022,H+dz),.021,.021,7)
     }
   }
 }
 function chair(x,h,z,a,tint,style=0,occupant=null,activity='read'){
   const desk=style===0,occupied=occupant!==null;
   const key=(x*637+z*973+h*114)|0;
   // Jitter only unoccupied shells, always about the registered centre.
   const angle=a+(occupied?0:(grain(key,11)-.5)*(desk?.132:.394));
   const L=local(x,z,angle);
   contact([x,h,z],desk?.467:.736,desk?.422:.681,angle,0);
   if(desk)deskSeat(L,x,h,z,tint,angle,key,occupied);
   else loungeSeat(L,x,h,z,tint,angle,occupied,key);
   wall(x,z,desk?.47:.743,desk?.442:.741,a,h,h+.89);
   if(occupied){
     const [u,,v]=L(0,0,.032);
     place(occupant,u,h,v,a,activity,desk?.463:.491)
   }
 }
 const riftOak=relief('Oiled side tables',512,.931,(u,v,i,j)=>{
   const a=u+.009*si(tau*v*2)+.021*marbling(u,v,8,5,44);
   const stripe=si(tau*(a*38+.132*si(tau*a*181)+.42*marbling(a,v,131,6,68)));
   const annual=sat((stripe+.976)*.51),r=marbling(a,v,212,27,79),noise=grain(i,j,5)-.5;
   const cells=marbling(a,v,58,12,6)-.5;
   const x=(u-.493)*.931,z=(v-.594)*.931;
   const ring=ease(sat(1.-Math.abs(Math.hypot(x,z)-.046)/.00189))*.41;
   const grain0=14*(annual-.5)+24*(r-.5)+22*cells+13*noise-36*ring;
   return [183+grain0,143+grain0,109+.921*grain0,.362+.119*(r-.5)+noise*.075+ring*.274,
          .021*annual+.036*(r-.5)+noise*.019]
 });
 interiorLight(riftOak,'work');
 function sideTable(x,h,z,r=.32){
   contact([x,h,z],r*1.43,r*1.43,0,0);
   turned(brass,0x91744f,x,h,z,[[.004,.601*r],[.009,.641*r],[.018,.664*r],
     [.026,.666*r],[.031,.644*r],[.037,.381*r],[.042,.046],[.057,.034]],35);
   round(brass,0x97774c,x,h+.039,z,.033,.447,14);
   round(brass,0x97774c,x,h+.463,z,.036,.03,14,.106);
   turned(oak,0x9c7654,x,h,z,[[.489,r-.01],[.493,r-.005],[.497,r-.001],
       [.526,r],[.53,r-.002],[.532,r-.004]],47);
   const p=f.part(riftOak),key=Math.round(x*97+z*351);
   const yaw=grain(key,77)*tau,tint=grain(key,63)>.51?0xf2efe8:0xfdfbfb;
   const q=f.pt(p,x,h+.532,z,0,1,0,tint,.529,.482);
   for(let j=0;j<47;j++){
     const t=-j*tau/47,R=r-.004;
     f.pt(p,x+R*co(t),h+.532,z+R*si(t),0,1,0,tint,.529+R*co(t+yaw)/.931,.482+R*si(t+yaw)/.931);
     p.i.push(q,q+1+j,q+1+(j+1)%47)
   }
   if(grain(key,55)<.246)deskArt.flask(x+.09,h+.532,z-.071,0x624e3b,Math.abs(key)%7);
   wall(x,z,r*1.8,r*1.8,0,h,h+.61)
 }
 function workstation(x,y,z,a,kind){
   // Keep the existing seat and table random sequence independent of desktop detail.
   const pick=use([0x495663,0xa0a4a5,0x343538,0x878985]);
   if(kind){
     let style=0;
     for(let i=0;i<8;i++)style=(style+next())%1;
     deskArt.station(x,y,z,a,kind,pick,style,0)
   }else{
     const w=range(.134,.182),color=use([0x934f38,0x2e6559,0x24354f,0xedd19d]);
     deskArt.station(x,y,z,a,0,pick,color,w)
   }
 }
 const screenSpine=material('Acid etched dividers',{roughness:.495,transparent:true,opacity:.721,depthWrite:false});
 function footwell(L,h,w,a,pc,key){
   const stain=grain(key,31)>.58?0xbcb7a9:0xaaa79d;
   // Fitted ABS edges and under-table wire trough.
   for(const s of [-1,1])B(matt,stain,...L(0,h+.738,s*.604),w-.042,.013,.005,a);
   for(const end of [-1,1]){
     B(matt,stain,...L(end*(w*.5-.001),h+.738,0),.006,.012,1.188,a);
     const u=end*(w*.5-.161);
     for(const v of [-1,1])contact(L(u,h,v*.48),.146,.135,a);
     for(const s of [-1,1])B(matt,0x585751,...L(u,h+.054,s*.527),.06,.037,.017,a)
   }
   if(!pc&&grain(key,69)<.324)return;
   B(matt,pc?0x4f5051:0x83817d,...L(0,h+.607,0),w-.377,.096,.153,a);
   B(chrome,0xa2a2a1,...L(0,h+.552,0),w-.39,.015,.162,a);
   const sign=grain(key,73)<.5?1:-1,end=sign*(w*.5-.161);
   const line=(u,y,v)=>L(end-sign*u,h+y,v);
   const P=curve(line(.412,.581,.055),line(.217,.489,.177),line(.269,.421,.066),line(.082,.375,.057),6);
   curve(P[P.length-1],line(.017,.295,.065),line(.079,.178,.021),line(.056,.029,.067),6,P);
   conduit(matt,0x313437,P,.0073,6,false);
   B(matt,0x56575a,...line(.057,.027,.071),.092,.05,.089,a);
   if(!pc)return;
   B(screenSpine,0xcfd1c9,...L(0,h+.973,0),w-.156,.31,.007,a);
   B(chrome,0xa7a699,...L(0,h+1.128,0),w-.148,.013,.011,a);
   for(const s of [-1,1]){
     const u=s*(w*.5-.14);
     B(chrome,0x8c8e89,...L(u,h+.789,0),.089,.021,.063,a);
     B(chrome,0xa4a4a3,...L(u,h+.836,0),.031,.079,.029,a)
   }
 }
 function satchel(L,h,d,side,a,key){
   const [x,_,z]=L(d,h,side*.359),angle=a+(side>0?0:PI)+.392*(grain(key,38)-.5);
   const P=local(x,z,angle),c=[0x26303b,0x38312c,0x5f4033,0x345661,0x743e35,0x735d44][(grain(key,82)*6)|0];
   const body=(u,t,v,q)=>P(.139*u*(1-.097*t)+q,h+.006+.369*t-.018*t*u*u,v*.077-.028*t);
   const front=(u,t,v)=>P(.121*u,h+.041+.177*t,v*.027+.071-.011*t);
   padding(cloth,c,body,{n:14,key,back:true});
   padding(cloth,rgba(c,1.164),front,{n:12,key,light:true,back:true});
   contact(P(0,h,0),.387,.268,angle,0);
   for(const side of [-1,1]){
     const s=side*.082;
     const strap=curve(P(s,h+.071,-.074),P(s*1.027,h+.141,-.166),P(s*.827,h+.37,-.163),P(s*.58,h+.344,-.078),8);
     conduit(cloth,0x24252a,strap,.011,6,false)
   }
   const loop=curve(P(-.046,h+.345,-.031),P(-.07,h+.424,-.024),P(.056,h+.419,-.035),P(.049,h+.346,-.031),7);
   conduit(cloth,0x242428,loop,.007,5,false);
   const zip=curve(P(-.112,h+.158,.074),P(-.12,h+.246,.078),P(.102,h+.238,.067),P(.118,h+.159,.079),10);
   conduit(matt,0x212427,zip,.00296,4,false);
   rod(chrome,0xb3aca0,zip[3],P(-.061,h+.194,.095),.003,.005,6)
 }
 function table(x,h,z,a,count=2,pc=false,actors=[]){
   const L=local(x,z,a),W=count*.925;
   footwell(L,h,W,a,pc,Math.floor(88*x+95*z+83*h));
   B(resin,0xeae7e0,...L(0,h+.756,0),W,.046,1.21,a,.009);
   B(chrome,0x9fa19c,...L(0,h+.698,0),W-.107,.075,.127,a);
   for(let s of [-1,1]){
     const x0=s*(W*.5-.161);
     B(chrome,0x9b9b99,...L(x0,h+.39,0),.071,.681,.126,a,.007);
     B(chrome,0x8c8d86,...L(x0,h+.054,0),.066,.053,1.065,a,.018);
     for(let v of [-1,1])B(matt,0x474744,...L(x0,h+.025,.48*v),.074,.049,.067,a);
   }
   wall(x,z,W,1.21,a,h,h+.79);
   for(let i=1;i<count;i++)deskArt.power(L,h+.779,.925*(i-count*.5),a);
   if(!pc&&(h>3||Math.abs(x)>64||z>10))deskArt.readingLamp(L,h+.779,a,0,W);
   for(let s of [-1,1])for(let i=0;i<count;i++){
     let j=i+((s>0)?count:0),d=.925*(.5+i-count*.5),ang=a+(s===1?PI:0);
     const [u,,v]=L(d,h,s*range(.829,.858)),actor=actors[j]??null;
     if(actor!==null&&((j+actors.length*3)%4!==3)){
       const sg=d===0?1:d>0?-1:1;
       satchel(L,h,d+.273*sg,s,a,Math.floor(x*331+z*276+143*j))
     }
     const study=!pc&&actor!==null&&[0,2,5,6,11].includes(actor);
     chair(u,h,v,ang+range(-.18,.18)*(actor===null?1:.32),use([0xb13933,0x913131,0x948981,0x431e20]),0,actor,actor!=null?(study?'study':'type'):'read');
     if(pc||actor!=null||next()<.234){
       const [x1,,z1]=L(d,h,s*(pc?.223:.397));workstation(x1,h+.779,z1,ang+PI,pc?2:study?3:actor!=null?1:0);
       if(next()<.58)deskArt.flask(...L(d+.283,h+.779,s*.315),use([0x6a8589,0xa54b43,0xeee6d6]),j+Math.floor(Math.abs(x)))
     }
   }
 }
 // Needle sprays rise in loose whorls then bend under their own weight.
 // The lower fronds, branch collar and slipped planter are visible from
 // both sides of the curved flight, so these are real folded leaf meshes.
 function islandPine(x,y,z,h,r){
   const h0=r*1.107;
   const pot=0x92877b,pale=0xb6a691;
   turned(resin,pot,x,y,z,[[.006,.658*r],[.018,.841*r],[.049,.879*r],[.063,.796*r],
      [.074,.763*r],[h0-.081,.915*r],[h0-.075,.96*r],[h0-.047,.986*r],
      [h0-.009,.977*r],[h0,.951*r],[h0-.003,.872*r],[h0-.073,.861*r]],30);
   round(matt,0x392f24,x,y+h0-.063,z,r*.882,.019,25);
   round(resin,pale,x,y+h0-.061,z,r*.985,.013,28,.988*r);
   const top=y+h*1.346,base=y+h0-.053,start=[x,base,z],tip=[x+.031,top,z-.017];
   rod(oak,0x674e38,start,tip,.029,.005,8,false);
   for(let i=0;i<35;i++){
     const a=grain(i,91)*tau,R=r*Math.sqrt(grain(i,29))*.785;
     const X=x+co(a)*R,Z=z+si(a)*R;
     rod(oak,grain(i,52)>.6?0x67513b:0x4b3925,[X,base+.011,Z],[X+.039*co(a),base+.014,Z+.031*si(a)],.012,.009,4,false)
   }
   const leaf=f.part(leaves);
   for(let layer=0;layer<13;layer++)for(let spoke=0;spoke<6;spoke++){
     const k=layer*6+spoke,t=layer/12,ang=tau*spoke/6+layer*1.339+grain(k,16)*.34;
     const X=co(ang),Z=si(ang),startY=base+(top-base)*(.209+.738*t)+.061*(grain(k,73)-.5);
     const length=(.177+.912*Math.pow(1-t,.823))*(.768+.288*grain(k,55));
     const drop=(.667-.965*t)*length;
     const bend=(grain(k,67)-.5)*.151;
     const strand=(u,d=0)=>[x+.03*t+length*u*X-(d+bend*u*u)*Z,startY+length*.103*si(PI*u)-drop*u*u,
               z-.012*t+length*u*Z+(d+bend*u*u)*X];
     const branch=Array.from({length:8},(_,i)=>strand(i/7));
     conduit(oak,0x48542a,branch,[.0081,.0073,.006,.005,.004,.003,.002,.0014],5,false);
     const pairs=Math.floor(7+13*length);
     for(let n=0;n<pairs;n++)for(let side of [-1,1]){
       const u=(n+grain(k,n,79)*.35)/pairs,V=u*.883+.107;
       const id=2*k*24+2*n+side,scale=(.067+length*.194)*(.709+.419*grain(id,77))*(1-.88*u*u);
       const d=side*scale*(.764+.163*grain(k,n,50));
       const fall=scale*(.329+.536*grain(id,21)-.246*t);
       const tone=[0x40572a,0x314923,0x527136,0x435f2a,0x4c692f,0x375023][Math.floor(grain(id,47)*6)];
       const path=Array.from({length:5},(_,j)=>{
         const q=j*.25,p=strand(V+q*scale*.42/length,d*q);
         p[1]+=scale*.115*si(PI*q)-fall*q*q;return p
       });
       for(let j=0;j<5;j++){
         const q=j/4,p=path[j],width=(.009+.014*length)*(.017+.983*Math.pow(si(PI*(.061+q*.939)),.61));
         const slope=1.68*q*fall/scale-.15*co(PI*q);
         const n0=-side*Z*slope,n2=side*X*slope;
         for(let i of [-1,0,1]){
           const u=n0+.39*i*X,v=n2+.39*i*Z,l=1/Math.hypot(u,1,v);
           const w=i*width;
           const idx=f.pt(leaf,p[0]+w*X,p[1]-.44*Math.abs(w),p[2]+w*Z,u*l,l,v*l,
                 tone,q*scale,w,.746+.346*q+.162*t-.113*Math.abs(i));
           if(j&&i>-1){
             if(side>0)leaf.i.push(idx-4,idx-1,idx,idx-4,idx,idx-3);
             else leaf.i.push(idx-4,idx,idx-1,idx-4,idx-3,idx)
           }
         }
       }
     }
   }
   for(let j=0;j<8*(1+19*4);j++)next()
 }
 function plant(x,y,z,h=2.19,r=.375){
   if(x===-53.418&&h===2.494){
     islandPine(x,y,z,h,r);
     wall(x,z,r*1.9,r*1.9,0,y,y+h);return
   }
   // Two chair backs intersected tall pots in the previous interior.
   // Keep the original occupied footprint but tuck the planter above the
   // back at that station. Nothing projects into the walking corridor.
   const x0=x,y0=y,h1=h,r0=r;
   const wallPlanter=x===-48.061&&(z===19.312||z===33.037);
   if(wallPlanter){
     x=-48.409;y+=1.173;r=.198;h=Math.max(.779,h-.813);
     B(chrome,0x6a6559,-48.596,y+.043,z,.048,.336,.263);
     B(brass,0x90734d,-48.481,y-.011,z,.298,.029,.287,0,.008)
   }
   const wallHeight=r*1.41;
   turned(resin,0x786052,x,y,z,[[0,.72*r],[.014,.764*r],[wallHeight*.93,.964*r],[wallHeight,r],[wallHeight,r*.862]],22);
   round(matt,0x332b1f,x,y+wallHeight-.062,z,r*.921,.052,22);
   for(let j=0;j<8;j++){
     let a=j*tau/8,C=co(a),S=si(a),len=range(.6,1)*h;
     const u=x+C*(wallPlanter?.098:.243),v=z+S*(wallPlanter?.186:.243),Y=y+len;
     rod(oak,0x674f36,[x+C*.146,y+wallHeight-.045,z+S*.146],[u,Y,v],.015,.006,6,false);
     for(let k=0;k<19;k++){
       let s=k/19,t=k*2.4199541,dx=co(t),dz=si(t);
       const start=[u,Y-s*(len-wallHeight)*.74,v];
       let l=range(.189,.489),w=l*range(.079,.218),dy=range(-.46,.33);
       const tint=use([0x293a1e,0x748344,0x416134,0x4c712e,0x627644,0x314a2e]);
       if(wallPlanter){l*=.477;w*=.623}
       let part=f.part(leaves);
       for(let k=0;k<=4;k++){
         let phi=k*.25;
         for(let i=-1;i<=1;i++){
           let b=i*(.028+.94*si(PI*phi))*w;
           const X=start[0]+dx*l*phi+b*dz,Z=start[2]+dz*l*phi-b*dx;
           let Y=start[1]+l*(dy*phi+.189*si(PI*phi))+.211*Math.abs(b);
           const slope=dy+.189*PI*co(PI*phi),ax=-dx*slope-.211*dz*i,az=-dz*slope+.211*dx*i;
           const inv=1/Math.hypot(ax,1,az);
           const d=f.pt(part,X,Y,Z,ax*inv,inv,az*inv,tint,phi*l,b,.721+.28*phi);
           if(k&&i>-1)part.i.push(d-4,d-1,d,d-4,d,d-3);
         }
       }
     }
   }
   wall(x0,z,r0*1.9,r0*1.9,0,y0,y0+h1)
 }
 const deskArt=melvilleDeskDetails({T,root,f,PI,co,si,local,texture,material,B,Q,rod,round,turned,conduit,curve,matt,resin,white,paper,cloth,chrome,brass});
 function finish(){printAtlas();deskArt.finish();return f.flush()}
 return {T,D,root,f,PI,tau,co,si,walls,lights,views,range,next,use,rgba,B,Q,rod,wall,local,label,roomLight,place,round,turned,chair,sideTable,workstation,table,plant,finish,material,texture,finishWork,deskArt,...mats};
}

// Printed matter, reading props and computer hardware for both reading rooms.
// The exhibition graphics, study material and screen mockups are original set dressing.
function melvilleDeskDetails(A){
 const {T,root,f,PI,co,si,local,texture,material,B,Q,rod,round,turned,conduit,curve,matt,resin,white,paper,cloth,chrome,brass}=A;
 const ink='#222c37',red='#a02c3e',chalk='#f7f3e9',teal='#007769',sand='#efcb7c',sea='#25536d';
 const palettes=[
    ['#e6d8bb','#994235','#182f3e','#cf9957'],
    ['#172a40','#dad7ce','#df6f42','#748fa6'],
    ['#304c44','#eddcb9','#d9926e','#78a8a0'],
    ['#e4e2db','#272933','#b32b34','#85869b'],
    ['#eae5cf','#374963','#aa4839','#82b2ac'],
    ['#93473c','#faeaca','#212a31','#c58a56'],
    ['#274056','#e4f0ec','#e5c179','#6fa1b0'],
    ['#e4d9ca','#5e333a','#264566','#b66746']
 ];
 // This generator has its own seed so changing the artwork cannot move a chair.
 let rng=613967,serial=0;
 const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 function pen(g){
   const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   const text=(txt,x,y,sz,c=ink,w=1000,weight=400,font='"Segoe UI",Arial,sans-serif')=>{
     g.fillStyle=c;g.font=weight+' '+sz+'px '+font;g.textAlign='left';g.textBaseline='alphabetic';g.fillText(txt,x,y,w)
   };
   const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()};
   const path=(pts,c,w=1,closed=false)=>{
     g.beginPath();for(let i=0;i<pts.length;i++)g[i?'lineTo':'moveTo'](...pts[i]);
     if(closed){g.closePath();g.fillStyle=c;g.fill()}
     else{g.lineWidth=w;g.strokeStyle=c;g.stroke()}
   };
   const chart=(x,y,w,h,variant,dark=false)=>{
     const fg=dark?'#91a3bf':'#8e9ba8',grid=dark?'#3e4a5b':'#e1e4e7';
     for(let j=0;j<=4;j++){
       rect(x,y+h*j/4,w,1.5,grid);text(String(4-j),x-17,y+h*j/4+5,12,fg)
     }
     for(let i=0;i<6;i++){
       const q=x+(w-15)*i/5;
       text(['Jan','Mar','May','Jul','Sep','Nov'][i],q,y+h+19,12,fg);
       rect(q,y,1,h,grid)
     }
     for(let i=0;i<2;i++){
       let pts=[];
       for(let k=0;k<=122;k++){
         const t=k/122;
         const z=.5+.149*si(t*8+variant+i*.57)+.092*co(t*23+i*.52)+.073*(random()-.5)+(i-.5)*.24;
         pts.push([x+w*t,y+h*z])
       }
       path(pts,(dark?['#80cfb9','#e8bd76']:[teal,red])[i],Math.max(w/165,1.8))
     }
   };
   const lines=(x,y,w,h,count,c)=>{
     for(let i=0;i<count;i++){
       const max=x+w*(i%5===4?.63:.985);let a=x;
       while(a+4<max){
         let ww=Math.min(max-a,w*(.028+.119*random()));
         rect(a,y+h*i,ww,h*.37,c);a+=ww+h*.32
       }
     }
   };
   return {rect,text,path,circle,chart,lines}
 }
 function atlas(title,cols,rows,draw,n=2048){
   const w=n/cols,h=n/rows;
   return texture(n,g=>{
     // Navigation tests provide a minimal 2D stub. Geometry is identical there.
     if(!g.save||!g.beginPath)return;
     const p=pen(g);
     for(let i=0;i<cols*rows;i++){
       g.save();g.translate(w*(i%cols),h*Math.floor(i/cols));
       g.beginPath();g.rect(0,0,w,h);g.clip();draw(i,g,p);g.restore()
     }
   },title)
 }
 function display(i,g,{rect,text,path,circle,chart,lines}){
   const dark=i===2||i===7;
   rect(0,0,1024,512,dark?'#172432':'#e4e7eb');
   rect(0,0,1024,25,dark?'#243144':'#2a313b');
   const title=['Research   /   Sources','Field notebook   /   Working draft','Notebook   /   Shoreline','Data   /   Observations','Field notebook   /   Methods','Course reader   /   Visual studies','Presentation   /   Landscape','Research   /   Visual analysis'][i];
   for(let j=0;j<3;j++)circle(19+j*14,13,4.35,['#d37066','#e6b35d','#74b293'][j]);
   text(title,76,18,14,'#d3d9e2',525,500);text('STUDY   /   '+String(i+1).padStart(2,'0'),903,18,12,'#d3d9e2');
   if(i===0){
     rect(0,25,1024,487,'#f9f9f7');rect(0,25,1024,73,'#852836');
     text('University Libraries',29,70,29,'white',318,600,'Georgia,serif');
     text('Discover     •     Databases     •     Journal finder     •     Research help',493,68,15,'#fdf0e4',487);
     rect(0,98,1024,71,'#e6ded1');rect(121,111,754,43,'#fff');
     text('Long Island Sound    /    coastal systems',136,138,19,ink,550);rect(762,111,115,43,red);text('Search',789,138,18,'white');
     text('Refine results',36,212,19,ink,184,600);
     for(let k=0;k<5;k++){
       rect(38,237+38*k,13,13,'#ced5d9');text(['Peer reviewed','Full text','Books','Articles','Maps'][k],62,249+38*k,16,sea)
     }
     ['Salt marshes of the North Shore','Mapping the Sound','Water, sediment and time','A coastal field notebook'].forEach((s,j)=>{
       const y=190+j*81;rect(264,y,42,59,[sea,red,teal,ink][j]);rect(269,y+10,29,2,chalk);
       text(s,326,y+15,21,sea,603,600);lines(326,y+27,478,10,2,'#889196');text('Available online',326,y+60,14,teal);
       rect(254,y+69,720,1.6,'#dededc')
     })
   }else if(i===2||i===7){
     rect(0,24,193,488,'#213145');text('WORKSPACE',21,57,16,'#c5cfdb',159,600);
     ['Field notes','Samples','Shoreline','Methods','Reports','Figures'].forEach((s,k)=>{if(k===2)rect(0,134,193,29,'#385574');text(s,34,84+34*k,16,'#c0d2e7')});
     text('Seasonal transects',233,84,33,'#ecf3ef',710,500);
     text('Surface profile    /    mean and uncertainty',235,115,18,'#99b8d2');
     if(i===2){
       const code=['t = np.linspace(0, 1, 120)','surface = np.interp(t, samples.x, samples.z)','limit = np.percentile(surface, 95)','plot(t, surface, color="sea")'];
       code.forEach((s,k)=>{text(String(k+1),235,161+k*21,15,'#668396');text(s,271,161+k*21,16,k===3?'#eed493':'#87d4c2',670,400,'Consolas,monospace')})
     }
     chart(267,i===2?257:162,658,i===2?161:242,i,true);
     rect(235,465,17,3,'#80cfb9');text('East shore',264,474,16,'#adbecb');rect(389,465,17,3,'#e8bd76');text('West shore',418,474,16,'#adbecb')
   }else if(i===3){
     rect(0,25,1024,70,'#e9edec');rect(0,25,1024,31,'#2a6757');text('File       Edit      Format       Insert       Data       View       Analysis',19,45,14,'#fff');
     text('Mean       12.0      /      Dataset 03',31,80,14,ink);
     rect(0,95,1024,417,'#fff');
     for(let j=0;j<16;j++)rect(0,95+j*27,1024,1,'#c3cbd0');
     for(let k=0;k<10;k++){
       rect(20+106*k,95,1,420,'#c3cbd0');text(String.fromCharCode(65+k),68+106*k,115,14,ink);
       for(let j=0;j<13;j++){
         if(j===0)rect(21+106*k,123,105,25,'#d6e9dd');
         text(j===0?['Site','Length','Depth','Mean','Slope','Range','Area','Delta','Total','Notes'][k]:k?(random()*67.92).toFixed(2):'SB–'+String(j).padStart(2,'0'),28+106*k,141+27*j,14,ink,93)
       }
     }
     rect(489,170,494,296,'#d8dbde');rect(489,167,491,295,'#fff');
     text('Transect summary',529,201,19,ink,410,600);chart(542,224,403,192,5)
   }else{
     rect(0,25,1024,44,'#fff');text('Document    •    Layout    •    Review    •    Export',24,53,15,ink);
     rect(0,69,174,443,'#d0d7dd');
     for(let k=0;k<4;k++){
       rect(28,88+k*117,116,101,k===0?'#ab4151':'#aebbc8');rect(31,91+k*117,110,95,'white');
       rect(39,101+k*117,59,4,ink);lines(40,113+k*117,92,6,10,'#9dabae')
     }
     rect(215,91,783,474,'#aeb7bd');rect(212,88,781,474,'#fff');
     if(i===6){
       rect(212,88,781,461,'#244b53');circle(820,233,92,sand);
       for(let k=0;k<5;k++){
         const p=[[212,532]];
         for(let x=212;x<1006;x+=7)p.push([x,316+42*k+35*si(.012*x+k)+19*co(.024*x+1.26*k)]);
         p.push([1000,532]);path(p,['#5b8d8e','#497677','#bd8056','#b6553a','#263844'][k],1,true)
       }
       text('The living edge',265,186,56,chalk,440,600,'Georgia,serif');text('Observing a changing shoreline',266,223,22,'#fff')
     }else{
       text(['','The geometry of a coastline','','','Light beneath the canopy','Reading the landscape'][i],255,154,37,ink,680,600,'Georgia,serif');
       text('FIELD OBSERVATIONS   /   NOTES AND DIAGRAMS',257,187,14,red,491,600);rect(255,204,692,2,'#cbd0d3');
       lines(256,228,295,14,20,'#737a80');
       if(i===5){
         rect(581,224,354,168,'#a8baa9');circle(835,289,40,'#f7dda8');
         for(let k=0;k<14;k++)path([[581,312+6*k],[651,267+5*k],[752,342+4*k],[848,296+5*k],[935,331+4*k]],sea,2)
       }else chart(613,246,294,121,i);
       text('Fig. 1    •    Seasonal profile',583,413,13,red);lines(582,435,358,13,5,'#777e84')
     }
   }
 }
 const monitors=atlas('Student displays',2,4,display);
 const lcd=material('LCD workstations',{map:monitors,emissiveMap:monitors,emissive:0xdfefff,emissiveIntensity:.441,roughness:.286});
 function printed(m,P,R,S,U,cell,cols,rows,pad=.003,color=0xffffff){
   Q(m,P,R,S,U,color);
   const b=f.part(m),u=(cell%cols)/cols,v=1-Math.floor(cell/cols)/rows;
   b.t.splice(b.t.length-8,8,u+pad,v-1/rows+pad,u+1/cols-pad,v-1/rows+pad,u+1/cols-pad,v-pad,u+pad,v-pad)
 }

 function sheet(i,g,{rect,text,path,circle,chart,lines}){
   const [bg,fg,accent,minor]=palettes[i%8],bottom=684;
   if(i>=8){
     rect(0,0,512,bottom,'#f9f6eb');rect(38,40,436,1.4,'#858478');
     text(i<10?'The shore and its setting':'Measuring the canopy',40,30,13,ink,360,400,'Georgia,serif');text('0'+(i+8),439,30,12,red);
     if(i%2===0){
       text(i===8?'Surface currents':'A forest profile',42,96,41,ink,405,500,'Georgia,serif');
       text(i===8?'4.1     /     Variations across an estuary':'6.2     /     Seasonal change',44,126,17,red);
       lines(43,156,427,13,11,'#6a645b');chart(78,330,373,146,i);text('Figure     /     Annual comparison',44,521,14,sea);
       lines(43,544,427,13,8,'#6a645b')
     }else{
       lines(42,76,208,12,26,'#6a645b');lines(264,76,206,12,48,'#6a645b');
       rect(42,410,200,159,'#94b1ab');
       for(let j=0;j<12;j++){
         const points=[];for(let k=0;k<=36;k++)points.push([48+k*5.2,469+6.2*j+22*co(k*.193+j*.11)+14*si(k*.217+j*.04)]);
         path(points,sea,1.5)
       }
       text('Field profile  /  02',44,593,14,sea);lines(44,612,204,12,4,'#6a645b')
     }
     return
   }
   rect(0,0,512,bottom,bg);
   const title=['On the Sound','Under one sky','In the stacks','Built forms','Passing time','Late October','Tidal field','By the bay'][i];
   const sub=['Long Island   /   Shorelines','Celestial charts','A library in motion','Campus architecture','Oral histories','Student work   /   Color','Student work   /   Line','Student work   /   Space'][i];
   const imprint=i<5?'UNIVERSITY ARCHIVES':'STUDENT EXHIBITION';
   text(imprint,35,53,15,fg,325,700);rect(35,71,439,2,fg);
   text('0'+(i+1),428,54,23,fg,44,500);text(title,32,148,58,fg,453,500,'Georgia,serif');
   text(sub,36,181,19,fg,442,500);rect(35,608,439,2,fg);
   text('STONY BROOK    /    UNIVERSITY LIBRARIES',36,646,15,fg,444,600);
   g.save();g.beginPath();g.rect(35,217,439,365);g.clip();
   if(i===0||i===7){
     rect(34,216,444,370,minor);circle(334,334,74,bg);
     for(let j=0;j<7;j++){
       const pts=[[24,592]];
       for(let x=26;x<492;x+=6)pts.push([x,363+j*34+44*si(x*.013+j*.76)+18*co(x*.023+j*.19)]);
       pts.push([493,593]);path(pts,[fg,accent,bg,minor,fg,accent,fg][j],1,true)
     }
   }else if(i===1){
     const X=257,Y=412;
     for(let j=0;j<210;j++)circle(38+431*random(),220+358*random(),.55+1.7*random(),fg);
     for(let r=44;r<207;r+=29){
       g.beginPath();g.arc(X,Y,r,0,PI*2);g.strokeStyle=minor;g.lineWidth=.9;g.stroke()
     }
     for(let j=0;j<8;j++){const a=j*PI/8;path([[X-220*co(a),Y-220*si(a)],[X+220*co(a),Y+220*si(a)]],minor,.68)}
     circle(X,Y,46,accent);circle(X-17,Y-11,42,bg);
     path([[82,462],[140,358],[231,313],[311,360],[382,331],[438,380]],fg,2.6);
     for(let [x,y] of [[82,462],[140,358],[231,313],[311,360],[382,331],[438,380]])circle(x,y,5,fg)
   }else if(i===2){
     for(let j=0;j<3;j++){
       let k=40;
       while(k<435){
         const w=8+19*random(),h=56+48*random(),c=[fg,minor,accent][(random()*3)|0],y=333+j*118;
         rect(k,y-h,w,h,c);rect(k+2,y-h+12,w-4,2,bg);rect(k+2,y-14,w-4,6,bg);k+=w+4
       }
       rect(35,335+j*118,438,3,fg)
     }
   }else if(i===3){
     circle(386,302,77,accent);rect(35,356,437,222,fg);
     for(let j=0;j<11;j++){
       let x=39+j*42;
       path([[x,359],[x+20,343],[x+41,359],[x+41,568],[x+33,562],[x+33,379],[x+22,374],[x+11,379],[x+11,562],[x,569]],bg,1,true);
       for(let k=0;k<5;k++)rect(x+12,401+k*36,20,1.6,minor)
     }
     rect(83,274,215,59,fg);rect(83,340,216,14,minor);
     for(let j=0;j<8;j++)rect(90+j*26,284,16,39,bg)
   }else if(i===4){
     for(let j=0;j<115;j++){
       let h=18+141*Math.abs(si(.135*j)*co(.045*j))*(.24+.76*random());
       rect(35+j*3.9,397-h,2.83,h*2,[accent,fg,minor][Math.floor(j/39)])
     }
     rect(35,396,438,1,fg)
   }else if(i===5){
     circle(240,386,159,minor);
     for(let j=0;j<13;j++){
       const x=30+j*36;
       path([[246,581],[x,304+64*co(j*.9)]],fg,2.5);
       for(let k=0;k<5;k++){
         const u=x+random()*35-15,v=280+111*co(j*.85)+44*random();
         path([[u-24,v],[u-6,v-17],[u+33,v-8],[u-4,v+12]],k%2?fg:accent,1,true)
       }
     }
   }else{
     for(let j=0;j<37;j++){
       const pts=[];
       for(let x=20;x<495;x+=3)pts.push([x,238+9*j+32*si(x*.026+j*.33)+38*co(x*.012+j*.04)]);
       path(pts,j%5===0?accent:j%3===1?minor:fg,j%5===0?3.3:1.53)
     }
   }
   g.restore()
 }
 const prints=atlas('Archives, student exhibition and open books',4,3,sheet);
 const stock=material('matte press sheets',{map:prints,roughness:.865});
 function exhibit(x,y,z,a,w,h,i,framed=true){
   const L=local(x,z,a);
   if(framed){
     B(matt,0x453c33,...L(0,y,.024),w+.194,h+.2,.052,a,.008);
     B(paper,0xebe4d3,...L(0,y,.055),w+.165,h+.173,.014,a);
   }
   const d=framed?.065:0;
   printed(stock,L(-w*.5,y-h*.5,d),L(w*.5,y-h*.5,d),L(w*.5,y+h*.5,d),L(-w*.5,y+h*.5,d),i,4,3);
   if(framed){
     B(paper,0xf0ebdf,...L(w*.5-.021,y-h*.5-.191,.013),.239,.098,.021,a);
     for(let k=0;k<3;k++)B(matt,0x504a3e,...L(w*.5-.033-(k===2?.024:0),y-h*.5-.173-.017*k,.024),k===2?.131:.179,k===0?.010:.004,.002,a)
   }
 }

 const rows=[
   ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','Del','Home','End'],
   ['~','1','2','3','4','5','6','7','8','9','0','-','=','Back','PgUp'],
   ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','|','PgDn'],
   ['Caps','A','S','D','F','G','H','J','K','L',';',"'","Enter"],
   ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift','↑'],
   ['Ctrl','Fn','Alt',' ','Alt','Ctrl','←','↓','→']
 ];
 const shelfColors=['#444947','#5c4038','#926e4c','#727b68','#475762','#76605e','#be9e6a','#3a3741','#542d31','#233452','#474e59','#8b483e'];
 const titles=['GEOGRAPHY','ECOLOGY','ISLANDS','JOURNAL','MODERN ART','REVIEW','LANDSCAPE','VOLUME','LETTERS','THE SOUND','RESEARCH','ANNUAL'];
 function legends(g){
   if(!g.save||!g.beginPath)return;
   const {rect,text}=pen(g);rect(0,0,1536,768,'#303237');
   for(let j=0;j<rows.length;j++)rows[j].forEach((s,i)=>{
     g.save();g.translate(i*96,j*128);rect(0,0,96,128,(i+j)%4===1?'#343639':'#303236');
     g.font='500 '+(s.length===1?43:26)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f2f0e5';
     g.fillText(s,48,63,74);
     if(s==='J'||s==='F')rect(33,102,29,4,'#8e928e');g.restore()
   });
   for(let k=0;k<32;k++){
     const c=shelfColors[k%shelfColors.length],foil=k%3===0?'#edcd8d':'#e3d6b0';
     g.save();g.translate(96*(k%16),768+384*Math.floor(k/16));
     rect(0,0,96,384,c);
     rect(5,0,3,384,'rgba(255,235,191,.17)');rect(87,0,5,384,'rgba(0,0,0,.2)');
     if(k%4!==2)for(let n of [21,27,258])rect(9,n,77,2,foil);
     g.save();g.translate(40,47);g.rotate(PI*.5);
     text(titles[(k*5+1)%titles.length],0,0,22,foil,192,600,'Georgia,serif');g.restore();
     text(String(1+(k*7)%28).padStart(2,'0'),31,284,19,foil,48,600,'Georgia,serif');
     if(k%9!==5){
       rect(6,296,84,67,'#dfdbc3');rect(7,343,82,6,k%2?'#9a3b36':'#577168');
       text(['NA','HH','PN','QE','PF','DS'][k%6]+' '+(180+k*23),13,318,16,ink,69,500,'Consolas,monospace');
       text('.'+String.fromCharCode(65+k%26)+(322+k),13,337,16,ink,69,500,'Consolas,monospace')
     }
     g.restore()
   }
 }
 const lettering=texture(1536,legends,'Shelf marks and key legends');
 const register=material('cloth spine and foil',{map:lettering,roughness:.708});
 function spine(L,u,y,z,w,h,i){
   const x1=u-w*.5,x2=u+w*.5;
   printed(register,L(x1,y,z),L(x2,y,z),L(x2,y+h,z),L(x1,y+h,z),32+(i%32),16,4,.0013)
 }
 const keyMat=material('ABS keycaps',{map:lettering,roughness:.545});
 const instances=[];
 function keyset(){
   if(!instances.length)return;
   const arr={p:[],n:[],c:[],i:[],t:[]};
   const unit=(s,j)=>j===0?1:s===' '?6.15:s==='Shift'?2.33:s==='Enter'?2.1:s==='Caps'?1.81:s==='Tab'?1.45:s==='Back'?1.76:s.length>1?1.23:1;
   rows.forEach((keys,j)=>{
     const pitch=.348/keys.reduce((q,k)=>q+unit(k,j),0),dz=.0186,d=.00828;
     let edge=-.174;
     keys.forEach((s,i)=>{
       const w=pitch*unit(s,j)/2-.0013,x=edge+w+.0013,z=dz*(j-2.5);edge+=2*(w+.0013);
       const q=.00139,vertices=[[-w+q,d],[w-q,d],[w,d-q],[w,-d+q],[w-q,-d],[-w+q,-d],[-w,-d+q],[-w,d-q]];
       const center=f.pt(arr,x,.005,z,0,1,0,0xffffff,(i+.5)/16,1-(j+.5)/12);
       for(let l=0;l<=1;l++)for(let v=0;v<8;v++){
         const [dx,dz]=vertices[v],u=dx/w,t=dz/d;
         let nx=Math.sign(dx)*(Math.abs(dx)===w?1:.416),nz=Math.sign(dz)*(Math.abs(dz)===d?1:.416),ny=l?.25:1.61;
         const b=Math.hypot(nx,ny,nz);
         f.pt(arr,x+dx+l*u*.00062,l?0:.005,z+dz+l*t*.00062,nx/b,ny/b,nz/b,l?0x747579:0xe2e4e1,(i+.5+.455*u)/16,1-(j+.5+.455*t)/12)
       }
       for(let v=0;v<8;v++){
         const p=center+1+v,r=center+1+(v+1)%8;
         arr.i.push(center,p,r,p,p+8,r+8,p,r+8,r)
       }
     })
   });
   const geo=new T.BufferGeometry();
   for(let [name,field,k] of [['position','p',3],['normal','n',3],['color','c',3],['uv','t',2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr[field],k));
   geo.setIndex(arr.i);
   const obj=new T.InstancedMesh(geo,keyMat,instances.length);
   obj.name='Melville • sculpted keycaps';obj.userData.skipContact=true;obj.castShadow=false;obj.receiveShadow=true;
   instances.forEach((m,i)=>obj.setMatrixAt(i,m));obj.computeBoundingSphere();root.add(obj)
 }
 function mouse(L,y,a){
   const [x,,z]=L(.258,0,.182),small=local(x,z,a+.083);
   const low=0x292c31;
   B(matt,low,...small(0,y+.009,0),.062,.017,.101,a+.083,.0085);
   B(resin,0x4a5055,...small(0,y+.018,.008),.059,.025,.083,a+.083,.012);
   for(let s of [-1,1])B(matt,0x45494e,...small(.015*s,y+.019,-.022),.028,.018,.054,a+.083,.007);
   B(matt,low,...small(0,y+.027,-.028),.006,.008,.019,a+.083,.003)
 }
 function cord(L,points,r=.00225){
   conduit(matt,0x282a2c,points.map(p=>L(...p)),r,5,false)
 }
 function flask(x,y,z,c,i){
   const metal=i%3===1,cap=i%4===0?0xddd6c8:0x272c31;
   if(metal){
     turned(chrome,c,x,y,z,[[0,.031],[.005,.035],[.155,.035],[.164,.032],[.178,.021],[.196,.021]],12);
     round(chrome,0xa09b92,x,y+.185,z,.023,.008,12);round(matt,cap,x,y+.193,z,.024,.022,12)
   }else{
     const h=i%2?.157:.134;
     round(paper,0xe5dbc8,x,y,z,.033,h,16,.045);
     round(cloth,c,x,y+.049,z,.039,.063,16,.044);
     round(matt,cap,x,y+h-.005,z,.048,.011,18);
     round(matt,cap,x,y+h+.006,z,.045,.008,18,.042);
     round(resin,0xaba69e,x,y+h+.014,z,.034,.001,14);B(matt,0x161719,x,y+h+.015,z+.034,.017,.002,.005)
   }
 }

 function power(L,y,d,a){
   B(matt,0x585852,...L(d,y+.002,0),.306,.008,.085,a,.003);
   B(resin,0x303332,...L(d,y+.005,0),.292,.005,.071,a);
   for(let s of [-1,1]){
     for(let k=0;k<2;k++){
       const p=s*(.088+k*.037);
       B(matt,0x707572,...L(d+p,y+.009,0),.032,.006,.044,a);
       for(let t of [-1,1])B(matt,0x242827,...L(d+p+.006*t,y+.0124,-.006),.003,.001,.012,a);
       B(matt,0x242827,...L(d+p,y+.0124,.009),.005,.001,.006,a)
     }
     B(chrome,0x999792,...L(d+s*.056,y+.009,0),.019,.006,.041,a);
     for(let side of [-1,1])B(matt,0x1b2529,...L(d+s*.056,y+.0124,side*.009),.014,.001,.005,a)
   }
 }
 function document(L,y,a,turn){
   const col=[0x964037,0x284553,0x49695e,0xa77833][turn%4],w=.158,d=.218;
   B(cloth,col,...L(0,y+.001,0),2*w+.016,.002,d+.009,a);
   B(cloth,0x46353a,...L(0,y+.006,0),.011,.009,d+.007,a);
   for(let s of [-1,1]){
     const page=8+((turn>>1)%2)*2+(s>0?1:0);
     B(paper,0xe6dfd1,...L(s*.082,y+.005,0),w,.006,d,a);
     for(let k=0;k<4;k++)B(paper,k%2===0?0xd0c4a9:0xeae4d1,...L(s*.082,y+.0029+.00137*k,.1095),w-.002,.0008,.0008,a);
     const arc=t=>.0086+.0049*Math.exp(-Math.pow((t-.17)*3.8,2))-.0017*Math.exp(-t*14);
     for(let k=0;k<8;k++){
       const t0=k/8,t1=(k+1)/8,beg=s===1?t0:t1,end=s===1?t1:t0;
       const left=L(s*(.003+beg*w),y+arc(beg),d*.5),right=L(s*(.003+end*w),y+arc(end),d*.5);
       Q(stock,left,right,L(s*(.003+end*w),y+arc(end),-d*.5),L(s*(.003+beg*w),y+arc(beg),-d*.5),0xffffff);
       const u0=(page%4)*.25+.003,t=1-(page/4|0)/3-.003,part=f.part(stock);
       const u=u0+(s>0?k:7-k)/8*.244,v=u+.244/8;
       part.t.splice(part.t.length-8,8,u,t-.327,v,t-.327,v,t,u,t)
     }
   }
   B(paper,0xd29261,...L(-.165,y+.0067,-.064),.036,.0015,.016,a);
   B(paper,0xb1b868,...L(.165,y+.0067,.072),.033,.0015,.019,a);
   const P=t=>L(.219-.041*t,y+.0062,-.071+.132*t);
   rod(matt,0x19374d,P(0),P(1),.0056,.0054,8);
   rod(chrome,0x989384,P(.01),P(-.115),.0056,.001,8);
   rod(chrome,0xb0aaa0,P(.73),P(.78),.0058,.0058,8);
   rod(chrome,0xb0aaa0,P(1),P(1.048),.0044,.0044,8)
 }
 function station(x,y,z,a,kind,pick,shade,jitter){
   const L=local(x,z,a),turn=serial++;
   if(kind===3){document(L,y,a,turn);return}
   if(kind===0){
     const w=jitter,d=w*1.38,angle=a+.089*si(turn*8.3),P=local(x,z,angle);
     B(cloth,shade,...P(0,y+.002,0),w+.006,.004,d+.006,angle);
     B(paper,0xe8dfcc,...P(.002,y+.017,0),w,.027,d,angle);
     B(cloth,shade,...P(0,y+.032,0),w+.006,.004,d+.006,angle);
     B(cloth,shade,...P(-w/2,y+.016,0),.007,.033,d+.005,angle);
     printed(stock,P(-w*.498,y+.0346,d*.5),P(w*.498,y+.0346,d*.5),P(w*.498,y+.0346,-d*.5),P(-w*.498,y+.0346,-d*.5),turn%8,4,3);
     return
   }
   const pc=kind===2;
   const W=pc?.528:.356,H=pc?.301:.226,base=pc?.15:.013,depth=pc?.019:.009;
   let tilt=pc?.069:.191,Y=y+base+H*.5,Z=pc?-.075:-.115-H*.5*si(tilt);
   const P=(X,h,d)=>L(X,Y+co(tilt)*h+si(tilt)*d,Z-si(tilt)*h+co(tilt)*d);
   if(pc){
     B(chrome,pick,...L(0,y+.006,-.058),.279,.011,.183,a,.005);
     B(chrome,0x898b85,...L(0,y+.146,-.122),.066,.27,.036,a,.007);
     B(matt,0x37393a,...L(0,y+.255,-.112),.114,.107,.044,a,.004);
     round(matt,0x383837,...L(.066,y+.0009,-.197),.018,.002,12);
     B(matt,0x212427,...L(.01,y+.0083,.193),.365,.0164,.123,a,.005);
     mouse(L,y,a);
     const lead=curve(L(.259,y+.009,.142),L(.257,y+.004,.016),L(.355,y+.003,.039),L(.306,y+.003,-.064),6);
     curve(lead[6],L(.28,y+.003,-.121),L(.131,y+.003,-.178),L(.067,y+.003,-.195),6,lead);
     conduit(matt,0x303235,lead,.00196,5,false);
     cord(L,[[.04,y+.012,.134],[.063,y+.005,.097],[.116,y+.003,.083],[.156,y+.0025,.068],[.176,y+.0025,.041],[.179,y+.0025,-.071],[.172,y+.0025,-.121],[.153,y+.0025,-.153],[.113,y+.0025,-.175],[.072,y+.0035,-.194]]);
     cord(L,[[.028,y+.21,-.128],[.042,y+.109,-.148],[.043,y+.031,-.154],[.047,y+.012,-.16],[.059,y+.005,-.178],[.063,y+.0035,-.195]])
   }else{
     B(chrome,pick,...L(0,y+.008,0),.357,.015,.25,a,.006);
     B(matt,0x292a2c,...L(0,y+.016,-.014),.315,.0025,.126,a);
     B(matt,0x63676b,...L(0,y+.0155,.085),.121,.001,.062,a);
     B(resin,0x999b9e,...L(0,y+.0163,.085),.117,.001,.058,a);
     for(let s of [-1,1]){
       rod(chrome,0x6d6d70,L(s*.088,y+.016,-.116),L(s*.148,y+.016,-.116),.006,.006,9);
       for(let k=0;k<7;k++)B(matt,0x3a3c3e,...L(.165*s,y+.0159,-.066+.013*k),.003,.001,.009,a)
     }
   }
   const p=L(pc?.01:0,y+(pc?.01655:.01729),pc?.193:-.014);
   const tr=new T.Matrix4().makeRotationY(-a).scale(new T.Vector3(pc?1:.879,pc?.96:.735,pc?1:.978));
   tr.setPosition(...p);instances.push(tr);
   const half=W*.5,dh=H*.5,dd=depth*.5,frame=pc?0x282d30:pick;
   Q(matt,P(-half,-dh,dd),P(half,-dh,dd),P(half,dh,dd),P(-half,dh,dd),pc?frame:0x212326);
   Q(matt,P(half,-dh,-dd),P(-half,-dh,-dd),P(-half,dh,-dd),P(half,dh,-dd),frame);
   Q(chrome,P(-half,dh,dd),P(half,dh,dd),P(half,dh,-dd),P(-half,dh,-dd),frame);
   Q(matt,P(-half,-dh,-dd),P(half,-dh,-dd),P(half,-dh,dd),P(-half,-dh,dd),frame);
   for(let s of [-1,1])Q(matt,P(s*half,-dh,s*dd),P(s*half,-dh,-s*dd),P(s*half,dh,-s*dd),P(s*half,dh,s*dd),frame);
   const u=half-(pc?.008:.007),v=dh-(pc?.011:.009),d=dd+.00091;
   // Desktops and personal computers share the same printed study references.
   const id=kind===1?(turn*3+2)%8:(turn*5+1)%8;
   printed(lcd,P(-u,-v,d),P(u,-v,d),P(u,v,d),P(-u,v,d),id,2,4,.0019);
   const webcam=P(0,dh-.0045,dd+.001);
   rod(resin,0x394354,webcam,P(0,dh-.0045,dd+.0019),.00194,.00194,9,true);
   if(pc)Q(resin,P(u-.018,-dh+.003,d),P(u-.008,-dh+.003,d),P(u-.008,-dh+.005,d),P(u-.018,-dh+.005,d),0x9cceae)
 }
// A low reading bar gives each shared table a warm line of task light.
 const opal=material('opal lamps / task',{emissive:0xffdfb1,emissiveIntensity:3.3,roughness:.375});
 const beam=texture(128,g=>{
   if(!g.createRadialGradient)return;
   const v=g.createRadialGradient(64,64,0,64,64,64);
   v.addColorStop(0,'rgba(253,201,131,.45)');v.addColorStop(.42,'rgba(248,183,112,.24)');v.addColorStop(1,'rgba(238,170,104,0)');
   g.fillStyle=v;g.fillRect(0,0,128,128)
 },'Task pool');
 const warm=material('Light pools / reading lamps',{map:beam,emissiveMap:beam,emissive:0xffbd7d,emissiveIntensity:1,transparent:true,depthWrite:false,opacity:.657,roughness:.72});
 function readingLamp(L,y,a,x,w){
   const length=Math.min(w-.41,1.169),side=.5*length-.067;
   for(const s of [-1,1]){
     const t=x+side*s;
     round(chrome,0x827a68,...L(t,y,0),.044,.013,12);
     round(brass,0xa28354,...L(t,y+.012,0),.012,.408,10);
     round(chrome,0x756c5b,...L(t,y+.398,0),.023,.044,10)
   }
   B(matt,0x46504f,...L(x,y+.458,0),length,.064,.102,a,.019);
   B(brass,0xa38558,...L(x,y+.441,0),length+.006,.011,.108,a,.004);
   for(let k=-1;k<=1;k+=2)B(opal,0xf8f6e7,...L(x,y+.422,k*.024),length-.076,.019,.042,a,.006);
   for(let s of [-1,1]){
     const h=y+.0017,z=s*.203;
     printed(warm,L(x-.79,h,z+.345),L(x+.79,h,z+.345),L(x+.79,h,z-.345),L(x-.79,h,z-.345),0,1,1)
   }
 }
 function baseboard(x,z,a,w,h){
    const L=local(x,z,a);
    B(matt,0x605e59,...L(0,h+.064,.018),w,.128,.031,a,.008);
    B(chrome,0x898984,...L(0,h+.131,.026),w,.009,.017,a);
    if(w<4)return;
    const n=Math.ceil(w/6);
    for(let k=0;k<n;k++){
      const t=w*((k+.5)/n-.5);
      B(resin,0xcac8c0,...L(t,h+.337,.012),.132,.121,.016,a,.005);
      for(let s of [-1,1]){
        const u=t+s*.029;
        B(white,0xe7e4dd,...L(u,h+.337,.022),.041,.082,.008,a);
        for(let v of [-1,1]){
           for(let j of [-1,1])B(matt,0x423e39,...L(u+.006*j,h+.342+.019*v,.0268),.004,.008,.001,a);
           B(matt,0x423e39,...L(u,h+.328+.019*v,.0268),.005,.005,.001,a)
        }
      }
    }
 }
 function wallTrack(x,z,a,y,n,gap){
   const L=local(x,z,a),span=gap*(n-1)+.708;
   B(matt,0x434242,...L(0,y-.054,.785),span,.047,.049,a,.008);
   for(let i=0;i<n;i++){
     const u=gap*(i-(n-1)/2);
     B(matt,0x372e29,...L(u,y-.123,.785),.034,.118,.036,a,.008);
     rod(matt,0x474747,L(u,y-.115,.816),L(u,y-.276,.723),.061,.061,14,true);
     rod(opal,0xfff1da,L(u,y-.275,.724),L(u,y-.28,.721),.052,.052,14,true)
   }
 }
 return {station,flask,exhibit,spine,power,readingLamp,baseboard,wallTrack,finish:keyset};
}
