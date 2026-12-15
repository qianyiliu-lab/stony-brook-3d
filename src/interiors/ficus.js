// Ficus benjamina. Branch forks rise first and then trail below the terminal
// arch. Each alternate leaf has a folded blade, curved edge and pointed tip.
// The dimensions are in metres. No camera-facing planes are used.
function courtyardFig(F,T,material,u,y,v,height=3.88,pot=.407,seed=2331,density=1){
 const {PI,sin,cos,atan2,hypot,max,min}=Math,tau=2*PI,h=height,green=material.green,bark=material.bark,
       ceramic=material.ceramic,soil=material.soil,twig=material.twig||bark;
 const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rnd(),choose=a=>a[Math.floor(rnd()*a.length)];
 const pt=(a,b,f)=>a.map((x,i)=>x+f*(b[i]-x));
 function stem(P,Q,r,rt=r,col=0x6d5943,N=6,m=bark){F.rod(m,col,P,Q,r,rt,N,false)}
 function leaf(base,azimuth,pitch,roll,len,width,sun,col,young=false){
   const part=F.part(green),ca=cos(azimuth),sa=sin(azimuth),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
   const tangent=[ca*cp,sp,sa*cp],normal=[-ca*sp,cp,-sa*sp],edge=[-sa,0,ca];
   // Fold about the midrib in the plane of the lamina.
   const wdir=edge.map((x,i)=>x*cr+normal[i]*sr),nd=normal.map((x,i)=>x*cr-edge[i]*sr);
   const N=young?6:4,k=range(.137,.245),twist=range(-.205,.179),curl=range(.057,.159);
   for(let i=0;i<=N;i++){
     const t=i/N,breadth=width*(.006+.994*Math.pow(max(0,sin(PI*Math.pow(t,young?.649:.856))),young?.66:1.074));
     for(let j=-1;j<=1;j++){
       const d=j*breadth,fold=k*Math.abs(d)+t*twist*d,arc=len*curl*(3.6*t*(1.-t)-.32*t);
       const a=3.6*curl*(2*t-1)+.32*curl,b=-k*j-twist*t,s=1./hypot(a,b,1);
       const xyz=base.map((x,i)=>x+t*len*tangent[i]+(fold+arc)*nd[i]+d*wdir[i]);
       const n=nd.map((x,i)=>s*(x+a*tangent[i]+b*wdir[i]));
       let off=F.pt(part,...xyz,...n,col,t,.5+.5*j,sun*(.745+.251*t)*(j===0?1.1:1));
       if(i&&j!==-1)part.i.push(off-4,off-3,off,off-4,off,off-1)
     }
   }
 }
 const rim=pot*1.493,bottom=y+.018,throat=y+rim;
 const body=[[-.002,.92],[.023,.928],[.027,.984],[.034,.991],[.472,.996],[.945,1],[.974,1.018],[.996,1.013],[1.002,.99],[1.002,.959],[.986,.951],[.918,.946]];
 for(let i=0;i<body.length-1;i++){
   const [a,r]=body[i],[b,s]=body[i+1];
   stem([u,bottom+rim*a,v],[u,bottom+rim*b,v],pot*r,pot*s,i===0?0x0f1012:0x202828,48,ceramic)
 }
 F.rod(soil,0x423526,[u,throat-.068,v],[u,throat-.036,v],pot*.948,pot*.952,44,true);
 for(let i=0;i<140*density;i++){
   const a=rnd()*tau,L=pot*Math.sqrt(rnd())*.906,x=u+L*cos(a),z=v+L*sin(a),k=range(.009,.046);
   F.block(soil,choose([0x574332,0x5f4831,0x755939,0x443329,0x302823]),x,throat+range(-.039,-.032),z,k,.012,.019,rnd()*tau)
 }
 const wood=[0x574336,0x514135,0x5b4332,0x775f4a,0x6e5946];
 const greenHue=[0x397222,0x254b19,0x2f631b,0x58742e,0x385728,0x255022,0x37571d,0x2b692c];
 const lightHue=[0x87aa40,0x789535,0x66a139,0x919f43,0x80962c];
 const top=h-rim;
 for(let i=0;i<8;i++){
   const azimuth=i*2.411-rnd(),dx=cos(azimuth),dz=sin(azimuth),lean=h*(.037+.166*rnd())*(i<2?.39:1);
   const root=[u+dx*pot*.344,throat-.049,v+dz*pot*.353],H=top*(i===0?.978:i===1?.915:range(.601,.967)),
         end=[u+lean*dx,throat+H,v+lean*dz];
   let P=root,r=range(.011,.028)*Math.sqrt(h/4);
   for(let j=0;j<=8;j++){
     const f=(j+1)/9,Q=pt(root,end,f),dev=sin(PI*f)*.068;
     Q[0]+=cos(j*.57+azimuth)*dev;Q[2]+=sin(j*.57+azimuth)*dev;
     const rt=r*(.906-f*.19);
     stem(P,Q,r,rt,choose(wood),8);
     if(j>1||rnd()<.164){
       const a=azimuth+range(-1.794,1.807),ca=cos(a),sa=sin(a),
             len=range(.097,.226)*top*(1.-.43*f),drop=range(-.136,.338)*len,peak=range(.14,.39)*len;
       let q=P,R=rt*.679;
       for(let n=1;n<=5;n++){
         let t=n/5,sub=[P[0]+ca*len*t+range(-.043,.04),P[1]+drop*t+peak*sin(t*PI),P[2]+sa*len*t+range(-.03,.026)];
         const fillet=.001+.003*(1-t);
         stem(q,sub,R,fillet,choose(wood));
         let tw=n%2?1:-1;
         if(n>1||rnd()<.5){
           for(let m=0;m<(n===5?2:1);m++){
             let A=a+tw*range(.267,1.269),dL=range(.118,.37)*Math.sqrt(h/3.7),dy=-range(.14,.48)*Math.sqrt(h/3.74);
             let last=sub,Y=range(.045,.118),N=Math.max(5,Math.round(range(10,18)*density));
             let base=rnd()*tau;
             for(let k=0;k<N;k++){
               let g=(k+1)/N,angle=A+.346*sin(g*PI+tw);
               const p=[sub[0]+dL*g*cos(angle),sub[1]+g*dy+sin(PI*g)*Y,sub[2]+dL*g*sin(angle)];
               if(k===N-1||k%3===2){stem(last,p,.00166*(1-g)+.00055,.00126*(1-g)+.00032,0x52652e,4,twig);last=p}
               let young=(k===N-1&&rnd()<.66)||rnd()<.032,al=base+k*2.899+range(-.46,.46),l=range(.059,.14)*Math.sqrt(h/3.8),dl=1.-g*.161;
               const exp=.672+.128*t+.23*f+.114*g;
               leaf(p,al,range(-1.108,.326)-g*.49,range(-.785,.744),l*dl,l*range(.149,.217),exp,choose(young?lightHue:greenHue));
             }
             tw*=-1;
           }
         }
         R=fillet;q=sub
       }
     }
     P=Q;r=rt
   }
 }
 // Trailing heart-leaved ground cover at the foot of the tree.
 for(let i=0;i<9;i++){
    let a=i*2.413+range(-.287,.287),x=cos(a),z=sin(a),base=[u+x*.143,throat-.05,v+z*.143],p=base;
    const length=range(.11,.392),d=i===3||i===6?-.239:range(.011,.422);
    for(let j=1;j<=8;j++){
      const f=j/8,A=a+range(-.257,.186),q=[base[0]+length*f*cos(A),base[1]+d*f+.158*sin(PI*f),base[2]+length*f*sin(A)];
      stem(p,q,.0027,.002,0x6f963d,5,twig);
      let b=A+(j%2?1:-1)*range(.24,1.33),L=range(.069,.158);
      leaf(q,b,range(-.43,.767),range(-.41,.446),L,L*range(.286,.413),.938,choose(j>4?lightHue:greenHue),true);p=q
    }
 }
}
