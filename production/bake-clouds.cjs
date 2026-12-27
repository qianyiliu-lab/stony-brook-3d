// Offline cumulus lighting pass, in kilometres. A hemispherical equal-area
// map has no azimuth seam or singularity overhead. No 3D texture ships with
// the site. The browser only has to advect and relight the measured rays.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),run=require('./browser.cjs');
const size=Number(process.env.SIZE||3072),samples=Number(process.env.SAMPLES||8);
const seeds=(process.env.SEEDS||'120').split(',').map(Number);
run(async({b,out})=>{
 const p=await b.newPage();
 const start=Date.now(),time=()=>Math.round((Date.now()-start)/100)*.1;
 p.on('pageerror',e=>console.log(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,230))});
 await p.evaluate(async({size,samples})=>{
   const canvas=document.createElement('canvas');
   const N=192;
   canvas.width=canvas.height=size;
   const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
   if(!gl||size<N||size>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('WebGL2 render target unavailable');
   gl.disable(gl.DITHER);gl.disable(gl.BLEND);
   const vertex=`#version 300 es
   void main(){
     vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
     gl_Position=vec4(p,0.,1.);
   }`;
   function program(fragment){
     const handle=gl.createProgram();
     for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,`#version 300 es
       precision highp float;
       precision highp int;
       precision highp sampler3D;
       out vec4 pixel;
     `+fragment]]){
       const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);
       if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
       gl.attachShader(handle,s)
     }
     gl.linkProgram(handle);
     if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle));
     gl.useProgram(handle);return handle
   }
   function check(){
     const error=gl.getError();if(error||gl.isContextLost())throw Error('GPU error '+error)
   }
   const wait=()=>new Promise(r=>setTimeout(r,0));
   const field=program(`
     uniform float invN,z;
     vec3 random3(vec3 cell,float f){
       vec3 p=fract(mod(cell,f)*vec3(.1031,.1030,.0973));
       p+=dot(p,p.yzx+33.33);
       return fract((p.xxy+p.yxx)*p.zyx);
     }
     float value(vec3 q,float f){
       vec3 b=floor(q*f),r=fract(q*f);
       r=r*r*r*(r*(6.*r-15.)+10.);
       float s=0.;
       for(int j=0;j<8;j++){
         vec3 e=vec3(j&1,(j>>1)&1,(j>>2)&1);
         vec3 w=mix(1.-r,r,e);
         s+=w.x*w.y*w.z*random3(b+e,f).r;
       }
       return s;
     }
     float lobes(vec3 q,float f){
       vec3 b=floor(q*f),r=fract(q*f);
       float d=1.42;
       for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){
         vec3 a=vec3(x,y,k);
         vec3 m=a+.055+.89*random3(b+a,f)-r;
         d=min(d,dot(m,m));
       }
       return 1.-clamp(sqrt(d),0.,1.);
     }
     void main(){
       vec3 q=vec3(gl_FragCoord.xy*invN,z);
       float a=value(q+.416,6.);
       float b=value(q-.224,12.);
       float c=value(q+.043,24.);
       float d=value(q,48.);
       float f=lobes(q+.046,5.);
       float g=lobes(q-.057,11.);
       float h=lobes(q+.019,23.);
       pixel=vec4(.59*a+.246*b+.117*c+.047*d,.636*f+.259*g+.105*h,.735*g+.265*h,.75*c+.25*d);
     }
   `);
   const volume=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,volume);
   gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA8,N,N,N);
   gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.viewport(0,0,N,N);
   gl.uniform1f(gl.getUniformLocation(field,'invN'),1/N);
   const layer=gl.getUniformLocation(field,'z');
   for(let i=0;i<N;i++){
     gl.uniform1f(layer,(i+.5)/N);
     gl.drawArrays(gl.TRIANGLES,0,3);
     gl.copyTexSubImage3D(gl.TEXTURE_3D,0,0,0,i,0,0,N,N);
     if(i%32===31){check();await wait()}
   }
   const bake=program(`
     uniform sampler3D air;
     uniform float seed,res;
     uniform int samples;
     const float lo=1.425,hi=2.928;
     vec3 offset(){return fract(seed*vec3(.3172,.7241,.8517));}
     float sat(float a){return clamp(a,0.,1.);}
     // Larger patches determine the strength and height of the updraft.
     // Turbulence bends the top; the lifting condensation level stays flat.
     float cloud(vec3 p,int detail){
       float h=(p.y-lo+.0000785*dot(p.xz,p.xz))/(hi-lo);
       if(h<-.086||h>1.06)return 0.;
       vec3 j=offset();
       vec4 weather=textureLod(air,vec3(p.xz*.022,.36)+j,0.);
       float cover=.63*weather.r+.37*weather.g;
       vec3 q=vec3(p.x+.191*h,p.y*.671,p.z-.077*h);
       vec4 w=textureLod(air,q*.087+j.yzx,0.);
       vec4 b=textureLod(air,q*.233+j.zxy+.071*w.gra,0.);
       float height=h+.107*(w.a-.5)+.069*(b.a-.5);
       float base=.412*cover+.257*w.r+.214*w.g+.117*b.g;
       // Wider dry patches beyond the immediate campus break up the
       // otherwise continuous line of overlapping cloud bases. A small
       // amount of humidity returns in the far distance near the horizon.
       float range=length(p.xz);
       vec2 sector=vec2(.21,.83)+p.xz/(range+2.511)*vec2(.569,.692);
       float group=textureLod(air,vec3(sector,.317),0.).r;
       float gap=smoothstep(.30,.685,group);
       float edge=smoothstep(3.92,9.85,range);
       float distant=smoothstep(13.2,26.8,range);
       float dryness=edge*(.028+gap*mix(.094,.137,smoothstep(4.25,10.2,range)));
       base-=dryness*(1.-distant*.18);
       float top=mix(.24,1.04,sat(.307+3.61*(cover-.45)+1.21*(w.r-.51)));
       float humidity=base-.499-.195*smoothstep(.045,1.13,height/top)
                         -.136*(1.-smoothstep(-.020,.091,height));
       if(humidity<-.084)return 0.;
       float lobes=.142*(b.g-.482)+.071*(w.b-.48);
       float f=humidity+lobes;
       if(detail>0){
         vec4 t=textureLod(air,q*.639+j.zxy+.064*b.gra,0.);
         f+=.071*(t.g-.466)+.042*(t.b-.463);
         if(detail>1){
           vec4 u=textureLod(air,q*2.054+.069*t.gab+j.yxz,0.);
           vec4 v=textureLod(air,q*6.54+.07*u.rgb+j.xzy,0.);
           // Entrain dry air at the boundary. Use the largest lobes for
           // the outline, and a fine eddy only where it can change opacity.
           f+=.045*(u.g-.46)+.022*(v.g-.46)+.018*(u.a-.49);
           if(f<.08){
             vec4 fray=textureLod(air,q*13.32+j+.072*v.bgr,0.);
             f+=.009*(fray.b-.466)+.012*(v.a-.46);
           }
         }
       }
       return smoothstep(-.002,.077,f)*smoothstep(-.021,.066,height)*(1.-smoothstep(.825,1.05,height));
     }
     // The shorter initial steps preserve high-frequency light at the rim.
     // The long tail accounts for neighbouring towers obstructing the sun.
     float lightPath(vec3 pos,vec3 dir,float phase){
       float t=.0,step=.006,sum=0.;
       for(int k=0;k<14;k++){
         vec3 p=pos+dir*(t+step*(.36+.26*phase));
         if(p.y>hi+.09)break;
         sum+=step*cloud(p,k<5?2:k<9?1:0);
         t+=step;step*=1.425;
       }
       return sum*137.;
     }
     float irradiance(float tau,float mu,float wet,float h){
       // Multiple forward-scattering orders approximate lost directionality.
       vec4 tr=exp(-tau*vec4(1.,.255,.062,.016));
       float rim=pow(max(.0,mu),12.);
       float bottle=1.-exp(-wet*8.);
       float phase=1.+.254*mu+.429*rim;
       float beam=dot(vec4(.272*phase,.326,.271,.131),tr);
       float bounce=.034+.164*h+.073*bottle;
       return min(1.,bounce+.84*beam*(.768+.232*bottle)*(.752+.248*beam));
     }
     float intersect(float y,float h){
       return 2.*h/(sqrt(y*y+.000314*h)+y);
     }
     vec3 march(vec3 dir,float phase){
       vec3 sunA=normalize(vec3(-.77,.4864,.61)),sunB=normalize(vec3(-.77,1.1396,.61));
       float mu=dot(sunA,dir),nu=dot(sunB,dir);
       float t=intersect(dir.y,lo-.051),end=min(47.2,intersect(dir.y,hi+.06));
       if(t>=end)return vec3(0.);
       float trans=1.;vec2 L=vec2(0.);
       float stride=max(.00296,(end-t)/351.);
       t+=stride*phase;
       for(int i=0;i<356;i++){
         if(t>end||trans<.005)break;
         vec3 p=dir*t;
         float rho=cloud(p,2);
         if(rho>.0005){
           float opacity=1.-exp(-rho*stride*111.);
           float v=trans*opacity;
           float h=sat((p.y-lo+.0000785*dot(p.xz,p.xz))/(hi-lo));
           float tau=lightPath(p,sunA,phase);
           float noon=lightPath(p,sunB,phase);
           L+=v*vec2(irradiance(tau,mu,rho,h),irradiance(noon,nu,rho,h));
           trans*=1.-opacity;
         }
         t+=stride;
       }
       return vec3(L.x,1.-trans,L.y);
     }
     // Strong vertical shear in the ice layer draws out fall streaks.
     // The thin layer is written to a separate plate so its wind and
     // illumination are independent of the lower, denser cumulus deck.
     float ice(vec3 d){
       vec2 p=mat2(.804,-.595,.595,.804)*d.xz/(d.y+.064);
       vec3 field=textureLod(air,vec3(p*.101,.631),0.).rag;
       float mask=textureLod(air,vec3(p*.061,.552),0.).r;
       vec2 dr=textureLod(air,vec3(p*.193+.157*field.gb,.695),0.).rg;
       p.y+=.54*(field.x-.5)+.13*(dr.x-.5)+.224*sin(1.36*p.x+.65*p.y);
       p.x+=.429*(field.z-.45)+.077*dr.y;
       p.y+=.103*(textureLod(air,vec3(.451*p,.533),0.).r-.5);
       p.y+=.078*(textureLod(air,vec3(p*vec2(.42,.852)+dr*.091,.621),0.).g-.47);
       p.y+=.031*(textureLod(air,vec3(1.16*p,.788),0.).r-.5);
       // Slightly different shear where the wind crosses a layer boundary.
       // Advect the fine ice strands in the same direction as their patch.
       vec3 eddy=textureLod(air,vec3(.326*p+.071*dr,.032),0.).rga;
       vec2 crosswind=textureLod(air,vec3(vec2(.55,.372)*p+.13*eddy.rg,.738),0.).rg;
       vec2 slope=textureLod(air,vec3(p*vec2(.242,.593),.348),0.).rg;
       p.x+=.172*(eddy.g-.479)+.054*(slope.x-.49);
       p.y+=.085*(eddy.r-.46)+.045*(crosswind.y-.512)+.063*(slope.y-.512);
       vec2 q=p*vec2(.287,1.598);
       q.y+=.038*(textureLod(air,vec3(q*.39,.21),0.).a-.5);
       vec4 f=textureLod(air,vec3(q,.916),0.);
       vec4 g=textureLod(air,vec3(q*1.87,.072)+f.rrg*.036,0.);
       vec4 w=textureLod(air,vec3(q*3.75,.393),0.);
       vec4 v=textureLod(air,vec3(q*vec2(7.85,4.62),.793),0.);
       float hair=f.r*.325+f.a*.124+g.r*.211+g.a*.079+w.r*.107+v.g*.097+v.r*.057;
       float curl=smoothstep(.464,.788,.629*field.x+.274*dr.x+.097*mask);
       float breaks=textureLod(air,vec3(p*vec2(.41,.204),.436),0.).r;
       float lace=textureLod(air,vec3(p*vec2(.18,.29),.053),0.).g;
       float wave=textureLod(air,vec3(p*.66,.772),0.).r;
       // Broken fall streaks. Patchy ice and changing shear let a single
       // filament taper into the surrounding blue before the next one.
       float holes=textureLod(air,vec3(p*vec2(.362,.742)+.129*field.rb,.194),0.).r;
       float lace2=textureLod(air,vec3(q*vec2(1.02,.73)+dr*.142,.867),0.).g;
       float weft=.632*holes+.243*lace2+.125*wave;
       float tufts=smoothstep(.373,.635,.401*slope.x+.235*eddy.z+.22*crosswind.r+.144*field.g);
       float trail=textureLod(air,vec3(p*vec2(.452,1.273)+.094*dr.yx,.091),0.).g;
       float fray=smoothstep(.354,.575,.63*trail+.37*eddy.y);
       float cloud=smoothstep(.26,.678,mask)*smoothstep(.412,.707,hair+.071*curl+.12*(wave-.5)+.09*(weft-.492)+.065*(eddy.g-.493)+.051*(fray-.55));
       cloud*=mix(.269,1.057,smoothstep(.322,.603,weft))*mix(.413,1.225,tufts);
       return cloud*(.235+.695*curl)*smoothstep(.024,.163,d.y)*
              (.045+.955*smoothstep(.366,.628,breaks*.69+.31*lace))*mix(.735,1.03,smoothstep(.32,.61,wave));
     }
     uniform bool highLayer;
     void main(){
       vec3 total=vec3(0.);
       float xi=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       for(int j=0;j<samples;j++){
         vec2 jitter=samples==1?vec2(0.):fract(vec2(.754877666,.569840296)*(float(j)+.5))-.5;
         vec2 p=(gl_FragCoord.xy+jitter)*2./res-1.;
         float d=dot(p,p);
         if(d>.979)continue;
         float a=sqrt(2.-d);
         vec3 direction=vec3(a*p.x,1.-d,a*p.y);
         total+=highLayer?vec3(ice(direction)):march(direction,fract(xi+float(j)*.61803399));
       }
       pixel=vec4(total/float(samples),1.);
     }
   `);
   gl.uniform1f(gl.getUniformLocation(bake,'res'),size);
   gl.uniform1i(gl.getUniformLocation(bake,'air'),0);
   gl.uniform1i(gl.getUniformLocation(bake,'samples'),samples);
   gl.viewport(0,0,size,size);
   gl.enable(gl.SCISSOR_TEST);
   window.bakeClouds=async (seed,ice=false)=>{
     gl.uniform1i(gl.getUniformLocation(bake,'highLayer'),ice?1:0);
     gl.uniform1f(gl.getUniformLocation(bake,'seed'),seed);
     // Keep each submission comfortably below the display driver's limit.
     for(let y=0;y<size;y+=32){
       gl.scissor(0,y,size,32);
       gl.drawArrays(gl.TRIANGLES,0,3);
       if(y%128===0){
         gl.readPixels(0,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));check();
         await wait()
       }
     }
     check();
     return canvas.toDataURL('image/png').split(',')[1]
   }
 },{size,samples});
 console.log('volume',time());
 const ice=Buffer.from(await p.evaluate(()=>bakeClouds(0,true)),'base64');
 const wisps=await sharp(ice).removeAlpha().resize(Math.min(1536,size)).webp({quality:92,effort:5}).toFile(path.join(out,'cirrus.webp'));
 console.log('cirrus',wisps.size);
 if(!process.env.ICE_ONLY)for(const seed of seeds){
    const bytes=Buffer.from(await p.evaluate(seed=>bakeClouds(seed),seed),'base64');
    const stem=seeds.length===1?'cumulus':'cloud-'+seed;
    const s=await sharp(bytes).removeAlpha().webp({quality:96,smartSubsample:true,effort:5}).toFile(path.join(out,stem+'.webp'));
    if(process.env.PROOF)fs.writeFileSync(path.join(out,stem+'.png'),bytes);
    console.log(seed,size,samples,s.size,time())
 }
 await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
