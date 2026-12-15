// Compound-curved front and back screens share their lateral edges with
// the side windows. Their pillars taper individually at the roof rail.
const rx=back*L,fx=screen*L,rr=backTop*L,rf=frontTop*L;
const pillarX=pickup?-.069:shape===5?.361:shape===6?-.431:.074;
const lidPoint=(x,k)=>{
 const f=clamp((x-rr)/(rf-rr));
 const y=height-.064*k*k-.048*(2*f-1)**2;
 return [x,y,k*W*ratio*(.98+.024*sin(PI*f))]
};
const sidePoint=(x,h,s,d=0)=>{
 const b=mix(rx,rr,h)-.029*sin(PI*h),e=mix(fx,rf,h)+.047*sin(PI*h);
 const X=clamp(x,b,e);
 const top=lidPoint(clamp(X,rr,rf),s);
 const p=[X,mix(belt(X)+.011,top[1],h)+.015*sin(PI*h),s*(mix(outerAt(X)*.929,abs(top[2]),h)+.036*sin(PI*h)+d)];
 return p
};
const leftAt=h=>mix(rx,rr,h)-.029*sin(PI*h);
const rightAt=h=>mix(fx,rf,h)+.047*sin(PI*h);
for(const s of [-1,1]){
 const n=[0,.185,s];
 const across=(x,h,d=0)=>sidePoint(x,h,s,d);
 const point=(u,h,d=0)=>across(mix(leftAt(h),rightAt(h),u),h,d);
 const topOfPillar=pickup?pillarX+.054:pillarX-.077;
 const Bx=h=>mix(pillarX,topOfPillar,h);
 const pillarRear=h=>mix((rx+pillarX)*.5-.186,(rr+topOfPillar)*.5-.063,h);
 const hasRearPost=!sedan&&shape!==0&&shape!==4;
 const y0=.052,y1=.871;
 const left=h=>leftAt(h)+(.101+(shape===4?.079:shape===1?.232:.211)*(1-h));
 const right=h=>rightAt(h)-.071-.076*(1-h);
 const bar=(skin,c,f,g,t=0,T=1,z=.013,steps=high?4:1)=>{
  for(let i=0;i<steps;i++){
   const a=mix(t,T,i/steps),b=mix(t,T,(i+1)/steps);
   skin.q(across(f(a),a,z),across(g(a),a,z),across(g(b),b,z),across(f(b),b,z),c,n)
  }
 };
 const ribbon=(a,b,skin,c,d=0)=>{
  const N=high?7:1;
  for(let j=0;j<N;j++)skin.q(point(j/N,a,d),point((j+1)/N,a,d),point((j+1)/N,b,d),point(j/N,b,d),c,n)
 };
 if(low){
  glass.q(point(0,0),point(1,0),point(1,1),point(0,1),0x41515c,n);
  bar(trim,0x262a2c,h=>Bx(h)-.063,h=>Bx(h)+.06);
  bar(shell,plate,leftAt,left);
  bar(shell,plate,right,rightAt);
  continue
 }
 ribbon(0,.062,shell,plate);ribbon(.059,.085,trim,0x282a2a,.004);
 // Close the narrow sill return along the top of the rocker.
 const knots=[rx,...stations.map(([x])=>x).filter(x=>x>rx+.001&&x<fx-.001),fx];
 for(let k=1;k<knots.length;k++){
  const a=knots[k-1],b=knots[k];
  const P=x=>vadd(across(x,0,.001),[0,-.026,0]);
  shell.q(P(a),P(b),across(b,.018,.001),across(a,.018,.001),plate,n)
 }
 ribbon(.879,.922,trim,utility?0x6c6d6c:chrome,.005);
 ribbon(.918,1,shell,plate);
 bar(shell,plate,leftAt,left,0,1,.003);
 bar(shell,plate,right,rightAt,0,1,.003);
 bar(trim,black,h=>left(h)-.006,h=>left(h)+.037,y0,y1+.044,.013);
 bar(trim,black,h=>right(h)-.031,h=>right(h)+.009,y0,y1+.045,.013);
 bar(trim,0x232629,h=>Bx(h)-.071,h=>Bx(h)+.071,y0,y1+.064,.017);
 if(hasRearPost)bar(trim,0x2b2c2b,h=>pillarRear(h)-.038,h=>pillarRear(h)+.041,y0,y1+.047,.012);
 const tints=hasRearPost?[0x5c6c73,0x596a73,0x7b8c93]:[0x657780,0x8295a0];
 const stops=hasRearPost?[left,pillarRear,Bx,right]:[left,Bx,right];
 const rows=high?4:2;
 for(let j=0;j<stops.length-1;j++){
  const A=stops[j],B=stops[j+1];
  for(let k=0;k<rows;k++){
   let a=mix(.077,.893,k/rows),b=mix(.077,.893,(k+1)/rows);
   const shade=high?1:.425;
   const N=(f,x)=>unit([.106*x/L,.123+.321*f,s]);
   glass.q(across(A(a),a),across(B(a),a),across(B(b),b),across(A(b),b),tint(tints[j],shade),n,
    [N(a,A(a)),N(a,B(a)),N(b,B(b)),N(b,A(b))])
  }
 }
 if(high){
  for(let j=0;j<7;j++){
   const u=j/7,v=(j+1)/7;
   const p=point(u,.067,.021),q=point(v,.067,.021);
   shine.tube(p,q,utility?.009:.006,0xb2b3b1,4)
  }
  // Small fixed quarter-light next to the mirror.
  const X=right(.136)-.141;
  bar(trim,black,h=>X-.011,h=>X+.016,.121,.429,.012,2);
  trim.tri(across(X-.024,.081,.018),across(right(.087),.081,.018),across(X,.331,.018),0x1e2224,n);
  for(let k=0;k<4;k++){
   const h=k/4,H=h+.25;
   trim.q(across(rightAt(h)-.021,h,.008),across(rightAt(h),h,.008),across(rightAt(H),H,.008),across(rightAt(H)-.021,H,.008),black,n)
  }
 }
}
function roof(u,k){return lidPoint(mix(rr,rf,u),k)}
const grids=high?[7,8]:medium?[3,4]:[1,2];
for(let i=0;i<grids[0];i++)for(let j=0;j<grids[1];j++){
 const u=i/grids[0],U=(i+1)/grids[0],v=-1+2*j/grids[1],V=-1+2*(j+1)/grids[1];
 const n=(s,k)=>unit([.22*(s-.5),1,.17*k]);
 shell.q(roof(u,v),roof(U,v),roof(U,V),roof(u,V),plate,up,[n(u,v),n(U,v),n(U,V),n(u,V)])
}
for(let side of [-1,1]){
 const shield=(u,h,d=.003)=>{
  const x=side<0?leftAt(h):rightAt(h);
  const pt=sidePoint(x,h,1);
  const y=mix(belt(x)+.052,height-.048,h)+.021*sin(PI*h);
  const X=x+(d+.068*sin(PI*h)*(1-u*u))*side;
  return [X,mix(y,pt[1],u*u),u*pt[2]]
 };
 const normal=(u,h)=>unit([side*.697,(side<0?rr-rx:fx-rf)+.067+(h-.5)*.357,u*.219]);
 const draw=(section,colour,l,r,b,t,d=.002,count=high?5:1,rows=high?5:1)=>{
  for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
   const u=mix(l,r,i/count),U=mix(l,r,(i+1)/count),a=mix(b,t,j/rows),A=mix(b,t,(j+1)/rows);
   section.q(shield(u,a,d),shield(U,a,d),shield(U,A,d),shield(u,A,d),colour,[side,.823,0],
    [normal(u,a),normal(U,a),normal(U,A),normal(u,A)])
  }
 };
 if(low){draw(glass,0x4c5c68,-1,1,0,1,.003,2,1);continue}
 const bb=side<0&&!sedan?.173:.042,tt=side>0?.963:.923;
 draw(glass,high?(side<0?0x536673:0x7d949d):0x3b4953,-.963,.963,bb,tt);
 for(let d of [-1,1]){
  draw(shell,plate,d<0?-1:.942,d<0?-.942:1,0,1,.011,1,high?4:1);
  draw(trim,black,d<0?-.962:.919,d<0?-.919:.962,bb,tt,.019,1,high?4:1)
 }
 draw(side<0&&!sedan?shell:trim,side<0&&!sedan?plate:black,-.991,.991,0,bb+.015,.014,high?6:1,1);
 draw(trim,0x30383b,-.973,.973,tt-.012,1,.007,high?6:1,1);
 if(high&&side>0){
  // Cowl and separated windscreen wipers.
  for(const s of [-1,1]){
   const a=s<0?-.84:-.03,b=a+.721;
   trim.tube(shield(a,.113,.024),shield(b,.148,.037),.011,0x252627,5);
   trim.tube(shield(a+.197,.059,.022),shield(b-.241,.133,.052),.014,0x222629,5)
  }
  const mount=shield(0,.847,-.022),mirror=vadd(mount,[-.096,-.026,.008]);
  trim.tube(mount,mirror,.016,0x252628,5);
  trim.box(...mirror,.053,.085,.236,0x353b3b);
  shine.box(mirror[0]-.029,mirror[1],mirror[2],.007,.073,.212,0x78848b);
  for(let d of [-1,1]){
   const k=shield(.512*d,.901,-.079);
   room.box(...k,.063,.038,.336,0x6a6761)
  }
 }
 if(high&&side<0){
  for(let j=0;j<6;j++)for(let k=0;k<3;k++){
   const y=.29+.081*j,u=-.813+.542*k;
   trim.tube(shield(u,y,-.002),shield(u+.542,y,-.002),.0016,0x423e39,3)
  }
 }
}
// Roof rails and a shallow antenna distinguish utilitarian bodies.
if(high||medium){
 if(utility||shape===3)for(let s of [-1,1]){
  const z=s*.819;
  for(let i=0;i<4;i++){
   const u=.071+i*.211,v=u+.211;
   const A=roof(u,z),B=roof(v,z);
   trim.tube(vadd(A,[0,.053,0]),vadd(B,[0,.054,0]),.025,shape===3?0x8d9293:0x3f4242,high?6:4);
   if(i===0||i===3)trim.box(A[0],A[1]+.019,A[2],.139,.063,.063,black)
  }
 }
 if(!pickup)trim.tri([rr+.097,height-.053,0],[rr+.219,height-.035,0],[rr+.119,height+.047,0],0x464949,[0,0,1])
}
if(high){
 // A matte cabin supplies depth behind the window material.
 const tone=shape===3?0x715e49:0x353737,edge=0x202325;
 function upholstered(x,y,z,wx,wy,wz,t,slant){
  // Chamfered headrests, rounded shoulders and two-tone seatbacks.
  const rim=(j,u)=>{
   const f=PI*.25*j+PI*.125;
   const k=Math.sign(sin(f))*Math.pow(abs(sin(f)),.54);
   const t=Math.sign(cos(f))*Math.pow(abs(cos(f)),.515);
   const g=u===0?1:.918;
   return [x+wx*u*.5-slant*k*wy*.5,y+wy*k*.5*g,z+wz*t*.5*g]
  };
  for(let j=0;j<8;j++){
   const k=(j+1)%8,a=rim(j,0),b=rim(k,0);
   for(let u of [-1,1]){
    const A=rim(j,u),B=rim(k,u),N=unit([.531*u,((a[1]+b[1])*.5-y)/wy,((a[2]+b[2])*.5-z)/wz]);
    room.q(A,B,b,a,tint(t,u<0?.627:.876),N);
    room.tri(A,B,[x+wx*u*.512,y,z],u<0?tint(t,.668):t,[u,0,0])
   }
  }
 }
 for(let j=0;j<2;j++)for(let k=0;k<4;k++){
  const at=(u,v)=>vadd(roof(u/2,-1+v*.5),[0,-.024,0]);
  room.q(at(j,k),at(j,k+1),at(j+1,k+1),at(j+1,k),0x36383a,down)
 }
 room.box((rx+fx)*.5,belt(0)-.061,0,fx-rx,.124,width*.857,0x202121);
 room.box(fx-.151,belt(fx)+.063,0,.299,.124,width*.758,0x2d3031);
 room.box(rx+.13,belt(rx)+.043,0,.233,.101,width*.711,0x303333);
 for(let s of [-1,1]){
  const z=s*W*.431;
  for(let row=0;row<(pickup?1:2);row++){
   let x=row?max(mix(rr,rx,.263)+.127,pillarX-.727):pillarX+.159;
   let y=belt(x)+.093;
   const ry=min(y+.306,height-.182);
   upholstered(x,y,z,.143,.387,.493,tone,.174);
   upholstered(x-.044,ry,z,.139,.173,.289,tone,.109);
   for(let side of [-1,1])room.box(x-.037,(y+.136+ry)*.5,z+.075*side,.021,ry-y-.126,.017,0x787977)
  }
  room.box(0,belt(0)-.032,s*(W-.134),max(.58,fx-rx-.652),.123,.057,edge)
 }
 room.box(fx-.277,belt(fx)+.129,.036,.108,.177,.319,edge);
 room.box(fx-.338,belt(fx)+.131,.036,.015,.14,.286,0x262b2e);
 const wheel=(t)=>[fx-.329+.054*sin(t),belt(fx)+.084+.184*sin(t),-.379+.184*cos(t)];
 for(let j=0;j<14;j++)room.tube(wheel(j*PI/7),wheel((j+1)*PI/7),.021,edge,5);
 room.tube(wheel(0),wheel(PI),.025,edge,5)
}
