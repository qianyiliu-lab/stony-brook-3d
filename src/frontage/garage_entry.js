// Shirley Kenny Drive forecourt. The aerial image shows three lanes
 // around two narrow raised islands. Approach to the first full floor
 // follows the open ground to the threshold instead of a hanging link.
 {
  const left=64.381,right=77.495,F=-27.422,T0=-47.071;
  const machine=face('parking enamel',{roughness:.39,metalness:.26});
  const amber=0xe1ad43,red=0x972c36;
  const surface=(x,z)=>{
   const t=clamp((z+29.26)/1.838,0,1);
   return mix(ground(x,z)+.042,apronThreshold(x)+.003,t)
  };
  function at(x,z,h=0){return [x,surface(x,z)+h,z]}
  function paint(l,r,a,b,c,dy=.018){
   const N=Math.max(1,Math.ceil((b-a)/1.103));
   for(let j=0;j<N;j++){
    let t=mix(a,b,j/N),u=mix(a,b,(j+1)/N);
    P.quad(roadMark,at(l,t,dy),at(l,u,dy),at(r,u,dy),at(r,t,dy),c)
   }
  }
  function leg(x,z,r,h,c){
   line(P,machine,c,at(x,z,-.018),at(x,z,h),r,10);
   line(P,machine,white,at(x,z,h-.177),at(x,z,h-.11),r+.003,10);
   line(P,machine,0x4e5456,at(x,z,h),at(x,z,h+.026),r+.006,10,r-.015)
  }
  const across=(u,z)=>{
   const b=clamp((-z-44.181)/2.89,0,1);
   return mix(left-b*b*2.283,right+b*b*2.278,u)
  };
  const paver=(u,z)=>at(across(u,z),z);
  for(let j=0;j<27;j++){
   const z=mix(T0,F,j/27),Z=mix(T0,F,(j+1)/27);
   for(let k=0;k<14;k++){
    const a=k/14,b=(k+1)/14;
    P.quad(roofM,paver(a,z),paver(a,Z),paver(b,Z),paver(b,z),0x797b7f,4.125,[a*3,z*.25])
   }
   for(let k of [0,1]){
    const x=across(k,z),X=across(k,Z);
    const offset=k?.19:-.19;
    const q=at(x,z,.143),Q=at(X,Z,.143);
    P.quad(garageM,at(x,z,-.047),at(X,Z,-.047),Q,q,0xa59d8d);
    P.quad(garageM,q,Q,at(X+offset,Z,.143),at(x+offset,z,.143),0xd9d2c3)
   }
  }
  const islands=[68.532,72.972];
  for(let n=0;n<2;n++){
   const x=islands[n],z=n?-41.568:-41.601;
   const shape=[];
   for(let s of [-1,1])for(let j=0;j<=8;j++){
    const a=j*pi/8;
    shape.push([x+s*.534*cos(a),z+s*(2.639+.523*sin(a))])
   }
   for(let j=0;j<shape.length;j++){
    const q=shape[j],r=shape[(j+1)%shape.length];
    const A=at(...q,.169),B=at(...r,.169);
    P.quad(garageM,at(...q,-.029),at(...r,-.029),B,A,0xcab081);
    const cap=P.part(garageM);
    const index=q=>P.pt(cap,...q,0,1,0,0xcac2ad,q[0],q[2]);
    const center=at(x,z,.169);
    if((B[2]-A[2])*(x-A[0])>(B[0]-A[0])*(z-A[2]))cap.i.push(index(A),index(B),index(center));
    else cap.i.push(index(B),index(A),index(center));
    P.quad(roadMark,at(...q,.173),at(...r,.173),at(mix(r[0],x,.176),mix(r[1],z,.034),.18),at(mix(q[0],x,.176),mix(q[1],z,.034),.18),amber)
   }
   for(let d of [-2.491,2.389])leg(x,z+d,.086,.946,amber);
   const yy=surface(x,z);
   for(let d of [-1,1]){
    const a=z+d*1.528,y=surface(x,a);
    p(machine,0x555c60,x,y+.731,a,.46,1.126,.482);
    p(machine,0xd6d6ce,x,y+1.308,a,.504,.083,.507);
    p(machine,red,x,y+.963,a,.469,.124,.493);
    p(machine,0x343537,x,y+.886,a-.258,.288,.31,.077);
    p(pLamp,0xc9d8c7,x,y+.938,a-.299,.154,.087,.012)
   }
   if(n===1){
    p(machine,0x878a89,x,yy+.691,z,.941,1.042,1.421);
    p(blind,0x505f67,x,yy+1.653,z,.894,1.061,1.381);
    for(let u of [-1,1])for(let v of [-1,1])p(railP,0xb1b0a8,x+u*.433,yy+1.704,z+v*.671,.066,1.156,.066);
    p(machine,0xbfbeba,x,yy+2.236,z,1.233,.127,1.729);
    p(machine,0xefeadb,x,yy+2.327,z,1.146,.076,1.652)
   }else{
    p(railP,0x606669,x,yy+1.586,z,.081,2.885,.078);
    p(machine,white,x,yy+2.935,z,.847,.061,.383);
    p(pLamp,white,x,yy+2.891,z,.781,.021,.331)
   }
   paint(x-.061,x+.061,z+3.186,-27.583,0xd5bb65)
  }
  for(let n=0;n<3;n++){
   const a=[66.384,70.731,75.183][n],s=n===2?1:-1;
   const z=n===1?-43.105:-40.07,y=surface(a,z)+1.072;
   p(machine,0xe5ddd0,a+.162*s,y,z,3.412,.093,.06);
   for(let i=0;i<5;i++)p(machine,0xb44841,a+.162*s+(i-2)*.682,y,z,.341,.098,.064);
   paint(a-1.54,a+1.54,z-1.311,z-1.084,0xe1dcce);
   const b=-34.392;
   paint(a-.093,a+.093,b-1.567,b+.662,0xded9ca);
   const V=(u,v)=>at(a+u,b+s*v,.021);
   P.quad(roadMark,V(-.416,.56),V(.416,.56),V(.037,1.388),V(-.037,1.388),0xe3ded2)
  }
  // The fascia and wayfinding lettering are an interpretation of the
  // public approach. Omit operational instructions and real rates.
  const hx=69.77,hy=Y(hx,F,0,-1)-.472;
  p(machine,0x41484c,hx,hy,-27.725,14.029,.936,.287);
  p(machine,0x982934,hx,hy+.392,-27.894,13.947,.098,.047);
  label(garage,'ADMINISTRATION   PARKING   GARAGE',hx,hy-.032,-27.911,12.764,.574,pi,'#f8f4e9',null,0,'600 114px Arial');
  for(let x of [63.056,76.508]){
   p(railP,al,x,hy-.225,-27.88,.099,1.411,.061);
   p(pLamp,white,x,hy-.584,-27.971,.243,.062,.189)
  }
  for(let x of [63.497,77.34])leg(x,-29.002,.119,1.136,amber);
  D.garageBarrier=(x,z,r)=>{
   if(x<286||x>315||z< -3||z>24)return false;
   const u=(x-224)*ca+(z-34.3)*sa,v=(z-34.3)*ca-(x-224)*sa;
   if(v> -38.116+r||v< -44.824-r)return false;
   if(Math.abs(u-68.532)<.538+r||Math.abs(u-72.972)<.538+r)return true;
   const lane=u<68.53?0:u<72.97?1:2;
   return Math.abs(u-[66.222,70.569,75.345][lane])<1.743+r&&Math.abs(v+(lane===1?43.105:40.07))<.049+r
  };
 }
