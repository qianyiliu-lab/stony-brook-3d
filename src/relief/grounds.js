// Melville court and Staller Steps. All horizontal coordinates in the measured lawn frame.
function addStallerGrounds(T,parent,D){
 const root=new T.Group();root.name='Staller Steps • measured lawn';root.position.set(93,0,-46);root.rotation.y=-.157;parent.add(root);
 const F=new Fabric(T,root),s=D.siteSurvey;
 const concrete=F.surface('Staller • weathered seat'),stone=F.surface('Staller • flamed cap');
 const iron=F.surface('Handrails • brushed steel',{roughness:.34,metalness:.64});
 const dark=F.surface('Step joints • bitumen'),timber=F.surface('Furniture • oiled oak');
 let seed=7576;const rn=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const at=(u,v)=>D.g(...D.fromLawn(u,v)), B=F.block.bind(F),R=F.rod.bind(F);
 const natural=[0xc6c1af,0xcac5b6,0xccc8bc,0xc3bdad,0xc6bfb0];
 // Five grass benches, then one last step to the performance lawn.
 for(const [i,[v,top,down,lo,hi]] of s.steps.entries()){
   const n=Math.ceil((hi-lo)/1.58),w=(hi-lo)/n;
   B(concrete,0x918673,(lo+hi)*.5,(top+down)*.5-.093,v+.15,hi-lo-.05,top-down+.13,.555,0,.016,1,.65);
   B(dark,0x655944,(lo+hi)*.5,top-.085,v-.124,hi-lo-.04,.021,.025);
   for(let j=0;j<n;j++){
     const u=lo+(j+.5)*w;
     B(stone,natural[(rn()*5)|0],u,top-.026,v+.241,w-.009,.124,.844,0,.014,1,.82);
     B(concrete,0xb7af9d,u,(top+down)*.5-.097,v-.109,w-.006,top-down+.011,.038,0,.005,1,.61);
     if(j%5===1){
       B(iron,0x594f46,u,down+.113,v-.132,.116,.058,.014,0,.004);
       for(let k=-2;k<=2;k++)B(dark,0x2e2e2d,u+k*.017,down+.11,v-.141,.008,.038,.006);
     }
   }
 }
 function stair(axis,a,lo,hi,d,n,top,bottom){
   const point=(x,h,w)=>axis==='u'?[x,h,w]:[w,h,x];
   const t=d/n,dip=(bottom-top)/n,mid=(lo+hi)*.5;
   for(let i=0;i<n;i++){
     const center=a+(i+.5)*t,h=top+dip*(i+1);
     let p=point(center,h+dip*.67,mid);
     B(concrete,natural[(rn()*5)|0],...p,axis==='u'?Math.abs(t)+.027:hi-lo,-dip*1.34,axis==='u'?hi-lo:Math.abs(t)+.027,0,.009,1,.82);
     B(iron,0x62605c,...point(a+(i+.88)*t,h+.002,mid),axis==='u'?.026:hi-lo-.042,.004,axis==='u'?hi-lo-.042:.026);
   }
   if(n>=6){
     for(const w of (hi-lo>6?[lo+.15,mid,hi-.15]:[lo+.12,hi-.12])){
       const pts=[];
       for(const [f,off] of [[0,-.32],[0,0],[1,0],[1,.32]]){
         const g=point(a+d*f+Math.sign(d)*off,top+(bottom-top)*f+.90,w);
         if(pts.length)R(iron,0x989894,pts.at(-1),g,.026,.026,14);pts.push(g)
       }
       const max=Math.ceil(Math.abs(d)/1.45);
       for(let j=0;j<=max;j++){
         const f=.045+j/max*.91,x=a+d*f,y=top+(bottom-top)*f;
         R(iron,0x898986,point(x,y-.19,w),point(x,y+.90,w),.023,.023,12);
         const b=top+Math.ceil(f*n)*dip;
         R(iron,0x747570,point(x,b-.003,w),point(x,b+.036,w),.059,.048,14)
       }
       R(iron,0x868989,point(a,top+.48,w),point(a+d,bottom+.48,w),.018);
       for(const p of [pts[0],pts[3]])R(iron,0x989894,p,[p[0],p[1]-.243,p[2]],.026);
     }
   }
 }
 for(const flight of s.flights)stair(...flight);
 // Broom-swept pavement, runoff channels and bank.
 pourStallerCourt(T,F,D,stone,iron,dark);
 // Solid cheek walls and coping beside library stair/diagonal hedge.
 for(const side of [1.22,4.23]){
   B(concrete,0xbfb8aa,-4.887,-.319,side,5.27,1.45,.32,0,.024,1,.7);
   B(stone,0xc9c3b7,-4.88,.441,side,5.28,.089,.37,0,.012)
 }
 for(const [a,b] of [[[-5.13,4.3],[13.31,27.32]],[[13.31,27.32],[36.51,27.43]]]){
   const n=15;
   for(let i=0;i<n;i++){
     const p=a.map((x,k)=>x+(b[k]-x)*i/n),q=a.map((x,k)=>x+(b[k]-x)*(i+1)/n);
     F.beam(concrete,0xaea797,p,q,.235,[-.174,1.179],.012);
     F.beam(stone,0xc5bdab,p,q,.339,[.426,.105],.014);
   }
 }
 // Screen and bench behind the southwest edge of the green.
 for(const t of [.31,.56,.81]){
   const yaw=.895,ct=Math.cos(yaw),st=Math.sin(yaw),u=-5.13+18.44*t-1.67,v=4.3+23.02*t+1.42;
   const y=at(u,v);
   function p(x,h,z){return [u+ct*x-st*z,y+h,v+st*x+ct*z]}
   for(let i=-3;i<=3;i++)B(timber,i%2?0x815b38:0x926843,...p(0,.47,i*.069),1.93,.049,.057,yaw,.006);
   for(let i=0;i<4;i++)B(timber,0x936440,...p(0,.601+i*.087,.24+i*.017),1.918,.074,.038,yaw,.006);
   for(const j of [-.773,.773]){
     R(iron,0x3e433f,p(j,-.06,.023),p(j,.443,.023),.044,.036);
     R(iron,0x38423d,p(j,.043,-.21),p(j,.043,.21),.028);
     R(iron,0x3e433f,p(j,.433,-.21),p(j,.433,.232),.021);
     R(iron,0x3e433f,p(j,.43,.23),p(j,.88,.318),.021)
   }
 }
 // Seen along the inner edge of the stairs in SBU Magazine's comparison
 // of the old Staller pit with today's lawn. Rolled lips, slats and dark liners.
 const blue=F.surface('Staller • enamelled steel',{roughness:.322,metalness:.24});
 const liner=F.surface('Staller • polyethylene liners',{roughness:.454,side:T.DoubleSide});
 D.mallFittings=[];
 melvillePlaza(T,F,D);
 function basket(u,v,recycle){
   const h=(D.forecourtY(u,v)??D.courtHeight(u,v)??at(u,v))+.002;
   const [x,z]=D.fromLawn(u,v);
   D.mallFittings.push([x,z,.342]);
   const paint=recycle?0x2275a2:0x2b4b3c,deep=recycle?0x123d56:0x1b392c;
   const P=(angle,Y,r)=>[u+r*Math.cos(angle),h+Y,v+r*Math.sin(angle)];
   const ring=(y,height,r,c)=>R(blue,c,[u,h+y,v],[u,h+y+height,v],r,r,40,false);
   ring(.037,.059,.247,deep);ring(.111,.08,.309,deep);
   R(liner,0x262622,[u,h+.115,v],[u,h+.692,v],.255,.282,36);
   R(liner,0x2a302e,[u,h+.657,v],[u,h+.852,v],.284,.295,36,false);
   R(liner,0x101314,[u,h+.854,v],[u,h+.881,v],.283,.20,36,false);
   for(let k=0;k<32;k++){
     let a=k*Math.PI/16;
     B(blue,k%6===3?deep:paint,...P(a,.518,.303),.039,.751,.025,a-Math.PI/2,.003);
     if(k%4===1)R(iron,0x927b62,P(a,.81,.315),P(a,.81,.317),.009,.009,6)
   }
   for(const [y,t] of [[.121,.044],[.798,.039],[.866,.049]])ring(y,t,.331,paint);
   for(let i=0;i<3;i++){
     const a=i*2*Math.PI/3+.82;
     let p=P(a,.636,.325);
     const L=(x,y,r=.012)=>[p[0]-Math.sin(a)*x+Math.cos(a)*r,p[1]+y,p[2]+Math.cos(a)*x+Math.sin(a)*r];
     B(blue,paint,...p,.228,.192,.021,a+Math.PI/2,.005);
     if(recycle){
       for(let k=0;k<3;k++){
          const m=k*2*Math.PI/3;
          let pt=(x,y)=>L(x*Math.cos(m)-y*Math.sin(m),y*Math.cos(m)+x*Math.sin(m));
          F.quad(liner,pt(-.032,-.051),pt(.023,-.051),pt(.023,-.033),pt(-.032,-.033),0xe9eeeb);
          F.quad(liner,pt(.016,-.064),pt(.046,-.042),pt(.017,-.021),pt(.014,-.044),0xebf0f1)
       }
     }else{
       for(let j=-2;j<=2;j++)B(iron,0xe6e8e3,...L(.009*j,.015,.014),.005,.054,.004,a+Math.PI/2);
       B(iron,0xe6e8e3,...L(0,.05,.014),.056,.004,.004,a+Math.PI/2)
     }
   }
 }
 for(let [u,v,dual] of [[-13.253,-.272,1],[41.269,2.074,1],[41.333,-4.658,0],[41.291,-11.521,1],[41.317,-18.293,1],[36.723,-25.854,1],[11.922,-25.859,0],[10.278,-42.663,1]]){
    basket(u,v,true);if(dual)basket(u,v+.832,false)
 }
 // Wide hosta-like clumps beside the bank. Change in hue and some spent
 // blades set the planting into the same early autumn as the overstorey.
 const leaves=F.surface('Library bank • hostas',{side:T.DoubleSide,roughness:.734});
 const under=F.part(leaves),shades=[0x5b7136,0x748041,0x6b7940,0x51632b,0x747036,0x886435,0x647239,0x758744];
 const pr=(x,y,z,nx,ny,nz,c,u,v,light)=>F.pt(under,x,y,z,nx,ny,nz,c,u,v,light);
 for(let j=0;j<347;j++){
    let v=rn()*21.72-23.74;
    let base=-5.904+.237*v-.007*v*v;
    if(v< -13)base=-10.38-.127*(v+13);
    let u=base+.464+rn()*3.088;
    let h=at(u,v)-.021,H=.41+.389*rn();
    for(let i=0;i<12;i++){
      const n=i*2.3997+rn(),pitch=i/12;
      const nx=Math.cos(n),nz=Math.sin(n),a=H*(.36+rn()*.27+.35*pitch),lift=H*(.773+.24*rn()-.131*pitch);
      const tint=shades[(rn()*shades.length)|0];
      const id=under.p.length/3,fall=.06+.361*pitch;
      for(let k=0;k<6;k++){
         const t=k/5,d=a*(.82*t*t+.18*t);
         let w=.157*H*Math.pow(Math.max(.0002,Math.sin(Math.PI*t)),.62),curve=h+lift*(1.-Math.pow(1.-t,2.7))-fall*t*t;
         for(let l of [-1,0,1]){
           const m=.851-t*.72,wing=.409*l;
           let c=(.59+.533*t)*(l?1:1.14);
           pr(u+d*nx-w*l*nz,curve+(l?.1*w:0),v+d*nz+w*l*nx,-m*nx-wing*nz,.3+.7*t,-m*nz+wing*nx,tint,(l+1)*.5,t,c)
         }
         if(k)for(let l of [0,1]){
           const q=id+k*3+l;
           under.i.push(q-3,q-2,q+1,q-3,q+1,q)
         }
      }
    }
 }
 F.flush();
 // Tapered blades with seeded gaps, length and colour response at the stone edge.
 const turf=F.surface('Lawn • live fescue',{side:T.DoubleSide,roughness:.93});
 const model=location.search.includes('model'), tuft=F.part(turf);
 const dry=[0x69763b,0x7f843f,0x657337,0x879244,0x566931,0x748236];
 const turfLayout=StallerTurf(D);
 for(let j=0;j<(model?28600:42000);j++){
   let u=rn()*45-5,v=rn()*65-39;
   if(u<0&&v>1.36||u>39.85||v<-26.09&&(u<13.45||u>35.13)||v>24.5||v>0&&u<(-5.1+.825*(v-4.2)+3.6))continue;
   if(s.steps.some(([e,, ,lo,hi])=>u>lo-.15&&u<hi+.15&&v>e-.24&&v<e+.79))continue;
   if(!turfLayout.mask(u,v))continue;
   let contact=Math.min(...s.steps.map(([e])=>Math.abs(v-e+.34)));
   const clr=dry[(rn()*dry.length)|0],vigor=.73+.19*Math.sin(u*2.5-v*.464)+.4*rn();
   if(at(u,v)>-.45&&v>0)continue;
   const n=2+(rn()*3|0),hl=(contact<.37?.102:.051)*(.55+.64*rn());
   for(let k=0;k<n;k++){
     let p=u+rn()*.096,q=v+rn()*.088,a=rn()*Math.PI*2,nx=Math.cos(a),nz=Math.sin(a);
     let h=at(p,q)-.006,w=.0024+rn()*.0025,b=hl*(.4+rn()*.6);
     const l=F.pt(tuft,p-nx*w,h,q-nz*w,-nz*.53,.848,nx*.53,clr,0,0,.42*vigor);
     F.pt(tuft,p+nx*w,h,q+nz*w,-nz*.53,.848,nx*.53,clr,1,0,.39*vigor);
     F.pt(tuft,p+b*(.18-.49*nz),h+b,q+.44*b*nx,-nz*.53,.848,nx*.53,clr,.5,1,1.39*vigor);
     tuft.i.push(l,l+1,l+2)
   }
 }
 const obj=F.flush()[0];obj.castShadow=false;
 if(!model)D.closeLawn=obj;
 return root
}
