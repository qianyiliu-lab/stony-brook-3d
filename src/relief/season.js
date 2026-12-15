/* Autumn ground study. A petiole, main veins, midrib and curled outline
   on each leaf. Every cluster is anchored to a particular surface. */
function seasonalEdges(T,root,D){
 const group=new T.Group();
 group.name='October • windrows and leaves';root.add(group);
 const F=new Fabric(T,group),dry=F.surface('October • curled leaves',{roughness:.87,side:T.DoubleSide});
 const stem=F.surface('October • dry veins',{roughness:.84}),b=F.part(dry);
 const {PI,sin,cos,min,max,abs,hypot}=Math,tau=2*PI;
 let seed=3387141;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const colors=[0x8e3e20,0xbc8032,0x794623,0xc49445,0x733923,0x95652f,0xb99439,0xb0612c,0x894b1b,0xb5451b,0xb77a23,0xc2a75d,0x996124,0x5a4122];
 let count=0;
 const maple=[[-.53,.18],[-.466,.51],[-.398,.43],[-.282,.731],[-.17,.482],[-.122,.848],[-.03,.676],[.187,.83],[.16,.614],[.27,.608],[.13,.231],[.47,.372],[.427,.248],[.832,.184],[.801,.129],[1.,0.]];
 const oak=[[-.7,.08],[-.66,.37],[-.54,.469],[-.492,.27],[-.339,.556],[-.23,.53],[-.18,.387],[-.007,.662],[.114,.631],[.197,.452],[.41,.643],[.561,.453],[.572,.291],[.807,.308],[.921,.198],[1.,0]];
 function leaf(X,Y,Z,r,a,dx,dz){
   const c=cos(a),s=sin(a),w=rand(),ma=w<.588,blade=ma?maple:oak;
   const hue=colors[Math.floor(rand()*colors.length)],curl=.038+.253*rand(),k=.684+.498*rand();
   const rgb=new T.Color(hue).multiplyScalar(.64+.39*rand());
   const pale=rgb.clone().lerp(new T.Color(0xdfb87b),.324);
   const xyz=(u,v,add=0)=>{
     let x=r*(u*c-v*s),z=r*(u*s+v*c);
     return [X+x,Y+dx*x+dz*z+.0025+add+r*(curl*(v*v+.66*u*u)+.026*abs(v)*sin(u*6.889+5.1*v)),Z+z]
   };
   for(let j of [-1,1]){
      let idx=b.p.length/3;
      for(let i=0;i<blade.length;i++){
        let [u,v]=blade[i];v*=k*j*(.899+.178*rand());
        const base=u;
        for(const d of [0,.54,1]){
           const tilt=-curl*v*d*1.95;
           const h=xyz(u,v*d,d?0:.00059);
           F.pt(b,...h,-dx-tilt*s,1.,-dz+tilt*c,rgb,d,u,(d===0?1.33:(d===1?1.056:.899))*(.75+.48*rand()))
        }
        if(i!==0)for(let q of [0,1]){
            const u=idx+3*i+q;
            if(j<0){b.i.push(u-3,u,u-2);if(i<blade.length-1)b.i.push(u-2,u,u+1)}
            else{b.i.push(u-3,u-2,u);if(i<blade.length-1)b.i.push(u,u-2,u+1)}
        }
      }
      if(r>.046)for(let v of [3,7,11]){
         const [x,t]=blade[v];
         F.rod(stem,pale,xyz(x-.19,0,.00094),xyz(x,.91*j*k*t,.00076),r*.0064,r*.0036,3,false)
      }
   }
   F.rod(stem,pale,xyz(ma?-.946:-1.12,.016),xyz(ma?-.516:-.681,0,.00061),r*.015,r*.0084,4,false);
   count++
 }
 const loc=(u,v)=>{
    const [x,z]=D.fromLawn(u,v);return D.outdoorY(x,z)
 };
 function court(u,v,r){
    if(D.siteSurvey.flights.some(([axis,t,p,q,d])=>axis==='v'&&v>=t+d-.034&&v<=t+.035&&p<u&&q>u))return;
    if(D.siteSurvey.steps.some(([e,, ,l,h])=>u>l&&u<h&&v>e-.32&&v<e+.73))return;
    const H=loc(u,v),pt=D.fromLawn(u,v),c=cos(.157),s=sin(.157);
    let k=.082;const a=loc(u-k,v),b=loc(u+k,v),d=loc(u,v-k),e=loc(u,v+k);
    let dx=(b-a)/(2*k),dz=(e-d)/(2*k);
    if(max(abs(dx),abs(dz))>.286||abs(H-.25*(a+b+d+e))>.012)return;
    let lift=Math.max(0,.25*(a+b+d+e)-H);
    if(D.courtHeight(u,v)==null&&v<27.39&&u<40.4&&v> -41.97)lift+=.013;
    leaf(pt[0],H+lift,pt[1],r,rand()*tau,c*dx-s*dz,s*dx+c*dz)
 }
 function spray(u,v,du,dv,n,r=.061){
    for(let i=0;i<n;i++){
       const a=rand()*tau,d=rand()**1.241;
       court(u+du*cos(a)*d,v+dv*sin(a)*d,(.412+.695*rand())*r)
    }
 }
 for(let a of [[15.88,29.62,3.31,.29,28],[33.71,30.041,2.61,.423,17],[29.81,24.273,3.741,1.67,24],
    [12.367,-42.714,2.203,.56,31],[10.14,-37.15,.309,3.537,22],[43.537,-4.083,.44,1.417,26],
    [41.167,-5.003,.454,1.13,13],[42.673,-21.663,1.396,1.628,8],[-27.988,62.84,2.214,1.141,47],
    [-30.995,65.229,4.345,.239,23],[-41.55,65.139,6.141,1.81,81],[-12.764,6.746,2.433,3.95,47]])spray(...a);
 for(let i=0;i<213;i++)court(1.976+42*rand(),-51+81*rand(),.021+.049*rand());
 // Along the dry perimeter of both fountain curbs. Give each cluster a
 // common swept direction while leaving solitary leaves in the path.
 for(const [x,z,y,r] of [D.siteSurvey.a,D.siteSurvey.b]){
   for(let k=0;k<44;k++){
      const a=rand()*tau,dist=k<19?(x<150?5.106:5.417):5.6+rand()*(x<150?10.:2.45);
      for(let j=0;j<(k<19?7:3);j++){
         const t=a+.112*(rand()-.5),d=dist+(k<19?rand()*.257:.82*(rand()-.5));
         const h=y+(x<150&&d<=5.87?.027:.0038)+.0027*rand();
         leaf(x+d*cos(t),h,z+d*sin(t),.019+rand()*.049,t+.244+rand()*3.7,0,0);
      }
   }
 }
 F.flush();group.userData.count=count
}
