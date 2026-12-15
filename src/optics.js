// Camera-local planar reflection and emissive lamps for dusk
async function optics(){
 let close=await new T.TextureLoader().loadAsync(D.hires);close.colorSpace=T.SRGBColorSpace;close.anisotropy=8;
 let earth=D.earth,baseCompile=earth.onBeforeCompile;
 earth.onBeforeCompile=shader=>{baseCompile(shader);shader.uniforms.paving={value:close};
 shader.fragmentShader='uniform sampler2D paving;\n'+shader.fragmentShader.replace('vec2 cell=vMapUv*2880.;',`
 vec2 cell=vMapUv*2880.;
 vec2 core=(cell-vec2(1308.,1170.))/512.;
 vec2 dist=abs(core-.5);
 float blend=1.-smoothstep(.402,.5,max(dist.x,dist.y));
 vec3 hi=texture2D(paving,core).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb,hi,blend*.94);
 `)};
 const nightGroup=group('Light pools',flora);
 const halo=canvas(128,128,(c,w,h)=>{let gr=c.createRadialGradient(64,64,0,64,64,64);for(let [k,op]of [[0,1],[.06,.72],[.16,.18],[.41,.057],[1,0]])gr.addColorStop(k,'rgba(255,213,147,'+op+')');c.fillStyle=gr;c.fillRect(0,0,w,h)},false);
 const amber=new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const pool=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 let floorGlows=new Surface();
 function sparkle(x,y,z,r){
  let b=new T.Sprite(amber);b.position.set(x,y,z);b.scale.set(r,r,1);nightGroup.add(b);
  if(y===3.549){
   let a=(i,j)=>[x+7*i,D.floorY(x,z)+.022,z+7*j];floorGlows.quad(a(-1,1),a(1,1),a(1,-1),a(-1,-1))
  }
 }
 for(let i=0;i<10;i++){let a=i*tau/10-pi/2+.075;sparkle(117.88+14.72*cos(a),3.549,41.98+14.72*sin(a),4.7)}
 for(let v of [5.18,-4.90])for(let u of [31.17,47,63,77.5]){
  let [x,z]=D.fromBrook(u,v);sparkle(x,D.brookGrade(u)+3.78,z,4.7)
 }
 mesh(nightGroup,'Amber pools',floorGlows.geom(),pool,false);
 const accent=new T.PointLight(0xffbc77,0,26,1.45);accent.position.set(273,-2.71,-61.8);
 const jet=new T.PointLight(0xffdeb5,0,15,1.67);jet.position.set(117.88,1.95,41.98);
 scene.add(accent,jet);
 D.flock=await createFlock(T,civic,D);
 D.mirror=makeWaterMirror(T,scene,renderer);
 D.roth=buildRoth(T,land,D,D.flock,D.mirror);
 D.waterworks?.install?.(D.mirror);
 return function(t){
 nightGroup.visible=night>.01;amber.opacity=.91*night;pool.opacity=.66*night;accent.intensity=12*night;jet.intensity=24*night;
 D.flock.update(t);D.roth.update(t);
 D.waterworks?.update?.(t,night);
 }
}
