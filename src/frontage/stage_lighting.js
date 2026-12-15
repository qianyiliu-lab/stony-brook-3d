// Baked vertex transfer gives the hanging cans and the lobby coves a local
// contribution in both outputs. Four punctual lights add specular response.
{
 const thermal=(t,w)=>{const k=t/w;return exp(-k*k)};
 for(const [m,b] of R.parts){
  if(m.emissiveIntensity>0&&m.emissive.getHex()!==0||m.transparent)continue;
  const c=b.c;
  for(let j=0;j<b.p.length;j+=3){
   let x=b.p[j]-Um,y=b.p[j+1],v=b.p[j+2],up=b.n[j+1];
   let direct=1,warm=.95,blue=.87;
   if(v>houseBack-.31){
    let pool=thermal((x/2.033-Math.round(x/2.033)),.285);
    direct=.72+.28*pool+.23*thermal(v+54,2.31);
    direct*=.78+.22*sat((y-floor0)*2.16);
    warm=.963;blue=.88;
   }else if(v< -93.48){
    let pool=.5+.5*cos(2*PI*x/1.861)*cos(2*PI*(v+105.02)/1.608);
    direct=.83+.18*pool+.097*thermal(x,5);
    direct*=.73+.27*sat((y-stageFloor)*1.74);
    if(up>.79)direct*=1.144;
    warm=.948;blue=.811
   }else{
    let dx=x-2.938*Math.round(x/2.938),z=(v+96.762)/3.588;
    let pool=thermal(dx,1.16)*thermal((z-Math.round(z))*3.588,1.43);
    direct=.721+.36*pool+.213*thermal(v+93.23,5.07)+.065*thermal(v+65.6,1.815);
    direct*=.76+.24*sat((10.40-y)*.52);
    warm=.90;blue=.75
   }
   if(up<-.72)direct*=.711;
   c[j]*=direct;c[j+1]*=direct*warm;c[j+2]*=direct*blue;
  }
 }
 // Contact at the piano frame and piano bench, independent of dynamic shadows.
 let soft=canvas(192,192,(ctx,w,h)=>{
  let g=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.5);
  g.addColorStop(0,'rgba(21,12,6,.81)');g.addColorStop(.42,'rgba(21,12,6,.62)');g.addColorStop(.81,'rgba(21,12,6,.17)');g.addColorStop(1,'rgba(21,12,6,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 },false);
 let tint=new T.MeshBasicMaterial({transparent:true,map:soft,opacity:.565,depthWrite:false});
 tint.name='Staller • piano grounding';
 for(let [x,z,w,d]of [[30.82,plaster-.806,3.839,2.159],[29.07,plaster-.66,.902,1.226]]){
  const o=new T.Mesh(new T.PlaneGeometry(w,d),tint);o.rotation.x=-PI/2;
  o.position.set(x,stageFloor+.007,z);o.name=tint.name;root.add(o)
 }
 for(let f of [-1,1]){
  const focus=new T.SpotLight(f===1?0xffe5bf:0xffd3a4,326,21,.646,.69,2);
  focus.position.set(Um+f*4.915,5.112,-95.25);
  focus.quaternion.setFromUnitVectors(V(0,0,-1),V(Um+f*1.403,stageFloor+.29,-99.27).sub(focus.position).normalize());
  focus.target.position.set(0,0,-1);focus.add(focus.target);
  focus.name='Staller • stage focus '+(f<0?'L':'R');
  root.add(focus);lights.push(focus);
  const cove=new T.PointLight(0xffdba8,68,9.22,2);
  cove.position.set(Um+f*5.017,.012,-56.878);
  cove.name='Staller • foyer globe '+(f<0?'L':'R');
  root.add(cove);lights.push(cove)
 }
}
