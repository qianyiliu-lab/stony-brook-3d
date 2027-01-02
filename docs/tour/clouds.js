// Two sunlight directions, integrated through one 3D cumulus field.
// The map is equal-area in the upper hemisphere. +x is right, +z is up.
// Keep the sky available even if this optional image arrives late or fails.
const campusClouds=(()=>{
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 function load(name){
   const img=new Image();
   img.decoding='async';
   return new Promise(done=>{
     img.onload=()=>done(img);img.onerror=()=>done(null);
     img.src=window.phoneHD?phoneHD.asset(phoneHD.data.sky[name][0]):'tour/sky/'+name+'.webp?v=lawn2'
   })
 }
 const lowMap=load('cumulus'),highMap=load('cirrus');
 // The dome and the four large window walls sample the same radiance.
 // Keeping the linear calculation separate lets glass apply its tint and
 // Fresnel response before the final display transform.
 const field=`
 uniform vec3 sun;
 uniform float warm,night,skyTime;
 uniform sampler2D cloudPlate,weather,crystals;
 uniform bool weatherReady,iceReady;

 vec3 campusRadiance(vec3 sightline){
   vec3 d=normalize(sightline);
   float h=clamp(d.y,0.,1.),mu=clamp(dot(d,sun),-1.,1.),a=max(0.,mu);
   float golden=smoothstep(.19,.947,warm+night);
   float blue=smoothstep(.02,.976,night);
   float noon=smoothstep(.446,.761,sun.y);
   float glow=pow(a,5.);
   float polar=1.-mu*mu;
   // Preserve an open blue window away from the sun and a narrow warm
   // horizon. The sun is always coincident with the actual shadow light.
   vec3 high=mix(vec3(.018,.119,.393),vec3(.028,.114,.305),golden);
   vec3 mid=mix(vec3(.096,.337,.817),vec3(.071,.263,.702),golden);
   vec3 low=mix(vec3(.544,.838,1.125),vec3(.431,.683,.989),golden);
   vec3 air=mix(low,mid,1.-exp(-h*8.914));
   air=mix(air,high,smoothstep(.136,.975,h));
   air*=1.+.078*(1.-polar);
   air+=vec3(.069,.09,.107)*glow;
   air+=golden*mix(vec3(.057,.017,.0),vec3(1.203,.332,.022),glow)*exp(-h*4.85);
   vec3 dusk=mix(vec3(.383,.211,.257),vec3(.024,.048,.148),1.-exp(-h*6.74));
   dusk+=vec3(.404,.164,.056)*glow*exp(-h*4.27);
   air=mix(air,dusk,blue);

   // Separate slower, high-altitude ice streaks from the local deck.
   // Keep their shape fixed when the illumination preset changes.
   float t=skyTime;
   vec3 thin=normalize(d+vec3(.08*sin(t*.0022),0.,.077*sin(.0014*t))*(h+.066));
   float az=atan(thin.z,thin.x)-2.4716238;
   float alt=asin(clamp(thin.y,0.,1.));
   vec2 uv=vec2(az/6.2831853+.60009766,clamp(.50+alt/3.14159265,.501,.9999));
   vec3 plate=texture2D(cloudPlate,uv).rgb;
   #ifdef LAWN_PLATE
     plate*=2.;
   #endif
   float q=dot(plate,vec3(.213,.715,.072));
   float veil=smoothstep(.466,1.97,q)*smoothstep(.029,.134,h)*(1.-.96*glow);
   vec2 uvIce=.5+.5*thin.xz*inversesqrt(1.+max(.0,thin.y));
   float wisps=iceReady?texture2D(crystals,uvIce).r:0.;
   float haze=veil*(weatherReady?.165:.716)+wisps*(.206+.013*glow);
   vec3 milk=mix(vec3(.779,1.011,1.23),vec3(1.44,.973,.695),golden*(.37+.63*a));
   air=mix(air,mix(milk,vec3(.171,.153,.23),blue),min(.8,haze));

   // A steady breeze with bounded displacement; nearby vapour passes
   // faster overhead than at the horizon. Parallax remains independent of
   // screen position, including the reflection camera below the pond.
   vec2 breeze=vec2(.232*sin(.0051*t),.131*sin(.0066*t+.52)-.065);
   vec2 path=(cameraPosition.xz-vec2(89.,-26.))*.000261;
   vec3 look=normalize(d+vec3(breeze.x+path.x,0.,breeze.y+path.y)*h);
   vec2 uvLow=.5+.5*look.xz*inversesqrt(1.+max(.0,look.y));
   vec3 layer=texture2D(weather,uvLow).rgb;
   float opacity=weatherReady?smoothstep(.019,.094,h)*clamp((layer.g-.003)*1.012,0.,1.):0.;
   float direct=clamp(mix(layer.r,layer.b,noon)/max(.018,layer.g),0.,1.);
   float warmth=golden*(.295+.55*a);
   vec3 ambient=mix(vec3(.116,.221,.408),vec3(.173,.175,.272),warmth);
   vec3 beam=mix(vec3(1.62,1.704,1.804),vec3(2.363,1.184,.522),warmth);
   float silver=pow(a,18.)*(.33+pow(a,61.));
   vec3 bank=ambient+beam*pow(direct,1.246)*(1.+silver*(1.61-.73*opacity));
   bank=mix(bank,vec3(.026,.047,.109)+mix(vec3(.126,.117,.174),vec3(.917,.345,.143),glow)*direct,blue);
   float distanceFade=.043+.822*exp(-h*10.26);
   bank+=vec3(.113,.023,.003)*golden*(1.-blue)*(.39+.61*glow)*(1.-smoothstep(.05,.344,h));
   bank=mix(bank,air,distanceFade);
   vec3 col=mix(air,bank,opacity);
   vec3 disk=mix(vec3(1.,.913,.764),vec3(1.,.694,.406),golden);
   disk*=.058*pow(a,17.)+.276*pow(a,154.)+3.15*pow(a,1485.)+58.*smoothstep(.999957,.999993,a);
   col+=disk*(1.-.991*opacity)*(1.-blue);
   return col;
 }
 vec3 campusGlass(vec3 litSky){
   float ev=smoothstep(.10,.72,night);
   vec3 sky=min(litSky,vec3(2.5))*vec3(.70,.813,.919)*mix(1.,.697,ev);
   return mix(sky,vec3(dot(sky,vec3(.213,.715,.072))),.172*ev);
 }
 // The lawn player presents the sky directly. The walk grades the full
 // scene in the display pass, after reflection and ambient lighting.
 vec3 campusAir(vec3 ray){
   vec3 col=campusRadiance(ray);
   #ifdef LAWN_PLATE
     float l=dot(col,vec3(.213,.715,.072));
     col=mix(col*vec3(1.008,1.,.994),vec3(l),.032);
     col+=vec3(.0025,.0046,.0075)*(1.-.42*night);
   #endif
   return col;
 }
 `;
 const fragment=field+`
 varying vec3 v;
 void main(){
   vec3 col=campusAir(v);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
 `;
 function attach(T,material,plate){
   const u=material.uniforms;
   Object.assign(u,{skyTime:{value:6.3},cloudPlate:{value:plate},weather:{value:plate},crystals:{value:plate},
      weatherReady:{value:false},iceReady:{value:false}});
   material.fragmentShader=fragment;material.needsUpdate=true;
   async function bind(asset,slot,available,title){
     const img=await asset;
     if(!img?.naturalWidth)return;
     const tex=new T.Texture(img);
     tex.name='Campus • '+title;
     tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
     tex.needsUpdate=true;u[slot].value=tex;u[available].value=true
   }
   return Promise.all([bind(lowMap,'weather','weatherReady','cumulus illumination'),
                       bind(highMap,'crystals','iceReady','cirrus')])
 }
 let elapsed=0;
 return {attach,field,advance(seconds){if(!motion.matches)elapsed+=seconds},
   tick(u,t){if(u.skyTime)u.skyTime.value=motion.matches?6.3:t+elapsed}}
})();
