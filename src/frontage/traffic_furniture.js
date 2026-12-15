// Cast rain inlets and circular utility covers sampled at the road grade.
// Keep the thin raised bars in the same opaque batch as the enamel posts.
function roadwayAt(x,z,a){
 const basis=coord(x,z,a);
 return (u,v,h=.037)=>{
  const [i,j]=basis(u,v);
  return [i,ground(i,j)+h,j]
 }
}
function rectangle(at,l,r,b,t,h,c){
 posts.q(at(l,b,h),at(l,t,h),at(r,t,h),at(r,b,h),c,up)
}
for(let entry of data.roads.drains){
 const at=roadwayAt(...entry);
 rectangle(at,-.461,.461,-.323,.323,.033,0x9e978c);
 rectangle(at,-.427,.427,-.289,.289,.035,0x47443e);
 rectangle(at,-.384,.384,-.238,.238,.037,0x262829);
 for(let k=-7;k<=7;k++)rectangle(at,k*.051-.012,k*.051+.012,-.244,.244,.041,0x534f48);
 rectangle(at,-.394,.394,-.016,.016,.043,0x504e48)
}
for(let entry of data.roads.covers){
 const at=roadwayAt(...entry),n=20;
 for(let i=0;i<n;i++){
  const a=i*PI*2/n,b=a+PI*2/n;
  const section=(t,r,h)=>at(cos(t)*r,sin(t)*r,h);
  for(let [r,R,h,c]of [[.321,.395,.034,0x726b61],[.293,.321,.036,0x383736],[.269,.293,.038,0x66625e]]){
   posts.q(section(a,r,h),section(b,r,h),section(b,R,h),section(a,R,h),c,up)
  }
  posts.tri(at(0,0,.035),section(a,.269,.037),section(b,.269,.037),0x534f49,up)
 }
 for(let j=-4;j<=4;j++){
  const d=j*.058,W=sqrt(.068-d*d);
  rectangle(at,-W,W,d-.006,d+.006,.04,0x413d3a)
 }
 for(let s of [-1,1])rectangle(at,.171*s-.011,.171*s+.011,-.033,.033,.043,0x363432)
}
