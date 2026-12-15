// A roof unit lives in its own orthonormal basis. Keep lap bands, fasteners,
// coil boxes and the surrounding roof on one set of UVs per material.
const coilPanel=std('stove enamel and zinc',{metalness:.192});
coilPanel.userData.rolledRoof='Steel';
const steelJacket=std('galvanised duct sleeves',{metalness:.427});
steelJacket.userData.rolledRoof='Steel';
function redLine(f,x1,z1,x2,z2,y,d=.537,h=.441){
 const a=atan2(z2-z1,x2-x1),w=hypot(x2-x1,z2-z1),q=f.local(x1,z1,a);
 q.B(steelJacket,0xa4a8ac,w*.5,y,0,w+.069,h,d,0,.753,2.774);
 for(let x=.737;x<w-.214;x+=2.677){
  q.B(steel,0x626766,x,y,0,.064,h+.036,d+.052);
  q.B(steel,0x505156,x,y-.573,0,.118,1.021,.219)
 }
}
function coat(f,w,d,b,t,finish,casing,offset=0,blind=false){
 finish=coilPanel;
 const H=t-b,ym=(b+t)*.5;
 const {B}=f;
 B(finish,casing,0,ym,0,w,H,d,.042,.646,2.841);
 B(steel,0x3d4242,0,b+.017,0,w+.114,.118,d+.116);
 B(finish,0xbebdb9,0,b+.096,0,w+.036,.049,d+.036);
 B(steel,0x505050,0,t-.036,0,w+.093,.099,d+.092);
 B(finish,0xf3f1eb,0,t+.03,0,w+.106,.056,d+.106,0,.77,3.391);
 const count=min(11,max(1,round(w/1.156)));
 for(let j=1;j<count;j++)B(steel,0x928e85,-w*.5+j*w/count,t+.064,0,.027,.024,d+.041);
 if(H<.47||min(w,d)<.66)return;
 for(let i=0;i<4;i++){
  let a=i*PI*.5,span=i%2?d:w,depth=i%2?w:d;
  const v=f.local(-sin(a)*depth*.5,cos(a)*depth*.5,a),x=span*.5;
  const n=max(1,min(9,round(span/1.153))),step=(span-.12)/n;
  const lh=min(.819,(H-.254)*.773),mid=(t-.128+b+.103)*.5;
  const split=blind?max(1,round(n*.66)):max(2,round(n*.47));
  const vent=i%2===1&&span>1||i===2||(!blind&&i===0&&n>=4);
  const lift=i===2?.161:.21;
  for(let j=0;j<n;j++){
   let u=-x+.06+(j+.5)*step;
   const face=vent&&j<split,tone=tint(casing,.817+.186*(.5+.5*sin(4.453*j+offset+i)));
   if(!face||i%2===0)v.panel(finish,tone,u-step*.478,u+step*.478,b+.146,t-.095,.009);
   if(!j||j+1===n||face||j%2===1)v.B(steel,0x757a7b,u-step*.497,ym,.011,.047,H-.14,.047);
   if(!face&&H>.87&&n>1){
    const l=u-step*.417;
    v.B(steel,0x393b3a,l,mid+.039,.042,.063,.133,.049);
    v.B(finish,0xc1bdb8,l-.015,mid+.061,.073,.018,.135,.018);
    if(j===n-1&&i===0)v.B(paint,0x9e5941,u-.07,min(t-.249,mid+.261),.025,.164,.076,.01)
   }
  }
  if(vent){
   const l=-x+.084,r=l+step*min(split,n)-.06;
   const z0=i%2===1?b+lift:max(b+.144,t-.14-lh),z1=t-.136;
   v.B(steel,0x454c4f,(l+r)*.5,(z0+z1)*.5,.021,r-l,z1-z0,.052);
   v.decal(fins,0x969e9d,l+.042,r-.042,z0+.014,z1-.014,.049);
   for(let j=0;j<=min(split,n);j++)v.B(finish,0x898d8d,l+j*(r-l)/min(split,n),(z0+z1)*.5,.058,.051,z1-z0,.029);
   for(let y of [z0-.013,z1+.012])v.B(finish,0xbeb9b1,(l+r)*.5,y,.065,r-l+.05,.038,.057)
  }
 }
}
function roofPlant(f,x,z,w,d,h,top,vent=true){
 const Y=top-h;
 if(Y<.154)throw Error('roof contact');
 let q=f.local(x,z);
 if(w<d){q=q.local(0,0,PI*.5);[w,d]=[d,w]}
 const k=.5+.5*sin(x*17.67+z*21.322),t=Y>.538?h+.18:h+.059;
 q.B(steel,0x403c39,0,(t+h)*.5,0,w+.233,t-h+.069,d+.233);
 const shroud=vent&&Y>.823;
 const finish=tint(shroud?0xbabdbb:0xadaaa2,.807+.214*k);
 coat(q,w,d,t,top,silver,finish,k*5.8);
 if(!vent||Y<.28)return;
 const n=w>5.4&&w/d>2.52?3:w/d>1.34?2:1;
 const m=min(w/n*.346,d*.32);
 for(let k=0;k<n;k++){
  const C=q.local(-w*.5+w*(k+.5)/n,0);
  // Dark rotor well, stepped lip, radial impeller and a perforated crown.
  C.rod(silver,0x737675,[0,top+.045,0],[0,top+.132,0],m*1.058,m*1.024,16);
  C.rod(steel,0x23282b,[0,top+.132,0],[0,top+.14,0],m*.932,m*.932,16);
  for(let j=0;j<5;j++){
   const a=2*PI*j/5+x*.04;
   const l=[.129,.081],r=[.179,-.049];
   const p=(u,v)=>[m*(u*cos(a)-v*sin(a)),top+.146,m*(u*sin(a)+v*cos(a))];
   C.quad(steel,0x475053,p(...r),p(...l),p(.748,.342),p(.819,.019))
  }
  C.rod(silver,0x868888,[0,top+.14,0],[0,top+.18,0],m*.206,m*.175,9);
  for(let j=0;j<4;j++)C.B(steel,0x858783,0,top+.178,0,2*m,.017,.026,0,.87,1,.225+j*PI/4)
 }
}
