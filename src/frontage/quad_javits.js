// Jacob K. Javits Lecture Center. Independent diagonal vestibules,
 // six stepped lecture roofs and the four rows of pyramids over the lobby.
{
 const F=start('Jacob K. Javits Lecture Center',54719246,.157107493),q=F.q;
 const {B,quad,rod,lid,rim}=F;
 const stoneLite=rgb(2.799,2.767,2.897),patina=rgb(2.296,2.285,2.362),gravel=0x787979;
 const zinc=std('Javits zinc parapets',{roughness:.679,metalness:.11});
 const milk=std('Javits translucent skylights',{roughness:.335,metalness:.246,emissive:0xaea78d,emissiveIntensity:.116,side:T.DoubleSide});
 function vestibule(f,w,i){
  const {B,slab,rod}=f,x=w/2,t=4.916,z=-.668;
  const h=f.at(x,1.553)+.079;
  slab(precast,stoneLite,-.062,w+.071,h+2.507,t,0,1.36);
  slab(steel,0x595757,-.106,w+.081,t-.064,t+.071,.06,1.414);
  slab(steel,0x3e4144,-.124,w+.092,h+2.448,h+2.543,.079,1.137);
  const W=min(1.697,w*.441),L=x-W,Rt=x+W;
  recessed(f,L,x,h,h+2.172,z);recessed(f,x,Rt,h,h+2.172,z);
  opening(f,L,Rt,h+2.166,h+2.448,z,4,{divider:0,brown:0x9c9e96,vision:wallglass,recess:.059});
  for(let [l,r]of [[-.038,L],[Rt,w+.031]]){
   opening(f,l,r,h,h+2.462,z,1,{vision:wallglass,recess:.039,divider:0,brown:0x737675});
   B(silver,0x5f6162,(l+r)*.5,h+.123,z,r-l,.192,.163)
  }
  for(let s of [-1,1]){
   const u=x+s*w*.5;
   B(silver,0x8e8d85,u,h+1.256,-.331,.092,2.507,.871);
   rod(glow,0xc4b080,[x+s*W*.59,h+2.421,-.437],[x+s*W*.59,h+2.452,-.437],.109,.107,8)
  }
  B(silver,0x9d9c90,x,h+2.863,.13,w-.527,.088,.387);
  B(steel,0x42413f,x,h+3.207,.122,.147,.23,.292);
  B(steel,0x4d4e50,x,h+3.228,.292,.206,.206,.129);
  B(glow,0xbaa881,x,h+3.154,.318,.145,.033,.175);
  if(i===17){
   const d=walk(f,x,-1.971,1.969,z-.079,15.008,h,1.083);
   for(let k of [-1,1]){
    stripe(f,d,x+k*1.812,z+.108,14.98,.267);
    soil(f,k===1?x+1.929:x-5.528,k===1?x+5.528:x-1.929,.099,10.884,.032);
    shrubs(f.local(x+k*2.936,.423,PI/2),.31,9.613,.075,1.249,.765);
    shrubs(f.local(x+k*4.079,1.042,PI/2),-.122,8.997,.092,1.328,.958);
    foundationBeds(f,x,k);
   }
   for(let v of [3.662,8.507,12.625]){
    const n=f.local(x,v,PI/2);
    stripe(n,(u,t)=>d(x-t,v+u),0,-1.659,1.659,.246)
   }
  }else{
   walk(f,x,-2.217,2.218,z-.056,i===27?6.268:5.791,h,.794);
   for(let d of [-1,1]){
    soil(f,d===1?x+2.207:x-4.642,d===1?x+4.642:x-2.207,.121,4.915,.045);
    shrubs(f.local(x+3.147*d,.235,PI/2),.158,4.744,.087,1.157,.732)
   }
  }
 }
 const ht=i=>i>=9&&i<=15?11.206:i>=26&&i<=28||i>=36&&i<=38||i>=6&&i<=8||i>=16&&i<=18?4.936:i>=21&&i<=23||i>=1&&i<=3?6.083:i>28&&i<36?6.897:7.04;
 for(let i=0;i<q.length;i++){
  const [f,w]=F.edge(i),h=ht(i),{slab,B}=f;
  if(i%10===7){vestibule(f,w,i);continue}
  if(i%10===6||i%10===8){
   const H=f.at(w/2,.693);
   opening(f,-.123,w+.083,H-.071,3.198,.017,2,{divider:0,recess:.103,brown:0x6c7072,vision:wallglass});
   slab(precast,stoneLite,-.081,w+.052,3.148,h,.011,.548);
   slab(precast,patina,-.041,w+.022,H-.619,H+.095,.023,.444)
  }else{
   slab(precast,tint(stoneLite,.959+rand()*.061),-.123,w+.112,-.614,h,.031,.322);
   f.panel(aggregate,pick([0xf1f1ed,0xf0f1ef,0xf7f6f3]),-.056,w+.059,-.371,h-.045,.056,4.166,[rand(),rand()],[.529,.563,.989,.968]);
   if(w>2.049){
    const n=max(1,round(w/3.659));
    for(let j=0;j<n;j++){
     const v=j*w/n,r=(j+1)*w/n;
    if(j&&i!==15&&i!==9)B(steel,0x73706a,v,(h+1.328)/2,.063,.017,h-1.335,.022);
     f.decal(damp,0xcfcbbf,v,r+.038,h-2.559,h-.084,.069);
     if(i===15||i===9||i===12){
      for(let k=0;k<6;k++)B(precast,shade,v+(k+.5)*(r-v)/6,(h+2.317)*.5,.057,.017,h-2.331,.016,0,.645,5)
     }
    }
   }
   if(i===15){
    cast(f,'Jacob K. Javits',2.219,4.634,.116,2.43,.311,0x393934,.068);
    cast(f,'LECTURE CENTER',3.321,4.031,.118,4.666,.462,0x393934,.069);
    shrubs(f,.287,w-.254,1.281,1.244,1.22)
   }
   if([0,4,9,14,19,20,24,25,29,30,34,35,39].includes(i))shrubs(f,.236,w-.316,1.227,1.51,.913);
   if(i===12)shrubs(f,1.22,w-1.366,1.12,1.244,.911)
  }
  slab(zinc,0x5d5957,-.097,w+.075,h-.052,h+.054,.072,.371)
 }
 ringLid(F,q,4.756,0x89817d);
 function run(i,j){return i<j?q.slice(i,j+1):q.slice(i).concat(q.slice(0,j+1))}
 function tower(ring,h,base=4.729,color=patina){
  lid(ring,h,gravel);
  rim(ring,h+.117,.207,.192,0x77736d,zinc);
  for(let i=0;i<ring.length;i++){
   let [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length];
   const length=hypot(X-x,Z-z),angle=atan2(Z-z,X-x);
   B(precast,color,(x+X)*.5,(base+h)*.5,(z+Z)*.5,length+.176,h-base,.236,0,.718,5,angle)
  }
 }
 // Distinct volumes are tucked into the sampled outside faces by 17 cm.
 function stepped(ring,h,cx,cz){
  const inner=ring.map(([u,v])=>[cx+(u-cx)*.972,cz+(v-cz)*.972]);
  tower(inner,h)
 }
 stepped([...run(9,16),[16.329,-7.937],[16.322,7.766]],10.979,26.773,0);
 stepped([...run(29,36),[-16.332,7.983],[-16.348,-7.84]],6.693,-27.886,0);
 // Tie the valleys to a continuous lower deck without extending above
 // the four inset entrance roofs. A 6.63 m underside left the diagonal
 // ends of the lecture hall unconnected from the vestibule below.
 tower([[-20.316,29.977],[-7.669,29.977],[-6.327,23.376],[6.339,23.401],[7.674,29.991],[20.408,30.105],
 [20.327,22.412],[25.497,17.173],[32.929,17.184],[32.941,-16.835],[25.394,-16.976],[20.368,-22.237],
 [20.298,-30.079],[7.551,-30.011],[6.233,-23.359],[-6.213,-23.323],[-7.563,-30.053],[-20.418,-30.057],
 [-20.428,-22.275],[-25.511,-17.184],[-33.236,-17.147],[-33.157,17.14],[-25.426,17.085],[-20.453,22.269]],6.608);
 tower([[-33.114,-6.739],[-33.218,6.721],[-23.411,15.872],[-16.672,8.026],[-16.721,-7.723],[-24.711,-15.713]],7.864,4.734);
 const two=[[15.83,0],[10.691,7.171],[-10.817,7.171],[-16.151,.071],[-10.672,-7.276],[10.613,-7.284]];
 tower(two,7.534);
 for(let side of [-1,1]){
  const S=side===1;
  stepped(S?[...run(39,1),[-5.907,23.127],[-14.233,14.478]]:[...run(24,26),[-14.451,-14.374],[-6.356,-23.194]],6.84,-13.204,25.471*side);
  stepped(S?[...run(3,6),[14.398,14.516],[6.174,23.343]]:[...run(19,21),[5.683,-23.156],[14.659,-14.279]],6.833,13.432,25.443*side);
  const module=[[6.756,8.32],[-7.925,8.19],[-13.889,14.329],[-3.53,24.311],[2.457,24.239],[12.614,14.37]].map(([u,v])=>[side*u,side*v]);
  tower(module,7.874,4.729,stoneLite);
  const apse=[[7.133,30.102],[4.376,33.266],[-4.185,33.166],[-6.837,30.031],[-5.222,24.617],[5.231,24.687]].map(([u,v])=>[u*side,v*side]);
  tower(apse,5.837);
  roofPlant(F,.035,30.242*side,2.016,4.246,5.835,7.941,false);
  for(let x of [-12.643,12.374]){
   B(silver,0xaeadac,x,7.224,9.288*side,2.538,.427,2.568,0,.818,1,side*PI/4)
  }
 }
 // The public 2024 orthophoto resolves a field of individual skylights.
 tower([[-6.731,-3.818],[-6.83,3.828],[3.57,3.89],[6.44,1.913],[6.44,-1.979],[3.746,-3.845]],8.782,7.477);
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
  let x=-5.709+i*1.82+(j%2)*.926,z=-2.713+j*1.727,h=9.11;
  const p=[[-.88,0],[0,-.867],[.88,0],[0,.882]];
  B(silver,0x4e5354,x,h-.184,z,1.334,.371,1.346,0,.784,1,PI/4);
  for(let k=0;k<4;k++){
   let [u,v]=p[k],[U,V]=p[(k+1)%4];
   quad(milk,0xb6c1bd,[x+u,h,z+v],[x+U,h,z+V],[x+.129*U,h+.621,z+.129*V],[x+.129*u,h+.621,z+.129*v]);
   rod(silver,0x5b656b,[x+u,h,z+v],[x,h+.687,z],.032,.033,4)
  }
 }
 roofPlant(F,20.094,.064,3.362,6.857,10.926,13.718);
 roofPlant(F,-11.593,.008,5.513,6.468,7.509,9.979,false);
 for(let [x,z]of [[29.34,7.529],[23.271,-13.079],[-27.417,-3.951],[-28.433,5.874]])roofPlant(F,x,z,1.418,1.693,x<0?7.817:10.947,x<0?8.7:11.903,false);
 // Solve concentric radius and centre from the three dark annuli in NYS
 // imagery. All slices follow the same terrain heights as the street.
 {
  const f=basis(125.856,194.472,0),N=104;
  const ground=(x,z)=>f.at(x,z)+.073;
  const Q=R.part(district),off=Q.p.length/3;
  let last=R.pt(Q,...f.p(0,ground(0,0),0),0,1,0,0xf4f3ef,0,0);
  for(let j=1;j<=12;j++)for(let i=0;i<N;i++){
   let t=2*PI*i/N,d=10.116*j/12,x=d*cos(t),z=d*sin(t);
   let a=R.pt(Q,...f.p(x,ground(x,z),z),0,1,0,0xf4f4ef,x/2.356,-z/2.448);
   const b=i===N-1?a+1-N:a+1;
   if(j===1)Q.i.push(last,b,a);
   else Q.i.push(a-N,b,a,a-N,b-N,b)
  }
  for(let [r,w]of [[4.038,.428],[6.881,.377],[9.814,.413]])radiate(f,ground,0,0,r,w);
  for(let i=0;i<6;i++){
   let t=i*PI/3+.142,x=5.448*cos(t),z=5.448*sin(t),h=ground(x,z);
   f.rod(steel,0x5c5d5c,[x,h+.002,z],[x,h+.024,z],.19,.19,10)
  }
 }
 finish()
}
