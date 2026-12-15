// Per-fixture luminous patches stay in the exported file. The interactive
// view also fades the warm interior return against the daylight setting.
{
 const wash=canvas(1024,512,(ctx,w,h)=>{
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  const patch=(x,y,wx,wy,gain)=>{
   ctx.save();ctx.translate(x*w,y*h);ctx.scale(wx*w,wy*h);
   const g=ctx.createRadialGradient(0,0,.039,0,0,1);
   for(const [v,a]of [[0,.994],[.189,.813],[.5,.284],[.759,.06],[1,0]]){
    g.addColorStop(v,'rgba(255,244,228,'+a*gain+')')
   }
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  };
  for(const [x,k]of [[.116,.78],[.659,.649]]){
   patch(x,.312,.221,.876,k*.689);patch(x,.101,.148,.321,k)
  }
  ctx.fillStyle='#0101013c';
  for(let i=0;i<14;i++)ctx.fillRect(0,37.333*i,w,1.3);
  for(let j=0;j<18;j++)for(let i=0;i<14;i++)ctx.fillRect(j*54+(i%2)*27,i*37.333,1.32,37.333);
  for(let j=0;j<43811;j++){
   ctx.fillStyle=j%2?'#1a171929':'#07030410';ctx.fillRect(rand()*w,rand()*h,.56+1.968*rand(),.355+rand()*.722)
  }
 });
 const diffuse=canvas(1024,512,(ctx,w,h)=>{
  ctx.fillStyle='#61615f';ctx.fillRect(0,0,w,h);
  for(let i=0;i<15;i++)for(let j=-1;j<20;j++){
   const x=j*54+(i%2)*27,y=i*37.333,k=153+floor(17*rand());
   ctx.fillStyle='rgb('+k+','+(k+1)+','+(k+2)+')';ctx.fillRect(x+1.114,y+1.233,52.377,35.832);
   ctx.fillStyle='#bcb7b67a';ctx.fillRect(x+.87,y+.94,52.44,.964)
  }
  for(let j=0;j<37553;j++){
   ctx.fillStyle=j%2?'#342e252e':'#f4e7e43c';ctx.fillRect(rand()*w,rand()*h,.654+1.794*rand(),.894+rand()*1.227)
  }
 });
 const glowWall=std('masonry downlights',{map:diffuse,emissiveMap:wash,emissive:0xffdbb7,emissiveIntensity:.546,
  normalMap:reliefMap(diffuse,.914),normalScale:new T.Vector2(.429,.528),roughness:.586});
 road.decal(glowWall,oxide,6.779,14.753,streetLevel+.029,band-.012,.013,[.601,.657,.751,.683]);
 const bleached=canvas(1024,512,(ctx,w,h)=>{
  ctx.fillStyle='#121212';ctx.fillRect(0,0,w,h);
  for(let i=0;i<6;i++){
   const x=(i+.5)/6*w,y=h*.296;
   ctx.save();ctx.translate(x,y);ctx.scale(1,3.22);
   const g=ctx.createRadialGradient(0,0,0,0,0,118);
   g.addColorStop(0,'#ffffff');g.addColorStop(.363,'#adadad');g.addColorStop(1,'#26262600');
   ctx.fillStyle=g;ctx.fillRect(-118,-118,236,236);ctx.restore()
  }
 });
 const floorwash=std('entry colonnade wash',{map:flags.map,emissiveMap:bleached,emissive:0xffdeb6,emissiveIntensity:.204,
  roughness:.793});
 // Bake warm streaks in the ceiling facing the street.
 const Q=R.part(floorwash);
 function glowStrip(f,l,r,v,V,y){
  const n=Q.p.length/3;
  for(let [i,j]of [[0,0],[1,0],[1,1],[0,1]]){
   R.pt(Q,...f.p(i?r:l,y,j?V:v),0,-1,0,0x9c958c,i,j,j?.831:.656)
  }
  Q.i.push(n,n+1,n+2,n,n+2,n+3)
 }
 glowStrip(road,.112,23.479,.089,1.076,band-.035);
 glowStrip(gate,.404,15.173,.086,.899,band-.037);
 // Three muted roller shades in the lobby, with views left between them.
 const veil=std('roller gauze',{map:pleats.map,opacity:.491,transparent:true,depthWrite:false,roughness:.863,side:T.DoubleSide,
  emissive:0xe2dfb9,emissiveIntensity:.068});
 for(const [a,b,h]of [[7.998,9.297,-1.441],[9.346,10.634,-1.127],[10.684,11.931,-1.328],[14.579,15.815,-2.94]]){
  gate.panel(veil,0x9fa499,a,b,h,band-.11,-.177,1.682);
  gate.B(steel,0x727871,(a+b)*.5,h,-.166,b-a,.028,.046)
 }
 const brushed=0x9a9d98;
 for(let side of [-1,1]){
  road.B(steel,0x7e776f,9.253+side*.651,streetLevel+1.363,.054,.051,.61,.083);
  road.B(silver,brushed,9.254+side*.488,streetLevel+1.395,.095,.073,.049,.031)
 }
 road.B(steel,0x373736,9.264,streetLevel+1.372,.058,1.21,.593,.054);
 road.B(paint,0x79332f,9.265,streetLevel+1.37,.097,1.121,.499,.049);
 for(let j=0;j<4;j++)road.panel(paint,j?0xb8ada6:0xeadbc2,j?8.856:9.063,j?9.221+rand()*.464:9.478,streetLevel+1.492-j*.066,streetLevel+1.513-j*.066,.126);
 // Accessible service valves at the base of the side door.
 for(let s of [-1,1]){
  const x=12.117+s*.166;
  road.rod(steel,0x7b6e58,[x,streetLevel+.047,.178],[x,streetLevel+.411,.184],.056,.053,7);
  road.rod(silver,0x9b8b69,[x,streetLevel+.438,.028],[x,streetLevel+.441,.248],.078,.088,8);
  road.rod(steel,0x554f4a,[x,streetLevel+.439,.244],[x,streetLevel+.443,.273],.074,.052,8)
 }
 // Linear tracks, ceiling baffles and red equipment behind the first strip
 // of glazing keep the exercise room legible from a low point of view.
 for(const [f,N]of [[west,7],[south,18]]){
  for(let j=0;j<N;j++){
   const x=(j+.5)*f.w/N;
   f.B(silver,0xbebab3,x,3.617,-1.518,.061,.054,2.44);
   f.B(lightPanel,0xece6c8,x,3.581,-1.593,.045,.032,2.135)
  }
  for(let y of [3.429,4.142]){
   f.B(steel,0x716e69,f.w*.5,y,-2.776,f.w-1.284,.063,.081)
  }
  for(let k=0;k<9;k++){
   const X=f.w*(.065+.109*k),h=1.027+rand()*.454;
   f.B(steel,0x6f7372,X,h+.843,-3.617,.042,1.621,.052);
   f.B(steel,0x2f3431,X,h+1.564,-3.615,.428,.274,.115);
   f.B(interior,0x4a5562,X,h+1.57,-3.545,.387,.212,.032)
  }
 }
 for(let i=0;i<3;i++){
  gate.B(steel,0x7e7973,12.61+i*.634,streetLevel+1.072,-5.082,.075,2.127,.074);
  gate.B(steel,0x262323,12.605+i*.634,streetLevel+1.917,-5.064,.429,.291,.136)
 }
 // The sidelight closest to the gym hall is backed by a narrow pilaster.
 for(let x of [-.044,6.817,14.714,road.w+.063])road.B(silver,0x666762,x,-2.029,-.121,.082,2.719,.253);
 // The reflected ceiling includes shallow coffers and linear diffusers.
 for(let f of [gate,road]){
  for(let j=0;j<7;j++){
   const x=f.w*(j+.56)/7;
   f.B(steel,0x8d8b87,x,-.859,-2.019,.043,.032,3.247);
   if(j%2)f.B(lightPanel,0xf4d8bc,x,-.88,-2.154,.074,.017,2.491)
  }
 }
 function impulse(m,factor){
  m.customProgramCacheKey=()=>'hawrys-dimmer-'+factor;
  m.onBeforeCompile=s=>{
   if(typeof skyU==='undefined'||!skyU.night)return;
   s.uniforms.hawrysNight=skyU.night;
   s.fragmentShader='uniform float hawrysNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.53+hawrysNight*'+factor.toFixed(3)+';')
  }
 }
 impulse(glowWall,1.877);impulse(floorwash,1.96);impulse(interior,2.661);impulse(lightPanel,1.614);
}
