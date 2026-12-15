// Staller public ground. Dimensions are metres in the library frame.
// Topography is read from grade.js. The underside of a step is *not* the
// surface on which a landing, bin, dropped leaf or foot touches the ground.
function pourStallerCourt(T,F,D,stone,iron,dark){
 const s=D.siteSurvey,B=F.block.bind(F),R=F.rod.bind(F);
 const {abs,hypot,cos,sin,min,max,exp}=Math;
 let seed=7625909;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pos=(u,v)=>D.groundAt(...D.fromLawn(u,v));
 const finish=(u,v)=>D.courtHeight(u,v,true);
 const batch=F.surface('Staller • site concrete',{roughness:.82});
 const gravel=F.surface('Staller • retaining concrete',{roughness:.83});
 const seal=F.surface('Court • cold-set joint',{roughness:.79});
 const colors=[0xcac4b7,0xb49c89,0x987866,0xd8d2c4];
 const bp=F.part(batch);
 const damp=(u,v)=>1-.18*exp(-4.35*abs(44.077-u))-.19*exp(-3.6*abs(u-9.65))-.134*exp(-1.93*abs(v+52.57));
 // Across the face the normal is the gradient of the same interpolated mesh
 // as the walk controller. A recessed polyurethane joint and tooled lip are
 // modelled as profiles. Joint geometry survives glTF export.
 function axis(l,r,g,step){
    const N=Math.max(2,Math.ceil((r-l)/step)),x=[l,l+g,l+g+.0058,l+g+.043];
    for(let i=1;i<N;i++)x.push(l+(r-l)*i/N);
    return x.concat([r-g-.043,r-g-.0058,r-g,r])
 }
 function pour(x1,x2,z1,z2,n,m,kind){
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const a=x1+(x2-x1)*i/n,b=x1+(x2-x1)*(i+1)/n,c=z1+(z2-z1)*j/m,d=z1+(z2-z1)*(j+1)/m;
     const amt=(.869+.148*rand())*(kind===3?1.04:1);
     const color=new T.Color(colors[kind]);color.g*=.959+.07*rand();color.b*=.937+.107*rand();
     const du=rand()*9,dv=rand()*8,turn=rand()<.5;
     const across=axis(a,b,.00438,.309),along=axis(c,d,(j%3===1?.0067:.00428),.235).reverse(),K=across.length,L=along.length;
     const first=bp.p.length/3;
     for(let h=0;h<L;h++)for(let k=0;k<K;k++){
       const u=across[k],v=along[h],idx=min(k,h,K-1-k,L-1-h);
       const yy=finish(u,v);
       const a0=finish(max(a,u-.039),v),a1=finish(min(b,u+.039),v);
       const b0=finish(u,max(c,v-.039)),b1=finish(u,min(d,v+.039));
       const dx=(a1-a0)/(min(b,u+.039)-max(a,u-.039)),dz=(b1-b0)/(min(d,v+.039)-max(c,v-.039));
       const r=idx<2?.476:idx===2?.121:0;
       const nx=(k<=2?-r:k>=K-3?r:0)-dx,nz=(h<=2?r:h>=L-3?-r:0)-dz,len=hypot(nx,1,nz);
       const stain=.952+.035*sin(u*6.+v*3.4)*sin(v*2.34-u*.357)+.053*rand();
       const gain=amt*stain*damp(u,v)*(idx===0?.11:idx===1?.228:idx===2?.832:idx===3?.939:1.);
       const level=yy-(idx===0?.0134:idx===1?.0063+rand()*.0014:idx===2?.00085:0);
       F.pt(bp,u,level,v,nx/len,1/len,nz/len,color,du+(turn?v:u)*.683,dv+(turn?-u:v)*.683,gain);
       if(h&&k){
           const z=first+h*K+k;
           bp.i.push(z-K-1,z-K,z,z-K-1,z,z-1)
       }
     }
     // Edge skirts hide the DTM construction cuts when viewed from below.
     const skirt=(u,v,x,z)=>{
       const d1=finish(u,v)-.013,d2=finish(x,z)-.013;
       F.quad(gravel,[u,d1,v],[x,d2,z],[x,d2-.263,z],[u,d1-.263,v],0xbcb6aa,.86,[du+.1*u,dv],[.96,.96,.74,.73])
     };
     for(let k=1;k<K;k++){
       if(j===0)skirt(across[k-1],c,across[k],c);
       if(j===m-1)skirt(across[k],d,across[k-1],d)
     }
     for(let k=1;k<L;k++){
       if(i===0)skirt(a,along[k-1],a,along[k]);
       if(i===n-1)skirt(b,along[k],b,along[k-1])
     }
   }
 }
 for(const p of s.pours)pour(...p);
 // Side and cross walls. The walls in the CCSP photos have uneven stained
 // fluting, exposed aggregate, and short limestone coping pieces.
 function wall(x1,z1,x2,z2,width,high,foot,n=0){
   const w=hypot(x2-x1,z2-z1),yaw=Math.atan2(z2-z1,x2-x1),a=cos(yaw),b=sin(yaw);
   const count=n||Math.ceil(w/1.482);
   function at(x,y,z){return [x1+a*x-b*z,y,z1+b*x+a*z]}
   for(let i=0;i<count;i++){
     const dx=w/count,c=(i+.5)*dx;
     const y=typeof high==='number'?high:high(c/w);
     const top=y-.069;
     B(gravel,rand()<.6?0xaaa08e:0xb1a693,...at(c,(top+foot)/2,0),dx-.004,top-foot,width,yaw,.005,.842,.58);
     B(stone,rand()<.4?0xbcb09e:0xb8b4a8,...at(c,y-.034,0),dx-.006,.078,width+.052,yaw,.007,.762,.91);
     // Stagger casting sleeves, with a bevel around the plug.
     if(top>foot+.61)for(let s of [-1,1])for(let h of [top-.164,foot+.284])for(let j of [-1,1]){
       const x=c+.348*dx*j;
       R(gravel,0x857e71,at(x,h,s*(width*.5-.002)),at(x,h,s*(width*.5+.002)),.019,.013,8);
     }
   }
 }
 // Vertical return between planted bank and the stairs with a wide end panel.
 wall(9.439,-41.91,9.447,-26.25,.506,-3.073,-4.51);
 wall(9.432,-41.692,-9.586,-41.692,.418,-3.073,-4.636);
 // Hold back two narrower garden landings. The third flight is wider.
 wall(-9.553,-41.903,-9.553,-39.575,.374,-3.07,-4.29,2);
 wall(-13.283,-36.98,-13.283,-32.61,.314,-1.253,-3.491,3);
 wall(-13.128,-36.98,-7.909,-36.98,.391,-1.256,-3.52,4);
 wall(-7.909,-37.162,-6.734,-33.136,.346,-1.258,-3.534,3);
 wall(-13.282,-29.492,-13.282,-25.41,.337,.536,-1.658,3);
 wall(-13.134,-29.491,-8.092,-29.491,.416,.53,-1.684,4);
 wall(-8.099,-29.675,-8.493,-26.866,.353,.512,-1.661,2);
 // Stainless posts and the top cap follow the height of the square returns.
 function parapet(x1,z1,x2,z2,y,n){
    for(let t=0;t<4;t++){
       const h=y+[.192,.488,.772,.932][t],rad=t===3?.028:.013;
       R(iron,0xa19f96,[x1,h,z1],[x2,h,z2],rad,rad,12)
    }
    for(let j=0;j<=n;j++){
       const x=x1+(x2-x1)*j/n,z=z1+(z2-z1)*j/n;
       R(iron,0x8d8d88,[x,y-.017,z],[x,y+.932,z],.029,.029,12);
       R(iron,0x84827a,[x,y-.002,z],[x,y+.027,z],.059,.058,16)
    }
 }
 parapet(-13.284,-29.491,-8.083,-29.491,.533,4);
 parapet(-8.083,-29.491,-8.46,-26.869,.518,2);
 parapet(-13.271,-36.98,-7.932,-36.98,-1.246,4);
 const curb=[[-13.29,-29.491,-13.29,-25.41,.17],[-13.29,-29.491,-8.04,-29.491,.212],
      [-8.093,-29.675,-8.48,-26.86,.174],[-13.287,-36.982,-13.287,-32.61,.168],
      [-13.28,-36.982,-7.909,-36.982,.195],[-7.909,-37.162,-6.734,-33.136,.178],
      [-9.553,-41.91,-9.553,-39.575,.184],[-9.553,-41.69,9.44,-41.69,.211],[9.439,-41.91,9.447,-26.25,.251]];
 D.retainedBank=(u,v)=>{
   if(u<-14.173||u>10.05||v> -24.62||v< -42.41)return false;
   for(const [x,z,a,b,r] of curb){
      const p=a-x,q=b-z,t=max(0,min(1,((u-x)*p+(v-z)*q)/(p*p+q*q)));
      if((u-x-t*p)**2+(v-z-t*q)**2<(r+.21)*(r+.21))return true
   }
   return false
 };
 wall(39.319,-30.694,39.319,-27.086,.306,-3.189,-4.56);
 wall(12.842,-29.975,12.842,-26.314,.456,-3.263,-4.58,3);
 wall(35.921,-29.975,35.921,-26.314,.448,-3.263,-4.58,3);
 // Short east guardrails are anchored to a vertical return under the
 // bronze gallery. Two ends bend down. There is no rail on the lawn edge.
 for(let [,v,l,h,d,n,top,bottom] of s.flights.slice(5,9)){
   const x=h-.232,tip=top+.877,low=bottom+.88;
   const P=[[x,tip-.365,v+.32],[x,tip-.042,v+.32],[x,tip,v+.278],[x,tip,v],
       [x,low,v+d],[x,low,v+d-.285],[x,low-.052,v+d-.335],[x,low-.342,v+d-.335]];
   for(let i=1;i<P.length;i++)R(iron,0x999793,P[i-1],P[i],.024,.024,14);
   for(const a of [P[0],P.at(-1)]){
     R(iron,0x8e8983,a,[h+.023,a[1],a[2]],.023,.023,12);
     R(iron,0x7c786f,[h-.064,a[1],a[2]],[h+.016,a[1],a[2]],.066,.059,16)
   }
 }
 // Circular inset and grated trench seen across the lower plaza.
 for(let i=0;i<24;i++){
   const u=9.74+i*1.575+.7875,v=-42.372,y=finish(u,v);
   B(iron,0x686158,u,y+.0032,v,1.566,.008,.102,0,.0015);
   for(let j=0;j<48;j++){
      B(seal,0x302c28,u+(j-23.5)*.03229,y+.0078,v,.014,.0016,.077)
   }
 }
 for(const [x,z] of [[10.39,-46.922],[29.836,-43.15],[38.56,-47.06],[14.33,-34.98]]){
   const y=z> -41.99?pos(x,z)+.002:finish(x,z);
   R(iron,0x716855,[x,y-.018,z],[x,y+.0025,z],.197,.196,36);
   R(seal,0x423e38,[x,y+.001,z],[x,y+.0037,z],.176,.176,36);
   for(let i=-7;i<=7;i++){
     const w=.338*Math.sqrt(1-(i/8.)**2);
     B(iron,0x625a53,x,y+.0043,z+i*.0213,w,.0037,.0105,0,.0012)
   }
 }
 // Twin ribbons flush with the west slope, interrupted by a narrow grass spine.
 const N=56;
 for(let i=0;i<N;i++)for(let k of [-1,1]){
    const p=(s,side)=>{
      const v=.15-25.72*(i+s)/N,[x,scale]=D.libraryRill(v);
      const u=x+scale*(k*.354+side*.216);
      return [u,pos(u,v)+.0207,v]
    };
    const col=[0xbbb3a0,0xb9ac99,0xbfb7a5,0xa79e8d][rand()*4|0];
    for(let j=0;j<3;j++){
       const f=(.009+j*.981/3),b=(.009+(j+1)*.981/3);
       F.quad(batch,p(f,-1),p(f,1),p(b,1),p(b,-1),col,1.354,[.522*k,.174*(i*3+j)],[.77,.81,.87,.88])
    }
 }
}
