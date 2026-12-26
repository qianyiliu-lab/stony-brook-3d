/* Linear-light screen pass. Each reflected, refracted and direct view uses
 * the same linear color space. Only the last display transform is in sRGB.
 * Uses a symmetric view-space obscurance estimator and bilateral filtering.
 * No extra depth pass: posed characters and animated leaves use the same depth.
 */
function makeDisplay(T,renderer,low=false){
  const gl=renderer.getContext();
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))return null;
  const sz=new T.Vector2(),view=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const pixel=new T.Vector2(),frustum=new T.Vector4(),area=new T.Vector2(),blur=new T.Vector2();
  // Only the scene buffer needs multisampling. The final display pass
  // fills every pixel with a single quad, so the canvas needs no MSAA.
  const supported=f=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,f,gl.SAMPLES)||[]);
  const depth=supported(gl.DEPTH_COMPONENT24);
  const samples=low?0:Math.max(0,...supported(gl.RGBA16F).filter(n=>n<=4&&depth.includes(n)));
  const dst=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples,
      depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType)});
  dst.texture.name='Campus • scene linear';
  const screen=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,depthBuffer:false});
  screen.texture.name='Campus • ambient and highlight';
  const U={lightRGB:{value:dst.texture},zTex:{value:dst.depthTexture},aux:{value:screen.texture},
      pixel:{value:pixel},frustum:{value:frustum},area:{value:area},night:{value:0},radius:{value:1},
      sampleOffset:{value:0},plate:{value:0},contrast:{value:1},energy:{value:1},blur:{value:blur},strength:{value:1}};
  const vertexShader=`varying vec2 q;
     void main(){q=uv; gl_Position=vec4(position.xy,0.,1.);}`;
  const basis=`varying vec2 q;
     uniform sampler2D lightRGB,zTex;
     uniform vec2 pixel,area,blur;
     uniform vec4 frustum;
     uniform float energy,contrast,radius,night,strength,sampleOffset,plate;
     const vec3 response=vec3(.2126,.7152,.0722);
     // Keep a single invalid HDR texel out of the bloom kernel and the
     // bilateral resolve. WebGL 2 is a prerequisite of this pass.
     vec3 hdrAt(vec2 uv){
         vec3 c=texture2D(lightRGB,uv).rgb;
         uvec3 e=floatBitsToUint(c)&uvec3(0x7f800000u);
         c=mix(c,vec3(.12),equal(e,uvec3(0x7f800000u)));
         return clamp(c,vec3(0.),vec3(64.));
     }
     float getD(vec2 uv){
         float z=texture2D(zTex,uv).r;
         return frustum.x/(1.-z*(1.-frustum.x/frustum.y));
     }
     vec3 back(vec2 uv){
         vec2 ray=(uv*2.-1.+area)*frustum.zw;
         return vec3(ray,-1.)*getD(uv);
     }
     float rng(vec2 a){
         vec3 v=fract(a.xyx*vec3(.1031,.0933,.1527));
         v+=dot(v,v.yzx+19.19);
         return fract((v.x+v.y)*v.z);
     }
  `;
  const tap=new T.ShaderMaterial({uniforms:U,vertexShader,depthTest:false,depthWrite:false,defines:{TAPS:low?7:15},
    fragmentShader:basis+`
     vec3 consistent(vec3 minus,vec3 plus){
         return abs(minus.z)<abs(plus.z)?minus:plus;
     }
     void main(){
        vec3 P=back(q);
        float d=-P.z;
        vec2 tx=vec2(pixel.x,0.),ty=vec2(0.,pixel.y);
        vec3 dx=consistent(P-back(q-tx),back(q+tx)-P);
        vec3 dy=consistent(P-back(q-ty),back(q+ty)-P);
        vec3 N=normalize(cross(dx,dy)+vec3(0.,0.,1e-13));
        float footprint=max(1e-4,2.*frustum.w*d*pixel.y);
        float world=radius*clamp(.275+.031*d,.105,2.75);
        float rad=clamp(world/footprint,3.,.043/pixel.y);
        float horizon=0.;
        vec3 highlights=vec3(0.);
        float u=fract(dot(gl_FragCoord.xy,vec2(.754877666,.569840291)));
        float phi=6.2831853*fract(sampleOffset+52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        float shift=.00154+footprint*.24;
        for(int i=0;i<TAPS;i++){
          float t=(float(i)+.33+u*.54)/float(TAPS);
          vec2 dir=vec2(cos(phi),sin(phi));
          phi+=2.39996323;
          vec2 offset=dir*(1.29+t*t*rad);
          vec2 uv=q+floor(offset+.5)*pixel;
          vec3 delta=back(uv)-P;
          float rr=dot(delta,delta);
          float cov=1.-smoothstep(.08,1.24,rr/(world*world));
          float facing=dot(delta,N)-shift;
          float sampleAO=max(0.,facing*inversesqrt(.0000002+rr)-.038);
          horizon+=sampleAO*cov;
          vec3 col=hdrAt(q+dir*pixel*(.75+t*t*.027/pixel.y));
          float luma=dot(col,response);
          highlights+=col*clamp((luma-1.05)/(luma+.3),0.,1.)*min(1.,5.67/(luma+.1));
        }
        float ao=clamp(horizon*(2.196/float(TAPS)),0.,.679)*(1.-smoothstep(105.,420.,d));
        gl_FragColor=vec4(highlights/float(TAPS),ao);
     }`});
  const film=new T.ShaderMaterial({uniforms:U,vertexShader,depthTest:false,depthWrite:false,defines:{SMALL:low?1:0, CUBE_VIEW:location.search.includes('panorama')?1:0},
    fragmentShader:basis+`
      uniform sampler2D aux;
      // Limit sharpening to small, resolved variations in linear light.
      // Luma bounds and an edge mask keep the sky free of dark ringing.
      vec3 restore(vec3 c){
        vec3 a=hdrAt(q+pixel*vec2(0.,1.));
        vec3 b=hdrAt(q+pixel*vec2(1.,0.));
        vec3 e=hdrAt(q-pixel*vec2(0.,1.));
        vec3 f=hdrAt(q-pixel*vec2(1.,0.));
        vec3 avg=.25*(a+b+e+f);
        vec3 lo=min(min(a,b),min(e,f)),hi=max(max(a,b),max(e,f));
        float v=dot(c,response),s=dot(hi-lo,response)/(.105+v);
        float detail=smoothstep(.013,.16,s)*(1.-smoothstep(.65,2.00,s));
        vec3 diff=c-avg;
        vec3 limit=(hi-lo)*.096;
        vec3 enhanced=c+clamp(diff*.515,-limit,limit)*detail;
        #if SMALL == 1
          // Only antialias the highest-contrast silhouette in the mobile pass.
          enhanced=mix(enhanced,avg,.16*smoothstep(.86,2.37,s));
        #endif
        return max(enhanced,vec3(0.));
      }
      void main(){
        float d=getD(q);
        float sum=2.45;
        vec4 nativeAO=texture2D(aux,q);
        float ao=nativeAO.a*sum;
        vec3 halation=nativeAO.rgb*2.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
           if(i==0&&j==0)continue;
           vec2 r=q+pixel*vec2(float(i),float(j));
           float diff=abs(getD(r)-d);
           float w=1.-smoothstep(.0,.007+d*.017,diff);
           vec4 ac=texture2D(aux,r);
           ao+=w*ac.a;sum+=w;
           halation+=ac.rgb;
        }
        vec3 c=restore(hdrAt(q));
        float luminous=smoothstep(.24,2.85,dot(c,response));
        c*=1.-min(.755,strength*ao/sum*(1.-.74*luminous));
        c+=halation*(.011+.014*night);
        float l=dot(c,response);
        c*=vec3(1.008,1.,.994);
        c=mix(c,vec3(l),.032);
        c+=vec3(.0025,.0046,.0075)*(1.-.42*night);
        gl_FragColor=vec4(c*energy,1.);
        if(plate>.5)return;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float vignette=smoothstep(.315,.786,length(q-.5));
        #if CUBE_VIEW == 1
          vignette=0.;
        #endif
        float grain=rng(gl_FragCoord.xy);
        gl_FragColor.rgb=clamp((gl_FragColor.rgb-.42)*contrast+.42,0.,1.)*(1.-.072*vignette)+.0024*(grain-.5);
      }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),tap);quad.frustumCulled=false;
  const sceneFx=new T.Scene();sceneFx.add(quad);
  let check=true;
  function select(target){
    renderer.setRenderTarget(target);
    if(check&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&!gl.isContextLost()){
      if(target===dst&&dst.samples>0){
        renderer.setRenderTarget(null);dst.dispose();dst.samples=0;
        return select(dst)
      }
      throw Error('Incomplete display framebuffer')
    }
  }
  function draw(world,cam,n,linearTarget=null,jitter=0){
    renderer.getDrawingBufferSize(sz);
    if(!sz.x||!sz.y)return;
    if(dst.width!==sz.x||dst.height!==sz.y){
       dst.setSize(sz.x,sz.y);pixel.set(1/sz.x,1/sz.y);
       screen.setSize(sz.x,sz.y);check=true;
    }
    const m=cam.projectionMatrix.elements;
    frustum.set(cam.near,cam.far,1/m[0],1/m[5]);area.set(m[8],m[9]);
    U.night.value=n;U.plate.value=linearTarget?1:0;U.sampleOffset.value=jitter;
    select(dst);
    renderer.render(world,cam);
    let stats=renderer.info.render;
    const triangles=stats.triangles,calls=stats.calls;
    select(screen);check=false;quad.material=tap;renderer.render(sceneFx,view);
    quad.material=film;
    renderer.setRenderTarget(linearTarget);renderer.render(sceneFx,view);
    stats.triangles+=triangles+2;
    stats.calls+=calls+1;
  }
  return {draw,warm:(world,cam)=>prelight(world,cam,dst,'view'),config:U,get samples(){return dst.samples},dispose(){dst.dispose();screen.dispose();tap.dispose();film.dispose();quad.geometry.dispose()}};
}
