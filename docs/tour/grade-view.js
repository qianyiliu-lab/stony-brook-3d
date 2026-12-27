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
  // A stationary camera resolves four extra subpixel locations over its
  // next frames. Never change the backing resolution. One centre sample
  // remains untouched for identifying motion when the view is still.
  const refine=typeof T.FramebufferTexture==='function'&&(!location.search.includes('render')||location.search.includes('aaProof'))&&!location.search.includes('singleFrame');
  const centre={value:null},detail={value:null},weight={value:0};
  Object.assign(U,{centre,detailImage:detail,detailWeight:weight});
  const film=new T.ShaderMaterial({uniforms:U,vertexShader,depthTest:false,depthWrite:false,defines:{REFINE:refine?1:0,SMALL:low?1:0, CUBE_VIEW:location.search.includes('panorama')?1:0},
    fragmentShader:basis+`
      uniform sampler2D aux;
      #if REFINE == 1
        uniform sampler2D centre,detailImage;
        uniform float detailWeight;
      #endif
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
        #if REFINE == 1
          if(detailWeight>0.){
            vec3 now=gl_FragColor.rgb;
            vec3 ref=texture2D(centre,q).rgb;
            vec3 old=texture2D(detailImage,q).rgb;
            vec3 gap=abs(ref-now);
            float diff=max(gap.x,max(gap.y,gap.z));
            // A fresh centre pixel, even in the middle of a duck's wake,
            // replaces the old sample at the first sign of motion.
            float w=1.-smoothstep(.004,.023,diff);
            if(detailWeight<1.){
              // A thin stationary edge can change a lot under a subpixel
              // offset. Reject colours outside its local reference range.
              vec3 a=texture2D(centre,q+vec2(pixel.x,0.)).rgb;
              vec3 b=texture2D(centre,q-vec2(pixel.x,0.)).rgb;
              vec3 c0=texture2D(centre,q+vec2(0.,pixel.y)).rgb;
              vec3 d0=texture2D(centre,q-vec2(0.,pixel.y)).rgb;
              vec3 lo=min(ref,min(min(a,b),min(c0,d0)));
              vec3 hi=max(ref,max(max(a,b),max(c0,d0)));
              // Diagonals matter around fine railings and foliage. Range
              // clipping is needed only during the four refinement draws.
              vec3 u0=texture2D(centre,q+pixel).rgb;
              vec3 u1=texture2D(centre,q-pixel).rgb;
              vec3 u2=texture2D(centre,q+vec2(pixel.x,-pixel.y)).rgb;
              vec3 u3=texture2D(centre,q+vec2(-pixel.x,pixel.y)).rgb;
              lo=min(lo,min(min(u0,u1),min(u2,u3)));
              hi=max(hi,max(max(u0,u1),max(u2,u3)));
              vec3 v=abs(now-clamp(now,lo,hi));
              vec3 span=hi-lo;
              float edge=smoothstep(.055,.5,max(span.x,max(span.y,span.z)));
              float move=max(max(v.x,v.y),v.z);
              // Reject a transient from the accumulation, not the accumulated
              // colour. Otherwise a tail can cross only the last shifted sample,
              // vanish on the next frame, and remain in history permanently.
              w=mix(detailWeight,1.,smoothstep(.017+.087*edge,.106+.206*edge,move));
            }
            gl_FragColor.rgb=mix(now,old,w);
          }
        #endif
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
  const origin=new T.Vector2(),eye=new T.Vector3(),rot=new T.Quaternion(),lens=new T.Matrix4();
  const offsets=[[-.125,.375],[.125,-.375],[.375,.125],[-.375,-.125]];
  let stable=0,prev=-1;
  function release(){
    for(const u of [centre,detail]){u.value?.dispose();u.value=null}
    weight.value=0;stable=0
  }
  function resolve(cam,n,plate){
    weight.value=0;
    if(!refine||plate||sz.x*sz.y>(low?2250000:9800000)){
      stable=0;return -1
    }
    const same=prev===n&&eye.distanceToSquared(cam.position)<1e-12&&
      Math.abs(rot.dot(cam.quaternion))>1-1e-13&&lens.equals(cam.projectionMatrix);
    if(!same){
      eye.copy(cam.position);rot.copy(cam.quaternion);lens.copy(cam.projectionMatrix);
      prev=n;stable=0;return -1
    }
    // Two normal frames after moving. Only copy on the five build
    // frames, then compare to the unshifted reference in the display pass.
    const phase=Math.min(5,stable++);
    if(phase===0&&!centre.value){
      for(const u of [centre,detail]){
        const tex=new T.FramebufferTexture(sz.x,sz.y,T.RGBAFormat);
        tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;
        u.value=tex
      }
    }
    weight.value=phase===5?1:phase/(phase+1);
    return phase
  }
  function draw(world,cam,n,linearTarget=null,jitter=0){
    renderer.getDrawingBufferSize(sz);
    if(!sz.x||!sz.y)return;
    if(dst.width!==sz.x||dst.height!==sz.y){
       release();dst.setSize(sz.x,sz.y);pixel.set(1/sz.x,1/sz.y);
       screen.setSize(sz.x,sz.y);check=true;
    }
    const phase=resolve(cam,n,linearTarget);
    const m=cam.projectionMatrix.elements,shift=offsets[phase-1];
    if(shift){
       m[8]+=shift[0]*2*pixel.x;m[9]+=shift[1]*2*pixel.y;
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
       jitter+=phase*.61803399
    }
    frustum.set(cam.near,cam.far,1/m[0],1/m[5]);area.set(m[8],m[9]);
    U.night.value=n;U.plate.value=linearTarget?1:0;U.sampleOffset.value=jitter;
    try{select(dst);renderer.render(world,cam)}
    finally{
      if(shift){
        cam.projectionMatrix.copy(lens);
        cam.projectionMatrixInverse.copy(lens).invert()
      }
    }
    let stats=renderer.info.render;
    const triangles=stats.triangles,calls=stats.calls;
    select(screen);check=false;quad.material=tap;renderer.render(sceneFx,view);
    quad.material=film;
    renderer.setRenderTarget(linearTarget);renderer.render(sceneFx,view);
    if(phase===0)renderer.copyFramebufferToTexture(origin,centre.value);
    if(phase>=0&&phase<5)renderer.copyFramebufferToTexture(origin,detail.value);
    stats.triangles+=triangles+2;
    stats.calls+=calls+1;
  }
  return {draw,invalidate(){stable=0;prev=-1},get stable(){return stable},warm:(world,cam)=>prelight(world,cam,dst,'view'),config:U,get samples(){return dst.samples},dispose(){release();dst.dispose();screen.dispose();tap.dispose();film.dispose();quad.geometry.dispose()}};
}
