// Contoured body panels. Samples are shared along each wheel arch so the
// cutout, lip and shadow liner stay coincident when the profile changes.
const fenders=[];
const archR=radius+(utility?.054:.043);
// Keep the second and penultimate lofts behind the furthest cheek return,
// even on short wheelbases. Exposing the rocker across a nose recess
// bigger than one station folds the body inward and opens the valance.
const cheek=.237;
const stations=[[-L,rocker+.123],[-L+cheek,rocker+.059]];
if(low){
 stations.push([-.641*L,rocker],[.641*L,rocker])
}else{
 for(const axle of [axRear,axFront]){
  const arc=[[axle-archR-.025,rocker]];
  const N=high?14:6;
  for(let j=0;j<=N;j++){
   const t=PI*(1-j/N);
   arc.push([axle+archR*cos(t),radius+archR*sin(t)])
  }
  arc.push([axle+archR+.025,rocker]);
  fenders.push([axle,arc]);
  stations.push(...arc)
 }
 stations.push([-.479,rocker],[.137,rocker],[.761,rocker])
}
stations.push([L-cheek,rocker+.044],[L,rocker+.109]);
stations.sort((a,b)=>a[0]-b[0]);
function sill(x){
 for(let [center]of fenders){
  if(abs(x-center)>archR)continue;
  return radius+sqrt(max(0,archR*archR-(x-center)**2))
 }
 return rocker
}
const atSide=(x,f,s,base=undefined,offset=0)=>{
 if(abs(x)>L-.00001){
  const p=endFace(x<0?-1:1,f,s);p[2]+=s*offset;return p
 }
 const y=belt(x),b=base??sill(x),h=mix(b,y,f);
 const ratio=1-.071*f**4-.044*max(0,1-f*7);
 return [x,h,s*(outerAt(x)*ratio+offset)]
};
const normalSide=(x,f,s)=>{
 const slope=(outerAt(x+.003)-outerAt(x-.003))/.006;
 return unit([-slope*(abs(x)>L-.001?2.42:.837), .517*f**5-.451*max(0,1-f*7)+.056,s])
};
const heights=high?[0,.084,.213,.562,.722,.891,.963,1]:medium?[0,.329,.811,1]:[0,.713,1];
const bonnet=high?[-1,-.849,-.683,-.512,0,.512,.683,.849,1]:[-1,0,1];
for(let s of [-1,1]){
 const n=heights.length,off=shell.p.length/3;
 for(let i=0;i<stations.length;i++){
  let [x,b]=stations[i];
  for(let k=0;k<n;k++){
   const t=heights[k],v=atSide(x,t,s,b),id=off+i*n+k;
   const c=t===0?.584:t<.1?.763:t<.329?.847:t<.73?.974:t<.915?.926:1;
   shell.vertex(v,normalSide(x,t,s),tint(plate,c),[x*.531,v[1]]);
   if(i<stations.length-1&&k<n-1){
    if(s>0)shell.i.push(id,id+n,id+n+1,id,id+n+1,id+1);
    else shell.i.push(id,id+n+1,id+n,id,id+1,id+n+1)
   }
  }
 }
 if(!low){
  for(let [axle,P]of fenders){
   const N=[0,0,s],offset=utility?.028:.014;
   const lip=P.map(([x,y])=>{
    const rim=atSide(x,0,s,y,.006);
    const v=unit([x-axle,max(0,y-radius),0]);
    const outer=[rim[0]+v[0]*offset,rim[1]+v[1]*offset,rim[2]+s*.019];
    return [rim,outer,[rim[0],rim[1],s*(hubW-.15)]]
   });
   for(let j=0;j<lip.length-1;j++){
    const [a,b,h]=lip[j],[A,B,H]=lip[j+1];
    const outer=utility?trim:shell;
    outer.q(a,b,B,A,utility?0x313235:bodyLight,N);
    trim.q(a,A,H,h,0x1b1b1b,[axle-a[0],radius-a[1],s*.164]);
    if(high){
     const y=max(rocker,radius-.052);
     trim.tri(h,H,[axle,y,s*(hubW-.153)],0x141618,N)
    }
   }
  }
  const l=axRear+archR+.031,r=axFront-archR-.032;
  const p=(x,y,z)=>[x,y,W*s+s*z];
  trim.q(p(l,rocker-.019,-.066),p(r,rocker-.021,-.066),p(r,rocker+.047,-.002),p(l,rocker+.047,-.002),
   utility?0x252627:0x3d4043,[0,-.35,s]);
  if(high){
   shell.q(p(l,rocker+.047,-.002),p(r,rocker+.047,-.002),p(r,rocker+.078,.005),p(l,rocker+.078,.005),bodyLight,[0,0,s]);
   if(utility)trim.q(p(l,rocker+.077,.001),p(r,rocker+.077,.001),p(r,rocker+.144,-.01),p(l,rocker+.144,-.01),0x34373a,[0,0,s])
  }
 }
}
// Crown the bonnet and shorten it independently of the windscreen angle.
function deckPoint(x,q,stepped=false){
 if(abs(x)>L-.00001)return endFace(x<0?-1:1,1,q);
 const y=belt(x)+.013+(1-q*q)*(stepped?.028:.04);
 return [x,y,outerAt(x)*.929*q]
}
function deckSkin(start,end,tail=false){
 const cuts=stations.map(v=>v[0]).filter(x=>x>start+.002&&x<end-.002);
 const A=low?[start,end]:[start,...cuts,end];
 const V=bonnet;
 for(let i=0;i<A.length-1;i++)for(let j=0;j<V.length-1;j++){
  let k=[V[j],V[j+1]],u=A[i],v=A[i+1];
  const point=(x,q)=>{
   const P=deckPoint(x,q,tail);
   if(high&&!tail&&abs(q)>.629&&abs(q)<.736)P[1]+=.014;
   return P
  };
  const normal=(x,q)=>unit([-(belt(x+.005)-belt(x-.005))*100,1,q*.157]);
  const U=normal(u,k[0]),W=normal(v,k[1]);
  shell.q(point(u,k[0]),point(u,k[1]),point(v,k[1]),point(v,k[0]),plate,up,[U,normal(u,k[1]),W,normal(v,k[0])])
 }
 for(let s of [-1,1]){
  for(let i=0;i<A.length-1;i++){
   const a=A[i],b=A[i+1],f=tail?.806:.813;
   const x=deckPoint(a,s,tail),X=deckPoint(b,s,tail);
   shell.q([x[0],x[1]-.047,x[2]-.011*s],x,X,[X[0],X[1]-.047,X[2]-.011*s],bodyLight,[0,0,s]);
   if(high){
    let pt=(u,q)=>vadd(deckPoint(u,q*s,tail),[0,.006,0]);
    trim.q(pt(a,f),pt(a,f+.005),pt(b,f+.005),pt(b,f),0x3d4243,up)
   }
  }
 }
}
deckSkin(screen*L,L);
if(!pickup)deckSkin(-L,back*L,true);
else{
 const x0=-L+.117,x1=back*L-.024,w=.721;
 for(const s of [-1,1]){
  const A=deckPoint(-L,s,true),B=deckPoint(back*L,s,true),a=[x0,1.083,s*w],b=[x1,1.082,s*w];
  shell.q(A,B,b,a,plate,up);
  trim.q(a,b,[x1,.708,s*w],[x0,.708,s*w],0x28292b,[0,0,-s]);
  trim.q(a,b,[x1,1.105,s*(w+.068)],[x0,1.105,s*(w+.068)],0x363738,up)
 }
 trim.q([x0,.709,-w],[x0,.709,w],[x1,.709,w],[x1,.709,-w],0x1d2023,up);
 trim.q([x0,.708,-w],[x0,.708,w],[x0,1.088,w],[x0,1.088,-w],0x2a2c2e,front);
 shell.q([-L,1.058,-w],[-L,1.058,w],[x0,1.088,w],[x0,1.088,-w],plate,up);
 if(!low){
  for(let k=-4;k<=4;k++)trim.box((x0+x1)*.5,.723,k*.15,x1-x0,.031,.052,0x313436);
  for(let s of [-1,1])trim.box(axRear,.818,s*(w-.079),.876,.214,.155,0x272829)
 }
}
// End sections are curved in both axes, with an intentional lower inset.
function endFace(s,t,u,add=0){
 const x=s*L,y=mix(rocker+(s>0?.109:.123),belt(x)+.017,t);
 const recess=(s>0?.063:.056)*(1-t)**2 + .027*clamp((t-.694)/.306)**2;
 return [x+s*(.021-.083*abs(u)**3-.006*u*u-recess+add*.447),
    y+.031*(1-u*u)*t,outerAt(x)*u*(.958+.052*sin(PI*t)-.039*(1-t)**2)]
}
for(let s of [-1,1]){
 const vv=bonnet,hh=heights;
 for(let i=0;i<vv.length-1;i++)for(let j=0;j<hh.length-1;j++){
  let a=vv[i],b=vv[i+1],u=hh[j],v=hh[j+1],n=[s,0,0];
  const skin=j===0&&utility?trim:shell;
  const normal=(h,w)=>unit([s,(h-.5)*.244,w*(.047+.447*w*w)]);
  skin.q(endFace(s,u,a),endFace(s,u,b),endFace(s,v,b),endFace(s,v,a),skin===trim?0x292c2e:j===0?tint(plate,.637):plate,n,
    [normal(u,a),normal(u,b),normal(v,b),normal(v,a)])
 }
 // Continuous lower returns connect the valance to the floor pan.
 const X=s*(L-cheek),b=rocker+(s>0?.044:.059);
 const point=q=>[X,b,outerAt(X)*.956*q];
 for(let i=0;i<vv.length-1;i++){
  const a=vv[i],d=vv[i+1];
  trim.q(endFace(s,0,a),endFace(s,0,d),point(d),point(a),0x252629,down)
 }
}
if(!low){
 const p=(s,d)=>[s*(L-cheek),rocker+(s>0?.044:.059),d*outerAt(s*(L-cheek))*.956];
 trim.q(p(-1,-1),p(1,-1),p(1,1),p(-1,1),0x242629,down)
}
