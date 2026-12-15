// Evergreen foundation planting. The low mounds are three-dimensional,
// with discontinuous leaf cover along the silhouette.
const hedge=std('pruned yew',{side:T.DoubleSide,map:canvas(384,384,(ctx,w,h)=>{
 ctx.fillStyle='#55585a';ctx.fillRect(0,0,w,h);
 for(let j=0;j<10408;j++){
  const v=floor(81+rand()**.827*171);
  ctx.save();ctx.translate(w*rand(),h*rand());ctx.rotate(rand()*PI);
  ctx.fillStyle='rgb('+v+','+v+','+(v-11)+')';
  ctx.beginPath();ctx.ellipse(0,0,1.38+3.11*rand(),1+rand()*1.311,0,0,2*PI);ctx.fill();ctx.restore()
 }
})});
const yewSprigs=std('yew sprigs',{side:T.DoubleSide,alphaTest:.41,map:canvas(192,192,(ctx,w,h)=>{
 let seed=235251;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(let i=0;i<28;i++){
  let x=16+161*r(),y=14+147*r(),dx=(r()-.5)*59;
  ctx.strokeStyle='#6e6543';ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(x,y+53);ctx.lineTo(x+dx,y);ctx.stroke();
  for(let j=0;j<17;j++){
   let a=r(),s=j%2?1:-1,k=103+floor(r()*141);
   ctx.fillStyle='rgb('+k+','+k+','+(k-12)+')';
   ctx.beginPath();ctx.ellipse(x+dx*a+6*s,y+53-53*a,2.8+2*r(),7+6*r(),s*(.33+r()*.93),0,2*PI);ctx.fill()
  }
 }
})});
function shrubs(f,first,last,z,spacing=.88,size=.545){
 const n=max(1,round((last-first)/spacing)),pitch=(last-first)/n;
 for(let i=0;i<n;i++){
  const u=first+pitch*(i+.5),v=z+.19*(rand()-.5),ground=f.at(u,v),r=size*(.897+.198*rand());
  const [X,,Z]=f.p(u,ground,v);
  // A bench can move between survey revisions. Discard the intersecting
  // mound, consuming its random sequence to leave the other bays stable.
  if(D.shoreSeatNear?.(X,Z,max(pitch*.664,r)*1.115)){for(let j=0;j<60;j++)rand();continue}
  let a=.056*rand(),c=pick([0x82994d,0x919556,0x6d804f,0x829143,0x758d43]),p=[];
  for(let j=0;j<=3;j++)for(let k=0;k<7;k++){
   let t=PI*k*2/7+a,rr=.887+rand()*.236,sinA=[-.221,.392,.783,.961][j],cosA=[.814,.972,.656,.094][j];
   let point=[u+rr*pitch*.664*cos(t)*cosA,ground+.043+sinA*r*rr,v+r*rr*sin(t)*cosA];
   p.push(point)
  }
  const Q=R.part(hedge),offset=Q.p.length/3;
  for(let j=0;j<=3;j++)for(let k=0;k<=7;k++){
   let t=PI*k*2/7+a+f.a,ny=[-.331,.261,.714,.989][j],scale=Math.sqrt(1-ny*ny);
   R.pt(Q,...f.p(...p[j*7+k%7]),cos(t)*scale,ny,sin(t)*scale,c,k*.545,j*.472,[.29,.79,1.188,1.412][j]);
   if(j<3&&k<7){
    let b=offset+j*8+k;
    Q.i.push(b,b+8,b+9,b,b+9,b+1)
   }
  }
  const q=R.part(yewSprigs);
  for(let j=0;j<15;j++){
   let [x,y,z]=p[7+j],s=(.274+.173*rand())*min(1.35,r*1.38),t=a+2*PI*(j%7)/7;
   let k=.296+.536*rand(),dx=sin(t)*s/2,dz=-cos(t)*s/2;
   let n=q.p.length/3,theta=t+f.a,up=j>13?.96:j>6?.826:.395,d=Math.sqrt(1-up*up);
   for(let [i,h]of [[-1,-.61],[1,-.61],[1,.39],[-1,.39]]){
    let y0=y+h*s*(j>6?.68:.94);
    let p=f.p(x+i*dx+cos(t)*k*h*s,y0,z+i*dz+sin(t)*k*h*s);
    R.pt(q,...p,cos(theta)*d,up,sin(theta)*d,c,i*.5+.5,h+.61,h<0?.731:(.995+.77*up))
   }
   q.i.push(n,n+1,n+2,n,n+2,n+3)
  }
  for(let k=1;k<=5;k++)Q.i.push(offset+24,offset+24+k+1,offset+24+k)
 }
}
function bench(f,x,z,reverse=false){
 const h=f.at(x,z)+.045;
 const r=f.local(x,z,reverse?PI:0);
 for(let j=0;j<6;j++){
  r.B(steel,0xaa273f,0,h+.428,-.26+j*.082,1.752,.061,.074,0,.74);
  r.B(steel,0xa82c42,0,h+.511+j*.078,-.285-j*.017,1.758,.07,.047)
 }
 for(let d of [-1,1]){
  let a=d*.798;
  for(let s of [-1,1])r.rod(steel,0x802034,[a,h-.062,.197*s],[a,h+.406,s*.167],.039);
  r.rod(steel,0x9b223b,[a,h+.264,-.196],[a,h+.935,-.406],.031);
  r.rod(steel,0x9b223b,[a,h+.639,-.319],[a,h+.688,.167],.035);
  r.rod(steel,0x9b223b,[a,h+.677,.166],[a,h+.35,.245],.037)
 }
}
function lockups(f,x,z,w){
 let base=f.at(x,z);
 for(let j=0;j<6;j++){
  let u=x-w/2+w*j/5,v=z;
  for(let d of [-1,1]){
   f.rod(silver,0x636971,[u,base-.224,v+d*.319],[u,base+.671,v+d*.319],.033);
   f.rod(silver,0x767875,[u,base+.671,v+d*.319],[u,base+.739,v+d*.254],.031)
  }
  f.rod(silver,0x636971,[u,base+.739,v-.254],[u,base+.739,v+.254],.033)
 }
 for(let i of [1,3]){
  let u=x-w/2+w*i/5+.075;
  let q=f.local(u,z,(i===1?.092:-.108)+PI*.5),col=i===1?0x692c32:0x2d3e48;
  for(let x of [-.539,.539]){
   let p=a=>[x+.319*sin(a),base+.327+.319*cos(a),0];
   for(let k=0;k<18;k++){
    q.rod(steel,0x262524,p(PI*k/9),p(PI*(k+1)/9),.022,.022,5);
    if(k%2)q.rod(silver,0x9b9486,[x,base+.327,0],p(PI*k/9),.004,.004,3)
   }
  }
  const tube=(x,y,u,v)=>q.rod(steel,col,[x,base+y,0],[u,base+v,0],.016,.016,6);
  tube(-.539,.327,0,.251);tube(0,.251,-.14,.79);tube(-.14,.79,-.539,.327);
  tube(-.129,.748,.392,.696);tube(.392,.696,0,.251);tube(.539,.327,.347,.912);
  q.B(steel,black,-.15,base+.805,0,.223,.073,.132,0,.84);
  q.rod(steel,black,[.347,base+.917,-.277],[.347,base+.917,.277],.019)
 }
}
function access(f,x,v,w,y,name,large=false){
 const {B,rod,slab,panel}=f;
 const face=large?2.059:1.133,spread=large?4.351:5.517;
 const doorW=large?2.629:1.904;
 const dims=large?[.032,.033]:[.037,.981];
 for(let d of [-1,1]){
  let l=x+(d<0?-w*.5+dims[0]:doorW/2),r=x+(d<0?-doorW*.5:w*.5-dims[0]);
  if(large)opening(f,l,r,y,y+2.518,v+.01,2,{vision:wallglass,sheers:false,divider:0});
  else{
   const a=d<0?l+.776:r-.776;
   slab(brick,cocoa,l,r,y-.083,y+.084,v+.029,.277);
   let last=l;
   for(let cx of [a,a-d*.867].sort((x,y)=>x-y)){
    if(cx-.166>last)slab(brick,cocoa,last,cx-.166,y+.084,y+2.524,v+.029,.277);
    opening(f,cx-.166,cx+.166,y+.084,y+2.524,v+.042,1,{vision:wallglass,sheers:false,recess:.122,divider:y+.919});
    last=cx+.166
   }
   if(last<r)slab(brick,cocoa,last,r,y+.084,y+2.524,v+.029,.277)
  }
 }
 door(f,x,y,v+.138,doorW,2.489);
 // Stone side walls, shallow metal canopy, recessed downlights.
 for(let d of [-1,1]){
  B(precast,tan,x+d*(w/2-.157),y+1.391,v+face*.5,.31,3.116,face+.45,0,.79,5);
  B(steel,0x232320,x+d*(doorW/2+.642),y+2.31,v+.127,.16,.127,.161);
  B(glow,0x274584,x+d*(doorW/2+.642),y+2.31,v+.211,.098,.08,.032)
 }
 const over=large?12.788:w+.183;
 B(precast,tan,x,y+2.653,v+face*.5,over,.29,face+.172,0,.742,5);
 B(steel,0x373335,x,y+2.82,v+face*.5,over+.07,.052,face+.209);
 B(steel,0x9d1031,x,y+2.765,v+face+.137,over,.689,.148);
 sign(f,name,x,y+2.778,v+face+.265,large?5.607:over-.02,.676);
 for(let j=-1;j<=1;j++)B(glow,0xf5c48b,x+j*.808,y+2.501,v+.47,.201,.037,.146);
 steps(f,x,v,spread,y,face+.314,large?4:5);
 const dir=name==='WHITMAN COLLEGE'?1:-1;
 let side=f.local(x+dir*(spread/2+.947),v+face+.251,PI*.5);
 const low=side.at(8.082,0)+.043,drop=y-low;
 // Continuous inclined slab and the level turn at the doorway. The slope
 // is tied to the relief, so it meets the path at the lower end.
 side.B(precast,tan,-.61,y-.162,-dir*.121,1.238,.322,1.872,0,.811,5);
 const pt=(t,z,h=0)=>[8.082*t,y-t*drop+h,z];
 for(let j=0;j<8;j++){
  const a=j/8,b=(j+1)/8;
  side.quad(precast,tan,pt(a,.794),pt(b,.794),pt(b,-.794),pt(a,-.794),5,[a*1.61,0]);
  if(j)side.quad(steel,0x8f816b,pt(a,.794,.003),pt(a+.0012,.794,.003),pt(a+.0012,-.794,.003),pt(a,-.794,.003));
  for(let d of [-1,1]){
   const z=.794*d,i=d>0?a:b,k=d>0?b:a;
   side.quad(precast,shade,pt(i,z,-.301),pt(k,z,-.301),pt(k,z),pt(i,z),5,[a*1.61,0])
  }
 }
 for(let d of [-1,1]){
  let z=d*.759;
  for(let h of [.362,.954])side.rod(steel,0x586571,[0,y+h,z],[8.082,low+h,z],.031);
  for(let j=0;j<=32;j++){
   let x=j/32,H=y-drop*x;
   side.rod(steel,0x596571,[x*8.082,H-.012,z],[x*8.082,H+.962,z],j%4?.012:.025)
  }
 }
 // Paved landing fans into the nearest crosswalk. Height comes from the
 // same relief as the campus path mesh at each sampled joint.
 paving(f,x-.068,v+face+1.627,v+face+(large?10.5:14.041),large?5.18:5.68);
 paving(f,x+dir*(spread/2+.947),v+face+8.12,v+face+10.792,1.956)
}
function paving(f,x,z0,z1,w){
 const rows=max(1,round((z1-z0)/.514)),cols=max(2,round(w/.69));
 function point(j,k){
  const u=x+(j/cols-.5)*w,v=z0+(z1-z0)*k/rows;
  return [u,f.at(u,v)+.042,v]
 }
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  let p=point(i,j);
  f.quad(precast,tint(tan,.57+.024*((i%2+j%4)%3)),point(i,j+1),point(i+1,j+1),point(i+1,j),p,5,[p[0]/5,-point(i,j+1)[2]/5]);
 }
}
