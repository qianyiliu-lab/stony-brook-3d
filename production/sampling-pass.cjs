// Installed in the HD page by the panorama and camera exporters.
// Sample the same scene time four times, then resolve and tone map once.
module.exports=({w,h,single,layers=false})=>{
   if(single){window.captureFace=t=>draw(t);return}
   if(!displayView||campusLight.stats.faces!==16||!campusLight.stats.hdr)throw Error('Incomplete HDR bake inputs');
   const dst=()=>new T.WebGLRenderTarget(w,h,{depthBuffer:false,type:T.HalfFloatType});
   const plate=dst(),total=dst();
   const offsets=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375]];
   const vertexShader='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
   const shader=(map,code,extra={})=>new T.ShaderMaterial({
     vertexShader,depthTest:false,depthWrite:false,uniforms:{plateMap:{value:map}},
     fragmentShader:'uniform sampler2D plateMap; varying vec2 uv0; void main(){vec3 col=texture2D(plateMap,uv0).rgb;'+code+'\n}',...extra
   });
   const sum=shader(plate.texture,'gl_FragColor=vec4(col*.25,'+(layers?'texture2D(rawColour,uv0).a*.25':'1.')+');',{
     blending:T.CustomBlending,transparent:true,blendEquation:T.AddEquation,
     blendSrc:T.OneFactor,blendDst:T.OneFactor,toneMapped:false
   });
   if(layers){
     sum.fragmentShader='uniform sampler2D rawColour;\n'+sum.fragmentShader;
     sum.uniforms.rawColour=displayView.config.lightRGB
   }
   const display=shader(total.texture,`
     // A range-limited reconstruction after the four radiance samples.
     // Work in linear light and stop at the local extrema on silhouettes.
     vec2 px=1./vec2(textureSize(plateMap,0));
     vec3 w=texture2D(plateMap,uv0-vec2(px.x,0.)).rgb;
     vec3 e=texture2D(plateMap,uv0+vec2(px.x,0.)).rgb;
     vec3 s=texture2D(plateMap,uv0-vec2(0.,px.y)).rgb;
     vec3 n=texture2D(plateMap,uv0+vec2(0.,px.y)).rgb;
     vec3 lo=min(min(n,s),min(w,e)),hi=max(max(n,s),max(w,e));
     vec3 amp=(hi-lo)*.106;
     vec3 grad=col-.25*(n+s+w+e);
     float range=dot(hi-lo,vec3(.213,.715,.072))/(.08+dot(col,vec3(.213,.715,.072)));
     float detail=smoothstep(.018,.16,range)*(1.-.63*smoothstep(.9,2.45,range));
     col=clamp(col+clamp(.53*grad,-amp,amp)*detail,min(col,lo),max(col,hi));
     #ifdef LAYERS
       if(linear){gl_FragColor=vec4(col,1.);return;}
       float a=clamp(texture2D(plateMap,uv0).a,0.,1.);
       if(silhouette){gl_FragColor=vec4(vec3(a),1.);return;}
     #endif
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
     gl_FragColor.rgb+=.00235*(dither-.5);
   `);
   if(layers){
     display.defines.LAYERS=1;
     display.fragmentShader='uniform bool silhouette,linear;\n'+display.fragmentShader;
     display.uniforms.silhouette={value:false};display.uniforms.linear={value:false};
   }
   const fx=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),sum);quad.frustumCulled=false;fx.add(quad);
   const savedColor=new T.Color();
   if(layers)window.readPass=(channel='silhouette')=>{
     if(channel!=='linear'&&channel!=='silhouette')throw Error('Unknown output');
     display.uniforms[channel].value=true;
     try{quad.material=display;renderer.setRenderTarget(null);renderer.render(fx,ortho)}
     finally{display.uniforms[channel].value=false}
   };
   window.captureFace=t=>{
     const clear=renderer.autoClear,alpha=renderer.getClearAlpha();renderer.getClearColor(savedColor);
     renderer.setRenderTarget(total);renderer.setClearColor(0,0);renderer.clear();renderer.setClearColor(savedColor,alpha);
     try{
       // A narrower kernel keeps window mullions distinct from the air.
       const spread=camera.position.y>40?.745:1;
       for(const [i,[x,y]] of offsets.entries()){
         camera.setViewOffset(w,h,x*spread,y*spread,w,h);
         draw(t,plate,(i+.5)/offsets.length);
         renderer.autoClear=false;renderer.setRenderTarget(total);
         quad.material=sum;renderer.render(fx,ortho);renderer.autoClear=clear;renderer.setRenderTarget(null)
       }
       quad.material=display;renderer.render(fx,ortho);
       if(renderer.getContext().isContextLost())throw Error('Graphics context lost during export')
     }finally{
       camera.clearViewOffset();renderer.autoClear=clear;renderer.setRenderTarget(null)
     }
   }
 };
