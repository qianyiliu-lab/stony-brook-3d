if(high){
 // Fine shut lines, painted handles and a recessed fuel flap.
 for(let s of [-1,1]){
  const n=[0,0,s];
  const r0=axRear+archR+.071,f0=axFront-archR-.074;
  const seam=(x,j,last)=>{
   const x0=j===0?r0:last?f0:x+.047;
   for(let k=0;k<10;k++){
    const a=.104+.09*k,b=min(1,a+.091);
    const at=(u,d)=>{
     const t=(u-.104)/.896;
     const v=j===0?t**1.71:last?t**4:t;
     const z=mix(x0,x,v)+d;
     const low=max(sill(z),rocker);
     return atSide(z,u,s,low,.0063)
    };
    trim.q(at(a,-.0052),at(a,.0052),at(b,.0052),at(b,-.0052),0x26282a,n)
   }
  };
  const cuts=shape===6?[rx+.414,fx-.103]:[max(rx+.178,axRear+.097),pillarX+.011,fx-.136];
  for(let k=0;k<cuts.length;k++){
   const x=cuts[k];
   seam(x,k,k===cuts.length-1);
   if(k===cuts.length-1)continue;
   const u=x+.187,y=belt(u)-.129,z=s*outerAt(u)*.972;
   trim.box(u,y,z,.21,.041,.031,0x43474a);
   shell.box(u+.008,y+.011,z+s*.025,.166,.032,.031,plate);
   shine.box(u+.01,y+.029,z+s*.031,.127,.011,.018,0x929b9e)
  }
  // Door hems and the crease below the handle line catch the grazed sun.
  const split=[r0,...stations.map(v=>v[0]).filter(x=>x>r0&&x<f0),f0];
  for(let j=1;j<split.length;j++){
   const a=split[j-1],b=split[j];
   const edge=(x,u,t)=>atSide(x,u,s,rocker,t);
   trim.q(edge(a,.093,.006),edge(b,.093,.006),edge(b,.104,.006),edge(a,.104,.006),0x292c2e,n);
   shell.q(edge(a,.712,.002),edge(b,.712,.002),edge(b,.728,.008),edge(a,.728,.008),tint(plate,.877),[0,-.171,s]);
   shell.q(edge(a,.728,.008),edge(b,.728,.008),edge(b,.745,.002),edge(a,.745,.002),plate,[0,.218,s])
  }
  if(s<0){
   const x=axRear-.264,y=belt(x)-.192,z=s*outerAt(x);
   trim.box(x,y,z,.157,.143,.009,0x4d5154);
   shell.box(x,y,z+s*.007,.141,.126,.01,plate)
  }
 }
}
if(!low)for(let s of [-1,1]){
 // Elliptical two-piece door mirrors seated on dark stalks.
 const x=fx-.171,y=belt(x)+.116,z=s*(mirrorWidth*.5-.104);
 const A=[x+.005,y-.061,s*W*.877],B=[x-.033,y-.009,z];
 trim.tube(A,B,.038,0x303539,high?7:4,.026);
 if(!high){
  shell.box(x-.057,y,z,.151,.114,.159,plate);
  continue
 }
 const pt=(t,f)=>[x-.057+.063*cos(f),y+.071*sin(f)*sin(t),z+.105*s*sin(f)*cos(t)];
 for(let k=0;k<10;k++){
  const a=k*PI/5,b=a+.2*PI;
  const shellPaint=sin(a)>-.209;
  const cover=shellPaint?shell:trim,c=shellPaint?plate:0x212326;
  cover.tri(pt(0,0),pt(a,.961),pt(b,.961),c,front);
  cover.q(pt(a,.961),pt(a,1.881),pt(b,1.881),pt(b,.961),c,[.218,sin((a+b)*.5),s*cos((a+b)*.5)]);
  shine.tri(pt(a,1.881),pt(b,1.881),[x-.088,y,z],0x7c8c90,rear)
 }
}
if(!low&&(!sedan&&!pickup)){
 const zz=ratio*W*.861;
 shell.box(rr-.034,height-.096,0,.243,.056,zz*2,plate);
 shine.box(rr-.154,height-.111,0,.026,.032,.419,red)
}
