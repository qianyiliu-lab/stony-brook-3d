// Continuous tyre shoulders, turned rims, inner discs and split spokes.
// The circumferential seam uses the original vertex indices.
for(const axle of [axRear,axFront])for(let s of [-1,1]){
 const N=high?24:medium?12:8;
 const rimR=radius*(shape===6?.718:utility?.622:.656),half=tyreW*.5;
 const wheel=(t,r,d=0)=>[axle+r*cos(t),max(.001,radius+r*sin(t)),s*(hubW+d)];
 const face=(t,r,d=0)=>[cos(t)*r,sin(t)*r,s*d];
 const roll=(skin,rings)=>{
  const k0=skin.p.length/3,usesAtlas=high&&skin===trim,steps=usesAtlas?N+1:N;
  for(let j=0;j<rings.length;j++){
   let [r,d,c,n,k]=rings[j];
   for(let i=0;i<steps;i++){
    const t=2*PI*i/N;
    skin.vertex(wheel(t,r,d),unit(face(t,n,k)),c,[i/N,j/rings.length]);
    if(usesAtlas){
     const v=[6,21,34,108,134,161,204,218][j];
     skin.t[skin.t.length-2]=i/N;skin.t[skin.t.length-1]=1-v/256
    }
    const a=k0+j*steps+i,b=k0+j*steps+(i+1)%steps;
    if(j<rings.length-1&&i<N){
     if(s>0)skin.i.push(a,b,a+steps,a+steps,b,b+steps);
     else skin.i.push(a,a+steps,b,a+steps,b+steps,b)
    }
   }
  }
 };
 const disc=(part,r,d,c)=>{
  const k=part.p.length/3;
  const normal=[0,0,s];
  for(let i=0;i<N;i++){
   const a=2*PI*i/N;
   part.vertex(wheel(a,r,d),normal,c,[.5+.49*cos(a),.5+.49*sin(a)]);
   if(i>1)part.i.push(k,k+i-(s>0?1:0),k+i-(s>0?0:1))
  }
 };
 if(low){
  roll(trim,[[radius,-half,rubber,1,0],[radius,half,rubber,.771,.557]]);
  disc(trim,radius,half,0x242628);
  disc(shine,rimR,half+.013,0x828888);
  continue
 }
 const profile=high?[[.85,-.969,rubber,.641,-.732],[.963,-.913,rubber,1,-.331],[1,-.689,0x202124,1,-.064],
    [1,.691,0x222325,1,.071],[.976,.931,0x282a2c,.866,.468],[.869,1.026,0x2c2e2f,.229,.981],
    [rimR/radius+.027,1,0x242728,-.263,.943],[rimR/radius,.863,rubber,-.838,.391]]:
   [[.93,-.911,rubber,1,-.317],[1,.781,rubber,1,.231],[.834,1,0x2e3034,.538,.862],[rimR/radius,.919,0x25272a,-.116,.972]];
 roll(trim,profile.map(([r,d,c,n,k])=>[radius*r,half*d,c,n,k]));
 if(!high){
  disc(shine,rimR,half*.932,0x9da4a3);
  disc(trim,rimR*.758,half*.948,0x36383b);
  for(let i=0;i<5;i++){
   const a=i*.4*PI;
   shine.tri(wheel(a-.291,rimR*.927,half),wheel(a+.197,rimR*.927,half),[axle,radius,s*(hubW+half)],0x969ea4,[0,0,s])
  }
  continue
 }
 // A lip and inner barrel stand proud of the slightly darker rotor.
 roll(shine,[[rimR,half*.925,0x81888a,.344,.91],[rimR+.006,half*1.049,0xbfc0c0,0,1],
  [rimR-.017,half*1.041,0xa1a6ab,-.318,.817],[rimR-.018,half*.643,0x6f7477,-1,0]]);
 disc(trim,rimR-.012,half*.621,0x242628);
 disc(shine,rimR*.763,half*.707,0x636666);
 disc(trim,rimR*.613,half*.724,0x43474a);
 // Two small iron castings remain visible through the split spokes.
 trim.box(axle-rimR*.691,radius+.034,s*(hubW+half*.773),.053,.109,.028,index===7?0x7b3433:0x555859);
 trim.box(axle-rimR*.726,radius+.081,s*(hubW+half*.793),.031,.048,.025,0x444849);
 const rake=utility?.109:.174;
 const spokeCount=index===5?6:index===3?7:5;
 for(let i=0;i<spokeCount;i++){
  const t=2*PI*i/spokeCount+.261;
  for(let e of [-1,1]){
   const a=t+rake*e;
   const A=wheel(t-.22,.047,half*1.032),B=wheel(t+.215,.047,half*1.032);
   const P=wheel(a-.063,rimR-.012,half*1.047),Q=wheel(a+.059,rimR-.012,half*1.047);
   const dark=wheel(a-.061,rimR-.018,half*.819);
   shine.q(A,B,Q,P,0xabb1b1,[0,0,s]);
   shine.tri(A,P,dark,0x6e7576,[sin(t),-cos(t),.174*s])
  }
 }
 disc(shine,.059,half*1.064,0x989f9f);
 disc(trim,.031,half*1.091,0x393c3f);
 for(let i=0;i<5;i++){
  const p=wheel(i*.4*PI,.043,half*1.077);
  trim.tube(p,vadd(p,[0,0,s*.008]),.007,0x434547,4,.006,true)
 }
}
